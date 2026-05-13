import sys, os
API_DIR     = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(API_DIR)
sys.path.insert(0, BACKEND_DIR)
from flask import Blueprint, request, jsonify
from modules.dietician.dietician import chat
from user_activity import get_session

dietician_bp = Blueprint("dietician", __name__)

@dietician_bp.route("/api/dietician/chat", methods=["POST"])
def dietician_chat():
    data     = request.get_json(silent=True) or {}
    messages = data.get("messages", [])
    if not messages:
        return jsonify({"error": "messages required"}), 400
    # Pass live session context so dietician knows what exercise was just done
    session_ctx = get_session()
    reply = chat(messages, session_context=session_ctx)
    return jsonify({"reply": reply})
