import { useTheme } from "../ThemeContext";

export default function FeedbackPanel({ text, goodForm }) {
  const { theme } = useTheme();
  if (!text) return null;
  const good = goodForm !== false;
  return (
    <div className="rounded-xl px-4 py-3 flex items-center gap-3 text-sm"
         style={good ? {
           background: `${theme.accentDim}`,
           border:     `1px solid ${theme.accentBorder}`,
           color:      theme.accent,
         } : {
           background: "#ff333315",
           border:     "1px solid #ff333330",
           color:      "#ff6666",
         }}>
      <div className="w-2 h-2 rounded-full flex-shrink-0"
           style={{ background: good ? theme.accent : "#ff4444",
                    boxShadow:  good ? theme.glow : "0 0 6px #ff4444" }} />
      <span>{text}</span>
    </div>
  );
}
