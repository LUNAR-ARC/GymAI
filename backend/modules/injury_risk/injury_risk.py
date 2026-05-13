import os
import json
from groq import Groq

client = Groq(api_key=os.environ.get("GROQ_API_KEY"))


def _compute_signals(activity) -> dict:
    """
    Derive numeric risk signals purely from user_activity data.
    All keys that may be absent are accessed with .get() so nothing crashes
    on an empty / mid-session store.
    """
    session   = activity.get("session", {})
    fitbit    = activity.get("fitbit", {})
    workout_log = activity.get("workout_log", [])          # list of completed sets
    frame_hist  = activity.get("frame_history", [])         # list of per-frame dicts

    # --- 1. Form degradation over the current session ---
    # frame_history entries have {"good_form": bool, "angle": float, ...}
    form_flags = [f.get("good_form", True) for f in frame_hist]
    if len(form_flags) >= 20:
        first_half  = form_flags[: len(form_flags) // 2]
        second_half = form_flags[len(form_flags) // 2 :]
        first_pct   = sum(first_half)  / len(first_half)
        second_pct  = sum(second_half) / len(second_half)
        form_drop   = max(0.0, first_pct - second_pct)     # 0-1, higher = worse
    else:
        form_drop = 0.0

    # --- 2. Range-of-motion (ROM) compression ---
    # Compare current session angle range vs historic average across workout_log
    angles = [f.get("angle", 0) for f in frame_hist if f.get("angle") is not None]
    current_rom = (max(angles) - min(angles)) if len(angles) >= 10 else None

    historic_roms = [
        entry.get("angle_range") for entry in workout_log
        if entry.get("angle_range") is not None
    ]
    if current_rom is not None and historic_roms:
        avg_historic_rom = sum(historic_roms) / len(historic_roms)
        rom_compression  = max(0.0, (avg_historic_rom - current_rom) / max(avg_historic_rom, 1))
    else:
        rom_compression = 0.0

    # --- 3. Rep-pace degradation (are reps slowing down?) ---
    # workout_log entries may have "duration_seconds" and "reps"
    if len(workout_log) >= 3:
        recent = workout_log[-3:]
        paces  = []
        for entry in recent:
            reps = entry.get("reps", 0)
            dur  = entry.get("duration_seconds", 0)
            if reps and dur:
                paces.append(dur / reps)   # seconds per rep
        if len(paces) >= 2:
            pace_degradation = max(0.0, (paces[-1] - paces[0]) / max(paces[0], 1))
        else:
            pace_degradation = 0.0
    else:
        pace_degradation = 0.0

    # --- 4. Physiological fatigue proxies from Fitbit ---
    hr          = fitbit.get("heart_rate", 0)
    sleep_score = fitbit.get("sleep_score", 100)   # 0-100
    active_min  = fitbit.get("active_minutes", 0)

    hr_elevated    = hr > 160
    poor_sleep     = sleep_score < 60
    overactive_day = active_min > 90

    # --- 5. Volume load in current session ---
    total_reps = session.get("total_reps", 0)
    total_sets = len([e for e in workout_log if e])   # rough set count
    high_volume = total_reps > 80 or total_sets > 10

    return {
        "form_drop_pct":      round(form_drop * 100, 1),
        "rom_compression_pct": round(rom_compression * 100, 1),
        "pace_degradation_pct": round(pace_degradation * 100, 1),
        "heart_rate":         hr,
        "sleep_score":        sleep_score,
        "active_minutes":     active_min,
        "hr_elevated":        hr_elevated,
        "poor_sleep":         poor_sleep,
        "overactive_day":     overactive_day,
        "high_volume":        high_volume,
        "total_reps_session": total_reps,
        "current_exercise":   session.get("exercise", "unknown"),
    }


def _build_prompt(signals: dict) -> str:
    return f"""You are an AI sports-medicine assistant embedded in a gym training app.
Analyse the training signals below and return a JSON injury risk assessment.

SIGNALS:
- Exercise: {signals["current_exercise"]}
- Form degradation this session: {signals["form_drop_pct"]}% drop from first half to second half
- ROM compression vs history: {signals["rom_compression_pct"]}% reduction
- Rep-pace degradation across recent sets: {signals["pace_degradation_pct"]}% slowdown
- Heart rate: {signals["heart_rate"]} bpm  (elevated: {signals["hr_elevated"]})
- Sleep score last night: {signals["sleep_score"]}/100  (poor: {signals["poor_sleep"]})
- Active minutes today: {signals["active_minutes"]}  (overactive day: {signals["overactive_day"]})
- High session volume: {signals["high_volume"]}  ({signals["total_reps_session"]} reps this session)

Respond ONLY with a JSON object, no markdown, no extra text:
{{
  "risk_level": "<LOW | MODERATE | HIGH>",
  "risk_score": <integer 0-100>,
  "primary_signal": "<one short phrase: the single biggest concern>",
  "injury_risks": ["<specific injury risk 1>", "<specific injury risk 2>"],
  "recommendations": ["<actionable recommendation 1>", "<actionable recommendation 2>", "<actionable recommendation 3>"],
  "should_stop": <true | false>,
  "coach_message": "<1-2 sentence plain-English message to show the user>"
}}"""


def assess_injury_risk(activity: dict) -> dict:
    """
    Main entry point called by the Flask route.
    Returns a dict ready to be jsonified.
    """
    signals = _compute_signals(activity)

    # If we have almost no data yet, return a safe default instead of wasting an API call
    has_data = (
        len(activity.get("frame_history", [])) >= 10
        or len(activity.get("workout_log", [])) >= 1
    )
    if not has_data:
        return {
            "risk_level": "LOW",
            "risk_score": 0,
            "primary_signal": "No session data yet",
            "injury_risks": [],
            "recommendations": ["Start a workout in the Trainer tab to receive injury risk analysis."],
            "should_stop": False,
            "coach_message": "Begin your session and I'll monitor your injury risk in real time.",
            "signals": signals,
        }

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": _build_prompt(signals)}],
            max_tokens=600,
            temperature=0.3,
        )
        raw = response.choices[0].message.content.strip()

        # Strip any accidental markdown fences
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()

        result = json.loads(raw)
        result["signals"] = signals
        return result

    except Exception as e:
        return {
            "risk_level": "UNKNOWN",
            "risk_score": 0,
            "primary_signal": "Analysis unavailable",
            "injury_risks": [],
            "recommendations": ["Could not connect to AI. Check your GROQ_API_KEY."],
            "should_stop": False,
            "coach_message": f"Error: {str(e)}",
            "signals": signals,
        }
