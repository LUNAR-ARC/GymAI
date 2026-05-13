import { useState, useCallback } from "react";
import { useTheme } from "../ThemeContext";
import { getNearbyGyms, getWorkoutPlans } from "../api/trainerApi";
import { Card, SectionLabel, EmptyState, PillBtn, Toast } from "../components/ui";

const GOALS  = ["Lose weight","Build muscle","Improve endurance","Stay active","Flexibility","Rehabilitation"];
const LEVELS = ["Beginner","Intermediate","Advanced"];

/* ── Gym card ──────────────────────────────────────────────────────────────── */
function GymCard({ gym }) {
  const { theme } = useTheme();
  const dist = gym.distance_m >= 1000
    ? `${(gym.distance_m / 1000).toFixed(1)} km`
    : `${gym.distance_m} m`;
  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gym.name+" "+(gym.address||""))}&query_place_id=${gym.place_id||""}`;

  return (
    <a href={url} target="_blank" rel="noopener noreferrer"
       className="flex items-start gap-3 px-4 py-3.5 rounded-xl transition-all block no-underline"
       style={{ background:"#07070f", border:"1px solid #0f0f1e", textDecoration:"none" }}
       onMouseEnter={e => e.currentTarget.style.borderColor = theme.accentBorder}
       onMouseLeave={e => e.currentTarget.style.borderColor = "#0f0f1e"}>
      <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0"
           style={{ background:theme.accentDim, border:`1px solid ${theme.accentBorder}` }}>
        🏋️
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate" style={{ color:"#ccccdd" }}>{gym.name}</p>
        <p className="text-[11px] mono truncate mt-0.5" style={{ color:"#33334a" }}>{gym.address}</p>
        <div className="flex items-center gap-3 mt-1">
          {gym.rating != null && (
            <span className="text-[11px] mono" style={{ color:"#ffe600" }}>
              ★ {gym.rating}
              <span style={{ color:"#33334a" }}> ({gym.user_ratings||0})</span>
            </span>
          )}
          {gym.open_now != null && (
            <span className="text-[11px] mono" style={{ color: gym.open_now ? theme.accent : "#ff3344" }}>
              {gym.open_now ? "open now" : "closed"}
            </span>
          )}
        </div>
      </div>
      <div className="text-right flex-shrink-0 ml-2">
        <p className="text-sm font-black mono" style={{ color:theme.accent }}>{dist}</p>
        <p className="text-[9px] mono mt-0.5" style={{ color:"#33334a" }}>away ↗</p>
      </div>
    </a>
  );
}

/* ── Main ──────────────────────────────────────────────────────────────────── */
export default function RecommenderPage() {
  const { theme } = useTheme();
  const [tab,          setTab]          = useState("gyms");
  const [goal,         setGoal]         = useState("Build muscle");
  const [level,        setLevel]        = useState("Intermediate");
  const [plans,        setPlans]        = useState("");
  const [plansLoading, setPlansLoading] = useState(false);
  const [gyms,         setGyms]         = useState(null);
  const [gymsLoading,  setGymsLoading]  = useState(false);
  const [gymsError,    setGymsError]    = useState(null);
  const [locError,     setLocError]     = useState(null);
  const [toast,        setToast]        = useState({});

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast({}),3000); };

  const findGyms = useCallback(() => {
    setGymsLoading(true);
    setGymsError(null);
    setLocError(null);
    setGyms(null);

    if (!navigator.geolocation) {
      setLocError("Your browser does not support geolocation.");
      setGymsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const result = await getNearbyGyms(pos.coords.latitude, pos.coords.longitude, 3000);
          if (result.error === "no_api_key") {
            setGymsError("api_key_missing");
          } else if (result.error) {
            setGymsError(result.message || "Failed to fetch gyms.");
          } else {
            setGyms(result);
            if (result.count === 0) showToast("No gyms found within 3 km","warn");
          }
        } catch {
          setGymsError("Could not reach backend. Is it running?");
        }
        setGymsLoading(false);
      },
      (err) => {
        setLocError(
          err.code === 1
            ? "Location access denied. Click the lock icon in your browser's address bar and allow location."
            : "Could not get your location. Please try again."
        );
        setGymsLoading(false);
      },
      { timeout:10000, enableHighAccuracy:false }
    );
  }, []);

  const getPlans = async () => {
    setPlansLoading(true);
    setPlans("");
    try {
      const { plans:p } = await getWorkoutPlans(goal, level);
      setPlans(p || "No plans returned.");
    } catch {
      setPlans("Error — check backend connection.");
    } finally { setPlansLoading(false); }
  };

  return (
    <div className="p-4 space-y-4 max-w-3xl">
      {toast.msg && <Toast msg={toast.msg} type={toast.type} />}

      {/* Tabs */}
      <div className="flex gap-2 fade-up">
        {[["gyms","🏋️ Nearby Gyms"],["plans","📋 Workout Plans"]].map(([t,l]) => (
          <button key={t} onClick={() => setTab(t)}
            className="px-4 py-2 rounded-xl text-xs font-bold mono transition-all"
            style={tab===t
              ? { background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, color:theme.accent }
              : { background:"#07070f", border:"1px solid #0f0f1e", color:"#444460" }}>
            {l}
          </button>
        ))}
      </div>

      {/* ── Gyms tab ─────────────────────────────────────────────────────── */}
      {tab === "gyms" && (
        <div className="space-y-3 fade-up">

          {/* Info */}
          <Card>
            <p className="text-xs font-semibold" style={{ color:"#ccccdd" }}>
              Find real gyms near your current location
            </p>
            <p className="text-[11px] mono mt-1" style={{ color:"#33334a" }}>
              Uses Google Places API · your location is sent to Google only, not stored by GymAI.
            </p>
          </Card>

          {/* API key missing */}
          {gymsError === "api_key_missing" && (
            <div className="rounded-xl p-4 space-y-3"
                 style={{ background:"#120800", border:"1px solid #ff8c3320" }}>
              <p className="text-sm font-bold" style={{ color:"#ff8c33" }}>
                Google Places API key required
              </p>
              <p className="text-xs mono" style={{ color:"#888899" }}>
                To show real nearby gyms you need a free Google API key. Free tier = 200 USD/month credit, more than enough.
              </p>
              <div className="rounded-xl p-3 space-y-1 mono text-xs"
                   style={{ background:"#0c0c18", border:"1px solid #0f0f1e", color:"#ccccdd" }}>
                <p>1. Go to <span style={{ color:theme.accent }}>console.cloud.google.com</span></p>
                <p>2. Create or select a project</p>
                <p>3. Enable <span style={{ color:theme.accent }}>Places API</span></p>
                <p>4. APIs &amp; Services → Credentials → Create API Key</p>
                <p>5. Open <span style={{ color:theme.accent }}>GymAI/.env</span> and add:</p>
                <p className="pl-4" style={{ color:"#00ff88" }}>GOOGLE_PLACES_API_KEY=your_key_here</p>
                <p>6. Restart: <span style={{ color:"#00ff88" }}>python api/app.py</span></p>
              </div>
            </div>
          )}

          {/* Other errors */}
          {gymsError && gymsError !== "api_key_missing" && (
            <div className="rounded-xl px-4 py-3"
                 style={{ background:"#120000", border:"1px solid #ff334420" }}>
              <p className="text-sm mono" style={{ color:"#ff6666" }}>{gymsError}</p>
            </div>
          )}

          {/* Location denied */}
          {locError && (
            <div className="rounded-xl px-4 py-3"
                 style={{ background:"#120800", border:"1px solid #ffaa0020" }}>
              <p className="text-sm mono" style={{ color:"#ffaa00" }}>{locError}</p>
            </div>
          )}

          {/* Find button */}
          <button onClick={findGyms} disabled={gymsLoading}
            className="w-full py-3 rounded-xl text-sm font-bold mono transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, color:theme.accent }}>
            {gymsLoading
              ? <><span className="animate-spin inline-block mr-1">◌</span>locating gyms near you...</>
              : "📍 find gyms near me"
            }
          </button>

          {/* Results */}
          {gyms && (
            <div className="space-y-2">
              <p className="text-[11px] mono" style={{ color:"#33334a" }}>
                {gyms.count} gym{gyms.count!==1?"s":""} found within 3 km · tap to open in Google Maps
              </p>
              {gyms.gyms?.length > 0
                ? gyms.gyms.map((g, i) => <GymCard key={i} gym={g} />)
                : (
                  <div className="rounded-2xl py-8" style={{ background:"#07070f", border:"1px solid #0f0f1e" }}>
                    <EmptyState icon="🔍" title="No gyms found"
                      sub="No gyms within 3 km. Try again from a different location." />
                  </div>
                )
              }
            </div>
          )}
        </div>
      )}

      {/* ── Plans tab ─────────────────────────────────────────────────── */}
      {tab === "plans" && (
        <div className="space-y-4 fade-up">

          {/* Auto-context notice */}
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
               style={{ background:"#0a1a0a", border:`1px solid ${theme.accentBorder}20` }}>
            <span style={{ color:theme.accent }}>⚡</span>
            <p className="text-[11px] mono" style={{ color:"#444460" }}>
              Plans are personalised using your real workout history and Fitbit data (if connected)
            </p>
          </div>

          <Card>
            {/* Goal */}
            <SectionLabel>Your Goal</SectionLabel>
            <div className="flex flex-wrap gap-2 mt-1 mb-4">
              {GOALS.map(g => (
                <PillBtn key={g} active={goal===g} onClick={() => setGoal(g)}>{g}</PillBtn>
              ))}
            </div>

            {/* Level */}
            <SectionLabel>Fitness Level</SectionLabel>
            <div className="flex gap-2 mt-1 mb-4">
              {LEVELS.map(l => (
                <button key={l} onClick={() => setLevel(l)}
                  className="flex-1 py-2 rounded-xl text-xs font-bold mono transition-all"
                  style={level===l
                    ? { background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, color:theme.accent }
                    : { background:"#0c0c18", border:"1px solid #0f0f1e", color:"#444460" }}>
                  {l}
                </button>
              ))}
            </div>

            <button onClick={getPlans} disabled={plansLoading}
              className="w-full py-3 rounded-xl text-sm font-bold mono transition-all disabled:opacity-40"
              style={{ background:theme.accentDim, border:`1px solid ${theme.accentBorder}`, color:theme.accent }}>
              {plansLoading ? "generating personalised plans..." : "get AI workout plans"}
            </button>
          </Card>

          {/* Results */}
          {plans && (
            <Card accent className="fade-up">
              <SectionLabel>
                Your Plans
                <span className="ml-2 font-normal" style={{ color:"#2a2a42" }}>· based on your activity</span>
              </SectionLabel>
              <div className="text-sm whitespace-pre-line leading-relaxed mt-2" style={{ color:"#ccccdd" }}>
                {plans}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
