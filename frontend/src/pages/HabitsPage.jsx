import { useState, useEffect } from "react";
import { useTheme } from "../ThemeContext";
import { getHabits, getFitbitStatus, updateFitbit } from "../api/trainerApi";
import { Card, SectionLabel, EmptyState, Toast } from "../components/ui";

const DAYS = ["M","T","W","T","F","S","S"];

export default function HabitsPage() {
  const { theme } = useTheme();
  const [data,     setData]     = useState(null);
  const [fitbit,   setFitbit]   = useState({ connected:false });
  const [formOpen, setFormOpen] = useState(false);
  const [form,     setForm]     = useState({ steps:"", active_minutes:"", sleep_score:"" });
  const [saving,   setSaving]   = useState(false);
  const [toast,    setToast]    = useState({});

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast({}),2500); };

  const loadAll = () => {
    getHabits().then(setData).catch(()=>{});
    getFitbitStatus()
      .then(d => setFitbit(d && typeof d==="object" ? d : {connected:false}))
      .catch(()=> setFitbit({connected:false}));
  };

  useEffect(() => { loadAll(); const t=setInterval(loadAll,5000); return ()=>clearInterval(t); }, []);

  const saveFitbit = async () => {
    const payload = {};
    Object.entries(form).forEach(([k,v])=>{ if(v!==""&&!isNaN(parseInt(v))) payload[k]=parseInt(v); });
    if(!Object.keys(payload).length){ showToast("Enter at least one value","warn"); return; }
    setSaving(true);
    try {
      await updateFitbit(payload);
      setFormOpen(false);
      setForm({steps:"",active_minutes:"",sleep_score:""});
      loadAll();
      showToast("Fitbit data saved");
    } catch { showToast("Save failed","error"); }
    finally { setSaving(false); }
  };

  if (!data) return (
    <div className="p-6"><EmptyState icon="🔁" title="Analysing activity..." sub="Loading habit data" /></div>
  );

  const hasActivity  = (data.workouts_this_week||0) > 0 || (data.total_reps_today||0) > 0;
  const hasStreak    = (data.current_streak||0) > 0;
  const hasBest      = (data.best_streak||0) > 0;
  const hasCalories  = (data.calories_this_week||0) > 0;
  const isConnected  = fitbit && fitbit.connected === true;

  const skipColor =
    data.skip_probability > 70 ? "#ff3344" :
    data.skip_probability > 40 ? "#ffaa00" : theme.accent;

  return (
    <div className="p-4 space-y-4 max-w-2xl">
      {toast.msg && <Toast msg={toast.msg} type={toast.type} />}

      {/* No data banner */}
      {!hasActivity && (
        <div className="fade-up rounded-xl px-4 py-4 flex items-start gap-3"
             style={{background:"#0c0c18",border:"1px dashed #1c1c30"}}>
          <span className="text-2xl">📊</span>
          <div>
            <p className="text-sm font-semibold" style={{color:"#666680"}}>No activity data yet</p>
            <p className="text-[11px] mono mt-0.5" style={{color:"#33334a"}}>
              Complete a workout in{" "}
              <span style={{color:theme.accent}}>AI Gym Trainer</span>
              {" "}and habits are tracked automatically.
            </p>
          </div>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 fade-up fade-up-1">
        {/* Skip risk */}
        <Card>
          <SectionLabel>Skip Risk Today</SectionLabel>
          <p className="text-4xl font-black mono leading-none mt-1" style={{color:skipColor}}>
            {data.skip_probability}%
          </p>
          <p className="text-[11px] mono mt-2" style={{color:"#33334a"}}>
            {data.skip_probability > 70 ? "high — push through today"
           : data.skip_probability > 40 ? "moderate — stay consistent"
           :                              "low — you're on a roll!"}
          </p>
        </Card>

        {/* Form consistency */}
        <Card>
          <SectionLabel>Form Consistency</SectionLabel>
          {data.consistency_score > 0
            ? <>
                <p className="text-4xl font-black mono leading-none mt-1" style={{color:"#bf00ff"}}>
                  {data.consistency_score}%
                </p>
                <p className="text-[11px] mono mt-2" style={{color:"#33334a"}}>based on recent sessions</p>
              </>
            : <p className="text-sm mono mt-2" style={{color:"#2a2a42"}}>start a session to track</p>
          }
        </Card>

        {/* Streak */}
        <Card>
          <SectionLabel>Current Streak</SectionLabel>
          {hasStreak
            ? <p className="text-4xl font-black mono leading-none mt-1" style={{color:theme.accent}}>
                {data.current_streak}<span className="text-xl ml-1">d</span>
              </p>
            : <p className="text-sm mono mt-2" style={{color:"#2a2a42"}}>no streak yet — start today</p>
          }
        </Card>

        {/* Best streak */}
        <Card>
          <SectionLabel>Best Streak</SectionLabel>
          {hasBest
            ? <p className="text-4xl font-black mono leading-none mt-1" style={{color:"#ffe600"}}>
                {data.best_streak}<span className="text-xl ml-1">d</span>
              </p>
            : <p className="text-sm mono mt-2" style={{color:"#2a2a42"}}>complete your first week!</p>
          }
        </Card>
      </div>

      {/* Weekly grid */}
      <Card className="fade-up fade-up-2">
        <div className="flex items-center justify-between mb-3">
          <SectionLabel>This Week</SectionLabel>
          <p className="text-[10px] mono" style={{color:"#33334a"}}>
            {data.workouts_this_week||0}/7 active
            {(data.total_reps_today||0) > 0 && ` · ${data.total_reps_today} reps today`}
          </p>
        </div>
        <div className="flex gap-2">
          {(data.weekly_activity||[0,0,0,0,0,0,0]).map((active, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
              <div className="w-full h-10 rounded-xl flex items-center justify-center text-sm font-black mono transition-all"
                   style={active
                     ? { background:theme.accentDim, border:`1px solid ${theme.accentBorder}`,
                         color:theme.accent, boxShadow:theme.glow }
                     : { background:"#0c0c18", border:"1px solid #0f0f1e", color:"#1c1c30" }}>
                {active ? "✓" : ""}
              </div>
              <span className="text-[9px] mono" style={{color:"#33334a"}}>{DAYS[i]}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* AI nudge */}
      {data.nudge && (
        <div className="fade-up fade-up-3 rounded-xl px-4 py-3.5 flex items-start gap-3"
             style={{background:"#120f00",border:"1px solid #ffaa0020"}}>
          <span className="text-base flex-shrink-0 mt-0.5">🧠</span>
          <div>
            <p className="text-[9px] uppercase tracking-[0.15em] font-bold mono mb-1" style={{color:"#ffaa00"}}>
              AI Nudge{" "}
              <span className="font-normal" style={{color:"#55440a"}}>· groq</span>
            </p>
            <p className="text-sm leading-relaxed" style={{color:"#ccccdd"}}>{data.nudge}</p>
          </div>
        </div>
      )}

      {/* Calories */}
      {hasCalories && (
        <Card className="fade-up">
          <SectionLabel>Calories This Week</SectionLabel>
          <p className="text-2xl font-black mono mt-1" style={{color:"#ff8c33"}}>
            {data.calories_this_week}
            <span className="text-sm font-normal ml-1" style={{color:"#33334a"}}>kcal</span>
          </p>
        </Card>
      )}

      {/* Fitbit connected */}
      {isConnected && (
        <Card accent className="fade-up">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-base">⌚</span>
            <p className="text-sm font-bold" style={{color:theme.accent}}>Fitbit</p>
            <div className="w-1.5 h-1.5 rounded-full" style={{background:theme.accent,boxShadow:theme.glow}} />
            <button onClick={()=>setFormOpen(o=>!o)}
              className="ml-auto text-[11px] mono px-2.5 py-1 rounded-lg"
              style={{background:"#0c0c18",border:"1px solid #0f0f1e",color:"#666680"}}>
              update
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[["Steps",    fitbit.steps,           theme.accent],
              ["Active",   fitbit.active_minutes,  "#00eeff"],
              ["Sleep",    fitbit.sleep_score!=null?`${fitbit.sleep_score}/100`:null, "#bf00ff"]
            ].map(([l,v,c])=>(
              <div key={l} className="rounded-xl p-3 text-center"
                   style={{background:"#0c0c18",border:"1px solid #0f0f1e"}}>
                <p className="text-[9px] mono uppercase tracking-widest" style={{color:"#33334a"}}>{l}</p>
                <p className="text-lg font-black mono mt-1" style={{color: v!=null?c:"#1c1c30"}}>{v??"—"}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Not connected */}
      {!isConnected && (
        <div className="fade-up rounded-xl px-4 py-3 flex items-center justify-between"
             style={{background:"#0c0c18",border:"1px dashed #1c1c30"}}>
          <div className="flex items-center gap-2.5">
            <span className="text-lg" style={{opacity:0.3}}>⌚</span>
            <div>
              <p className="text-sm font-semibold" style={{color:"#444460"}}>Fitbit not connected</p>
              <p className="text-[11px] mono" style={{color:"#2a2a42"}}>Connect to include steps & sleep in habit score</p>
            </div>
          </div>
          <button onClick={()=>setFormOpen(o=>!o)}
            className="text-xs mono px-3 py-1.5 rounded-lg flex-shrink-0 ml-3"
            style={{background:theme.accentDim,border:`1px solid ${theme.accentBorder}`,color:theme.accent}}>
            connect
          </button>
        </div>
      )}

      {/* Fitbit form */}
      {formOpen && (
        <Card className="fade-up space-y-3">
          <SectionLabel>Open Fitbit / Google Fit → Today → enter values</SectionLabel>
          <div className="grid grid-cols-3 gap-2">
            {[["steps","Steps","count"],["active_minutes","Active Min","min"],["sleep_score","Sleep","0-100"]].map(([k,l,h])=>(
              <div key={k}>
                <p className="text-[10px] mono mb-1" style={{color:"#444460"}}>{l}</p>
                <input type="number" value={form[k]} placeholder={h}
                  onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}
                  className="w-full px-2.5 py-2 rounded-lg text-sm mono focus:outline-none"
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
              {saving ? "saving..." : "save"}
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
