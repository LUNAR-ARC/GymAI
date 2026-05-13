# feedback_engine.py
import os, sys, time

_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if _THIS_DIR not in sys.path:
    sys.path.insert(0, _THIS_DIR)
from exercise_config import EXERCISES
from utils import calculate_angle

try:
    from groq import Groq
    GROQ_AVAILABLE = True
except ImportError:
    GROQ_AVAILABLE = False

GROQ_MODEL = "llama-3.3-70b-versatile"


class FeedbackEngine:
    def __init__(self, exercise_name: str, use_llm: bool = True,
                 llm_cooldown_seconds: float = 8.0):
        if exercise_name not in EXERCISES:
            raise ValueError(f"Unknown exercise: '{exercise_name}'")
        self.exercise         = EXERCISES[exercise_name]
        self.cooldown         = llm_cooldown_seconds
        self._last_llm_call   = 0.0
        self._cached_feedback = ""
        self._cached_good     = True

        self.use_llm = use_llm and GROQ_AVAILABLE
        if self.use_llm:
            key = os.getenv("GROQ_API_KEY", "")
            if not key:
                print("[feedback_engine] No GROQ_API_KEY — rule-based feedback only")
                self.use_llm = False
            else:
                self.client = Groq(api_key=key)

    def check_form(self, landmarks_dict: dict) -> dict:
        if not landmarks_dict:
            return {"text": "Step into frame", "good_form": True}

        violations = self._run_rules(landmarks_dict)

        if not violations:
            self._cached_feedback = "Good form - keep it up!"
            self._cached_good     = True
            return {"text": self._cached_feedback, "good_form": True}

        primary = violations[0]["message"]
        now     = time.time()

        if self.use_llm and (now - self._last_llm_call) >= self.cooldown:
            tip = self._call_groq(primary, self.exercise["display_name"])
            if tip:
                self._cached_feedback = tip
                self._last_llm_call   = now

        text = self._cached_feedback if self._cached_feedback else primary
        self._cached_good = False
        return {"text": text, "good_form": False}

    def _run_rules(self, landmarks_dict: dict) -> list:
        violations = []
        for rule in self.exercise.get("form_rules", []):
            j = rule["joint"]
            a = landmarks_dict.get(j[0], (0.0, 0.0))
            b = landmarks_dict.get(j[1], (0.0, 0.0))
            c = landmarks_dict.get(j[2], (0.0, 0.0))
            if any(coord == (0.0, 0.0) for coord in [a, b, c]):
                continue
            angle = calculate_angle(a, b, c)
            if not (rule["min"] <= angle <= rule["max"]):
                violations.append({"message": rule["message"], "angle": angle})
        return violations

    def _call_groq(self, rule_message: str, exercise_name: str) -> str:
        try:
            prompt = (
                f"You are a personal fitness trainer coaching someone doing {exercise_name}. "
                f"The form issue is: '{rule_message}'. "
                f"Give one short encouraging coaching correction in under 12 words. "
                f"Be direct and positive. No intro, just the tip."
            )
            resp = self.client.chat.completions.create(
                model=GROQ_MODEL,
                messages=[{"role": "user", "content": prompt}],
                max_tokens=60,
                temperature=0.4,
            )
            return resp.choices[0].message.content.strip().strip('"').strip("'")
        except Exception as e:
            print(f"[feedback_engine] Groq error: {e}")
            return ""
