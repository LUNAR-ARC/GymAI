import { useState, useRef, useEffect } from "react";
import { useTheme } from "../ThemeContext";
import { dieticianChat } from "../api/trainerApi";
import { Card, Bubble, ChatInput, TypingDots, SectionLabel, PillBtn } from "../components/ui";

const QUICK = [
  "Build me a 1500 kcal weight loss meal plan",
  "Best foods for muscle building?",
  "Weekly grocery list for a vegetarian athlete",
  "What to eat before and after a workout?",
  "How many calories to bulk efficiently?",
];

const FEATURES = [
  ["🥗", "Diet Plans",    "Personalised by BMI & goals"],
  ["🔥", "Calorie Coach", "Macro tracking & burn rate"],
  ["🛒", "Grocery Lists", "Smart weekly shopping"],
];

export default function DieticianPage() {
  const { theme } = useTheme();
  const [messages, setMessages] = useState([
    { role:"assistant", content:"Hi! I'm your AI Dietician — powered by Groq llama-3.3-70b.\n\nShare your weight goal, dietary preferences, and BMI and I'll build a personalised plan instantly." }
  ]);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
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
      const { reply } = await dieticianChat(next.map(m => ({ role:m.role, content:m.content })));
      setMessages(m => [...m, { role:"assistant", content:reply }]);
    } catch {
      setMessages(m => [...m, { role:"assistant", content:"Connection error — is the backend running?" }]);
    } finally { setLoading(false); }
  };

  return (
    <div className="flex flex-col p-4 gap-3 max-w-3xl mx-auto" style={{ height:"calc(100vh - 52px)" }}>

      {/* Feature row */}
      <div className="grid grid-cols-3 gap-2 flex-shrink-0 fade-up">
        {FEATURES.map(([e, t, s]) => (
          <Card key={t} className="flex items-center gap-3">
            <span className="text-xl flex-shrink-0">{e}</span>
            <div>
              <p className="text-xs font-bold" style={{ color:"#ccccdd" }}>{t}</p>
              <p className="text-[10px] mono" style={{ color:"#33334a" }}>{s}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Quick prompts */}
      <div className="flex flex-wrap gap-1.5 flex-shrink-0 fade-up fade-up-1">
        {QUICK.map(q => (
          <PillBtn key={q} active={false} onClick={() => send(q)} disabled={loading}>
            {q}
          </PillBtn>
        ))}
      </div>

      {/* Chat */}
      <div className="flex-1 flex flex-col rounded-2xl overflow-hidden min-h-0 fade-up fade-up-2"
           style={{ background:"#07070f", border:"1px solid #0f0f1e" }}>

        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-2.5 flex-shrink-0"
             style={{ borderBottom:"1px solid #0f0f1e" }}>
          <span className="text-sm">🥗</span>
          <p className="text-xs font-bold" style={{ color:"#ccccdd" }}>AI Dietician</p>
          <span className="text-[10px] mono ml-1 px-2 py-0.5 rounded"
                style={{ background:"#bf00ff10", border:"1px solid #bf00ff25", color:"#bf00ff" }}>
            groq
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full pulse-dot" style={{ background:"#00ff88", boxShadow:"0 0 6px #00ff88" }} />
            <span className="text-[10px] mono" style={{ color:"#00ff88" }}>online</span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m, i) => (
            <div key={i} className="fade-up">
              <Bubble role={m.role} content={m.content} avatar="D" />
            </div>
          ))}
          {loading && (
            <div className="flex gap-2">
              <div className="w-6 h-6 rounded-lg flex-shrink-0 flex items-center justify-center text-xs mono"
                   style={{ background:"#0f0f1e", color:"#666680" }}>D</div>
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
          placeholder="Ask about diet, macros, meal plans..."
          disabled={loading}
        />
      </div>
    </div>
  );
}
