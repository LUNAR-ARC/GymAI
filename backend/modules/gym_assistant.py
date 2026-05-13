# gym_assistant.py — IoT-simulated gym equipment with real-time updates
import time, math, random

_session_start = time.time()

def get_status() -> dict:
    t   = time.time()
    rng = random.Random(int(t / 5))  # changes every 5 seconds = live feel

    elapsed    = int(t - _session_start)
    hr_base    = 75 + 40 * (1 - math.exp(-elapsed / 600))
    heart_rate = int(hr_base + rng.uniform(-8, 8))
    heart_rate = max(60, min(185, heart_rate))

    intensity = (
        "Peak"     if heart_rate > 155 else
        "High"     if heart_rate > 130 else
        "Moderate" if heart_rate > 100 else "Low"
    )

    cal_rate = max(3, int(heart_rate * 0.12 - 4))

    equipment = [
        {
            "name":       "Treadmill",
            "resistance": rng.randint(4, 9),
            "status":     rng.choice(["active","active","idle"]),
            "temp":       round(36 + rng.uniform(0, 2.5), 1),
            "rpm":        rng.randint(60, 120),
        },
        {
            "name":       "Rowing Machine",
            "resistance": rng.randint(3, 7),
            "status":     rng.choice(["active","idle","available"]),
            "temp":       round(22 + rng.uniform(0, 4), 1),
            "rpm":        rng.randint(20, 40),
        },
        {
            "name":       "Exercise Bike",
            "resistance": rng.randint(5, 14),
            "status":     rng.choice(["active","available","available"]),
            "temp":       round(30 + rng.uniform(0, 5), 1),
            "rpm":        rng.randint(50, 90),
        },
        {
            "name":       "Smith Machine",
            "resistance": rng.randint(20, 80),
            "status":     rng.choice(["available","available","idle"]),
            "temp":       round(21 + rng.uniform(0, 2), 1),
            "rpm":        0,
        },
    ]

    suggestions = [
        "Increase treadmill resistance by 2 for optimal fat burn.",
        f"Heart rate {heart_rate} bpm — perfect for endurance zone.",
        "Take 45s rest now to maximize next set performance.",
        "Reduce speed by 1 km/h to stay in fat-burn zone.",
        "You are in peak zone — push for 3 more minutes!",
        f"Calorie burn rate: {cal_rate}/min. Outstanding effort!",
        "Hydrate now — 15 mins into high-intensity zone.",
    ]
    rng2 = random.Random(int(t / 30))

    return {
        "heart_rate":       heart_rate,
        "max_hr":           220 - 22,   # assumed age 22
        "hr_zone":          intensity,
        "intensity_level":  intensity,
        "session_minutes":  elapsed // 60,
        "session_seconds":  elapsed % 60,
        "calories_burned":  int(elapsed * cal_rate / 60),
        "calories_rate":    cal_rate,
        "rest_recommended": heart_rate > 155,
        "rest_seconds":     45 if heart_rate > 155 else 0,
        "equipment":        equipment,
        "ai_suggestion":    rng2.choice(suggestions),
        "vo2_estimate":     round(15 + (heart_rate / 10), 1),
        "hydration_alert":  elapsed > 900,
    }
