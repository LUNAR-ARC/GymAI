# routes_trainer.py
import sys, os, threading, time
import cv2
from flask import Blueprint, Response, request, jsonify

API_DIR     = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(API_DIR)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from modules.gym_trainer.pose_detector   import PoseDetector
from modules.gym_trainer.rep_counter     import RepCounter
from modules.gym_trainer.feedback_engine import FeedbackEngine
from modules.gym_trainer.exercise_config import EXERCISES
import user_activity as UA   # central activity store

trainer_bp        = Blueprint("trainer", __name__)
_lock             = threading.Lock()
_current_exercise = "bicep_curl"
_last_stats: dict = {}
_camera_open      = False
_detector         = None
_rep_counter      = None
_feedback_engine  = None


def _get_components():
    global _detector, _rep_counter, _feedback_engine, _current_exercise
    if _detector is None:
        print("[init] Loading MediaPipe...")
        _detector = PoseDetector()
        print("[init] MediaPipe ready")
    if _rep_counter is None:
        _rep_counter = RepCounter(_current_exercise)
    if _feedback_engine is None:
        _feedback_engine = FeedbackEngine(_current_exercise, use_llm=True)
    return _detector, _rep_counter, _feedback_engine


def _try_open(idx, backend_flag=None):
    try:
        cap = cv2.VideoCapture(idx, backend_flag) if backend_flag is not None \
              else cv2.VideoCapture(idx)
        if not cap.isOpened():
            cap.release(); return None
        cap.set(cv2.CAP_PROP_FRAME_WIDTH,  1280)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
        cap.set(cv2.CAP_PROP_FPS, 30)
        time.sleep(3)
        for _ in range(140):
            ret, frame = cap.read()
            if ret and frame is not None and frame.size > 0 and frame.mean() > 1.0:
                return cap
            time.sleep(0.05)
        cap.release(); return None
    except Exception as e:
        print(f"[camera] idx={idx} error: {e}")
        try: cap.release()
        except: pass
        return None


def _open_camera():
    global _camera_open
    strategies = [
        ("DSHOW-0", 0, cv2.CAP_DSHOW), ("DSHOW-1", 1, cv2.CAP_DSHOW),
        ("DEFAULT-0", 0, None),         ("DEFAULT-1", 1, None),
    ]
    for label, idx, flag in strategies:
        print(f"[camera] Trying {label}...")
        cap = _try_open(idx, flag)
        if cap:
            print(f"[camera] SUCCESS: {label}")
            _camera_open = True
            return cap
    _camera_open = False
    return None


def _error_frame(line1, line2=""):
    import numpy as np
    f = np.zeros((480, 854, 3), dtype="uint8")
    cv2.putText(f, line1, (60,210), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (60,60,255), 2)
    if line2:
        cv2.putText(f, line2, (60,260), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (140,140,140), 1)
    return f


def _generate_frames():
    global _camera_open, _last_stats

    detector, rep_counter, feedback_engine = _get_components()
    cap = _open_camera()

    if cap is None:
        err = _error_frame("Camera blocked or not found",
                           "Win+I > Privacy > Camera > enable desktop apps")
        _, buf = cv2.imencode(".jpg", err)
        yield b"--frame\r\nContent-Type: image/jpeg\r\n\r\n" + buf.tobytes() + b"\r\n"
        return

    fail_count = 0

    while True:
        try:
            ret, frame = cap.read()
            if not ret or frame is None or frame.size == 0:
                fail_count += 1
                if fail_count > 120: break
                time.sleep(0.02); continue
            if frame.mean() < 1.0:
                time.sleep(0.02); continue

            fail_count = 0
            frame = cv2.flip(frame, 1)

            with _lock:
                ex_name   = _current_exercise
                fb_text   = _last_stats.get("feedback_text", "")
                good_form = _last_stats.get("good_form", True)
                reps      = _rep_counter.reps if _rep_counter else 0
                sets      = _rep_counter.sets if _rep_counter else 1

            annotated, landmarks, angle = detector.process_frame(
                frame, ex_name, reps, sets, fb_text, good_form)

            with _lock:
                rep_state = _rep_counter.update(angle) if _rep_counter else {}

            feedback = {"text": "Good form - keep it up!", "good_form": True}
            if landmarks:
                feedback = feedback_engine.check_form(landmarks)

            new_stats = {
                **rep_state,
                "feedback_text": feedback["text"],
                "good_form":     feedback["good_form"],
                "exercise":      ex_name,
                "angle":         round(angle, 1) if angle else None,
            }

            with _lock:
                _last_stats = new_stats

            # ── Feed central activity store (powers all other modules) ────────
            UA.update_from_trainer(new_stats)

            ok, buf = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 80])
            if not ok: continue

            yield (b"--frame\r\nContent-Type: image/jpeg\r\n\r\n"
                   + buf.tobytes() + b"\r\n")

        except GeneratorExit: break
        except Exception as e:
            print(f"[stream] error: {e}"); time.sleep(0.05)

    cap.release()
    _camera_open = False


@trainer_bp.route("/api/trainer/stream")
def stream():
    resp = Response(_generate_frames(),
                    mimetype="multipart/x-mixed-replace; boundary=frame")
    resp.headers["Cache-Control"]               = "no-cache, no-store, must-revalidate"
    resp.headers["Access-Control-Allow-Origin"] = "*"
    return resp


@trainer_bp.route("/api/trainer/camera-status")
def camera_status():
    return jsonify({"open": _camera_open})


@trainer_bp.route("/api/trainer/set-exercise", methods=["POST"])
def set_exercise():
    global _current_exercise, _rep_counter, _feedback_engine
    data = request.get_json(silent=True) or {}
    name = data.get("exercise", "bicep_curl")
    if name not in EXERCISES:
        return jsonify({"error": f"Unknown: {name}", "valid": list(EXERCISES.keys())}), 400
    # Log completed workout before switching
    UA.log_completed_workout()
    with _lock:
        _current_exercise = name
        _rep_counter      = RepCounter(name)
        _feedback_engine  = FeedbackEngine(name, use_llm=True)
        _last_stats.clear()
    return jsonify({"status": "ok", "exercise": name})


@trainer_bp.route("/api/trainer/stats")
def stats():
    with _lock:
        data = dict(_last_stats)
    return jsonify(data)


@trainer_bp.route("/api/trainer/reset", methods=["POST"])
def reset():
    global _rep_counter
    UA.reset_session()           # logs workout + clears session
    with _lock:
        if _rep_counter: _rep_counter.reset()
        _last_stats.clear()
    return jsonify({"status": "reset", "reps": 0, "sets": 1})


@trainer_bp.route("/api/trainer/exercises")
def list_exercises():
    return jsonify({k: v["display_name"] for k, v in EXERCISES.items()})
