# exercise_config.py
# All exercise definitions. Add new exercises here — no logic code changes needed.

LANDMARKS = {
    "nose": 0,
    "left_shoulder": 11, "right_shoulder": 12,
    "left_elbow": 13,    "right_elbow": 14,
    "left_wrist": 15,    "right_wrist": 16,
    "left_hip": 23,      "right_hip": 24,
    "left_knee": 25,     "right_knee": 26,
    "left_ankle": 27,    "right_ankle": 28,
}

EXERCISES = {
    "bicep_curl": {
        "display_name": "Bicep Curl",
        "joints_to_track": ["left_shoulder", "left_elbow", "left_wrist"],
        "side": "left",
        "up_angle": 160,
        "down_angle": 40,
        "form_rules": [
            {
                "joint": ["left_shoulder", "left_elbow", "left_wrist"],
                "min": 30, "max": 170,
                "message": "Keep your elbow close to your body",
            }
        ],
        "target_reps": 12, "target_sets": 3, "calories_per_rep": 0.5,
    },
    "squat": {
        "display_name": "Squat",
        "joints_to_track": ["left_hip", "left_knee", "left_ankle"],
        "side": "left",
        "up_angle": 170,
        "down_angle": 90,
        "form_rules": [
            {
                "joint": ["left_hip", "left_knee", "left_ankle"],
                "min": 80, "max": 175,
                "message": "Go lower — aim for thighs parallel to the floor",
            },
            {
                "joint": ["left_shoulder", "left_hip", "left_knee"],
                "min": 60, "max": 120,
                "message": "Keep your back straight, don't lean too far forward",
            },
        ],
        "target_reps": 15, "target_sets": 3, "calories_per_rep": 0.7,
    },
    "push_up": {
        "display_name": "Push-Up",
        "joints_to_track": ["left_shoulder", "left_elbow", "left_wrist"],
        "side": "left",
        "up_angle": 160,
        "down_angle": 70,
        "form_rules": [
            {
                "joint": ["left_shoulder", "left_elbow", "left_wrist"],
                "min": 60, "max": 170,
                "message": "Lower your chest closer to the floor",
            },
            {
                "joint": ["left_shoulder", "left_hip", "left_ankle"],
                "min": 160, "max": 180,
                "message": "Keep your body in a straight line — don't sag your hips",
            },
        ],
        "target_reps": 10, "target_sets": 3, "calories_per_rep": 0.6,
    },
    "shoulder_press": {
        "display_name": "Shoulder Press",
        "joints_to_track": ["left_elbow", "left_shoulder", "left_hip"],
        "side": "left",
        "up_angle": 160,
        "down_angle": 70,
        "form_rules": [
            {
                "joint": ["left_shoulder", "left_elbow", "left_wrist"],
                "min": 60, "max": 170,
                "message": "Press all the way up — fully extend your arms",
            }
        ],
        "target_reps": 10, "target_sets": 3, "calories_per_rep": 0.55,
    },
    "lunge": {
        "display_name": "Lunge",
        "joints_to_track": ["left_hip", "left_knee", "left_ankle"],
        "side": "left",
        "up_angle": 170,
        "down_angle": 90,
        "form_rules": [
            {
                "joint": ["left_hip", "left_knee", "left_ankle"],
                "min": 80, "max": 175,
                "message": "Bend your front knee to 90 degrees",
            },
            {
                "joint": ["left_shoulder", "left_hip", "left_knee"],
                "min": 70, "max": 110,
                "message": "Keep your torso upright, don't lean forward",
            },
        ],
        "target_reps": 12, "target_sets": 3, "calories_per_rep": 0.65,
    },
}

SKELETON_CONNECTIONS = [
    ("left_shoulder",  "right_shoulder"),
    ("left_shoulder",  "left_elbow"),
    ("left_elbow",     "left_wrist"),
    ("right_shoulder", "right_elbow"),
    ("right_elbow",    "right_wrist"),
    ("left_shoulder",  "left_hip"),
    ("right_shoulder", "right_hip"),
    ("left_hip",       "right_hip"),
    ("left_hip",       "left_knee"),
    ("left_knee",      "left_ankle"),
    ("right_hip",      "right_knee"),
    ("right_knee",     "right_ankle"),
]
