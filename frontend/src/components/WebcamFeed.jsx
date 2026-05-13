import { useState, useEffect, useRef } from "react";
import { STREAM_URL } from "../api/trainerApi";
import { useTheme } from "../ThemeContext";

export default function WebcamFeed({ backendOnline }) {
  const { theme }  = useTheme();
  const [phase,    setPhase]    = useState("waiting");
  const [retryKey, setRetryKey] = useState(0);
  const liveTimer  = useRef(null);
  const errTimer   = useRef(null);

  useEffect(() => {
    clearTimeout(liveTimer.current);
    clearTimeout(errTimer.current);
    if (!backendOnline) { setPhase("waiting"); return; }
    setPhase("loading");
    liveTimer.current = setTimeout(() => setPhase(p => p === "loading" ? "live" : p), 5000);
    return () => { clearTimeout(liveTimer.current); clearTimeout(errTimer.current); };
  }, [backendOnline, retryKey]);

  const retry = () => setRetryKey(k => k + 1);

  const handleError = () => {
    clearTimeout(errTimer.current);
    errTimer.current = setTimeout(() => setPhase("error"), 3000);
  };

  const Shell = ({ children }) => (
    <div className="w-full rounded-2xl overflow-hidden flex flex-col items-center justify-center py-16 gap-4"
         style={{ background:"#07070f", border:"1px solid #0f0f1e", minHeight:"320px" }}>
      {children}
    </div>
  );

  if (phase === "waiting") return (
    <Shell>
      <div className="w-2 h-2 rounded-full pulse-dot" style={{ background:"#ff3344", boxShadow:"0 0 8px #ff3344" }} />
      <div className="text-center space-y-2">
        <p className="text-sm font-semibold" style={{ color:"#666680" }}>Backend not running</p>
        <div className="rounded-xl px-5 py-3 mx-auto mono text-xs text-left space-y-0.5 max-w-xs"
             style={{ background:"#0c0c18", border:"1px solid #0f0f1e", color:"#00ff88" }}>
          <div>cd GymAI\backend</div>
          <div>.\venv\Scripts\Activate.ps1</div>
          <div>python api/app.py</div>
        </div>
      </div>
      <p className="text-[11px] mono" style={{ color:"#2a2a42" }}>auto-connects when backend starts</p>
    </Shell>
  );

  if (phase === "error") return (
    <Shell>
      <div className="w-2 h-2 rounded-full" style={{ background:"#ff3344", boxShadow:"0 0 8px #ff3344" }} />
      <p className="text-sm font-semibold" style={{ color:"#666680" }}>Stream error</p>
      <p className="text-xs mono" style={{ color:"#33334a" }}>Close Teams/Zoom/OBS, then retry</p>
      <button onClick={retry}
        className="text-xs px-4 py-2 rounded-xl mono transition-all"
        style={{ border:`1px solid ${theme.accentBorder}`, color:theme.accent, background:theme.accentDim }}>
        retry stream
      </button>
    </Shell>
  );

  return (
    <div className="w-full rounded-2xl overflow-hidden relative" style={{ background:"#000", border:"1px solid #0f0f1e" }}>
      {/* Scan line */}
      {phase === "live" && (
        <div className="absolute inset-x-0 h-px pointer-events-none z-20 opacity-20"
             style={{ background: theme.accent, animation:"scanline 3s linear infinite", position:"absolute" }} />
      )}

      {/* Loading overlay */}
      {phase === "loading" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3"
             style={{ background:"#07070f" }}>
          <div className="w-2 h-2 rounded-full pulse-dot" style={{ background:"#ffaa00", boxShadow:"0 0 8px #ffaa00" }} />
          <p className="text-sm mono" style={{ color:"#666680" }}>starting camera stream...</p>
          <p className="text-xs mono" style={{ color:"#33334a" }}>loading AI model (~5s)</p>
        </div>
      )}

      <img key={retryKey} src={STREAM_URL} alt="Live AI pose stream"
           className="w-full block" style={{ minHeight:"320px", display:"block" }}
           onLoadStart={() => clearTimeout(errTimer.current)}
           onError={handleError} />

      {/* Live indicator */}
      {phase === "live" && (
        <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-lg mono text-[10px]"
             style={{ background:"#07070f99", border:`1px solid ${theme.accentBorder}`, color:theme.accent }}>
          <span className="w-1.5 h-1.5 rounded-full pulse-dot" style={{ background:theme.accent }} />
          LIVE
        </div>
      )}
    </div>
  );
}
