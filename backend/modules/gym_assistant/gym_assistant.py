# gym_assistant.py
# Only real data. No estimates, no fake equipment.
# If nothing is happening, say so clearly.

import time, sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from user_activity import get_session, get_fitbit, get_daily

try:
    from groq import Groq
    _client = Groq(api_key=os.getenv("GROQ_API_KEY", ""))
    GROQ_OK = bool(os.getenv("GROQ_API_KEY"))
except Exception:
    GROQ_OK = False

GROQ_MODEL = "llama-3.3-70b-versatile"


def _ai_tip(session: dict, fitbit: dict) -> str:
    """Only called when reps > 0. Returns empty string otherwise."""
    reps = session.get("reps", 0)
    if reps == 0:
        return ""

    if not GROQ_OK:
        good = session.get("good_form", True)
        if not good: return "Focus on form before adding more reps."
        if reps < 5:  return "Great start — focus on full range of motion."
        return "Strong session — maintain controlled breathing."

    try:
        ex   = session.get("exercise", "").replace("_", " ")
        good = session.get("good_form", True)
        cal  = session.get("calories", 0)
        sets = session.get("sets", 1)
        hr   = fitbit.get("heart_rate") if fitbit.get("connected") else None

        ctx = (f"Exercise: {ex}, {reps} reps, {sets} sets, "
               f"form {'correct' if good else 'needs correction'}, "
               f"{cal:.0f} kcal burned.")
        if hr:
            ctx += f" Heart rate from Fitbit: {hr} bpm."

        resp = _client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content":
                 "You are a real-time gym coach. Give ONE specific tip in max 12 words "
                 "based on the user's current workout. Be direct, no filler words."},
                {"role": "user", "content": ctx},
            ],
            max_tokens=35, temperature=0.5,
        )
        return resp.choices[0].message.content.strip().strip('"').strip("'")
    except Exception:
        return "Keep pushing — consistency beats perfection!"


def get_status() -> dict:
    session = get_session()
    fitbit  = get_fitbit()
    daily   = get_daily()

    reps    = session.get("reps", 0)
    sets    = session.get("sets", 1)
    elapsed = int(time.time() - session.get("session_start", time.time()))
    ex_name = session.get("exercise", "").replace("_", " ").title()
    cal     = session.get("calories", 0.0)
    good    = session.get("good_form", True)

    session_active = reps > 0 or elapsed > 30

    # ── Intensity — only from Fitbit HR, never estimated ──────────────────────
    fitbit_connected = fitbit.get("connected", False)
    intensity        = None

    if fitbit_connected and fitbit.get("heart_rate"):
        hr = fitbit["heart_rate"]
        if hr > 160:        intensity = "Peak"
        elif hr > 140:      intensity = "High"
        elif hr > 110:      intensity = "Moderate"
        else:               intensity = "Low"

    return {
        # Session
        "session_active":   session_active,
        "current_exercise": ex_name or None,
        "current_reps":     reps,
        "current_sets":     sets,
        "session_minutes":  elapsed // 60,
        "session_seconds":  elapsed % 60,
        "calories_burned":  round(cal, 1),
        "good_form":        good,

        # Intensity — only when Fitbit HR available
        "intensity_level":  intensity,

        # Fitbit
        "fitbit_connected":  fitbit_connected,
        "fitbit_steps":      fitbit.get("steps")           if fitbit_connected else None,
        "fitbit_active_min": fitbit.get("active_minutes")  if fitbit_connected else None,
        "fitbit_sleep":      fitbit.get("sleep_score")     if fitbit_connected else None,
        "fitbit_heart_rate": fitbit.get("heart_rate")      if fitbit_connected else None,
        "fitbit_last_sync":  fitbit.get("last_sync")       if fitbit_connected else None,

        # Daily
        "daily_workouts":   daily.get("workouts_today", 0),
        "daily_reps":       daily.get("total_reps_today", 0),
        "daily_calories":   round(daily.get("total_calories_today", 0.0), 1),
        "daily_minutes":    daily.get("total_minutes_today", 0),

        # AI tip — empty when no session
        "ai_tip": _ai_tip(session, fitbit),
    }
