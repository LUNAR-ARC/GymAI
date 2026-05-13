import { useTheme } from "../ThemeContext";

export default function StatsBar({ calories, phase, angle, sessionComplete }) {
  const { theme } = useTheme();

  const cards = [
    { label:"Calories", value: calories != null ? `${calories}` : "0", unit:"kcal", color:"#ff8c33" },
    { label:"Phase",    value: phase ? phase.charAt(0).toUpperCase()+phase.slice(1) : "—", unit:"", color: theme.accent },
    { label:"Angle",    value: angle != null ? `${angle}` : "—", unit: angle!=null?"°":"", color:"#ffe600" },
  ];

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-3 gap-2">
        {cards.map(({ label, value, unit, color }) => (
          <div key={label} className="rounded-xl p-3 text-center"
               style={{ background:"#0a0a12", border:"1px solid #1a1a2e" }}>
            <p className="text-[9px] uppercase tracking-widest mb-1" style={{ color:"#555577" }}>{label}</p>
            <p className="text-xl font-bold leading-none" style={{ color }}>
              {value}<span className="text-xs font-normal">{unit}</span>
            </p>
          </div>
        ))}
      </div>
      {sessionComplete && (
        <div className="rounded-xl px-4 py-3 text-center text-sm font-semibold"
             style={{ background: theme.accentDim, border:`1px solid ${theme.accentBorder}`,
                      color: theme.accent, boxShadow: theme.glow }}>
          Session Complete!
        </div>
      )}
    </div>
  );
}
