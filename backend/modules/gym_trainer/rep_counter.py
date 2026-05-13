# rep_counter.py
import sys, os
_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if _THIS_DIR not in sys.path:
    sys.path.insert(0, _THIS_DIR)
from exercise_config import EXERCISES


class RepCounter:
    def __init__(self, exercise_name: str):
        if exercise_name not in EXERCISES:
            raise ValueError(f"Unknown exercise: '{exercise_name}'")
        ex = EXERCISES[exercise_name]
        self.exercise_name    = exercise_name
        self.up_angle         = ex["up_angle"]
        self.down_angle       = ex["down_angle"]
        self.target_reps      = ex["target_reps"]
        self.target_sets      = ex["target_sets"]
        self.calories_per_rep = ex["calories_per_rep"]
        self.buffer           = 5
        self.phase            = "up"
        self.reps             = 0
        self.sets             = 1
        self.calories         = 0.0
        self._history         = []
        self._history_size    = 5

    def update(self, angle: float) -> dict:
        if angle is None:
            return self._state(False)

        self._history.append(angle)
        if len(self._history) > self._history_size:
            self._history.pop(0)
        smoothed = sum(self._history) / len(self._history)

        rep_done = False

        if self.phase == "up":
            if smoothed < (self.down_angle + self.buffer):
                self.phase = "down"

        elif self.phase == "down":
            if smoothed > (self.up_angle - self.buffer):
                self.phase = "up"
                self.reps += 1
                self.calories += self.calories_per_rep
                rep_done = True

                # Advance set when target reps hit — keep counting beyond final set too
                if self.reps >= self.target_reps:
                    if self.sets < self.target_sets:
                        self.sets += 1
                        self.reps = 0
                    # If on final set, reps keep going past target (don't freeze)

        return self._state(rep_done)

    def _state(self, rep_done: bool) -> dict:
        complete = (self.sets >= self.target_sets
                    and self.reps >= self.target_reps)
        return {
            "reps":               self.reps,
            "sets":               self.sets,
            "phase":              self.phase,
            "calories":           round(self.calories, 1),
            "target_reps":        self.target_reps,
            "target_sets":        self.target_sets,
            "rep_just_completed": rep_done,
            "session_complete":   complete,
        }

    def reset(self):
        self.phase    = "up"
        self.reps     = 0
        self.sets     = 1
        self.calories = 0.0
        self._history = []
