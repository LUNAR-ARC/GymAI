import { useEffect, useRef } from "react";
import { useTheme } from "../ThemeContext";

export default function RepCounter({ reps, sets, targetReps, targetSets, repJustCompleted }) {
  const { theme } = useTheme();
  const numRef = useRef(null);

  useEffect(() => {
    if (repJustCompleted && numRef.current) {
      numRef.current.style.transform = "scale(1.35)";
      numRef.current.style.color     = theme.accent;
      setTimeout(() => {
        if (numRef.current) {
          numRef.current.style.transform = "scale(1)";
          numRef.current.style.color     = "#e8e8f0";
        }
      }, 300);
    }
  }, [repJustCompleted, reps]);

  const progress = targetReps > 0 ? Math.min((reps / targetReps) * 100, 100) : 0;

  return (
    <div className="rounded-2xl p-5 flex flex-col items-center gap-3"
         style={{ background:"#0a0a12", border:`1px solid #1a1a2e` }}>

      <p className="text-[10px] uppercase tracking-widest" style={{ color:"#555577" }}>Reps</p>

      <div ref={numRef} className="text-7xl font-black leading-none transition-all duration-200"
           style={{ color:"#e8e8f0", fontVariantNumeric:"tabular-nums" }}>
        {reps}
      </div>

      <p className="text-sm" style={{ color:"#555577" }}>of {targetReps}</p>

      {/* Progress bar */}
      <div className="w-full rounded-full h-1.5 overflow-hidden" style={{ background:"#1a1a2e" }}>
        <div className="h-1.5 rounded-full transition-all duration-300"
             style={{ width:`${progress}%`, background: theme.accent,
                      boxShadow: `0 0 8px ${theme.accent}` }} />
      </div>

      {/* Sets */}
      <div className="flex gap-1.5">
        {Array.from({ length: targetSets }).map((_, i) => (
          <div key={i} className="w-2 h-2 rounded-full transition-all duration-200"
               style={i < sets
                 ? { background: theme.accent, boxShadow: theme.glow }
                 : { background: "#1a1a2e", border: "1px solid #2a2a3e" }} />
        ))}
      </div>
      <p className="text-xs" style={{ color:"#555577" }}>
        Set <span style={{ color:"#ccccdd", fontWeight:600 }}>{sets}</span> / {targetSets}
      </p>
    </div>
  );
}
