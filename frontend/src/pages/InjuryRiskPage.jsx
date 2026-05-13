import { useState, useEffect, useCallback } from "react";
import axios from "axios";

const BASE = "http://localhost:8000";

// ─── colour helpers ────────────────────────────────────────────────────────────
const RISK_COLOR = {
  LOW:      { bar: "#22c55e", badge: "rgba(34,197,94,0.15)",  text: "#16a34a" },
  MODERATE: { bar: "#f59e0b", badge: "rgba(245,158,11,0.15)", text: "#d97706" },
  HIGH:     { bar: "#ef4444", badge: "rgba(239,68,68,0.15)",  text: "#dc2626" },
  UNKNOWN:  { bar: "#6b7280", badge: "rgba(107,114,128,0.1)", text: "#6b7280" },
};

// ─── small reusable UI pieces ─────────────────────────────────────────────────
function SignalBar({ label, value, max = 100, unit = "%" }) {
  const pct = Math.min(100, (value / max) * 100);
  const color = pct > 60 ? "#ef4444" : pct > 30 ? "#f59e0b" : "#22c55e";
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{label}</span>
        <span style={{ fontSize: 12, fontWeight: 500, color }}>
          {value}{unit}
        </span>
      </div>
      <div style={{
        height: 6, borderRadius: 3,
        background: "var(--color-background-tertiary)",
        overflow: "hidden",
      }}>
        <div style={{
          width: `${pct}%`, height: "100%",
          background: color, borderRadius: 3,
          transition: "width 0.6s ease",
        }} />
      </div>
    </div>
  );
}

function Pill({ text, color = "#6b7280", bg = "rgba(107,114,128,0.1)" }) {
  return (
    <span style={{
      display: "inline-block",
      padding: "3px 10px",
      borderRadius: 20,
      fontSize: 12,
      fontWeight: 500,
      background: bg,
      color,
      marginRight: 6,
      marginBottom: 6,
    }}>{text}</span>
  );
}

function Card({ children, style = {} }) {
  return (
    <div style={{
      background: "var(--color-background-primary)",
      border: "0.5px solid var(--color-border-tertiary)",
      borderRadius: 12,
      padding: "20px 24px",
      ...style,
    }}>
      {children}
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <p style={{
      fontSize: 11,
      fontWeight: 500,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      color: "var(--color-text-tertiary)",
      margin: "0 0 14px",
    }}>{children}</p>
  );
}

// ─── main page ────────────────────────────────────────────────────────────────
export default function InjuryRiskPage() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const [lastRun, setLastRun] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const fetchRisk = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${BASE}/api/injury-risk`);
      setData(res.data);
      setLastRun(new Date());
    } catch (e) {
      setError(e.message || "Could not reach backend.");
    } finally {
      setLoading(false);
    }
  }, []);

  // auto-refresh every 60 s when toggled on
  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(fetchRisk, 60_000);
    return () => clearInterval(id);
  }, [autoRefresh, fetchRisk]);

  // fetch on mount
  useEffect(() => { fetchRisk(); }, [fetchRisk]);

  const risk   = data?.risk_level ?? "UNKNOWN";
  const colors = RISK_COLOR[risk] ?? RISK_COLOR.UNKNOWN;
  const sig    = data?.signals ?? {};

  return (
    <div style={{ maxWidth: 780, margin: "0 auto", padding: "24px 16px" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 500 }}>Injury risk</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--color-text-secondary)" }}>
            AI analysis of your current session · powered by Groq
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--color-text-secondary)", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={e => setAutoRefresh(e.target.checked)}
              style={{ accentColor: "var(--color-text-info)" }}
            />
            Auto-refresh
          </label>
          <button
            onClick={fetchRisk}
            disabled={loading}
            style={{
              padding: "8px 18px", borderRadius: 8, fontSize: 13, fontWeight: 500,
              background: loading ? "var(--color-background-secondary)" : "var(--color-background-info)",
              color: "var(--color-text-info)",
              border: "0.5px solid var(--color-border-info)",
              cursor: loading ? "default" : "pointer",
              transition: "opacity 0.2s",
            }}
          >
            {loading ? "Analysing…" : "Re-analyse"}
          </button>
        </div>
      </div>

      {error && (
        <div style={{
          padding: "12px 16px", borderRadius: 8, marginBottom: 20,
          background: "var(--color-background-danger)",
          border: "0.5px solid var(--color-border-danger)",
          color: "var(--color-text-danger)", fontSize: 13,
        }}>
          {error} — is the backend running on port 8000?
        </div>
      )}

      {/* ── Risk level hero ── */}
      {data && (
        <>
          <Card style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>

              {/* Score ring (CSS-only) */}
              <div style={{ position: "relative", width: 88, height: 88, flexShrink: 0 }}>
                <svg viewBox="0 0 88 88" width="88" height="88" style={{ transform: "rotate(-90deg)" }}>
                  <circle cx="44" cy="44" r="36" fill="none" stroke="var(--color-background-tertiary)" strokeWidth="8"/>
                  <circle
                    cx="44" cy="44" r="36" fill="none"
                    stroke={colors.bar}
                    strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 36}`}
                    strokeDashoffset={`${2 * Math.PI * 36 * (1 - (data.risk_score ?? 0) / 100)}`}
                    strokeLinecap="round"
                    style={{ transition: "stroke-dashoffset 0.8s ease" }}
                  />
                </svg>
                <div style={{
                  position: "absolute", inset: 0,
                  display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center",
                }}>
                  <span style={{ fontSize: 20, fontWeight: 500, color: colors.text, lineHeight: 1 }}>
                    {data.risk_score ?? 0}
                  </span>
                  <span style={{ fontSize: 10, color: "var(--color-text-tertiary)" }}>/ 100</span>
                </div>
              </div>

              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <span style={{
                    padding: "4px 12px", borderRadius: 20,
                    background: colors.badge, color: colors.text,
                    fontSize: 13, fontWeight: 500,
                  }}>{risk} RISK</span>
                  {data.should_stop && (
                    <span style={{
                      padding: "4px 12px", borderRadius: 20,
                      background: "rgba(239,68,68,0.15)", color: "#dc2626",
                      fontSize: 13, fontWeight: 500,
                    }}>Stop recommended</span>
                  )}
                </div>
                <p style={{ margin: "0 0 6px", fontSize: 15, color: "var(--color-text-primary)" }}>
                  {data.coach_message}
                </p>
                <p style={{ margin: 0, fontSize: 12, color: "var(--color-text-tertiary)" }}>
                  Primary signal: <strong>{data.primary_signal}</strong>
                </p>
              </div>

              {lastRun && (
                <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", alignSelf: "flex-start" }}>
                  {lastRun.toLocaleTimeString()}
                </div>
              )}
            </div>
          </Card>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, marginBottom: 16 }}>

            {/* ── Raw signals ── */}
            <Card>
              <SectionTitle>Session signals</SectionTitle>
              <SignalBar label="Form degradation"      value={sig.form_drop_pct ?? 0} />
              <SignalBar label="ROM compression"       value={sig.rom_compression_pct ?? 0} />
              <SignalBar label="Rep pace slowdown"     value={sig.pace_degradation_pct ?? 0} />
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                <SectionTitle>Physiological</SectionTitle>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <Pill
                    text={`HR: ${sig.heart_rate ?? "—"} bpm`}
                    color={sig.hr_elevated ? "#dc2626" : "#16a34a"}
                    bg={sig.hr_elevated ? "rgba(239,68,68,0.12)" : "rgba(34,197,94,0.12)"}
                  />
                  <Pill
                    text={`Sleep: ${sig.sleep_score ?? "—"}/100`}
                    color={sig.poor_sleep ? "#d97706" : "#16a34a"}
                    bg={sig.poor_sleep ? "rgba(245,158,11,0.12)" : "rgba(34,197,94,0.12)"}
                  />
                  <Pill
                    text={`Active: ${sig.active_minutes ?? "—"} min`}
                    color={sig.overactive_day ? "#d97706" : "var(--color-text-secondary)"}
                    bg={sig.overactive_day ? "rgba(245,158,11,0.12)" : "var(--color-background-secondary)"}
                  />
                  <Pill
                    text={`Volume: ${sig.total_reps_session ?? 0} reps`}
                    color={sig.high_volume ? "#dc2626" : "var(--color-text-secondary)"}
                    bg={sig.high_volume ? "rgba(239,68,68,0.12)" : "var(--color-background-secondary)"}
                  />
                </div>
              </div>
            </Card>

            {/* ── Risks + recommendations ── */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

              {(data.injury_risks?.length ?? 0) > 0 && (
                <Card>
                  <SectionTitle>Identified risks</SectionTitle>
                  {data.injury_risks.map((r, i) => (
                    <div key={i} style={{
                      display: "flex", alignItems: "flex-start", gap: 10,
                      marginBottom: i < data.injury_risks.length - 1 ? 10 : 0,
                    }}>
                      <div style={{
                        width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
                        background: colors.bar, marginTop: 6,
                      }}/>
                      <span style={{ fontSize: 13, color: "var(--color-text-primary)" }}>{r}</span>
                    </div>
                  ))}
                </Card>
              )}

              {(data.recommendations?.length ?? 0) > 0 && (
                <Card>
                  <SectionTitle>Recommendations</SectionTitle>
                  {data.recommendations.map((r, i) => (
                    <div key={i} style={{
                      display: "flex", alignItems: "flex-start", gap: 10,
                      marginBottom: i < data.recommendations.length - 1 ? 10 : 0,
                    }}>
                      <div style={{
                        width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
                        background: "var(--color-background-success)",
                        border: "0.5px solid var(--color-border-success)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 10, color: "var(--color-text-success)", fontWeight: 600,
                      }}>{i + 1}</div>
                      <span style={{ fontSize: 13, color: "var(--color-text-primary)" }}>{r}</span>
                    </div>
                  ))}
                </Card>
              )}
            </div>
          </div>

          {/* ── Exercise context ── */}
          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>Exercise analysed:</span>
              <span style={{
                padding: "3px 10px", borderRadius: 6,
                background: "var(--color-background-secondary)",
                fontSize: 13, fontWeight: 500,
                color: "var(--color-text-primary)",
                textTransform: "capitalize",
              }}>{sig.current_exercise?.replace(/_/g, " ") || "—"}</span>
              <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--color-text-tertiary)" }}>
                Analysis updates each time you click Re-analyse or auto-refresh is on
              </span>
            </div>
          </Card>
        </>
      )}

      {!data && !loading && !error && (
        <Card style={{ textAlign: "center", padding: 48 }}>
          <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>
            No data yet — start a workout in the Trainer tab first.
          </p>
        </Card>
      )}

      {loading && !data && (
        <Card style={{ textAlign: "center", padding: 48 }}>
          <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>Analysing your session…</p>
        </Card>
      )}
    </div>
  );
}
