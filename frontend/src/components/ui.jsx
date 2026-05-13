import { useTheme } from "../ThemeContext";

/* ── Card ───────────────────────────────────────────────────────────────── */
export function Card({ children, accent = false, className = "", style = {} }) {
  const { theme } = useTheme();
  return (
    <div className={`rounded-2xl p-4 ${className}`}
         style={{
           background: "#07070f",
           border: accent ? `1px solid ${theme.accentBorder}` : "1px solid #0f0f1e",
           ...style,
         }}>
      {children}
    </div>
  );
}

/* ── StatBox ────────────────────────────────────────────────────────────── */
export function StatBox({ label, value, unit = "", color, sub, mono = true }) {
  const { theme } = useTheme();
  const c = color || theme.accent;
  return (
    <div className="rounded-xl p-4 flex flex-col gap-1"
         style={{ background:"#0c0c18", border:"1px solid #0f0f1e" }}>
      <p className="text-[9px] uppercase tracking-[0.15em]" style={{ color:"#33334a" }}>{label}</p>
      {value != null
        ? <p className={`text-3xl font-black leading-none ${mono?"mono":""}`} style={{ color:c }}>
            {value}<span className="text-sm font-normal ml-0.5" style={{ color:"#33334a" }}>{unit}</span>
          </p>
        : <p className="text-lg mono" style={{ color:"#1c1c30" }}>—</p>
      }
      {sub && <p className="text-[10px] mono" style={{ color:"#33334a" }}>{sub}</p>}
    </div>
  );
}

/* ── EmptyState ─────────────────────────────────────────────────────────── */
export function EmptyState({ icon, title, sub }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3">
      <span className="text-4xl opacity-30">{icon}</span>
      <p className="text-sm font-semibold" style={{ color:"#444460" }}>{title}</p>
      {sub && <p className="text-xs mono text-center max-w-xs" style={{ color:"#2a2a42" }}>{sub}</p>}
    </div>
  );
}

/* ── Spinner ────────────────────────────────────────────────────────────── */
export function Spinner() {
  const { theme } = useTheme();
  return (
    <div className="flex items-center justify-center py-8">
      <div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin"
           style={{ borderColor: theme.accentBorder, borderTopColor:"transparent" }} />
    </div>
  );
}

/* ── TypingDots ─────────────────────────────────────────────────────────── */
export function TypingDots() {
  return (
    <span className="inline-flex gap-1 items-center">
      <span className="w-1.5 h-1.5 rounded-full bg-current dot-1" />
      <span className="w-1.5 h-1.5 rounded-full bg-current dot-2" />
      <span className="w-1.5 h-1.5 rounded-full bg-current dot-3" />
    </span>
  );
}

/* ── SectionLabel ────────────────────────────────────────────────────────── */
export function SectionLabel({ children }) {
  return (
    <p className="text-[9px] uppercase tracking-[0.15em] mono mb-2" style={{ color:"#33334a" }}>
      {children}
    </p>
  );
}

/* ── Pill button ─────────────────────────────────────────────────────────── */
export function PillBtn({ active, onClick, children, disabled = false }) {
  const { theme } = useTheme();
  return (
    <button onClick={onClick} disabled={disabled}
      className="text-xs px-3 py-1.5 rounded-lg transition-all disabled:opacity-40"
      style={active
        ? { background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, color:theme.accent }
        : { background:"#0c0c18", border:"1px solid #0f0f1e", color:"#666680" }}>
      {children}
    </button>
  );
}

/* ── ChatInput ───────────────────────────────────────────────────────────── */
export function ChatInput({ value, onChange, onSend, placeholder, disabled }) {
  const { theme } = useTheme();
  return (
    <div className="flex gap-2 p-3 flex-shrink-0" style={{ borderTop:"1px solid #0f0f1e" }}>
      <input value={value} onChange={onChange}
        onKeyDown={e => e.key === "Enter" && !e.shiftKey && onSend()}
        placeholder={placeholder}
        disabled={disabled}
        className="flex-1 px-4 py-2.5 rounded-xl text-sm focus:outline-none mono disabled:opacity-40"
        style={{ background:"#0c0c18", border:"1px solid #0f0f1e", color:"#e2e2ef" }}
        onFocus={e => e.target.style.borderColor = theme.accentBorder}
        onBlur={e  => e.target.style.borderColor = "#0f0f1e"} />
      <button onClick={onSend} disabled={disabled || !value.trim()}
        className="px-4 py-2.5 rounded-xl text-xs font-bold mono transition-all disabled:opacity-40 flex-shrink-0"
        style={{ background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, color:theme.accent }}>
        send
      </button>
    </div>
  );
}

/* ── Bubble ──────────────────────────────────────────────────────────────── */
export function Bubble({ role, content, avatar }) {
  const { theme } = useTheme();
  const isUser = role === "user";
  return (
    <div className={`flex gap-2 ${isUser ? "flex-row-reverse" : ""}`}>
      <div className="w-6 h-6 rounded-lg flex-shrink-0 flex items-center justify-center text-xs mono mt-0.5"
           style={isUser
             ? { background:theme.accentDim, color:theme.accent, border:`1px solid ${theme.accentBorder}` }
             : { background:"#0f0f1e", color:"#666680" }}>
        {isUser ? "U" : avatar}
      </div>
      <div className="max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line"
           style={isUser
             ? { background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, color:theme.accentText }
             : { background:"#0c0c18", border:"1px solid #0f0f1e", color:"#ccccdd" }}>
        {content}
      </div>
    </div>
  );
}

/* ── Toast notification ──────────────────────────────────────────────────── */
export function Toast({ msg, type = "success" }) {
  const { theme } = useTheme();
  if (!msg) return null;
  const colors = {
    success: { bg:theme.accentDim, border:theme.accentBorder, color:theme.accent },
    error:   { bg:"#ff334410",     border:"#ff334430",         color:"#ff3344"   },
    warn:    { bg:"#ffaa0010",     border:"#ffaa0030",         color:"#ffaa00"   },
  };
  const c = colors[type] || colors.success;
  return (
    <div className="fixed bottom-4 right-4 z-50 px-4 py-3 rounded-xl text-sm mono fade-up"
         style={{ background:c.bg, border:`1px solid ${c.border}`, color:c.color, maxWidth:"320px" }}>
      {msg}
    </div>
  );
}
