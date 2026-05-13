# user_activity.py
# Central activity store — single source of truth for ALL modules.
# Every module reads from here instead of having its own random data.
# Updated in real-time from the trainer stream.

import time, threading
from collections import deque

_lock = threading.Lock()

# ── Live session data (updated every frame by trainer) ────────────────────────
_session = {
    "exercise":      "bicep_curl",
    "reps":          0,
    "sets":          1,
    "calories":      0.0,
    "good_form":     True,
    "angle":         None,
    "phase":         "up",
    "target_reps":   12,
    "target_sets":   3,
    "session_start": time.time(),
    "last_updated":  time.time(),
}

# ── Frame-level history (rolling 2000 frames) ─────────────────────────────────
_frame_history = deque(maxlen=2000)   # {angle, phase, good_form, ts}

# ── Completed workout log (persists across resets, max 500 entries) ──────────
_workout_log = deque(maxlen=500)      # {exercise, reps, sets, calories, duration, ts, avg_form}

# ── Daily activity accumulator ────────────────────────────────────────────────
_daily = {
    "workouts_today": 0,
    "total_reps_today": 0,
    "total_calories_today": 0.0,
    "total_minutes_today": 0,
    "form_samples": [],          # list of bool — True=good, False=bad
    "date": time.strftime("%Y-%m-%d"),
}

# ── Fitbit data (optional — populated if user connects Fitbit) ────────────────
_fitbit = {
    "connected":     False,
    "heart_rate":    None,
    "steps":         None,
    "calories_out":  None,
    "active_minutes":None,
    "sleep_score":   None,
    "last_sync":     None,
}


def update_from_trainer(stats: dict):
    """Called every frame from the trainer stream."""
    global _session
    with _lock:
        _session.update({
            "exercise":     stats.get("exercise",     _session["exercise"]),
            "reps":         stats.get("reps",         _session["reps"]),
            "sets":         stats.get("sets",         _session["sets"]),
            "calories":     stats.get("calories",     _session["calories"]),
            "good_form":    stats.get("good_form",    _session["good_form"]),
            "angle":        stats.get("angle",        _session["angle"]),
            "phase":        stats.get("phase",        _session["phase"]),
            "target_reps":  stats.get("target_reps",  _session["target_reps"]),
            "target_sets":  stats.get("target_sets",  _session["target_sets"]),
            "last_updated": time.time(),
        })
        _frame_history.append({
            "angle":     stats.get("angle"),
            "phase":     stats.get("phase", "up"),
            "good_form": stats.get("good_form", True),
            "ts":        time.time(),
        })
        # Track form samples for today
        if stats.get("angle") is not None:
            _daily["form_samples"].append(stats.get("good_form", True))
            if len(_daily["form_samples"]) > 500:
                _daily["form_samples"] = _daily["form_samples"][-500:]


def log_completed_workout():
    """Call this when user resets or changes exercise."""
    with _lock:
        s = dict(_session)
        duration = int(time.time() - s["session_start"])
        if s["reps"] > 0 and duration > 10:
            form_pct = (sum(1 for f in _daily["form_samples"] if f) / max(len(_daily["form_samples"]), 1)) * 100
            _workout_log.append({
                "exercise":  s["exercise"],
                "reps":      s["reps"],
                "sets":      s["sets"],
                "calories":  round(s["calories"], 1),
                "duration":  duration,
                "ts":        time.time(),
                "avg_form":  round(form_pct, 1),
            })
            _daily["workouts_today"]      += 1
            _daily["total_reps_today"]    += s["reps"]
            _daily["total_calories_today"] = round(_daily["total_calories_today"] + s["calories"], 1)
            _daily["total_minutes_today"]  += max(1, duration // 60)
        # Reset session timer
        _session["session_start"] = time.time()


def reset_session():
    """Call this on /reset endpoint."""
    log_completed_workout()
    with _lock:
        _session["reps"]     = 0
        _session["sets"]     = 1
        _session["calories"] = 0.0
        _session["phase"]    = "up"
        _session["session_start"] = time.time()


def get_session() -> dict:
    with _lock:
        return dict(_session)


def get_frame_history() -> list:
    with _lock:
        return list(_frame_history)


def get_workout_log() -> list:
    with _lock:
        return list(_workout_log)


def get_daily() -> dict:
    with _lock:
        return dict(_daily)


def update_fitbit(data: dict):
    """Called from Fitbit OAuth callback."""
    with _lock:
        _fitbit.update(data)
        _fitbit["connected"]  = True
        _fitbit["last_sync"]  = time.time()


def get_fitbit() -> dict:
    with _lock:
        return dict(_fitbit)


# ── Editable exercise targets (user-defined reps/sets per exercise) ───────────
_targets: dict = {}   # { "bicep_curl": {"reps": 12, "sets": 3}, ... }


def set_target(exercise: str, reps: int, sets: int):
    with _lock:
        _targets[exercise] = {"reps": max(1, reps), "sets": max(1, sets)}
        # Also update live session if this exercise is active
        if _session.get("exercise") == exercise:
            _session["target_reps"] = max(1, reps)
            _session["target_sets"] = max(1, sets)


def get_target(exercise: str) -> dict:
    from modules.gym_trainer.exercise_config import EXERCISES
    with _lock:
        if exercise in _targets:
            return dict(_targets[exercise])
        # Default from exercise_config
        ex = EXERCISES.get(exercise, {})
        return {"reps": ex.get("target_reps", 12), "sets": ex.get("target_sets", 3)}


def get_all_targets() -> dict:
    from modules.gym_trainer.exercise_config import EXERCISES
    result = {}
    for ex_name, ex_data in EXERCISES.items():
        with _lock:
            if ex_name in _targets:
                result[ex_name] = dict(_targets[ex_name])
            else:
                result[ex_name] = {
                    "reps": ex_data.get("target_reps", 12),
                    "sets": ex_data.get("target_sets", 3),
                    "display_name": ex_data.get("display_name", ex_name),
                }
    return result


def get_full_workout_history() -> list:
    """Returns full workout log formatted for the history view."""
    with _lock:
        log = list(_workout_log)
    result = []
    for entry in reversed(log):   # newest first
        result.append({
            "exercise":    entry.get("exercise", "").replace("_", " ").title(),
            "reps":        entry.get("reps", 0),
            "sets":        entry.get("sets", 1),
            "calories":    round(entry.get("calories", 0), 1),
            "duration_s":  entry.get("duration", 0),
            "avg_form":    round(entry.get("avg_form", 0), 1),
            "ts":          entry.get("ts", 0),
            "date":        time.strftime("%b %d, %Y", time.localtime(entry.get("ts", 0))),
            "time":        time.strftime("%I:%M %p",  time.localtime(entry.get("ts", 0))),
        })
    return result
