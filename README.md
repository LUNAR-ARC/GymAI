# 💪 GymAI

> AI-powered fitness platform with 7 integrated modules — real-time rep counting, posture analysis, workout planning, and more. Built under hackathon time pressure.

![Python](https://img.shields.io/badge/Python-3.10+-blue?style=flat-square&logo=python)
![OpenCV](https://img.shields.io/badge/OpenCV-Computer%20Vision-green?style=flat-square)
![Groq](https://img.shields.io/badge/Groq-AI%20Engine-purple?style=flat-square)
![Flask](https://img.shields.io/badge/Flask-Backend-black?style=flat-square&logo=flask)
![Windows](https://img.shields.io/badge/Platform-Windows-0078D6?style=flat-square&logo=windows)

---

## 📌 Overview

GymAI is a full-stack AI fitness platform that combines computer vision and large language models to deliver an intelligent workout companion. Users get real-time exercise feedback through their webcam, AI-generated workout and meal plans, form correction, progress tracking, and an AI chat interface — all in a single dark-themed web dashboard.

Built as a hackathon project, GymAI integrates **7 distinct modules** within a unified Flask backend.

---

## 🧩 The 7 Modules

| # | Module | Description |
|---|---|---|
| 1 | **Rep Counter** | Real-time rep counting via OpenCV + pose landmark tracking |
| 2 | **Posture Analyzer** | Detects and scores exercise form using joint angle analysis |
| 3 | **Workout Planner** | AI-generated personalized workout plans via Groq API |
| 4 | **Meal Planner** | Nutrition-aware meal plans generated with Groq API |
| 5 | **Progress Tracker** | Logs workouts and visualizes progress over time |
| 6 | **AI Fitness Chat** | LLM-powered Q&A for fitness advice using Groq API |
| 7 | **Exercise Library** | Curated exercise database with visual guides |

---

## 🧠 Architecture

```
Webcam Feed (OpenCV)
        │
        ▼
  Pose Estimation
  (MediaPipe Pose / OpenCV)
        │
        ├──────────────────────────────────────────┐
        ▼                                          ▼
  Rep Counter Module                    Posture Analyzer Module
  (Landmark angle thresholds)          (Joint deviation scoring)
        │                                          │
        └──────────────────┬───────────────────────┘
                           ▼
                    Flask Backend
                    /api/* endpoints
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        Groq API      Progress DB   Exercise DB
    (LLaMA-3 70B)    (SQLite)      (JSON / SQLite)
    Workout Plans
    Meal Plans
    AI Chat
              │
              ▼
        Dark-Themed
        Web Dashboard
```

---

## 🗂️ Project Structure

```
GymAI/
├── backend/
│   ├── app.py                     # Flask entry point + route registration
│   ├── modules/
│   │   ├── rep_counter.py         # Rep counting logic
│   │   ├── posture_analyzer.py    # Form analysis with joint angles
│   │   ├── workout_planner.py     # Groq-powered workout generation
│   │   ├── meal_planner.py        # Groq-powered meal generation
│   │   ├── progress_tracker.py    # Workout logging & retrieval
│   │   ├── ai_chat.py             # LLM fitness chatbot
│   │   └── exercise_library.py    # Exercise DB interface
│   ├── groq_client.py             # Shared Groq API wrapper
│   ├── database.py                # SQLite operations
│   └── utils/
│       ├── pose_utils.py          # Landmark math helpers
│       └── frame_utils.py         # Frame capture utilities
├── frontend/
│   ├── templates/
│   │   ├── index.html             # Main dashboard
│   │   ├── workout.html
│   │   ├── meal.html
│   │   ├── chat.html
│   │   └── progress.html
│   └── static/
│       ├── style.css              # Dark theme styling
│       └── app.js
├── data/
│   ├── exercises.json             # Exercise library data
│   └── progress.db                # SQLite progress database
├── requirements.txt
└── README.md
```

---

## ⚙️ Setup & Installation

### Prerequisites

- Python 3.10+
- Webcam (for vision modules)
- Groq API key ([Get one here](https://console.groq.com/))
- Windows 10/11

### 1. Clone the Repository

```bash
git clone https://github.com/LUNAR-ARC/GymAI.git
cd GymAI
```

### 2. Create Virtual Environment

```bash
python -m venv venv
venv\Scripts\activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

**Key dependencies:**

```
flask
opencv-python
mediapipe
groq
numpy
Pillow
flask-socketio
```

### 4. Configure Environment

Create a `.env` file in the root:

```env
GROQ_API_KEY=your_groq_api_key_here
CAMERA_INDEX=0
DEBUG=True
```

---

## 🚀 Running GymAI

```bash
python backend/app.py
```

Navigate to:

```
http://localhost:5000
```

---

## 📐 Module Details

### Module 1 — Rep Counter

Uses MediaPipe Pose to track joint landmarks. Rep count increments when the angle at a target joint (e.g., elbow for curls, knee for squats) crosses a defined threshold in both directions.

```python
# Simplified rep counting logic
angle = calculate_angle(shoulder, elbow, wrist)
if angle > UP_THRESHOLD and stage == "down":
    stage = "up"
    rep_count += 1
```

### Module 2 — Posture Analyzer

Computes deviation from ideal joint angles for a given exercise. Returns a form score (0–100) and text feedback.

- Squat: checks knee alignment, back angle
- Deadlift: checks spine neutrality, hip hinge
- Push-up: checks elbow flare, body line

### Module 3 — Workout Planner

Sends user profile (goal, fitness level, available days) to Groq API and returns a structured weekly workout plan in JSON.

### Module 4 — Meal Planner

Takes caloric target, dietary preferences, and fitness goal as input. Returns a 7-day meal plan with macros via Groq API.

### Module 5 — Progress Tracker

Stores session data (exercise, sets, reps, date) to SQLite. Provides endpoints for retrieving weekly summaries and charting trends.

### Module 6 — AI Fitness Chat

Stateless LLM chat interface backed by Groq's LLaMA-3 70B. Maintains conversation context in session storage.

### Module 7 — Exercise Library

Pre-loaded JSON database of 100+ exercises with name, muscle group, instructions, and difficulty. Searchable via the dashboard.

---

## 📡 API Reference

### `POST /api/analyze-pose`

Send a webcam frame for rep counting and posture analysis.

**Request:**
```json
{
  "frame": "<base64_encoded_image>",
  "exercise": "squat"
}
```

**Response:**
```json
{
  "rep_count": 5,
  "posture_score": 87,
  "feedback": "Keep your knees aligned with your toes.",
  "landmarks": [...]
}
```

### `POST /api/generate-workout`

```json
{
  "goal": "muscle_gain",
  "level": "intermediate",
  "days_per_week": 4
}
```

### `POST /api/chat`

```json
{
  "message": "How do I fix lower back pain from deadlifts?",
  "history": []
}
```

---

## 🧩 Tech Stack

| Layer | Technology |
|---|---|
| Pose Estimation | MediaPipe Pose + OpenCV |
| AI/LLM Engine | Groq API (LLaMA-3 70B) |
| Backend | Flask + Flask-SocketIO |
| Frontend | HTML/CSS/JS (Dark Theme) |
| Database | SQLite |
| Platform | Windows |

---

## ⚠️ Notes

- Vision modules require camera access — ensure no other app is locking the webcam.
- Groq API free tier has rate limits; high-frequency chat usage may hit limits.
- Rep counter accuracy depends on lighting and camera angle — position the webcam to see your full body.

---

## 📄 License

MIT License. See `LICENSE` for details.
