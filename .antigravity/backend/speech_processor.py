class SpeechProcessor:
    def __init__(self):
        self.full_transcript = ""

    def process_async(self, chunk: str) -> dict:
        self.full_transcript = chunk
        words = self.full_transcript.lower().split()
        
        filler_words = sum(1 for w in words if w in ["um", "uh", "like", "so", "actually", "basically", "literally"])
        word_count = len(words)
        
        return {
            "transcript": self.full_transcript,
            "features": {
                "word_count": word_count,
                "filler_words": filler_words,
                "speaking_pace": "Normal" if word_count < 150 else "Fast",
            }
        }
