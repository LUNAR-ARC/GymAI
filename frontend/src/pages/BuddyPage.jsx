import { useState, useRef, useEffect } from "react";
import { useTheme } from "../ThemeContext";
import { buddyChat } from "../api/trainerApi";
import { Card, Bubble, ChatInput, TypingDots, PillBtn } from "../components/ui";

const QUICK = [
  "Motivate me right now!",
  "I feel like skipping today",
  "How am I doing this week?",
  "Give me a challenge!",
  "I just crushed my workout!",
];

const MOODS = [
  { label:"Pumped",  emoji:"😤", color:"#ff8c33" },
  { label:"Good",    emoji:"😊", color:"#00ff88" },
  { label:"Meh",     emoji:"😐", color:"#ffe600" },
  { label:"Tired",   emoji:"😩", color:"#00eeff" },
  { label:"Stressed",emoji:"😤", color:"#ff2d78" },
];

export default function BuddyPage() {
  const { theme } = useTheme();
  const [messages, setMessages] = useState([
    { role:"assistant", content:"Hey champion! 💪\n\nI'm your AI Gym Buddy — I track how you're feeling, celebrate your wins, and push you through tough days.\n\nHow are you feeling today?" }
  ]);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const [mood,    setMood]    = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior:"smooth" });
  }, [messages, loading]);

  const send = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    const next = [...messages, { role:"user", content:msg }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const { reply } = await buddyChat(next.map(m => ({ role:m.role, content:m.content })));
      setMessages(m => [...m, { role:"assistant", content:reply }]);
    } catch {
      setMessages(m => [...m, { role:"assistant", content:"I'm here for you! (Backend connection issue)" }]);
    } finally { setLoading(false); }
  };

  const pickMood = (m) => {
    setMood(m.label);
    send(`My mood today: ${m.label}`);
  };

  return (
    <div className="flex flex-col p-4 gap-3 max-w-3xl mx-auto" style={{ height:"calc(100vh - 52px)" }}>

      {/* Buddy card */}
      <Card accent className="flex items-center gap-3 flex-shrink-0 fade-up">
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
             style={{ background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, boxShadow:theme.glow }}>
          💪
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold" style={{ color:theme.accent }}>AI Gym Buddy</p>
          <p className="text-[10px] mono" style={{ color:"#33334a" }}>
            sentiment analysis · motivation engine · personalised guidance
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <div className="w-1.5 h-1.5 rounded-full pulse-dot" style={{ background:theme.accent, boxShadow:theme.glow }} />
          <span className="text-[10px] mono" style={{ color:theme.accent }}>active</span>
        </div>
      </Card>

      {/* Mood + quick row */}
      <div className="flex flex-wrap gap-1.5 flex-shrink-0 fade-up fade-up-1">
        {MOODS.map(m => (
          <button key={m.label} onClick={() => pickMood(m)} disabled={loading}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs mono transition-all disabled:opacity-40"
            style={mood === m.label
              ? { background:`${m.color}18`, border:`1px solid ${m.color}40`, color:m.color }
              : { background:"#0c0c18", border:"1px solid #0f0f1e", color:"#444460" }}>
            <span>{m.emoji}</span> {m.label}
          </button>
        ))}
        <div className="w-px self-stretch" style={{ background:"#0f0f1e" }} />
        {QUICK.map(q => (
          <PillBtn key={q} active={false} onClick={() => send(q)} disabled={loading}>
            {q}
          </PillBtn>
        ))}
      </div>

      {/* Chat */}
      <div className="flex-1 flex flex-col rounded-2xl overflow-hidden min-h-0 fade-up fade-up-2"
           style={{ background:"#07070f", border:"1px solid #0f0f1e" }}>
        <div className="flex items-center gap-2 px-4 py-2.5 flex-shrink-0"
             style={{ borderBottom:"1px solid #0f0f1e" }}>
          <span className="text-sm">💪</span>
          <p className="text-xs font-bold" style={{ color:"#ccccdd" }}>Gym Buddy</p>
          <span className="text-[10px] mono ml-1 px-2 py-0.5 rounded"
                style={{ background:"#bf00ff10", border:"1px solid #bf00ff25", color:"#bf00ff" }}>
            groq
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m, i) => (
            <div key={i} className="fade-up">
              <Bubble role={m.role} content={m.content} avatar="🤖" />
            </div>
          ))}
          {loading && (
            <div className="flex gap-2">
              <div className="w-6 h-6 rounded-lg flex-shrink-0 flex items-center justify-center"
                   style={{ background:"#0f0f1e" }}>🤖</div>
              <div className="px-4 py-2.5 rounded-2xl text-sm"
                   style={{ background:"#0c0c18", border:"1px solid #0f0f1e", color:"#666680" }}>
                <TypingDots />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <ChatInput
          value={input}
          onChange={e => setInput(e.target.value)}
          onSend={() => send()}
          placeholder="Talk to your buddy..."
          disabled={loading}
        />
      </div>
    </div>
  );
}
