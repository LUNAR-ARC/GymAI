import sys, os
API_DIR     = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(API_DIR)
sys.path.insert(0, BACKEND_DIR)
from flask import Blueprint, request, jsonify
from modules.buddy.buddy import chat
from user_activity import get_daily

buddy_bp = Blueprint("buddy", __name__)

@buddy_bp.route("/api/buddy/chat", methods=["POST"])
def buddy_chat():
    data     = request.get_json(silent=True) or {}
    messages = data.get("messages", [])
    if not messages:
        return jsonify({"error": "messages required"}), 400
    # Pass today's activity so buddy can be specific
    activity_ctx = get_daily()
    reply = chat(messages, activity_context=activity_ctx)
    return jsonify({"reply": reply})
