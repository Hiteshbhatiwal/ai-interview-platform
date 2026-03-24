import sqlite3
import json
import uuid
import time
from typing import List, Dict, Any

class SQLiteDB:
    def __init__(self, db_path="interview.db"):
        self.db_path = db_path
        self._init_db()

    def _init_db(self):
        with sqlite3.connect(self.db_path) as conn:
            conn.execute('''CREATE TABLE IF NOT EXISTS sessions (
                                session_id TEXT PRIMARY KEY,
                                user_id TEXT,
                                role TEXT,
                                first_question TEXT,
                                created_at REAL
                            )''')
            conn.execute('''CREATE TABLE IF NOT EXISTS answers (
                                id TEXT PRIMARY KEY,
                                session_id TEXT,
                                question TEXT,
                                transcript TEXT,
                                vision_score REAL,
                                gesture_label TEXT,
                                multimodal_score REAL,
                                feedback TEXT,
                                strengths TEXT,
                                improvements TEXT,
                                created_at REAL
                            )''')
            conn.commit()

    def create_session(self, user_id: str, role: str, first_question: str) -> str:
        session_id = str(uuid.uuid4())
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("INSERT INTO sessions VALUES (?, ?, ?, ?, ?)",
                         (session_id, user_id, role, first_question, time.time()))
        return session_id

    def get_all_sessions(self, user_id: str) -> List[Dict]:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            rows = conn.execute("SELECT session_id as id, role, created_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC", (user_id,)).fetchall()
            return [dict(r) for r in rows]

    def save_answer(self, session_id: str, question: str, transcript: str, vision_score: float, gesture_label: str, evaluation: dict) -> None:
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("INSERT INTO answers VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                         (str(uuid.uuid4()), session_id, question, transcript, vision_score, gesture_label,
                          evaluation.get("score", 0), evaluation.get("feedback", ""),
                          json.dumps(evaluation.get("strengths", [])), json.dumps(evaluation.get("improvements", [])), time.time()))

    def get_report(self, session_id: str) -> Dict[str, Any]:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            session = conn.execute("SELECT * FROM sessions WHERE session_id = ?", (session_id,)).fetchone()
            if not session:
                return None
            answers = conn.execute("SELECT * FROM answers WHERE session_id = ? ORDER BY created_at ASC", (session_id,)).fetchall()
            
            ans_list = []
            for a in answers:
                d = dict(a)
                d["strengths"] = json.loads(d["strengths"])
                d["improvements"] = json.loads(d["improvements"])
                ans_list.append(d)
                
            return {
                "session": dict(session),
                "answers": ans_list
            }
