def fuse(llm_eval: dict, vision_score: float, text_weight: float = 0.7, vision_weight: float = 0.3) -> dict:
    text_score = llm_eval.get("score", 70)
    multimodal_score = (text_score * text_weight) + (vision_score * vision_weight)
    
    llm_feedback = llm_eval.get("feedback", "")
    if vision_score >= 85:
        vision_note = "Great eye contact and steady body language."
    elif vision_score >= 60:
        vision_note = "Decent presence, but try to maintain better eye contact."
    else:
        vision_note = "Work on maintaining steady eye contact and confident posture."

    combined_feedback = f"{vision_note} {llm_feedback}".strip()

    return {
        "multimodal_score": round(multimodal_score),
        "feedback": combined_feedback,
        "strengths": llm_eval.get("strengths", []),
        "improvements": llm_eval.get("improvements", [])
    }
