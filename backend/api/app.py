import os, sys
API_DIR     = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(API_DIR)
GYMAI_DIR   = os.path.dirname(BACKEND_DIR)
for p in [BACKEND_DIR, API_DIR]:
    if p not in sys.path:
        sys.path.insert(0, p)

from dotenv import load_dotenv
load_dotenv(os.path.join(GYMAI_DIR, ".env"))

from flask import Flask, jsonify
from flask_cors import CORS
from routes_trainer   import trainer_bp
from routes_dietician import dietician_bp
from routes_buddy     import buddy_bp
from routes_misc      import misc_bp

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

app.register_blueprint(trainer_bp)
app.register_blueprint(dietician_bp)
app.register_blueprint(buddy_bp)
app.register_blueprint(misc_bp)

@app.route("/")
def root():
    return jsonify({"message":"GymAI Backend is Running!","status":"ok","version":"2.1"})

@app.route("/api/health")
def health():
    return jsonify({
        "status":  "ok",
        "service": "GymAI",
        "version": "2.1",
        "modules": ["trainer","dietician","buddy","habits","gym-assistant","performance","recommender","fitbit"],
        "model":   "llama-3.3-70b-versatile",
    })

if __name__ == "__main__":
    port  = int(os.getenv("FLASK_PORT", 8000))
    debug = os.getenv("FLASK_DEBUG","false").lower() == "true"
    print("\n" + "="*55)
    print("  GymAI Backend v2.1 — 7 AI Modules + Fitbit")
    print("="*55)
    print(f"  Health   -> http://localhost:{port}/api/health")
    print(f"  Fitbit   -> http://localhost:{port}/api/fitbit/status")
    print(f"  Guide    -> http://localhost:{port}/api/fitbit/connect-guide")
    print("="*55 + "\n")
    app.run(host="0.0.0.0", port=port, debug=debug, threaded=True)
