# buddy.py — Groq LLM powered, model updated
import os, sys
_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(os.path.dirname(_DIR)))

try:
    from groq import Groq
    _client = Groq(api_key=os.getenv("GROQ_API_KEY", ""))
    GROQ_OK = bool(os.getenv("GROQ_API_KEY"))
except Exception:
    GROQ_OK = False

GROQ_MODEL = "llama-3.3-70b-versatile"

SYSTEM = """You are an energetic, empathetic AI Gym Buddy for a fitness app.
You track emotional states through conversation, motivate users, celebrate wins, and help them push through tough days.
Use sentiment analysis internally — detect if user is demotivated and respond with a stronger push.
Keep responses under 150 words. Be genuine, not robotic. Use light humour when appropriate."""

def chat(messages: list, activity_context: dict = None) -> str:
    if not GROQ_OK:
        return "Groq API key not set. Add GROQ_API_KEY to your .env file."
    try:
        system = SYSTEM
        if activity_context:
            streak = activity_context.get("streak", 0)
            reps   = activity_context.get("total_reps_today", 0)
            cal    = activity_context.get("total_calories_today", 0)
            if streak or reps:
                system += f"\n\nContext: User has a {streak}-day streak, {reps} reps today, {cal} kcal burned today. Reference this naturally."

        resp = _client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[{"role":"system","content":system}] + messages,
            max_tokens=300, temperature=0.8,
        )
        return resp.choices[0].message.content.strip()
    except Exception as e:
        return f"Error: {str(e)[:120]}"
