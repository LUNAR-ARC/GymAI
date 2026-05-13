// FitbitPanel.jsx — shows Fitbit connection status + data
import { useState, useEffect } from "react";
import { useTheme } from "../ThemeContext";
import { getFitbitStatus, updateFitbit } from "../api/trainerApi";

export default function FitbitPanel({ compact = false }) {
  const { theme } = useTheme();
  const [fitbit,  setFitbit]  = useState(null);
  const [editing, setEditing] = useState(false);
  const [form,    setForm]    = useState({ heart_rate:"", steps:"", calories_out:"", active_minutes:"", sleep_score:"" });
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    getFitbitStatus().then(setFitbit).catch(()=>{});
    const t = setInterval(() => getFitbitStatus().then(setFitbit).catch(()=>{}), 10000);
    return () => clearInterval(t);
  }, []);

  const save = async () => {
    setSaving(true);
    const payload = {};
    Object.entries(form).forEach(([k,v]) => { if (v !== "") payload[k] = parseInt(v); });
    try { await updateFitbit(payload); getFitbitStatus().then(setFitbit); setEditing(false); }
    catch {}
    finally { setSaving(false); }
  };

  if (!fitbit) return null;

  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
           style={{ background: fitbit.connected ? theme.accentDim : "#1a1a2e",
                    border:`1px solid ${fitbit.connected ? theme.accentBorder : "#2a2a3e"}` }}>
        <span className="text-sm">⌚</span>
        <span className="text-xs font-medium" style={{ color: fitbit.connected ? theme.accent : "#555577" }}>
          {fitbit.connected ? `Fitbit · ${fitbit.heart_rate ?? "—"} bpm` : "Fitbit: not connected"}
        </span>
        {!fitbit.connected && (
          <button onClick={() => setEditing(true)} className="text-[10px] ml-1"
                  style={{ color: theme.accent }}>Connect</button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background:"#0a0a12", border:`1px solid ${fitbit.connected ? theme.accentBorder : "#1a1a2e"}` }}>
      <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom:"1px solid #1a1a2e" }}>
        <div className="flex items-center gap-2">
          <span className="text-base">⌚</span>
          <span className="text-sm font-semibold" style={{ color:"#ccccdd" }}>Fitbit</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full"
                style={fitbit.connected
                  ? { background:theme.accentDim, color:theme.accent, border:`1px solid ${theme.accentBorder}` }
                  : { background:"#1a1a2e", color:"#555577" }}>
            {fitbit.connected ? "Connected" : "Not connected"}
          </span>
        </div>
        <button onClick={() => setEditing(e => !e)} className="text-xs px-2 py-1 rounded-lg transition-all"
                style={{ background:"#0f0f1a", border:"1px solid #1a1a2e", color:"#888899" }}>
          {editing ? "Cancel" : fitbit.connected ? "Update" : "Connect"}
        </button>
      </div>

      {fitbit.connected && !editing && (
        <div className="grid grid-cols-2 gap-px" style={{ background:"#1a1a2e" }}>
          {[
            ["Heart Rate",    fitbit.heart_rate   != null ? `${fitbit.heart_rate} bpm`  : "—", "#ff4444"],
            ["Steps",         fitbit.steps         != null ? fitbit.steps.toLocaleString(): "—", theme.accent],
            ["Active Min",    fitbit.active_minutes!= null ? `${fitbit.active_minutes}m` : "—", "#00eeff"],
            ["Sleep Score",   fitbit.sleep_score   != null ? `${fitbit.sleep_score}/100` : "—", "#bf00ff"],
          ].map(([l,v,c]) => (
            <div key={l} className="px-4 py-3" style={{ background:"#0a0a12" }}>
              <p className="text-[10px] uppercase tracking-widest mb-1" style={{ color:"#555577" }}>{l}</p>
              <p className="text-lg font-bold" style={{ color:c }}>{v}</p>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="p-4 space-y-3">
          <p className="text-xs" style={{ color:"#555577" }}>
            Manually enter Fitbit data from your Google Fit / Fitbit app
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[["heart_rate","Heart Rate (bpm)"],["steps","Steps"],
              ["active_minutes","Active Minutes"],["sleep_score","Sleep Score (0-100)"]].map(([k,label])=>(
              <div key={k}>
                <p className="text-[10px] mb-1" style={{ color:"#555577" }}>{label}</p>
                <input type="number" value={form[k]}
                  onChange={e => setForm(f => ({...f, [k]: e.target.value}))}
                  className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none"
                  style={{ background:"#0f0f1a", border:"1px solid #1a1a2e", color:"#ccccdd" }}
                  onFocus={e => e.target.style.borderColor = theme.accentBorder}
                  onBlur={e  => e.target.style.borderColor = "#1a1a2e"} />
              </div>
            ))}
          </div>
          <button onClick={save} disabled={saving}
            className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-40"
            style={{ background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, color:theme.accent }}>
            {saving ? "Saving..." : "Save Fitbit Data"}
          </button>
        </div>
      )}
    </div>
  );
}
