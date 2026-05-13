# utils.py
import numpy as np
import sys, os

# Ensure this module's own directory is on the path regardless of cwd
_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if _THIS_DIR not in sys.path:
    sys.path.insert(0, _THIS_DIR)
from exercise_config import LANDMARKS


def get_landmark_coords(landmarks_list, name: str) -> tuple:
    idx = LANDMARKS.get(name)
    if idx is None:
        return (0.0, 0.0)
    lm = landmarks_list[idx]
    if lm.visibility < 0.5:
        return (0.0, 0.0)
    return (lm.x, lm.y)


def calculate_angle(a: tuple, b: tuple, c: tuple) -> float:
    a, b, c = np.array(a), np.array(b), np.array(c)
    ba, bc = a - b, c - b
    cosine = np.dot(ba, bc) / (np.linalg.norm(ba) * np.linalg.norm(bc) + 1e-6)
    cosine = np.clip(cosine, -1.0, 1.0)
    return float(round(np.degrees(np.arccos(cosine)), 2))


def landmarks_to_dict(landmarks_list) -> dict:
    return {name: get_landmark_coords(landmarks_list, name) for name in LANDMARKS}


def scale_coords(x: float, y: float, width: int, height: int) -> tuple:
    return (int(x * width), int(y * height))
