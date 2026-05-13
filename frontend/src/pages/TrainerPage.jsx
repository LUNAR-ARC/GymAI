import { useState, useEffect, useRef } from "react";
import { useTheme } from "../ThemeContext";
import {
  getStats, resetSession, checkHealth,
  getExercises, setExercise,
} from "../api/trainerApi";
import WebcamFeed from "../components/WebcamFeed";
import { Card, StatBox, SectionLabel, Toast } from "../components/ui";

export default function TrainerPage() {
  const { theme } = useTheme();
  const [online,   setOnline]   = useState(false);
  const [stats,    setStats]    = useState({});
  const [exercises,setExercises]= useState({});
  const [exercise, setExerciseState] = useState("bicep_curl");
  const [resetting,setResetting]= useState(false);
  const [toast,    setToast]    = useState("");
  const [xpFlash,  setXpFlash]  = useState(false);
  const prevReps = useRef(0);
  const pollRef  = useRef(null);
  const healthRef = useRef(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(""), 2500);
  };

  // Health check with retry
  useEffect(() => {
    const check = () =>
      checkHealth()
        .then(() => setOnline(true))
        .catch(() => setOnline(false));
    check();
    healthRef.current = setInterval(check, 3000);
    return () => clearInterval(healthRef.current);
  }, []);

  // Load exercise list
  useEffect(() => {
    if (!online) return;
    getExercises().then(setExercises).catch(() => {});
  }, [online]);

  // Poll stats every 500ms
  useEffect(() => {
    clearInterval(pollRef.current);
    if (!online) return;
    pollRef.current = setInterval(() => {
      if (resetting) return;
      getStats().then(s => {
        if ((s.reps || 0) > prevReps.current) {
          setXpFlash(true);
          setTimeout(() => setXpFlash(false), 500);
        }
        prevReps.current = s.reps || 0;
        setStats(s);
      }).catch(() => {});
    }, 500);
    return () => clearInterval(pollRef.current);
  }, [online, resetting]);

  const handleExercise = async (name) => {
    try {
      await setExercise(name);
      await resetSession();
      setExerciseState(name);
      setStats({});
      prevReps.current = 0;
    } catch { showToast("Failed to switch exercise", "error"); }
  };

  const handleReset = async () => {
    setResetting(true);
    setStats({ reps:0, sets:1, calories:0, phase:"up",
               target_reps: stats.target_reps ?? 12,
               target_sets: stats.target_sets ?? 3 });
    prevReps.current = 0;
    try {
      await resetSession();
      showToast("Session reset");
    } catch { showToast("Reset failed", "error"); }
    setTimeout(() => setResetting(false), 600);
  };

  const repPct = stats.target_reps
    ? Math.min(100, Math.round(((stats.reps || 0) / stats.target_reps) * 100))
    : 0;

  return (
    <div className="p-4 grid grid-cols-1 xl:grid-cols-[1fr_260px] gap-4 h-full max-w-7xl mx-auto">
      {toast.msg && <Toast msg={toast.msg} type={toast.type} />}

      {/* ── Left: video + feedback ─────────────────────────────────────── */}
      <div className="flex flex-col gap-3 min-w-0">

        {/* Toolbar */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Exercise select */}
          {online && Object.keys(exercises).length > 0 && (
            <div className="flex items-center gap-2">
              <SectionLabel>Exercise</SectionLabel>
              <select value={exercise} onChange={e => handleExercise(e.target.value)}
                className="text-xs rounded-xl px-3 py-2 focus:outline-none mono"
                style={{ background:"#0c0c18", border:`1px solid ${theme.accentBorder}`,
                         color:theme.accent, cursor:"pointer" }}>
                {Object.entries(exercises).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          )}

          {/* XP flash */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg mono text-[10px] transition-all duration-200"
               style={{
                 background: xpFlash ? theme.accentDim : "#0c0c18",
                 border: `1px solid ${xpFlash ? theme.accentBorder : "#0f0f1e"}`,
                 color: xpFlash ? theme.accent : "#33334a",
               }}>
            +5 XP / rep
          </div>

          {/* Reset */}
          <button onClick={handleReset} disabled={resetting}
            className="ml-auto text-xs px-3 py-1.5 rounded-xl mono transition-all disabled:opacity-40"
            style={{ background:"#0c0c18", border:"1px solid #0f0f1e", color:"#666680" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = theme.accentBorder; e.currentTarget.style.color = theme.accent; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "#0f0f1e"; e.currentTarget.style.color = "#666680"; }}>
            reset session
          </button>
        </div>

        {/* Stream */}
        <WebcamFeed backendOnline={online} />

        {/* Feedback bar */}
        {online && stats.feedback_text && (
          <div className="fade-up flex items-center gap-3 px-4 py-3 rounded-xl"
               style={stats.good_form !== false
                 ? { background:theme.accentDim, border:`1px solid ${theme.accentBorder}` }
                 : { background:"#ff334410", border:"1px solid #ff334430" }}>
            <div className="w-2 h-2 rounded-full flex-shrink-0"
                 style={{
                   background: stats.good_form !== false ? theme.accent : "#ff3344",
                   boxShadow:  stats.good_form !== false ? theme.glow    : "0 0 8px #ff3344",
                 }} />
            <p className="text-sm flex-1" style={{ color: stats.good_form !== false ? theme.accentText : "#ff6666" }}>
              {stats.feedback_text}
            </p>
          </div>
        )}
      </div>

      {/* ── Right: stats panel ─────────────────────────────────────────── */}
      <div className="flex flex-col gap-3">

        {/* Rep counter hero */}
        <Card>
          <SectionLabel>Reps</SectionLabel>
          <p className="text-7xl font-black mono leading-none transition-all duration-200"
             style={{ color: theme.accent, textShadow: xpFlash ? theme.glow : "none" }}>
            {stats.reps ?? 0}
          </p>
          <p className="text-xs mono mt-1" style={{ color:"#33334a" }}>of {stats.target_reps ?? 12}</p>

          {/* Progress bar */}
          <div className="mt-3 h-1 rounded-full overflow-hidden" style={{ background:"#0f0f1e" }}>
            <div className="h-full rounded-full transition-all duration-300"
                 style={{ width:`${repPct}%`, background:theme.accent, boxShadow:`0 0 6px ${theme.accent}` }} />
          </div>

          {/* Sets dots */}
          <div className="flex gap-1.5 mt-3">
            {Array.from({ length: stats.target_sets ?? 3 }).map((_, i) => (
              <div key={i} className="w-2 h-2 rounded-full transition-all"
                   style={i < (stats.sets ?? 1)
                     ? { background:theme.accent, boxShadow:theme.glow }
                     : { background:"#0f0f1e", border:"1px solid #1c1c30" }} />
            ))}
          </div>
          <p className="text-[10px] mono mt-1" style={{ color:"#33334a" }}>
            set {stats.sets ?? 1} / {stats.target_sets ?? 3}
          </p>
        </Card>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-2">
          <StatBox label="Calories" value={stats.calories ?? 0} unit="kcal" color="#ff8c33" />
          <StatBox label="Phase"    value={stats.phase ? stats.phase.charAt(0).toUpperCase()+stats.phase.slice(1) : "—"} color={theme.accent} mono />
          <StatBox label="Angle"    value={stats.angle ?? null} unit="°" color="#ffe600" />
        </div>

        {/* Exercise card */}
        <Card>
          <SectionLabel>Active Exercise</SectionLabel>
          <p className="text-sm font-bold capitalize mt-1" style={{ color:"#ccccdd" }}>
            {(stats.exercise ?? exercise).replace(/_/g, " ")}
          </p>
          {stats.session_complete && (
            <div className="mt-2 text-xs mono px-3 py-1.5 rounded-lg text-center"
                 style={{ background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, color:theme.accent }}>
              session complete 🎉
            </div>
          )}
        </Card>

        {/* Tips */}
        <Card>
          <SectionLabel>Tips</SectionLabel>
          <ul className="space-y-1.5 text-[11px] mono" style={{ color:"#444460" }}>
            {["Stand so full body is in frame",
              "Reps count automatically",
              "Green = good form",
              "Red = correction needed",
              "Each rep earns +5 XP"].map(t => (
              <li key={t} className="flex items-start gap-1.5">
                <span style={{ color:theme.accent }}>›</span> {t}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
