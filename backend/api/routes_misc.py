# routes_misc.py
import sys, os
API_DIR     = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(API_DIR)
sys.path.insert(0, BACKEND_DIR)

from flask import Blueprint, request, jsonify
from modules.gym_assistant.gym_assistant import get_status
from modules.performance.performance     import get_score
from modules.recommender.recommender     import find_nearby_gyms, get_workout_plans
from modules.habits.habits               import get_prediction
from user_activity import (update_fitbit, get_fitbit,
                            set_target, get_all_targets,
                            get_full_workout_history)

misc_bp = Blueprint("misc", __name__)


@misc_bp.route("/api/gym-assistant/status")
def gym_assistant():
    return jsonify(get_status())


@misc_bp.route("/api/performance/score")
def performance():
    return jsonify(get_score())


@misc_bp.route("/api/habits/prediction")
def habits():
    return jsonify(get_prediction())


# ── Recommender ───────────────────────────────────────────────────────────────

@misc_bp.route("/api/recommender/nearby-gyms", methods=["POST"])
def nearby_gyms():
    data = request.get_json(silent=True) or {}
    lat  = data.get("lat")
    lng  = data.get("lng")
    radius = data.get("radius", 3000)
    if lat is None or lng is None:
        return jsonify({"error": "lat and lng required"}), 400
    return jsonify(find_nearby_gyms(float(lat), float(lng), int(radius)))


@misc_bp.route("/api/recommender/plans", methods=["POST"])
def workout_plans():
    data  = request.get_json(silent=True) or {}
    goals = data.get("goals", "general fitness")
    level = data.get("level", "Intermediate")
    return jsonify({"plans": get_workout_plans(goals, level)})


# ── Workout history ───────────────────────────────────────────────────────────

@misc_bp.route("/api/history")
def history():
    return jsonify({"history": get_full_workout_history()})


# ── Editable targets ──────────────────────────────────────────────────────────

@misc_bp.route("/api/targets")
def get_targets():
    return jsonify(get_all_targets())


@misc_bp.route("/api/targets", methods=["POST"])
def update_target():
    data     = request.get_json(silent=True) or {}
    exercise = data.get("exercise")
    reps     = data.get("reps")
    sets     = data.get("sets")
    if not exercise or reps is None or sets is None:
        return jsonify({"error": "exercise, reps, sets required"}), 400
    set_target(exercise, int(reps), int(sets))
    return jsonify({"status": "ok", "exercise": exercise, "reps": int(reps), "sets": int(sets)})


# ── Fitbit ────────────────────────────────────────────────────────────────────

@misc_bp.route("/api/fitbit/status")
def fitbit_status():
    return jsonify(get_fitbit())


@misc_bp.route("/api/fitbit/update", methods=["POST"])
def fitbit_update():
    data    = request.get_json(silent=True) or {}
    allowed = ["heart_rate", "steps", "calories_out", "active_minutes", "sleep_score"]
    payload = {k: int(data[k]) for k in allowed if k in data}
    if not payload:
        return jsonify({"error": "No valid fields"}), 400
    update_fitbit(payload)
    return jsonify({"status": "ok", "updated": payload})


@misc_bp.route("/api/fitbit/guide")
def fitbit_guide():
    return jsonify({
        "message": "Push Fitbit data via POST /api/fitbit/update",
        "fields":  {"heart_rate":"bpm","steps":"count","calories_out":"kcal","active_minutes":"min","sleep_score":"0-100"},
        "example": {"heart_rate":78,"steps":8540,"active_minutes":45,"sleep_score":82},
    })
