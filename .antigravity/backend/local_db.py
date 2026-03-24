"""
Local in-memory database — no external dependencies, no disk I/O required.
Stores sessions and answers in module-level dicts so they survive the process lifetime.
"""
from typing import Dict, List, Any

_sessions: Dict[str, Dict[str, Any]] = {}
_answers: Dict[str, List[Dict[str, Any]]] = {}


class LocalDB:
    def create_session(self, session_id: str, user_id: str, role: str) -> None:
        _sessions[session_id] = {
            "id": session_id,
            "user_id": user_id,
            "role": role,
            "overall_score": 0.0,
        }
        _answers[session_id] = []

    def save_answer(self, session_id: str, db_data: Dict[str, Any]) -> None:
        if session_id not in _answers:
            _answers[session_id] = []
        _answers[session_id].append(db_data)

        # Recompute overall_score as average of multimodal_scores
        scores = [a.get("multimodal_score", 0) for a in _answers[session_id]]
        if scores and session_id in _sessions:
            _sessions[session_id]["overall_score"] = round(sum(scores) / len(scores), 1)

    def get_report(self, session_id: str):
        session = _sessions.get(session_id)
        if not session:
            return None
        return {
            "session": session,
            "answers": _answers.get(session_id, []),
        }

    def get_all_sessions(self, user_id: str):
        res = [s for s in _sessions.values() if s.get("user_id") == user_id]
        return list(reversed(res))
