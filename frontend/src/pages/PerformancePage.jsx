import { useState, useEffect } from "react";
import { useTheme } from "../ThemeContext";
import { getPerformance, getHistory, getTargets, updateTarget, getExercises } from "../api/trainerApi";
import { Card, SectionLabel, EmptyState, Spinner, Toast } from "../components/ui";

const DAYS   = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const GRADES = { A:"#00ff88", B:"#00eeff", C:"#ffe600", D:"#ff3344" };

/* ── Targets modal ─────────────────────────────────────────────────────────── */
function TargetsModal({ onClose }) {
  const { theme } = useTheme();
  const [targets,   setTargets]   = useState({});
  const [exercises, setExercises] = useState({});
  const [saving,    setSaving]    = useState(null);
  const [saved,     setSaved]     = useState({});

  useEffect(() => {
    getTargets().then(setTargets).catch(()=>{});
    getExercises().then(setExercises).catch(()=>{});
  }, []);

  const save = async (key) => {
    const t = targets[key];
    if (!t) return;
    setSaving(key);
    try {
      await updateTarget(key, t.reps, t.sets);
      setSaved(s => ({...s, [key]:true}));
      setTimeout(()=>setSaved(s=>({...s,[key]:false})),1500);
    } catch {}
    finally { setSaving(null); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
         style={{background:"#000000cc"}}
         onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div className="w-full max-w-md rounded-2xl overflow-hidden"
           style={{background:"#07070f",border:"1px solid #0f0f1e"}}>
        <div className="flex items-center justify-between px-5 py-4"
             style={{borderBottom:"1px solid #0f0f1e"}}>
          <p className="font-bold text-sm mono" style={{color:"#ccccdd"}}>Edit Targets</p>
          <button onClick={onClose} className="text-xl leading-none" style={{color:"#33334a"}}>×</button>
        </div>
        <div className="p-4 space-y-2 max-h-72 overflow-y-auto">
          {Object.entries(targets).length === 0
            ? <Spinner />
            : Object.entries(targets).map(([key, t]) => (
              <div key={key} className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
                   style={{background:"#0c0c18",border:"1px solid #0f0f1e"}}>
                <p className="text-xs font-semibold flex-1 capitalize mono" style={{color:"#ccccdd"}}>
                  {(t.display_name||exercises[key]||key).replace(/_/g," ")}
                </p>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className="text-[9px] mono" style={{color:"#33334a"}}>reps</span>
                  <input type="number" min="1" max="100" value={t.reps||12}
                    onChange={e=>setTargets(ts=>({...ts,[key]:{...ts[key],reps:Math.max(1,parseInt(e.target.value)||1)}}))}
                    className="w-11 text-center px-1 py-1 rounded-lg text-xs mono focus:outline-none"
                    style={{background:"#0f0f1e",border:"1px solid #1c1c30",color:"#e2e2ef"}} />
                  <span className="text-[9px] mono" style={{color:"#33334a"}}>sets</span>
                  <input type="number" min="1" max="20" value={t.sets||3}
                    onChange={e=>setTargets(ts=>({...ts,[key]:{...ts[key],sets:Math.max(1,parseInt(e.target.value)||1)}}))}
                    className="w-9 text-center px-1 py-1 rounded-lg text-xs mono focus:outline-none"
                    style={{background:"#0f0f1e",border:"1px solid #1c1c30",color:"#e2e2ef"}} />
                  <button onClick={()=>save(key)} disabled={saving===key}
                    className="px-2.5 py-1 rounded-lg text-[11px] mono font-bold transition-all min-w-[36px]"
                    style={saved[key]
                      ? {background:theme.accentDim,border:`1px solid ${theme.accentBorder}`,color:theme.accent}
                      : {background:"#0f0f1e",border:"1px solid #1c1c30",color:"#666680"}}>
                    {saved[key]?"✓":saving===key?"…":"save"}
                  </button>
                </div>
              </div>
            ))
          }
        </div>
        <div className="px-4 py-3" style={{borderTop:"1px solid #0f0f1e"}}>
          <p className="text-[10px] mono" style={{color:"#2a2a42"}}>Changes apply immediately to next session.</p>
        </div>
      </div>
    </div>
  );
}

/* ── History list ──────────────────────────────────────────────────────────── */
function HistoryList() {
  const { theme } = useTheme();
  const [history, setHistory] = useState(null);

  useEffect(() => {
    getHistory()
      .then(d => setHistory(d.history || []))
      .catch(()=> setHistory([]));
  }, []);

  if (history === null) return <Spinner />;
  if (history.length === 0) return (
    <div className="rounded-2xl py-8" style={{background:"#07070f",border:"1px solid #0f0f1e"}}>
      <EmptyState icon="📋" title="No history yet"
        sub="Complete and reset a workout — it logs here automatically." />
    </div>
  );

  return (
    <div className="space-y-2">
      {history.map((e, i) => (
        <div key={i} className="fade-up flex items-center gap-3 px-4 py-3 rounded-xl"
             style={{background:"#07070f",border:"1px solid #0f0f1e"}}>
          <div className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center text-xs font-black mono"
               style={{background:theme.accentDim,color:theme.accent,border:`1px solid ${theme.accentBorder}`}}>
            {(e.exercise||"?").charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate" style={{color:"#ccccdd"}}>{e.exercise}</p>
            <p className="text-[10px] mono" style={{color:"#33334a"}}>{e.date} · {e.time}</p>
          </div>
          <div className="flex items-center gap-4 text-xs mono flex-shrink-0">
            <div className="text-right">
              <p style={{color:theme.accent}}>{e.reps}r</p>
              <p style={{color:"#33334a"}}>{e.sets}s</p>
            </div>
            <div className="text-right">
              <p style={{color:"#ff8c33"}}>{e.calories}kcal</p>
              <p style={{color:"#33334a"}}>{Math.max(0,Math.round((e.duration_s||0)/60))}m</p>
            </div>
            <div className="text-right">
              <p style={{color:(e.avg_form||0)>=75?theme.accent:"#ffaa00"}}>{e.avg_form}%</p>
              <p style={{color:"#33334a"}}>form</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Main ──────────────────────────────────────────────────────────────────── */
export default function PerformancePage() {
  const { theme } = useTheme();
  const [data,     setData]     = useState(null);
  const [tab,      setTab]      = useState("live");
  const [showEdit, setShowEdit] = useState(false);

  useEffect(() => {
    const load = () => getPerformance().then(setData).catch(()=>{});
    load();
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, []);

  if (!data) return <div className="p-6"><Spinner /></div>;

  const gc       = data.grade ? (GRADES[data.grade] || theme.accent) : null;
  const maxScore = Math.max(...(data.weekly_scores||[]).filter(s=>s>0), 1);
  const hasWeek  = (data.weekly_scores||[]).some(s=>s>0);

  return (
    <div className="p-4 space-y-4 max-w-4xl">
      {showEdit && <TargetsModal onClose={()=>setShowEdit(false)} />}

      {/* Tabs + edit */}
      <div className="flex items-center gap-2 fade-up">
        {[["live","⚡ Live"],["history","📋 History"]].map(([t,l])=>(
          <button key={t} onClick={()=>setTab(t)}
            className="px-4 py-2 rounded-xl text-xs font-bold mono transition-all"
            style={tab===t
              ? {background:theme.accentDim,border:`1px solid ${theme.accentBorder}`,color:theme.accent}
              : {background:"#07070f",border:"1px solid #0f0f1e",color:"#444460"}}>
            {l}
          </button>
        ))}
        <button onClick={()=>setShowEdit(true)}
          className="ml-auto px-3 py-2 rounded-xl text-xs mono flex items-center gap-1.5 transition-all"
          style={{background:"#07070f",border:"1px solid #0f0f1e",color:"#444460"}}
          onMouseEnter={e=>{e.currentTarget.style.borderColor=theme.accentBorder;e.currentTarget.style.color=theme.accent;}}
          onMouseLeave={e=>{e.currentTarget.style.borderColor="#0f0f1e";e.currentTarget.style.color="#444460";}}>
          ⚙ edit targets
        </button>
      </div>

      {tab==="history" ? <HistoryList /> : (
        <>
          {/* No session */}
          {!data.session_active ? (
            <div className="rounded-2xl py-12 fade-up" style={{background:"#07070f",border:"1px solid #0f0f1e"}}>
              <EmptyState icon="🏋️" title="No active session"
                sub="Start an exercise in AI Gym Trainer. Live score appears as you work out." />
            </div>
          ) : (
            <>
              {/* Score hero */}
              <div className="fade-up rounded-2xl p-6 flex items-start justify-between gap-4"
                   style={{background:"#07070f",border:`1px solid ${gc?gc+"25":"#0f0f1e"}`}}>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full pulse-dot"
                         style={{background:theme.accent,boxShadow:theme.glow}} />
                    <p className="text-[9px] uppercase tracking-[0.15em] mono" style={{color:"#33334a"}}>Live Score</p>
                  </div>
                  {data.performance_score != null
                    ? <p className="text-8xl font-black mono leading-none"
                         style={{color:gc,textShadow:`0 0 40px ${gc}50`}}>
                        {data.performance_score}
                      </p>
                    : <p className="text-2xl font-black mono" style={{color:"#1c1c30"}}>building...</p>
                  }
                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    {data.grade && (
                      <span className="text-xs px-2.5 py-1 rounded-full font-black mono"
                            style={{background:`${gc}15`,border:`1px solid ${gc}35`,color:gc}}>
                        grade {data.grade}
                      </span>
                    )}
                    <span className="text-[11px] mono capitalize" style={{color:"#33334a"}}>
                      {(data.exercise||"").replace(/_/g," ")}
                    </span>
                  </div>
                </div>
                <div className="text-right space-y-3 flex-shrink-0">
                  {[["Form",   data.form_score       !=null?`${data.form_score}%`       :null, theme.accent],
                    ["Motion", data.motion_efficiency!=null?`${data.motion_efficiency}%`:null, "#00eeff"],
                    ["Reps",   data.rep_score        !=null?`${data.rep_score}%`        :null, "#bf00ff"]
                  ].map(([l,v,c])=>(
                    <div key={l}>
                      <p className="text-[9px] uppercase tracking-widest mono" style={{color:"#33334a"}}>{l}</p>
                      <p className="text-2xl font-black mono" style={{color:v?c:"#1c1c30"}}>{v??"—"}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3 fade-up fade-up-1">
                {[["Reps",    data.total_reps,               theme.accent],
                  ["Sets",    data.total_sets,               "#00eeff"],
                  ["Calories",`${data.calories_burned||0}kcal`,"#ff8c33"]
                ].map(([l,v,c])=>(
                  <div key={l} className="rounded-xl p-4 text-center"
                       style={{background:"#07070f",border:"1px solid #0f0f1e"}}>
                    <p className="text-[9px] uppercase tracking-[0.15em] mono mb-1" style={{color:"#33334a"}}>{l}</p>
                    <p className="text-2xl font-black mono" style={{color:c}}>{v}</p>
                  </div>
                ))}
              </div>

              {/* Daily totals */}
              {(data.daily_reps>(data.total_reps||0)||data.daily_calories>(data.calories_burned||0)) && (
                <div className="fade-up fade-up-2 flex items-center gap-4 px-4 py-3 rounded-xl"
                     style={{background:"#07070f",border:"1px solid #0f0f1e"}}>
                  <p className="text-[9px] mono uppercase tracking-widest" style={{color:"#33334a"}}>today total</p>
                  <p className="text-sm font-bold mono" style={{color:theme.accent}}>{data.daily_reps} reps</p>
                  <p className="text-sm font-bold mono" style={{color:"#ff8c33"}}>{data.daily_calories} kcal</p>
                </div>
              )}
            </>
          )}

          {/* Weekly chart */}
          <div className="fade-up fade-up-3 rounded-2xl p-5"
               style={{background:"#07070f",border:"1px solid #0f0f1e"}}>
            <SectionLabel>This Week</SectionLabel>
            {hasWeek ? (
              <div className="flex items-end gap-2 mt-3" style={{height:"90px"}}>
                {(data.weekly_scores||[]).map((s,i)=>(
                  <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                    {s>0 && <span className="text-[9px] mono" style={{color:theme.accent}}>{s}</span>}
                    <div className="w-full rounded-t-lg transition-all duration-700"
                         style={{
                           height:`${s>0?Math.max(4,(s/maxScore)*65):3}px`,
                           background:    s>0?theme.accentDim:"#0c0c18",
                           border:        s>0?`1px solid ${theme.accentBorder}`:"1px solid #0f0f1e",
                           boxShadow:     s>0?theme.glow:"none",
                         }} />
                    <span className="text-[9px] mono" style={{color:"#33334a"}}>{DAYS[i]}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs mono mt-3" style={{color:"#2a2a42"}}>
                Complete and reset a workout to build your weekly chart.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
