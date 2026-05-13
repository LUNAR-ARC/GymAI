# recommender.py
# Nearby gyms: Google Places API (needs GOOGLE_PLACES_API_KEY in .env)
# Workout plans: Groq LLM with real activity context

import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from user_activity import get_workout_log, get_daily, get_fitbit

try:
    import requests as _req
    REQUESTS_OK = True
except ImportError:
    REQUESTS_OK = False

try:
    from groq import Groq
    _client = Groq(api_key=os.getenv("GROQ_API_KEY", ""))
    GROQ_OK = bool(os.getenv("GROQ_API_KEY"))
except Exception:
    GROQ_OK = False

GROQ_MODEL         = "llama-3.3-70b-versatile"
PLACES_KEY         = os.getenv("GOOGLE_PLACES_API_KEY", "")
PLACES_NEARBY_URL  = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
PLACES_DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json"


def find_nearby_gyms(lat: float, lng: float, radius: int = 3000) -> list:
    """
    Returns up to 5 real gyms near the given coordinates using Google Places.
    Requires GOOGLE_PLACES_API_KEY in .env.
    """
    if not PLACES_KEY:
        return {"error": "no_api_key",
                "message": "Google Places API key not set. Add GOOGLE_PLACES_API_KEY to your .env file."}
    if not REQUESTS_OK:
        return {"error": "no_requests", "message": "requests library not installed."}

    try:
        params = {
            "location":  f"{lat},{lng}",
            "radius":    radius,
            "type":      "gym",
            "key":       PLACES_KEY,
        }
        resp = _req.get(PLACES_NEARBY_URL, params=params, timeout=8)
        data = resp.json()

        if data.get("status") not in ("OK", "ZERO_RESULTS"):
            return {"error": "places_api_error", "message": data.get("status", "Unknown error")}

        gyms = []
        for place in data.get("results", [])[:5]:
            gym = {
                "place_id":    place.get("place_id"),
                "name":        place.get("name"),
                "address":     place.get("vicinity"),
                "rating":      place.get("rating"),
                "user_ratings": place.get("user_ratings_total"),
                "open_now":    place.get("opening_hours", {}).get("open_now"),
                "lat":         place["geometry"]["location"]["lat"],
                "lng":         place["geometry"]["location"]["lng"],
                "distance_m":  _haversine(lat, lng,
                                          place["geometry"]["location"]["lat"],
                                          place["geometry"]["location"]["lng"]),
            }
            gyms.append(gym)

        # Sort by distance
        gyms.sort(key=lambda g: g["distance_m"])
        return {"gyms": gyms, "count": len(gyms)}

    except Exception as e:
        return {"error": "request_failed", "message": str(e)[:100]}


def _haversine(lat1, lng1, lat2, lng2) -> int:
    """Straight-line distance in metres."""
    import math
    R = 6371000
    p  = math.pi / 180
    dl = (lng2 - lng1) * p
    la = (lat2 - lat1) * p
    a  = math.sin(la/2)**2 + math.cos(lat1*p) * math.cos(lat2*p) * math.sin(dl/2)**2
    return int(R * 2 * math.asin(math.sqrt(a)))


def get_workout_plans(goals: str, level: str = "Intermediate") -> str:
    """Returns 3 personalised workout plan recommendations using real activity history."""
    log    = get_workout_log()
    daily  = get_daily()
    fitbit = get_fitbit()

    # Build context from real data
    ctx_parts = []
    if log:
        recent    = log[-5:]
        exercises = list({e["exercise"].replace("_"," ") for e in recent})
        avg_cal   = sum(e["calories"] for e in recent) / len(recent)
        avg_reps  = sum(e["reps"]     for e in recent) / len(recent)
        ctx_parts.append(f"Recent exercises: {', '.join(exercises)}.")
        ctx_parts.append(f"Average {avg_reps:.0f} reps and {avg_cal:.0f} kcal per session.")
    else:
        ctx_parts.append("New user with no workout history yet.")

    if daily.get("workouts_today", 0) > 0:
        ctx_parts.append(f"Today: {daily['workouts_today']} workouts, "
                         f"{daily['total_reps_today']} reps, "
                         f"{daily['total_calories_today']:.0f} kcal.")

    if fitbit.get("connected"):
        if fitbit.get("steps"):        ctx_parts.append(f"Steps today: {fitbit['steps']}.")
        if fitbit.get("active_minutes"): ctx_parts.append(f"Active minutes: {fitbit['active_minutes']}.")
        if fitbit.get("sleep_score"):  ctx_parts.append(f"Sleep score: {fitbit['sleep_score']}/100.")

    history = " ".join(ctx_parts)

    if not GROQ_OK:
        return ("1. Progressive overload 3x/week — increase weight 5% every 2 weeks.\n"
                "2. Add 20-min HIIT cardio on rest days for fat burn.\n"
                "3. Mobility & stretching 2x/week to reduce injury risk.")
    try:
        prompt = (f"User goal: {goals}\nFitness level: {level}\n"
                  f"Activity data: {history}\n\n"
                  f"Suggest 3 specific personalised workout programs. "
                  f"Format: numbered list. Each max 35 words. Be concrete, not generic.")
        resp = _client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content":
                 "You are a personal fitness planner. Give 3 specific workout recommendations "
                 "based on the user's real activity data. Be practical and tailored, not generic."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=350, temperature=0.6,
        )
        return resp.choices[0].message.content.strip()
    except Exception as e:
        return f"Error generating plans: {str(e)[:100]}"
