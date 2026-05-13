import { useState, useEffect } from "react";
import { useTheme } from "../ThemeContext";
import { getGymStatus, getFitbitStatus, updateFitbit } from "../api/trainerApi";
import { Card, StatBox, SectionLabel, EmptyState, Toast } from "../components/ui";

export default function GymAssistantPage() {
  const { theme } = useTheme();
  const [data,     setData]     = useState(null);
  const [fitbit,   setFitbit]   = useState({ connected:false });
  const [formOpen, setFormOpen] = useState(false);
  const [form,     setForm]     = useState({ heart_rate:"", steps:"", active_minutes:"", sleep_score:"" });
  const [saving,   setSaving]   = useState(false);
  const [toast,    setToast]    = useState({});

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast({}),2500); };

  const loadAll = () => {
    getGymStatus().then(setData).catch(()=>{});
    getFitbitStatus()
      .then(d => setFitbit(d && typeof d==="object" ? d : {connected:false}))
      .catch(()=> setFitbit({connected:false}));
  };

  useEffect(() => { loadAll(); const t=setInterval(loadAll,2000); return ()=>clearInterval(t); }, []);

  const saveFitbit = async () => {
    const payload = {};
    Object.entries(form).forEach(([k,v]) => { if(v!==""&&!isNaN(parseInt(v))) payload[k]=parseInt(v); });
    if(!Object.keys(payload).length){ showToast("Enter at least one value","warn"); return; }
    setSaving(true);
    try { await updateFitbit(payload); setFormOpen(false); setForm({heart_rate:"",steps:"",active_minutes:"",sleep_score:""}); loadAll(); showToast("Fitbit data saved"); }
    catch { showToast("Save failed — check backend","error"); }
    finally { setSaving(false); }
  };

  if (!data) return (
    <div className="p-6">
      <EmptyState icon="📡" title="Connecting..." sub="Waiting for session data" />
    </div>
  );

  const isConnected = fitbit && fitbit.connected === true;

  return (
    <div className="p-4 space-y-4 max-w-2xl">
      {toast.msg && <Toast msg={toast.msg} type={toast.type} />}

      {/* No session */}
      {!data.session_active && (
        <div className="fade-up rounded-xl px-4 py-4 flex items-start gap-3"
             style={{ background:"#0c0c18", border:"1px dashed #1c1c30" }}>
          <span className="text-2xl">🏃</span>
          <div>
            <p className="text-sm font-semibold" style={{ color:"#666680" }}>No active session</p>
            <p className="text-xs mono mt-0.5" style={{ color:"#33334a" }}>
              Go to <span style={{color:theme.accent}}>AI Gym Trainer</span> → start an exercise →
              live data appears here automatically.
            </p>
          </div>
        </div>
      )}

      {/* Live session */}
      {data.session_active && (
        <Card accent className="fade-up space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full pulse-dot" style={{background:theme.accent,boxShadow:theme.glow}} />
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] mono" style={{color:theme.accent}}>Live Session</p>
            <p className="text-[10px] mono ml-auto" style={{color:"#33334a"}}>{data.current_exercise}</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <StatBox label="Time"
              value={`${String(data.session_minutes).padStart(2,"0")}:${String(data.session_seconds).padStart(2,"0")}`}
              color="#00eeff" />
            <StatBox label="Reps" value={data.current_reps} color={theme.accent} />
            <StatBox label={data.intensity_level?"Intensity":"Sets"}
              value={data.intensity_level ?? data.current_sets}
              color="#bf00ff" mono={!data.intensity_level} />
          </div>
          {/* Form dot */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
               style={{background:"#0c0c18",border:"1px solid #0f0f1e"}}>
            <div className="w-2 h-2 rounded-full flex-shrink-0"
                 style={{
                   background: data.good_form ? theme.accent : "#ff3344",
                   boxShadow:  data.good_form ? theme.glow   : "0 0 8px #ff3344",
                 }} />
            <p className="text-sm" style={{color: data.good_form ? theme.accentText : "#ff6666"}}>
              {data.good_form ? "Good form" : "Check your form"}
            </p>
            <p className="text-[10px] mono ml-auto" style={{color:"#33334a"}}>
              {data.current_sets} set{data.current_sets!==1?"s":""}
            </p>
          </div>
          {data.ai_tip && (
            <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl"
                 style={{background:theme.accentDim,border:`1px solid ${theme.accentBorder}`}}>
              <span className="text-base flex-shrink-0">🤖</span>
              <p className="text-xs leading-relaxed" style={{color:"#ccccdd"}}>{data.ai_tip}</p>
            </div>
          )}
        </Card>
      )}

      {/* Today totals */}
      <Card className="fade-up fade-up-1">
        <SectionLabel>Today</SectionLabel>
        {data.daily_workouts === 0 ? (
          <p className="text-sm mono" style={{color:"#2a2a42"}}>No workouts logged yet — start your first session!</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 mt-2">
            <StatBox label="Workouts" value={data.daily_workouts}           color={theme.accent} />
            <StatBox label="Reps"     value={data.daily_reps}               color="#00eeff" />
            <StatBox label="Minutes"  value={`${data.daily_minutes}m`}      color="#bf00ff" />
          </div>
        )}
      </Card>

      {/* Fitbit connected */}
      {isConnected && (
        <Card accent className="fade-up fade-up-2">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-base">⌚</span>
            <p className="text-sm font-bold" style={{color:theme.accent}}>Fitbit Connected</p>
            <div className="w-1.5 h-1.5 rounded-full" style={{background:theme.accent,boxShadow:theme.glow}} />
            <button onClick={()=>setFormOpen(o=>!o)}
              className="ml-auto text-[11px] mono px-2.5 py-1 rounded-lg"
              style={{background:"#0c0c18",border:"1px solid #0f0f1e",color:"#666680"}}>
              update
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[["Steps",      fitbit.steps,            theme.accent, "today"],
              ["Active Min", fitbit.active_minutes,   "#00eeff",    "today"],
              ["Sleep",      fitbit.sleep_score!=null?`${fitbit.sleep_score}/100`:null, "#bf00ff","last night"],
              ["Resting HR", fitbit.heart_rate!=null?`${fitbit.heart_rate} bpm`:null,  "#ff8c33","current"],
            ].map(([l,v,c,s])=>(
              <div key={l} className="rounded-xl p-3" style={{background:"#0c0c18",border:"1px solid #0f0f1e"}}>
                <p className="text-[9px] uppercase tracking-[0.12em] mono" style={{color:"#33334a"}}>{l}</p>
                <p className="text-lg font-black mono mt-1" style={{color: v!=null?c:"#1c1c30"}}>{v??"—"}</p>
                <p className="text-[9px] mono" style={{color:"#2a2a42"}}>{s}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Not connected */}
      {!isConnected && (
        <div className="fade-up fade-up-2 rounded-xl px-4 py-3 flex items-center gap-3"
             style={{background:"#0c0c18",border:"1px dashed #1c1c30"}}>
          <span className="text-xl" style={{opacity:0.3}}>⌚</span>
          <div className="flex-1">
            <p className="text-sm font-semibold" style={{color:"#444460"}}>Smartwatch not paired</p>
            <p className="text-[11px] mono" style={{color:"#2a2a42"}}>Connect Fitbit / Google Fit for real HR & steps</p>
          </div>
          <button onClick={()=>setFormOpen(o=>!o)}
            className="text-xs mono px-3 py-1.5 rounded-lg flex-shrink-0"
            style={{background:theme.accentDim,border:`1px solid ${theme.accentBorder}`,color:theme.accent}}>
            connect
          </button>
        </div>
      )}

      {/* Fitbit form */}
      {formOpen && (
        <Card className="fade-up space-y-3">
          <SectionLabel>Enter values from Fitbit / Google Fit app</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            {[["heart_rate","Resting HR","bpm"],["steps","Steps","count"],
              ["active_minutes","Active Minutes","min"],["sleep_score","Sleep Score","0-100"]].map(([k,l,h])=>(
              <div key={k}>
                <p className="text-[10px] mono mb-1" style={{color:"#444460"}}>{l} <span style={{color:"#2a2a42"}}>({h})</span></p>
                <input type="number" value={form[k]} placeholder={h}
                  onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}
                  className="w-full px-3 py-2 rounded-lg text-sm mono focus:outline-none"
                  style={{background:"#0c0c18",border:"1px solid #0f0f1e",color:"#e2e2ef"}}
                  onFocus={e=>e.target.style.borderColor=theme.accentBorder}
                  onBlur={e =>e.target.style.borderColor="#0f0f1e"} />
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={saveFitbit} disabled={saving}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold mono disabled:opacity-40"
              style={{background:theme.accentDim,border:`1px solid ${theme.accentBorder}`,color:theme.accent}}>
              {saving?"saving...":"save to GymAI"}
            </button>
            <button onClick={()=>setFormOpen(false)}
              className="px-4 py-2.5 rounded-xl text-xs mono"
              style={{background:"#0c0c18",border:"1px solid #0f0f1e",color:"#666680"}}>
              cancel
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}
