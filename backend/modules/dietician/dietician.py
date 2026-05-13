# dietician.py — Groq LLM powered, model updated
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

SYSTEM = """You are an expert AI Dietician and Calorie Coach for a fitness app.
You give concise, practical, science-backed advice on diet plans, macros, nutrition timing, and grocery lists.
Always tailor advice to the user's workout history if provided.
Keep responses under 200 words. Use bullet points for clarity. Be warm but professional."""

def chat(messages: list, session_context: dict = None) -> str:
    if not GROQ_OK:
        return "Groq API key not set. Add GROQ_API_KEY to your .env file."
    try:
        system = SYSTEM
        if session_context:
            ex  = session_context.get("exercise","").replace("_"," ")
            cal = session_context.get("calories", 0)
            rep = session_context.get("reps", 0)
            if ex or cal:
                system += f"\n\nUser's latest session: {ex}, {rep} reps, {cal} kcal burned. Factor this into your advice."

        resp = _client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[{"role":"system","content":system}] + messages,
            max_tokens=400, temperature=0.6,
        )
        return resp.choices[0].message.content.strip()
    except Exception as e:
        return f"Error: {str(e)[:120]}"
