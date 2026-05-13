import axios from "axios";

export const BASE       = "http://localhost:8000";
export const STREAM_URL = `${BASE}/api/trainer/stream`;

const api = axios.create({ baseURL: BASE });

// ── Health ────────────────────────────────────────────────────────────────────
export const checkHealth     = () => api.get("/api/health").then(r => r.data);

// ── Trainer ───────────────────────────────────────────────────────────────────
export const getStats        = () => api.get("/api/trainer/stats").then(r => r.data);
export const getCameraStatus = () => api.get("/api/trainer/camera-status").then(r => r.data);
export const getExercises    = () => api.get("/api/trainer/exercises").then(r => r.data);
export const setExercise     = (exercise) => api.post("/api/trainer/set-exercise", { exercise }).then(r => r.data);
export const resetSession    = () => api.post("/api/trainer/reset").then(r => r.data);

// ── Chat modules ──────────────────────────────────────────────────────────────
export const dieticianChat   = (messages) => api.post("/api/dietician/chat", { messages }).then(r => r.data);
export const buddyChat       = (messages) => api.post("/api/buddy/chat", { messages }).then(r => r.data);

// ── Activity modules ──────────────────────────────────────────────────────────
export const getHabits       = () => api.get("/api/habits/prediction").then(r => r.data);
export const getGymStatus    = () => api.get("/api/gym-assistant/status").then(r => r.data);
export const getPerformance  = () => api.get("/api/performance/score").then(r => r.data);

// ── Recommender ───────────────────────────────────────────────────────────────
export const getNearbyGyms   = (lat, lng, radius = 3000) =>
  api.post("/api/recommender/nearby-gyms", { lat, lng, radius }).then(r => r.data);
export const getWorkoutPlans = (goals, level) =>
  api.post("/api/recommender/plans", { goals, level }).then(r => r.data);

// ── History & Targets ─────────────────────────────────────────────────────────
export const getHistory      = () => api.get("/api/history").then(r => r.data);
export const getTargets      = () => api.get("/api/targets").then(r => r.data);
export const updateTarget    = (exercise, reps, sets) =>
  api.post("/api/targets", { exercise, reps, sets }).then(r => r.data);

// ── Fitbit ────────────────────────────────────────────────────────────────────
export const getFitbitStatus = () => api.get("/api/fitbit/status").then(r => r.data);
export const updateFitbit    = (data) => api.post("/api/fitbit/update", data).then(r => r.data);
