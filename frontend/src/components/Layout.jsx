import { Outlet, NavLink, useLocation } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { checkHealth, getStats } from "../api/trainerApi";
import { useTheme } from "../ThemeContext";

const NAV = [
  { path:"/trainer",     icon:"⚡", label:"Trainer",      sub:"Pose detection",     tag:"LIVE" },
  { path:"/dietician",   icon:"🥗", label:"Dietician",    sub:"AI nutrition",       tag:"LIVE" },
  { path:"/assistant",   icon:"📡", label:"Smart Gym",    sub:"IoT + Fitbit",       tag:"IoT"  },
  { path:"/habits",      icon:"🔁", label:"Habits",       sub:"Behavioural AI",     tag:"AI"   },
  { path:"/buddy",       icon:"💬", label:"Gym Buddy",    sub:"AI companion",       tag:"LIVE" },
  { path:"/performance", icon:"📈", label:"Performance",  sub:"Motion scoring",     tag:"AI"   },
  { path:"/recommender", icon:"🗺", label:"Recommender",  sub:"Gyms & plans",       tag:"AI"   },
];

const TAG = {
  LIVE: { bg:"#00ff8810", border:"#00ff8825", color:"#00ff88" },
  IoT:  { bg:"#00eeff10", border:"#00eeff25", color:"#00eeff" },
  AI:   { bg:"#bf00ff10", border:"#bf00ff25", color:"#bf00ff" },
};

export default function Layout() {
  const { theme, themeKey, setThemeKey, THEMES } = useTheme();
  const [online,      setOnline]      = useState(false);
  const [picker,      setPicker]      = useState(false);
  const [xp,          setXp]          = useState(0);
  const [collapsed,   setCollapsed]   = useState(false);
  const location = useLocation();
  const current  = NAV.find(n => location.pathname.startsWith(n.path));
  const pickerRef = useRef(null);

  // Close picker on outside click
  useEffect(() => {
    const handler = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) setPicker(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Health check every 4s
  useEffect(() => {
    const check = () => checkHealth().then(() => setOnline(true)).catch(() => setOnline(false));
    check();
    const t = setInterval(check, 4000);
    return () => clearInterval(t);
  }, []);

  // XP from reps (5 each) + calories (2 each)
  useEffect(() => {
    if (!online) return;
    const t = setInterval(() => {
      getStats()
        .then(s => setXp(Math.floor((s.reps || 0) * 5 + (s.calories || 0) * 2)))
        .catch(() => {});
    }, 3000);
    return () => clearInterval(t);
  }, [online]);

  const level  = Math.floor(xp / 100) + 1;
  const xpPct  = xp % 100;

  return (
    <div className="flex h-screen overflow-hidden" style={{ background:"#030305" }}>

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <aside
        className="flex-shrink-0 flex flex-col transition-all duration-300"
        style={{
          width: collapsed ? "64px" : "220px",
          background:"#07070f",
          borderRight:"1px solid #0f0f1e",
        }}>

        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 flex-shrink-0"
             style={{ borderBottom:"1px solid #0f0f1e" }}>
          <div className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center font-black text-sm"
               style={{ background:theme.accentDim, border:`1px solid ${theme.accentBorder}`,
                        color:theme.accent, boxShadow:theme.glow, fontFamily:"'DM Mono',monospace" }}>
            G
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-black text-sm tracking-tight leading-none" style={{ color:theme.accent }}>GymAI</p>
              <p className="text-[9px] mt-0.5 mono" style={{ color:"#33334a" }}>v2.1 · 7 modules</p>
            </div>
          )}
          <button onClick={() => setCollapsed(c => !c)}
            className="ml-auto flex-shrink-0 w-5 h-5 flex items-center justify-center rounded"
            style={{ color:"#33334a" }}>
            {collapsed ? "›" : "‹"}
          </button>
        </div>

        {/* XP bar */}
        {!collapsed && (
          <div className="px-4 py-3 flex-shrink-0" style={{ borderBottom:"1px solid #0f0f1e" }}>
            <div className="flex justify-between mb-1">
              <span className="text-[10px] font-bold mono" style={{ color:theme.accent }}>LVL {level}</span>
              <span className="text-[10px] mono" style={{ color:"#33334a" }}>{xpPct}/100 XP</span>
            </div>
            <div className="h-0.5 rounded-full overflow-hidden" style={{ background:"#0f0f1e" }}>
              <div className="h-full rounded-full transition-all duration-700"
                   style={{ width:`${xpPct}%`, background:theme.accent, boxShadow:`0 0 8px ${theme.accent}` }} />
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {NAV.map(({ path, icon, label, sub, tag }) => {
            const active = location.pathname.startsWith(path);
            const tc     = TAG[tag];
            return (
              <NavLink key={path} to={path} title={collapsed ? label : undefined}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition-all duration-150 group w-full"
                style={active
                  ? { background:theme.accentDim, border:`1px solid ${theme.accentBorder}` }
                  : { background:"transparent", border:"1px solid transparent" }}
                onMouseEnter={e => { if(!active){ e.currentTarget.style.background="#ffffff06"; e.currentTarget.style.borderColor="#ffffff0a"; }}}
                onMouseLeave={e => { if(!active){ e.currentTarget.style.background="transparent"; e.currentTarget.style.borderColor="transparent"; }}}>
                <span className="text-base w-5 flex-shrink-0 text-center">{icon}</span>
                {!collapsed && (
                  <>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-semibold leading-none truncate"
                         style={{ color: active ? theme.accent : "#9999b5" }}>{label}</p>
                      <p className="text-[9px] mt-0.5 truncate" style={{ color: active ? theme.accentBorder : "#33334a" }}>{sub}</p>
                    </div>
                    <span className="text-[8px] px-1.5 py-0.5 rounded font-bold flex-shrink-0 mono"
                          style={{ background:tc.bg, border:`1px solid ${tc.border}`, color:tc.color }}>
                      {tag}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Theme picker */}
        {!collapsed && (
          <div className="px-2 py-2 flex-shrink-0 relative" ref={pickerRef}
               style={{ borderTop:"1px solid #0f0f1e" }}>
            <button onClick={() => setPicker(p => !p)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs transition-all"
              style={{ background:"#0c0c18", border:"1px solid #0f0f1e", color:"#666680" }}>
              <div className="w-2 h-2 rounded-full flex-shrink-0"
                   style={{ background:theme.accent, boxShadow:theme.glow }} />
              <span className="flex-1 text-left text-[11px]">{theme.name}</span>
              <span className="text-[9px]">{picker?"▲":"▼"}</span>
            </button>
            {picker && (
              <div className="absolute bottom-full left-2 right-2 mb-1 rounded-xl overflow-hidden shadow-2xl"
                   style={{ background:"#0c0c18", border:"1px solid #0f0f1e" }}>
                {Object.entries(THEMES).map(([key, t]) => (
                  <button key={key}
                    onClick={() => { setThemeKey(key); setPicker(false); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs transition-all hover:bg-white/5"
                    style={themeKey===key
                      ? { background:t.accentDim, color:t.accent }
                      : { color:"#666680" }}>
                    <div className="w-2 h-2 rounded-full flex-shrink-0"
                         style={{ background:t.accent, boxShadow:`0 0 6px ${t.accent}` }} />
                    <span className="flex-1 text-left">{t.name}</span>
                    {themeKey===key && <span className="text-[10px]">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Status */}
        <div className={`flex items-center gap-2 px-4 pb-4 flex-shrink-0 ${collapsed?"justify-center":""}`}>
          <div className="w-1.5 h-1.5 rounded-full flex-shrink-0 pulse-dot"
               style={{ background: online?"#00ff88":"#ff3344",
                        boxShadow:  online?"0 0 6px #00ff88":"0 0 6px #ff3344" }} />
          {!collapsed && (
            <span className="text-[10px] mono" style={{ color:"#33334a" }}>
              {online ? "backend online" : "offline"}
            </span>
          )}
        </div>
      </aside>

      {/* ── Main area ───────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Topbar */}
        <header className="flex-shrink-0 flex items-center px-6 gap-4"
                style={{ height:"52px", background:"#07070f", borderBottom:"1px solid #0f0f1e" }}>
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-lg flex-shrink-0">{current?.icon ?? "⚡"}</span>
            <div className="min-w-0">
              <p className="font-bold text-sm leading-none truncate" style={{ color:theme.accent }}>
                {current?.label ?? "GymAI"}
              </p>
              <p className="text-[10px] mono leading-none mt-0.5 truncate" style={{ color:"#33334a" }}>
                {current?.sub ?? ""}
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-3 flex-shrink-0">
            <span className="hidden sm:flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full mono"
              style={online
                ? { background:"#00ff8808", border:"1px solid #00ff8820", color:"#00ff88" }
                : { background:"#ff334408", border:"1px solid #ff334420", color:"#ff3344" }}>
              <span className="w-1 h-1 rounded-full inline-block"
                    style={{ background: online?"#00ff88":"#ff3344" }} />
              {online ? "live" : "offline"}
            </span>
            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold mono"
                 style={{ background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, color:theme.accent }}>
              {level}
            </div>
          </div>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto" style={{ background:"#030305" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
