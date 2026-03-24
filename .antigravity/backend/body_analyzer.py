import math
import numpy as np
import tensorflow as tf
from collections import deque

# Load gesture model lazily
_gesture_model = None

def load_model():
    global _gesture_model
    if _gesture_model is None:
        try:
            interpreter = tf.lite.Interpreter(model_path="weights/gesture_model.tflite")
            interpreter.allocate_tensors()
            _gesture_model = interpreter
        except Exception as e:
            print(f"Warning: gesture_model.tflite not found or failed to load. {e}")

class BodyAnalyzer:
    def __init__(self):
        self.buffer = deque(maxlen=30)
        
    def _get_gaze_score(self, face_landmarks):
        if not face_landmarks or len(face_landmarks) < 468:
            return 0
        nose_tip = face_landmarks[1]
        left_eye = face_landmarks[33]
        right_eye = face_landmarks[263]
        
        eye_center_x = (left_eye['x'] + right_eye['x']) / 2
        deviation = abs(nose_tip['x'] - eye_center_x)
        score = max(0, 100 - (deviation * 1000))
        return min(100, int(score))

    def _get_gesture_label(self, hand_landmarks):
        if not hand_landmarks or len(hand_landmarks) < 21:
            return "idle"
            
        load_model()
        if not _gesture_model:
            return "idle"
            
        try:
            flat_landmarks = []
            for lm in hand_landmarks:
                flat_landmarks.extend([lm.get('x', 0), lm.get('y', 0), lm.get('z', 0)])
            
            input_data = np.array([flat_landmarks], dtype=np.float32)
            
            interpreter = _gesture_model
            input_details = interpreter.get_input_details()
            output_details = interpreter.get_output_details()
            
            interpreter.set_tensor(input_details[0]['index'], input_data)
            interpreter.invoke()
            output_data = interpreter.get_tensor(output_details[0]['index'])
            
            labels = ["confident", "nervous", "idle"]
            predicted_idx = np.argmax(output_data[0])
            return labels[predicted_idx]
        except Exception:
            return "idle"

    def process_async(self, landmarks: dict) -> dict:
        face_landmarks = landmarks.get('face', [])
        hand_landmarks = landmarks.get('hands', [])
        
        eye_contact_score = self._get_gaze_score(face_landmarks)
        gesture_label = self._get_gesture_label(hand_landmarks)
        
        gesture_score = 100 if gesture_label == "confident" else (50 if gesture_label == "idle" else 30)
        
        instant_score = int((eye_contact_score * 0.6) + (gesture_score * 0.4))
        self.buffer.append(instant_score)
        
        return {
            "eye_contact_score": eye_contact_score,
            "gesture_label": gesture_label,
            "vision_score": self.get_score()
        }

    def get_score(self):
        if not self.buffer:
            return 0
        return int(sum(self.buffer) / len(self.buffer))
