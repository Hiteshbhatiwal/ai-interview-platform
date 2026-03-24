"""
Local rule-based evaluator — replaces DeepSeek in local mode.
No external API calls.
"""
from typing import List, Dict, Any

QUESTION_BANK: Dict[str, List[str]] = {
    "Software Engineer": [
        "Tell me about a challenging technical problem you solved.",
        "How do you approach debugging a complex issue in production?",
        "Describe a time you improved system performance.",
        "Walk me through your experience with system design.",
        "How do you handle conflicting priorities in a sprint?",
    ],
    "Product Manager": [
        "How do you prioritize features on a roadmap?",
        "Describe a product launch you led end-to-end.",
        "How do you gather and act on user feedback?",
        "Tell me about a time you said no to a stakeholder request.",
        "How do you define success for a new feature?",
    ],
    "Data Scientist": [
        "Walk me through a recent machine learning project.",
        "How do you handle class imbalance in a dataset?",
        "Explain the bias-variance tradeoff.",
        "Describe how you communicate model results to non-technical stakeholders.",
        "How do you validate that your model is production-ready?",
    ],
    "default": [
        "Tell me about yourself.",
        "What are your greatest strengths?",
        "Describe a challenge you overcame at work.",
        "Where do you see yourself in five years?",
        "Why are you interested in this role?",
    ],
}

POSITIVE_KEYWORDS = [
    "experience", "team", "lead", "built", "improved", "designed", "solved",
    "delivered", "optimized", "collaborated", "scaled", "implemented", "achieved",
    "metrics", "result", "impact", "performance", "communicated",
]

STRUCTURE_MARKERS = {
    "intro":       ["initially", "first", "to begin", "i started", "when i", "in my", "background"],
    "body":        ["then", "next", "after", "we", "i worked", "i noticed", "challenge", "approach", "decided"],
    "conclusion":  ["result", "finally", "outcome", "learned", "ultimately", "in the end", "this led"],
}


class LocalEvaluator:
    async def generate_questions(self, role: str, count: int = 1) -> List[str]:
        questions = QUESTION_BANK.get(role, QUESTION_BANK["default"])
        return questions[:count]

    async def evaluate_answer(self, transcript: str) -> Dict[str, Any]:
        try:
            return self._evaluate(transcript)
        except Exception:
            return {
                "score": 70,
                "feedback": "Decent answer, improve clarity.",
                "strengths": ["Showed some relevant experience"],
                "improvements": ["Be more specific with examples"],
            }

    def _evaluate(self, transcript: str) -> Dict[str, Any]:
        if not transcript or not transcript.strip():
            return {
                "score": 0,
                "feedback": "No answer was provided.",
                "strengths": [],
                "improvements": ["Please provide a verbal answer"],
            }

        words = transcript.lower().split()
        length = len(words)
        score = 40
        strengths: List[str] = []
        improvements: List[str] = []

        # --- LENGTH scoring (max 20 pts) ---
        if length >= 80:
            score += 20
            strengths.append("Comprehensive answer with great depth")
        elif length >= 40:
            score += 15
            strengths.append("Good answer length")
        elif length >= 20:
            score += 8
            improvements.append("Elaborate your points with more detail")
        else:
            improvements.append("Answer is too brief — aim for at least 30 words")

        # --- KEYWORD scoring (max 25 pts) ---
        found = [k for k in POSITIVE_KEYWORDS if k in words]
        kw_score = min(25, len(found) * 5)
        score += kw_score
        if found:
            strengths.append(f"Used strong professional keywords: {', '.join(found[:4])}")
        else:
            improvements.append("Use more professional vocabulary (e.g. 'delivered', 'optimised', 'led')")

        # --- STRUCTURE scoring (max 15 pts) ---
        text = transcript.lower()
        parts_found = sum(
            1 for markers in STRUCTURE_MARKERS.values()
            if any(m in text for m in markers)
        )
        structure_score = parts_found * 5
        score += structure_score
        if parts_found >= 2:
            strengths.append("Well-structured response with clear narrative flow")
        else:
            improvements.append("Structure your answer: set the scene, describe the action, share the result")

        score = min(100, max(0, score))

        # --- overall feedback ---
        if score >= 80:
            feedback = "Excellent answer — clear, structured, and packed with relevant experience."
        elif score >= 60:
            feedback = "Good answer overall. Add more specific examples to strengthen it."
        else:
            feedback = "Decent answer, improve clarity and add concrete results."

        return {
            "score": score,
            "feedback": feedback,
            "strengths": strengths,
            "improvements": improvements,
        }
