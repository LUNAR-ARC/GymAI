# performance.py — real data only, clear empty states
import time, sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from user_activity import get_session, get_frame_history, get_workout_log, get_fitbit, get_daily


def _motion_efficiency(frames: list) -> int | None:
    angles = [f["angle"] for f in frames[-100:] if f.get("angle") is not None]
    if len(angles) < 10:
        return None   # not enough data
    return min(100, int((max(angles) - min(angles)) * 0.85))


def _form_score(frames: list) -> int | None:
    if len(frames) < 5:
        return None
    recent = frames[-100:]
    good   = sum(1 for f in recent if f.get("good_form", True))
    return max(0, min(100, int((good / len(recent)) * 100)))


def _weekly_scores(log: list, today_score) -> list:
    import datetime
    today  = datetime.date.today()
    monday = today - datetime.timedelta(days=today.weekday())
    week   = [(monday + datetime.timedelta(days=i)).strftime("%Y-%m-%d") for i in range(7)]
    day_scores = {}
    for e in log:
        day   = time.strftime("%Y-%m-%d", time.localtime(e["ts"]))
        score = min(100, int(e.get("avg_form", 0)))
        if score > 0:
            day_scores[day] = max(day_scores.get(day, 0), score)
    result = []
    for day in week:
        if day == today.strftime("%Y-%m-%d"):
            result.append(today_score if today_score is not None else 0)
        else:
            result.append(day_scores.get(day, 0))
    return result


def get_score() -> dict:
    session = get_session()
    frames  = get_frame_history()
    log     = get_workout_log()
    fitbit  = get_fitbit()
    daily   = get_daily()

    reps     = session.get("reps", 0)
    sets     = session.get("sets", 1)
    calories = session.get("calories", 0.0)
    exercise = session.get("exercise", "")
    target   = session.get("target_reps", 12)
    elapsed  = int(time.time() - session.get("session_start", time.time()))

    session_active = reps > 0 or len(frames) > 20

    form_score  = _form_score(frames)
    motion_eff  = _motion_efficiency(frames)

    # Only compute score if there's real data
    if not session_active or form_score is None:
        total = None
        grade = None
    else:
        rep_score = min(100, int((reps / max(target, 1)) * 100))
        total     = int(form_score * 0.50 + rep_score * 0.30 + (motion_eff or 0) * 0.20)
        if fitbit.get("connected") and 120 <= (fitbit.get("heart_rate") or 0) <= 160:
            total = min(100, total + 5)
        grade = "A" if total >= 90 else "B" if total >= 75 else "C" if total >= 60 else "D"

    weekly = _weekly_scores(log, total)
    has_history = any(s > 0 for s in weekly)

    return {
        "session_active":    session_active,
        "performance_score": total,
        "form_score":        form_score,
        "motion_efficiency": motion_eff,
        "rep_score":         min(100, int((reps / max(target, 1)) * 100)) if reps > 0 else None,
        "grade":             grade,
        "total_reps":        reps,
        "total_sets":        sets,
        "calories_burned":   round(calories, 1),
        "session_seconds":   elapsed,
        "exercise":          exercise,
        "weekly_scores":     weekly,
        "has_history":       has_history,
        "fitbit_connected":  fitbit.get("connected", False),
        "fitbit_heart_rate": fitbit.get("heart_rate") if fitbit.get("connected") else None,
        "daily_reps":        daily.get("total_reps_today", 0),
        "daily_calories":    round(daily.get("total_calories_today", 0.0), 1),
        "workout_count":     len(log),
    }
