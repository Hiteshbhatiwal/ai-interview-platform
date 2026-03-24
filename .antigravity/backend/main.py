from dotenv import load_dotenv
import os
from pathlib import Path

env_path = Path(__file__).parent / ".env"
load_dotenv(dotenv_path=env_path)

MODE = os.getenv("MODE", "production")

try:
    print("🔥 Running in MODE:", MODE, flush=True)
except UnicodeEncodeError:
    print("Fire Running in MODE:", MODE, flush=True)

import time
import asyncio
import json
import uuid
from typing import Optional
import logging
import collections
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("ai_interview_production")

IP_RATELIMIT = collections.defaultdict(list)

def check_rate_limit(request: Request):
    ip = request.client.host
    now = time.time()
    IP_RATELIMIT[ip] = [t for t in IP_RATELIMIT[ip] if now - t < 60]
    if len(IP_RATELIMIT[ip]) >= 15: # 15 req/min
        logger.warning(f"Rate limit exceeded mapped from IP: {ip}")
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Too many requests per minute.")
    IP_RATELIMIT[ip].append(now)

try:
    from body_analyzer import BodyAnalyzer
    from score_fuser import fuse
except ImportError:
    print("Warning: ML modules failed to load. Using mock fuser and analyzer.")
    class BodyAnalyzer:
        def process_async(self, landmarks):
            return {"eye_contact_score": 0.5, "gesture_label": "idle", "vision_score": 0.5}
    def fuse(llm_eval, vision_score):
        text_score = llm_eval.get("score", 70)
        score = text_score * 0.7 + vision_score * 0.3
        return {
            "multimodal_score": score,
            "feedback": "Mock Feedback: " + llm_eval.get("feedback", ""),
            "strengths": llm_eval.get("strengths", []),
            "improvements": llm_eval.get("improvements", [])
        }

if MODE == "local":
    from sqlite_db import SQLiteDB
    from local_evaluator import LocalEvaluator
    llm_client = LocalEvaluator()
    db_client = SQLiteDB()
    logger.info("Initializing Local environment enforcing rigid SQLite persistence.")
else:
    from deepseek_client import DeepSeekClient
    from supabase_client import get_supabase
    llm_client = DeepSeekClient()

app = FastAPI(title="AI Interview Platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://ai-interview-platform-eight.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SessionCreate(BaseModel):
    user_id: str
    role: str


class AnswerCreate(BaseModel):
    question: str
    transcript: Optional[str] = "No audio detected"
    vision_score: Optional[float] = 80.0
    gesture_label: Optional[str] = "idle"

_submitted_answers = {}
TTL_SECONDS = 300


@app.get("/")
def root():
    return {"status": "Backend Running"}


@app.get("/health")
async def health():
    return {"mode": MODE}


@app.get("/sessions")
async def get_sessions(user_id: str = "e2e-final"):
    if MODE == "local":
        return db_client.get_all_sessions(user_id)
    else:
        supabase = get_supabase()
        res = supabase.table("sessions").select("*").eq("user_id", user_id).order("created_at", {"ascending": False}).execute()
        return res.data


@app.post("/sessions")
async def create_session(request: Request, data: SessionCreate):
    check_rate_limit(request)
    logger.info(f"Creating session bounds mapped to User: {data.user_id}")
    session_id = str(uuid.uuid4())

    if MODE == "local":
        db_client.create_session(session_id, data.user_id, data.role)
    else:
        supabase = get_supabase()
        supabase.table("sessions").insert({
            "id": session_id,
            "user_id": data.user_id,
            "role": data.role,
            "overall_score": 0,
        }).execute()

    try:
        questions = await llm_client.generate_questions(data.role, count=1)
        first_question = questions[0] if questions else "Tell me about yourself."
    except Exception:
        first_question = "Tell me about yourself."

    return {"session_id": session_id, "first_question": first_question}


@app.post("/sessions/{session_id}/answer")
async def submit_answer(request: Request, session_id: str, data: AnswerCreate):
    check_rate_limit(request)
    now = time.time()
    keys_to_delete = [k for k, v in _submitted_answers.items() if now - v > TTL_SECONDS]
    for k in keys_to_delete:
        del _submitted_answers[k]

    dedup_key = f"{session_id}_{data.question}"
    if dedup_key in _submitted_answers:
        print(f"⚠️ [DUPLICATE BLOCKED] Ignored duplicate submission for Question: {data.question}", flush=True)
        raise HTTPException(status_code=400, detail="Answer already submitted for this question")
    _submitted_answers[dedup_key] = now

    print(f"🚀 [HEAVY EVALUATION] Triggering final LLM and Fusion on Answer Submission exactly once for Session {session_id}...", flush=True)

    if not data.transcript or data.transcript.strip() == "":
        data.transcript = "No audio detected"

    try:
        llm_eval = await asyncio.wait_for(llm_client.evaluate_answer(data.transcript), timeout=25.0)
    except asyncio.TimeoutError:
        print(f"⚠️ [TIMEOUT] LLM evaluation timed out after 5s for Session {session_id}", flush=True)
        llm_eval = {
            "score": 70,
            "feedback": "We couldn't generate detailed feedback in time. Focus on maintaining steady clarity.",
            "strengths": ["Answer successfully recorded"],
            "improvements": ["Try to be more concise"],
        }
    except Exception as e:
        print(f"❌ [ERROR] LLM evaluation failed: {e}", flush=True)
        llm_eval = {
            "score": 70,
            "feedback": "Decent answer, improve clarity.",
            "strengths": [],
            "improvements": [],
        }

    fusion_result = fuse(llm_eval, data.vision_score)
    text_score = llm_eval.get("score", 70)
    multimodal_score = fusion_result["multimodal_score"]
    fused_feedback = fusion_result["feedback"]
    strengths = fusion_result["strengths"]
    improvements = fusion_result["improvements"]
    
    print(f"✅ [SCORES COMPUTED] Text: {text_score} | Vision: {data.vision_score} -> Multimodal: {multimodal_score}", flush=True)

    db_data = {
        "question": data.question,
        "transcript": data.transcript,
        "text_score": text_score,
        "vision_score": data.vision_score,
        "multimodal_score": multimodal_score,
        "feedback": fused_feedback,
        "gesture_label": data.gesture_label,
        "strengths": llm_eval.get("strengths", []),
        "improvements": llm_eval.get("improvements", []),
    }

    if MODE == "local":
        db_client.save_answer(session_id, db_data)
    else:
        supabase = get_supabase()
        supabase.table("answers").insert({
            "session_id": session_id,
            **{k: v for k, v in db_data.items() if k not in ("strengths", "improvements")},
        }).execute()

    try:
        next_questions = await llm_client.generate_questions(data.question, count=1)
        next_question = next_questions[0]
    except Exception:
        next_question = "What is your greatest strength?"

    return {
        "multimodal_score": multimodal_score,
        "feedback": fused_feedback,
        "strengths": strengths,
        "improvements": improvements,
        "next_question": next_question,
    }


@app.get("/sessions/{session_id}/report")
async def get_report(session_id: str):
    if MODE == "local":
        result = db_client.get_report(session_id)
        if not result:
            raise HTTPException(status_code=404, detail="Session not found")
        return result
    else:
        supabase = get_supabase()
        answers = supabase.table("answers").select("*").eq("session_id", session_id).execute()
        session = supabase.table("sessions").select("*").eq("id", session_id).execute()
        if not session.data:
            raise HTTPException(status_code=404, detail="Session not found")
        return {"session": session.data[0], "answers": answers.data}


from speech_processor import SpeechProcessor

@app.websocket("/ws/session/{session_id}")
async def websocket_session(websocket: WebSocket, session_id: str):
    await websocket.accept()
    analyzer = BodyAnalyzer()
    speech_processor = SpeechProcessor()
    try:
        while True:
            data = await websocket.receive_text()
            try:
                payload = json.loads(data)
                msg_type = payload.get("type")

                if msg_type == "landmarks":
                    landmarks = payload.get("data", {})
                    try:
                        analysis = analyzer.process_async(landmarks)
                    except Exception:
                        analysis = {
                            "eye_contact_score": 0.5,
                            "gesture_label": "idle",
                            "vision_score": 0.5,
                        }
                    await websocket.send_json({"type": "vision_feedback", "data": analysis})

                elif msg_type == "transcript":
                    transcript = payload.get("data", "")
                    try:
                        analysis = speech_processor.process_async(transcript)
                    except Exception:
                        analysis = {
                            "transcript": transcript,
                            "features": {"word_count": 0, "filler_words": 0}
                        }
                    await websocket.send_json({"type": "transcript_feedback", "data": analysis})

            except Exception as e:
                print("Error handling WS message:", e)

    except WebSocketDisconnect:
        print(f"Session {session_id} disconnected")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
