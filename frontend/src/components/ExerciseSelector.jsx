import { useEffect, useState } from "react";
import { useTheme } from "../ThemeContext";
import { getExercises, setExercise, resetSession } from "../api/trainerApi";

export default function ExerciseSelector({ current, onChange }) {
  const { theme } = useTheme();
  const [exercises, setExercises] = useState({});

  useEffect(() => { getExercises().then(setExercises).catch(()=>{}); }, []);

  const handle = async (e) => {
    const name = e.target.value;
    try { await setExercise(name); await resetSession(); onChange(name); } catch {}
  };

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-xs" style={{ color:"#555577" }}>Exercise</span>
      <select value={current} onChange={handle}
        className="text-sm rounded-xl px-3 py-2 focus:outline-none transition-all"
        style={{ background:"#0f0f1a", border:`1px solid ${theme.accentBorder}`,
                 color: theme.accent, cursor:"pointer" }}>
        {Object.entries(exercises).map(([key, label]) => (
          <option key={key} value={key} style={{ background:"#0f0f1a", color:"#e8e8f0" }}>{label}</option>
        ))}
      </select>
    </div>
  );
}
