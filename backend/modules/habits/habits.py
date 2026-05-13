# habits.py — fully driven by real user activity data
import time, sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from user_activity import get_daily, get_workout_log, get_fitbit

try:
    from groq import Groq
    _client = Groq(api_key=os.getenv("GROQ_API_KEY", ""))
    GROQ_OK = bool(os.getenv("GROQ_API_KEY"))
except Exception:
    GROQ_OK = False

GROQ_MODEL = "llama-3.3-70b-versatile"

_FALLBACK_NUDGES = [
    "Keep it up! Consistency is the key to results.",
    "You're building a great habit. Don't break the chain!",
    "Every rep counts. Show up today.",
    "Rest days are earned, not given. Push through!",
    "Track your meals today — nutrition is 70% of results.",
]

def _groq_nudge(daily: dict, log: list, fitbit: dict) -> str:
    if not GROQ_OK:
        import random; return random.choice(_FALLBACK_NUDGES)
    try:
        workouts  = daily.get("workouts_today", 0)
        calories  = daily.get("total_calories_today", 0)
        reps      = daily.get("total_reps_today", 0)
        streak    = _calc_streak(log)
        hr        = fitbit.get("heart_rate") if fitbit.get("connected") else None
        sleep     = fitbit.get("sleep_score") if fitbit.get("connected") else None

        ctx = f"Today: {workouts} workouts, {reps} reps, {calories} kcal. Streak: {streak} days."
        if hr:   ctx += f" Current heart rate: {hr} bpm."
        if sleep: ctx += f" Sleep score: {sleep}/100."

        resp = _client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role":"system","content":"You are a behavioral fitness coach. Give ONE short motivational nudge (max 20 words) based on the user's activity data. Be specific to their data, not generic."},
                {"role":"user","content":ctx}
            ],
            max_tokens=50, temperature=0.7,
        )
        return resp.choices[0].message.content.strip().strip('"')
    except Exception:
        import random; return random.choice(_FALLBACK_NUDGES)


def _calc_streak(log: list) -> int:
    if not log: return 0
    today = time.strftime("%Y-%m-%d")
    days  = set()
    for entry in log:
        days.add(time.strftime("%Y-%m-%d", time.localtime(entry["ts"])))
    streak = 0
    import datetime
    check = datetime.date.today()
    while check.strftime("%Y-%m-%d") in days:
        streak += 1
        check  -= datetime.timedelta(days=1)
    return streak


def _calc_skip_probability(daily: dict, log: list, fitbit: dict) -> int:
    """Higher = more likely to skip. Based on real activity."""
    base = 50
    # Fewer workouts today = higher skip risk
    if daily.get("workouts_today", 0) == 0: base += 20
    # Long streak = lower skip risk
    streak = _calc_streak(log)
    base -= min(30, streak * 3)
    # High calories today = lower skip risk (already active)
    if daily.get("total_calories_today", 0) > 200: base -= 15
    # Fitbit: high heart rate = fatigue, higher skip risk
    if fitbit.get("connected") and fitbit.get("heart_rate", 0) > 120: base += 10
    # Fitbit: poor sleep = higher skip risk
    if fitbit.get("connected") and fitbit.get("sleep_score", 100) < 60: base += 15
    return max(5, min(95, base))


def _weekly_activity(log: list) -> list:
    """Return [Mon..Sun] boolean activity list for current week."""
    import datetime
    today   = datetime.date.today()
    monday  = today - datetime.timedelta(days=today.weekday())
    week    = [(monday + datetime.timedelta(days=i)).strftime("%Y-%m-%d") for i in range(7)]
    active  = {time.strftime("%Y-%m-%d", time.localtime(e["ts"])) for e in log}
    return [1 if d in active else 0 for d in week]


def get_prediction() -> dict:
    daily  = get_daily()
    log    = get_workout_log()
    fitbit = get_fitbit()

    streak       = _calc_streak(log)
    best_streak  = max(streak, len(set(
        time.strftime("%Y-%m-%d", time.localtime(e["ts"])) for e in log
    )))
    weekly       = _weekly_activity(log)
    skip_prob    = _calc_skip_probability(daily, log, fitbit)
    form_samples = daily.get("form_samples", [])
    consistency  = int((sum(form_samples)/max(len(form_samples),1))*100) if form_samples else 75

    # Best recommended workout time: based on when workouts were logged
    if log:
        hours = [int(time.strftime("%H", time.localtime(e["ts"]))) for e in log[-20:]]
        avg_h = int(sum(hours) / len(hours))
        rec_time = f"{avg_h:02d}:00"
    else:
        rec_time = "06:00 AM"

    nudge = _groq_nudge(daily, log, fitbit)

    return {
        "skip_probability":     skip_prob,
        "current_streak":       streak,
        "best_streak":          best_streak,
        "weekly_activity":      weekly,
        "consistency_score":    consistency,
        "nudge":                nudge,
        "recommended_time":     rec_time,
        "workouts_this_week":   sum(weekly),
        "total_reps_today":     daily.get("total_reps_today", 0),
        "calories_this_week":   round(daily.get("total_calories_today", 0), 1),
        "fitbit_connected":     fitbit.get("connected", False),
        "fitbit_heart_rate":    fitbit.get("heart_rate"),
        "fitbit_steps":         fitbit.get("steps"),
        "fitbit_sleep":         fitbit.get("sleep_score"),
    }
