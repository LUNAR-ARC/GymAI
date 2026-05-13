# pose_detector.py
import cv2
import mediapipe as mp
import numpy as np
import sys, os, time

_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if _THIS_DIR not in sys.path:
    sys.path.insert(0, _THIS_DIR)

from utils import get_landmark_coords, calculate_angle, scale_coords, landmarks_to_dict
from exercise_config import EXERCISES, SKELETON_CONNECTIONS, LANDMARKS

mp_pose    = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils

COLOR_SKELETON   = (0, 255, 180)
COLOR_JOINT      = (255, 255, 255)
COLOR_ANGLE_TEXT = (0, 255, 255)
COLOR_GOOD_FORM  = (0, 255, 80)
COLOR_BAD_FORM   = (0, 80, 255)
COLOR_BAR_BG     = (40, 40, 40)
COLOR_BAR_FILL   = (0, 220, 100)


class PoseDetector:
    def __init__(self):
        # model_complexity=0  -> fastest, works well for real-time
        # min_detection_confidence=0.4 -> detects even in low light / partial frame
        # min_tracking_confidence=0.4  -> keeps tracking even with fast movement
        self.pose = mp_pose.Pose(
            model_complexity=0,
            min_detection_confidence=0.4,
            min_tracking_confidence=0.4,
            enable_segmentation=False,
            smooth_landmarks=True,
        )
        self._no_pose_frames = 0  # track consecutive frames with no detection

    def process_frame(self, frame, exercise_name="bicep_curl",
                      rep_count=0, set_count=1,
                      feedback_text="", good_form=True):

        h, w = frame.shape[:2]

        # MediaPipe needs RGB
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        rgb.flags.writeable = False
        results = self.pose.process(rgb)
        rgb.flags.writeable = True

        annotated = frame.copy()

        if results.pose_landmarks is None:
            self._no_pose_frames += 1
            # Only show "no pose" message after 10 consecutive frames
            # avoids flicker when detection briefly drops
            if self._no_pose_frames > 10:
                msg = "Stand in frame - full body visible"  # ASCII only - no dashes
                cv2.putText(annotated, msg,
                            (w // 2 - 220, h // 2),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.8,
                            (100, 100, 255), 2, cv2.LINE_AA)
            return annotated, None, None

        self._no_pose_frames = 0  # reset when pose found
        lm_list  = results.pose_landmarks.landmark
        exercise = EXERCISES.get(exercise_name, EXERCISES["bicep_curl"])

        self._draw_skeleton(annotated, lm_list, w, h)

        # Calculate primary joint angle
        joint_names = exercise["joints_to_track"]
        a = get_landmark_coords(lm_list, joint_names[0])
        b = get_landmark_coords(lm_list, joint_names[1])
        c = get_landmark_coords(lm_list, joint_names[2])

        current_angle = None
        if all(coord != (0.0, 0.0) for coord in [a, b, c]):
            current_angle = calculate_angle(a, b, c)
            joint_px = scale_coords(b[0], b[1], w, h)

            # Angle label next to joint
            cv2.putText(annotated, f"{int(current_angle)} deg",
                        (joint_px[0] + 12, joint_px[1] - 12),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.65,
                        COLOR_ANGLE_TEXT, 2, cv2.LINE_AA)

            self._draw_progress_bar(annotated, current_angle,
                                    exercise["down_angle"],
                                    exercise["up_angle"], w, h)

        self._draw_ui_overlay(annotated, exercise,
                               rep_count, set_count,
                               feedback_text, good_form, w, h)

        return annotated, landmarks_to_dict(lm_list), current_angle

    def _draw_skeleton(self, frame, lm_list, w, h):
        for (na, nb) in SKELETON_CONNECTIONS:
            ia = LANDMARKS.get(na)
            ib = LANDMARKS.get(nb)
            if ia is None or ib is None:
                continue
            la, lb = lm_list[ia], lm_list[ib]
            if la.visibility < 0.4 or lb.visibility < 0.4:
                continue
            cv2.line(frame,
                     scale_coords(la.x, la.y, w, h),
                     scale_coords(lb.x, lb.y, w, h),
                     COLOR_SKELETON, 2, cv2.LINE_AA)

        for name, idx in LANDMARKS.items():
            lm = lm_list[idx]
            if lm.visibility < 0.4:
                continue
            pt = scale_coords(lm.x, lm.y, w, h)
            cv2.circle(frame, pt, 6, COLOR_JOINT, -1)
            cv2.circle(frame, pt, 6, COLOR_SKELETON, 1)

    def _draw_progress_bar(self, frame, angle, down_angle, up_angle, w, h):
        bx   = 15
        bt   = int(h * 0.12)
        bb   = int(h * 0.88)
        bw   = 18
        bh   = bb - bt
        rng  = abs(up_angle - down_angle)
        progress = float(np.clip((angle - down_angle) / rng, 0.0, 1.0)) if rng else 0.0
        fill = int(bh * progress)

        cv2.rectangle(frame, (bx, bt), (bx + bw, bb), COLOR_BAR_BG, -1)
        if fill > 0:
            cv2.rectangle(frame, (bx, bb - fill), (bx + bw, bb), COLOR_BAR_FILL, -1)
        cv2.rectangle(frame, (bx, bt), (bx + bw, bb), COLOR_SKELETON, 1)

        # % label above bar
        pct = int(progress * 100)
        cv2.putText(frame, f"{pct}%",
                    (bx - 2, bt - 8),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.4,
                    COLOR_SKELETON, 1, cv2.LINE_AA)

    def _draw_ui_overlay(self, frame, exercise, rep_count, set_count,
                          feedback_text, good_form, w, h):
        # Top banner
        overlay = frame.copy()
        cv2.rectangle(overlay, (0, 0), (w, 72), (15, 15, 15), -1)
        cv2.addWeighted(overlay, 0.65, frame, 0.35, 0, frame)

        # Exercise name
        cv2.putText(frame, exercise["display_name"].upper(),
                    (50, 28),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.75,
                    (220, 220, 220), 2, cv2.LINE_AA)

        # Reps
        cv2.putText(frame,
                    f"REPS: {rep_count}/{exercise['target_reps']}",
                    (50, 58),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.65,
                    COLOR_GOOD_FORM, 2, cv2.LINE_AA)

        # Sets
        cv2.putText(frame,
                    f"SET {set_count}/{exercise['target_sets']}",
                    (w - 170, 58),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.65,
                    (180, 180, 180), 2, cv2.LINE_AA)

        # Bottom feedback banner
        if feedback_text:
            # Sanitize to ASCII to avoid ??? rendering
            safe_text = feedback_text.encode("ascii", "replace").decode("ascii")
            fc = COLOR_GOOD_FORM if good_form else COLOR_BAD_FORM
            ov2 = frame.copy()
            cv2.rectangle(ov2, (0, h - 52), (w, h), (15, 15, 15), -1)
            cv2.addWeighted(ov2, 0.68, frame, 0.32, 0, frame)
            cv2.putText(frame, safe_text,
                        (14, h - 18),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.65,
                        fc, 2, cv2.LINE_AA)

    def release(self):
        self.pose.close()


# Standalone test — run: python pose_detector.py
if __name__ == "__main__":
    cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
    detector = PoseDetector()
    print("[test] Webcam open - press Q to quit")
    prev = time.time()
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        frame = cv2.flip(frame, 1)
        annotated, lm, angle = detector.process_frame(
            frame, "bicep_curl", rep_count=0,
            feedback_text="Testing pose detection", good_form=True)
        now  = time.time()
        fps  = 1 / (now - prev + 1e-6)
        prev = now
        cv2.putText(annotated, f"FPS:{int(fps)}",
                    (annotated.shape[1] - 90, 25),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.55, (180, 180, 180), 1)
        cv2.imshow("Pose Detector Test", annotated)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
    cap.release()
    detector.release()
    cv2.destroyAllWindows()
