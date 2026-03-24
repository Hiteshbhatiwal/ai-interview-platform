import os
import httpx

class DeepSeekClient:
    def __init__(self):
        self.api_key = os.getenv("DEEPSEEK_API_KEY")
        self.base_url = "https://api.deepseek.com/v1/chat/completions" # Adjust base URL appropriately if needed
    
    async def generate_questions(self, role: str, count: int = 3) -> list:
        # Dummy implementation returning basic questions until LLM is hit properly
        return [
            f"Tell me about a time you solved a complex problem as a {role}.",
            "How do you handle disagreements with stakeholders?",
            "What is your approach to learning new technologies quickly?"
        ]

    async def evaluate_answer(self, transcript: str) -> dict:
        # Dummy feedback
        return {
            "score": 75,
            "feedback": "Good answer, but could use more specific examples.",
            "strengths": ["Clear communication", "Structured flow"],
            "improvements": ["Needs to be more concise"]
        }
