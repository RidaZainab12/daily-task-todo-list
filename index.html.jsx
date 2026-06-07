import { useState, useEffect, useCallback, useMemo } from "react";
import { BarChart, Bar, LineChart, Line, RadialBarChart, RadialBar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area } from "recharts";

// ── Prayer times (approximate for Pakistan, June) ──────────────────────────
const PRAYER_TIMES = {
  Fajr: "04:15", Dhuhr: "12:15", Asr: "16:00", Maghrib: "19:30", Isha: "21:00"
};

// ── Schedule generator ────────────────────────────────────────────────────
function generateSchedule() {
  return [
    { id: 1, time: "05:00", end: "05:15", label: "Wake up & Freshen up", cat: "routine", icon: "☀️" },
    { id: 2, time: "05:15", end: "05:45", label: "Fajr Prayer & Quran", cat: "prayer", icon: "🕌", prayer: "Fajr" },
    { id: 3, time: "05:45", end: "06:15", label: "Morning Exercise / Walk", cat: "health", icon: "🏃" },
    { id: 4, time: "06:15", end: "07:00", label: "Breakfast & Planning", cat: "meal", icon: "🍳" },
    { id: 5, time: "07:00", end: "09:30", label: "Study Block 1 (Deep Work)", cat: "study", icon: "📚", hours: 2.5 },
    { id: 6, time: "09:30", end: "09:45", label: "Short Break", cat: "break", icon: "☕" },
    { id: 7, time: "09:45", end: "12:00", label: "Study Block 2 (Deep Work)", cat: "study", icon: "📖", hours: 2.25 },
    { id: 8, time: "12:00", end: "12:15", label: "Dhuhr Prayer", cat: "prayer", icon: "🕌", prayer: "Dhuhr" },
    { id: 9, time: "12:15", end: "13:00", label: "Lunch & Rest", cat: "meal", icon: "🍽️" },
    { id: 10, time: "13:00", end: "14:00", label: "Mobile Time Block 1", cat: "mobile", icon: "📱", hours: 1 },
    { id: 11, time: "14:00", end: "15:30", label: "Study Block 3", cat: "study", icon: "✏️", hours: 1.5 },
    { id: 12, time: "15:30", end: "16:00", label: "Asr Prayer & Break", cat: "prayer", icon: "🕌", prayer: "Asr" },
    { id: 13, time: "16:00", end: "17:00", label: "Recreation / Play Time 1", cat: "play", icon: "🎮", hours: 1 },
    { id: 14, time: "17:00", end: "18:30", label: "Study Block 4", cat: "study", icon: "📝", hours: 1.5 },
    { id: 15, time: "18:30", end: "18:45", label: "Mobile Time Block 2", cat: "mobile", icon: "📱", hours: 0.25 },
    { id: 16, time: "18:45", end: "19:30", label: "Evening Snack & Freshen up", cat: "meal", icon: "🥪" },
    { id: 17, time: "19:30", end: "20:00", label: "Maghrib Prayer & Quran", cat: "prayer", icon: "🕌", prayer: "Maghrib" },
    { id: 18, time: "20:00", end: "21:00", label: "Recreation / Play Time 2", cat: "play", icon: "🎯", hours: 1 },
    { id: 19, time: "21:00", end: "21:30", label: "Isha Prayer", cat: "prayer", icon: "🕌", prayer: "Isha" },
    { id: 20, time: "21:30", end: "21:45", label: "Mobile Time Block 3 (Remaining)", cat: "mobile", icon: "📱", hours: 0.25 },
    { id: 21, time: "21:45", end: "22:15", label: "Day Review & Tomorrow Plan", cat: "routine", icon: "📋" },
    { id: 22, time: "22:15", end: "22:30", label: "Dinner / Light Meal", cat: "meal", icon: "🌙" },
    { id: 23, time: "22:30", end: "05:00", label: "Sleep (6.5 hrs)", cat: "sleep", icon: "😴" },
  ];
}

const SCHEDULE = generateSchedule();

const CAT_COLORS = {
  study: "#6366f1", prayer: "#10b981", play: "#f59e0b",
  mobile: "#3b82f6", meal: "#ec4899", sleep: "#8b5cf6",
  health: "#14b8a6", break: "#6b7280", routine: "#f97316"
};

const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

// ── Seed data for weekly stats ────────────────────────────────────────────
function seedWeeklyData() {
  return DAYS.map((d, i) => ({
    day: d,
    study: +(4 + Math.random() * 4).toFixed(1),
    prayer: Math.floor(3 + Math.random() * 3),
    sleep: +(5.5 + Math.random() * 2).toFixed(1),
    score: Math.floor(55 + Math.random() * 40),
    tasks: Math.floor(4 + Math.random() * 8),
    tasksDone: Math.floor(2 + Math.random() * 6),
    mobile: +(1 + Math.random() * 1.5).toFixed(1),
  }));
}

// ── Storage helpers ───────────────────────────────────────────────────────
function load(key, def) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
}
function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

// ── Main App ──────────────────────────────────────────────────────────────
export default function App() {
  const [dark, setDark] = useState(() => load("dsp_dark", true));
  const [tab, setTab] = useState("dashboard");
  const [scheduleCheck, setScheduleCheck] = useState(() => load("dsp_sched", {}));
  const [prayers, setPrayers] = useState(() => load("dsp_prayers", {}));
  const [todos, setTodos] = useState(() => load("dsp_todos", [
    { id: 1, text: "Complete Math Chapter 5", done: false, priority: "high" },
    { id: 2, text: "Read History notes", done: false, priority: "medium" },
    { id: 3, text: "Finish Physics problems", done: false, priority: "high" },
    { id: 4, text: "Review English essay", done: true, priority: "low" },
    { id: 5, text: "Solve past papers", done: false, priority: "medium" },
  ]));
  const [newTodo, setNewTodo] = useState("");
  const [newPriority, setNewPriority] = useState("medium");
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState("");
  const [streaks] = useState({ study: 7, prayer: 12, sleep: 5, tasks: 4 });
  const [weeklyData] = useState(seedWeeklyData);
  const [mobileMin, setMobileMin] = useState(() => load("dsp_mobile", 0));
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());

  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);

  useEffect(() => { save("dsp_dark", dark); }, [dark]);
  useEffect(() => { save("dsp_sched", scheduleCheck); }, [scheduleCheck]);
  useEffect(() => { save("dsp_prayers", prayers); }, [prayers]);
  useEffect(() => { save("dsp_todos", todos); }, [todos]);
  useEffect(() => { save("dsp_mobile", mobileMin); }, [mobileMin]);

  // ── Derived stats ────────────────────────────────────────────────────
  const todayPrayers = prayers[todayKey] || {};
  const prayersDone = Object.values(todayPrayers).filter(Boolean).length;
  const prayerScore = Math.round((prayersDone / 5) * 100);

  const studyBlocks = SCHEDULE.filter(s => s.cat === "study");
  const studyChecked = studyBlocks.filter(s => scheduleCheck[`${todayKey}_${s.id}`]).length;
  const studyHoursDone = studyBlocks
    .filter(s => scheduleCheck[`${todayKey}_${s.id}`])
    .reduce((a, s) => a + (s.hours || 0), 0);
  const studyScore = Math.round((studyHoursDone / 7.75) * 100);

  const tasksDone = todos.filter(t => t.done).length;
  const taskScore = Math.round((tasksDone / Math.max(todos.length, 1)) * 100);

  const mobileScore = Math.max(0, Math.round(100 - (Math.max(0, mobileMin - 120) / 60) * 20));
  const sleepScore = 82;

  const dailyScore = Math.round(
    prayerScore * 0.25 + studyScore * 0.30 + taskScore * 0.20 +
    mobileScore * 0.15 + sleepScore * 0.10
  );

  // ── Todo handlers ────────────────────────────────────────────────────
  const addTodo = () => {
    if (!newTodo.trim()) return;
    setTodos(t => [...t, { id: Date.now(), text: newTodo.trim(), done: false, priority: newPriority }]);
    setNewTodo("");
  };
  const toggleTodo = id => setTodos(t => t.map(x => x.id === id ? { ...x, done: !x.done } : x));
  const deleteTodo = id => setTodos(t => t.filter(x => x.id !== id));
  const saveEdit = id => {
    setTodos(t => t.map(x => x.id === id ? { ...x, text: editText } : x));
    setEditId(null);
  };

  // ── Mobile timer ─────────────────────────────────────────────────────
  const [timerOn, setTimerOn] = useState(false);
  useEffect(() => {
    if (!timerOn) return;
    const iv = setInterval(() => setMobileMin(m => m + 1/60), 1000);
    return () => clearInterval(iv);
  }, [timerOn]);

  // ── Calendar data ─────────────────────────────────────────────────────
  const calDays = useMemo(() => {
    const first = new Date(calYear, calMonth, 1).getDay();
    const total = new Date(calYear, calMonth + 1, 0).getDate();
    return { first, total };
  }, [calMonth, calYear]);

  // ── Theme vars ────────────────────────────────────────────────────────
  const th = dark ? {
    bg: "#0f0f1a", card: "#1a1a2e", card2: "#16213e", border: "#2a2a4a",
    text: "#e8e8f0", muted: "#8888aa", accent: "#6366f1", surface: "#1e1e35"
  } : {
    bg: "#f0f0ff", card: "#ffffff", card2: "#f8f8ff", border: "#e0e0f0",
    text: "#1a1a3e", muted: "#6666aa", accent: "#6366f1", surface: "#ededff"
  };

  const css = {
    app: { minHeight: "100vh", background: th.bg, color: th.text, fontFamily: "'Outfit', sans-serif", transition: "all 0.3s" },
    nav: { background: th.card, borderBottom: `1px solid ${th.border}`, padding: "0 20px", display: "flex", alignItems: "center", gap: 0, position: "sticky", top: 0, zIndex: 100, boxShadow: dark ? "0 2px 20px #0006" : "0 2px 10px #0001" },
    navBrand: { fontWeight: 800, fontSize: 20, color: th.accent, padding: "16px 0", marginRight: 24, letterSpacing: -0.5, whiteSpace: "nowrap" },
    navTab: (active) => ({ padding: "18px 16px", cursor: "pointer", borderBottom: active ? `3px solid ${th.accent}` : "3px solid transparent", color: active ? th.accent : th.muted, fontWeight: active ? 600 : 400, fontSize: 13, transition: "all 0.2s", whiteSpace: "nowrap" }),
    main: { maxWidth: 1200, margin: "0 auto", padding: "24px 16px" },
    card: { background: th.card, border: `1px solid ${th.border}`, borderRadius: 16, padding: "20px 24px", marginBottom: 20 },
    cardSm: { background: th.card, border: `1px solid ${th.border}`, borderRadius: 12, padding: "16px 18px" },
    stat: (color) => ({ background: th.surface, borderRadius: 12, padding: "16px 18px", borderLeft: `4px solid ${color}` }),
    badge: (color) => ({ background: color + "22", color, borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 600 }),
    btn: (color = th.accent) => ({ background: color, color: "#fff", border: "none", borderRadius: 8, padding: "8px 18px", cursor: "pointer", fontWeight: 600, fontSize: 13, transition: "opacity 0.2s" }),
    btnSm: (color = th.accent, outline = false) => ({
      background: outline ? "transparent" : color, color: outline ? color : "#fff",
      border: `1px solid ${color}`, borderRadius: 6, padding: "5px 12px", cursor: "pointer",
      fontWeight: 600, fontSize: 12, transition: "all 0.2s"
    }),
    input: { background: th.surface, border: `1px solid ${th.border}`, borderRadius: 8, padding: "9px 14px", color: th.text, fontSize: 14, outline: "none", width: "100%" },
    grid2: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 },
    grid3: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14 },
    grid4: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 },
    progress: (pct, color) => ({
      outer: { background: th.border, borderRadius: 8, height: 8, overflow: "hidden", marginTop: 6 },
      inner: { width: `${Math.min(100, pct)}%`, height: "100%", background: color, borderRadius: 8, transition: "width 0.8s ease" }
    }),
    row: { display: "flex", alignItems: "center", gap: 10 },
    label: { fontSize: 12, color: th.muted, marginBottom: 4, fontWeight: 500, textTransform: "uppercase", letterSpacing: 0.5 },
    h2: { fontSize: 18, fontWeight: 700, color: th.text, margin: "0 0 16px" },
    h3: { fontSize: 15, fontWeight: 600, color: th.text, margin: 0 },
    scoreRing: (score, color) => `conic-gradient(${color} 0% ${score}%, ${th.border} ${score}% 100%)`,
  };

  // ── Score Ring component ──────────────────────────────────────────────
  const ScoreRing = ({ score, color, label, size = 80 }) => (
    <div style={{ textAlign: "center" }}>
      <div style={{ width: size, height: size, borderRadius: "50%", background: css.scoreRing(score, color), display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 6px", position: "relative" }}>
        <div style={{ width: size - 14, height: size - 14, borderRadius: "50%", background: th.card, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
          <span style={{ fontWeight: 800, fontSize: size > 70 ? 18 : 13, color }}>{score}</span>
        </div>
      </div>
      <div style={{ fontSize: 11, color: th.muted, fontWeight: 500 }}>{label}</div>
    </div>
  );

  // ── Progress bar component ────────────────────────────────────────────
  const ProgressBar = ({ pct, color, label, value }) => (
    <div style={{ marginBottom: 12 }}>
      <div style={{ ...css.row, justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 13, color: th.text }}>{label}</span>
        <span style={{ fontSize: 13, fontWeight: 600, color }}>{value}</span>
      </div>
      <div style={css.progress(pct, color).outer}><div style={css.progress(pct, color).inner} /></div>
    </div>
  );

  // ── DASHBOARD TAB ─────────────────────────────────────────────────────
  const Dashboard = () => (
    <div>
      {/* Welcome */}
      <div style={{ ...css.card, background: `linear-gradient(135deg, #6366f1, #8b5cf6)`, border: "none", color: "#fff", marginBottom: 20 }}>
        <div style={{ ...css.row, justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>Daily Success Planner</div>
            <div style={{ fontSize: 14, opacity: 0.85 }}>{today.toLocaleDateString("en-PK", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 40, fontWeight: 900 }}>{dailyScore}</div>
            <div style={{ fontSize: 12, opacity: 0.8 }}>Today's Score</div>
          </div>
        </div>
        <div style={{ marginTop: 16, background: "rgba(255,255,255,0.2)", borderRadius: 8, height: 8, overflow: "hidden" }}>
          <div style={{ width: `${dailyScore}%`, height: "100%", background: "#fff", borderRadius: 8, transition: "width 1s" }} />
        </div>
      </div>

      {/* Score rings */}
      <div style={{ ...css.card }}>
        <div style={css.h2}>Today's Performance</div>
        <div style={{ display: "flex", justifyContent: "space-around", flexWrap: "wrap", gap: 20 }}>
          <ScoreRing score={prayerScore} color="#10b981" label="Prayers" />
          <ScoreRing score={studyScore} color="#6366f1" label="Study" />
          <ScoreRing score={taskScore} color="#f59e0b" label="Tasks" />
          <ScoreRing score={mobileScore} color="#3b82f6" label="Screen" />
          <ScoreRing score={sleepScore} color="#8b5cf6" label="Sleep" />
          <ScoreRing score={dailyScore} color="#ec4899" label="Overall" size={90} />
        </div>
      </div>

      {/* Quick stats grid */}
      <div style={css.grid4}>
        {[
          { label: "Study Done", value: `${studyHoursDone.toFixed(1)}h`, sub: "of 7.75h target", color: "#6366f1" },
          { label: "Prayers", value: `${prayersDone}/5`, sub: "completed today", color: "#10b981" },
          { label: "Tasks", value: `${tasksDone}/${todos.length}`, sub: "completed", color: "#f59e0b" },
          { label: "Phone Time", value: `${Math.floor(mobileMin)}m`, sub: "of 120m limit", color: mobileMin > 120 ? "#ef4444" : "#3b82f6" },
        ].map((s, i) => (
          <div key={i} style={css.stat(s.color)}>
            <div style={css.label}>{s.label}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 12, color: th.muted, marginTop: 2 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Streaks */}
      <div style={css.card}>
        <div style={css.h2}>🔥 Habit Streaks</div>
        <div style={css.grid4}>
          {[
            { label: "Study", days: streaks.study, color: "#6366f1", icon: "📚" },
            { label: "All Prayers", days: streaks.prayer, color: "#10b981", icon: "🕌" },
            { label: "Early Sleep", days: streaks.sleep, color: "#8b5cf6", icon: "😴" },
            { label: "Daily Tasks", days: streaks.tasks, color: "#f59e0b", icon: "✅" },
          ].map((s, i) => (
            <div key={i} style={{ ...css.cardSm, textAlign: "center" }}>
              <div style={{ fontSize: 28 }}>{s.icon}</div>
              <div style={{ fontSize: 28, fontWeight: 900, color: s.color }}>{s.days}</div>
              <div style={{ fontSize: 12, color: th.muted }}>day streak</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: th.text }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly chart */}
      <div style={css.card}>
        <div style={css.h2}>Weekly Study Hours</div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={weeklyData}>
            <CartesianGrid strokeDasharray="3 3" stroke={th.border} />
            <XAxis dataKey="day" tick={{ fill: th.muted, fontSize: 12 }} />
            <YAxis tick={{ fill: th.muted, fontSize: 11 }} />
            <Tooltip contentStyle={{ background: th.card, border: `1px solid ${th.border}`, borderRadius: 8, color: th.text }} />
            <Bar dataKey="study" fill="#6366f1" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Weekly score trend */}
      <div style={css.card}>
        <div style={css.h2}>Weekly Productivity Score</div>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={weeklyData}>
            <defs>
              <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={th.border} />
            <XAxis dataKey="day" tick={{ fill: th.muted, fontSize: 12 }} />
            <YAxis domain={[0, 100]} tick={{ fill: th.muted, fontSize: 11 }} />
            <Tooltip contentStyle={{ background: th.card, border: `1px solid ${th.border}`, borderRadius: 8, color: th.text }} />
            <Area type="monotone" dataKey="score" stroke="#6366f1" fill="url(#scoreGrad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Recommendations */}
      <div style={css.card}>
        <div style={css.h2}>💡 Insights & Recommendations</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            prayersDone < 5 && { icon: "🕌", text: `You've completed ${prayersDone}/5 prayers today. Don't miss the remaining ones!`, color: "#10b981" },
            studyHoursDone < 6 && { icon: "📚", text: `Only ${studyHoursDone.toFixed(1)}h of study done. Need ${(6 - studyHoursDone).toFixed(1)} more hours to hit your minimum goal.`, color: "#6366f1" },
            mobileMin > 90 && { icon: "📱", text: `Screen time at ${Math.floor(mobileMin)}min. You have ${Math.max(0, 120 - Math.floor(mobileMin))}min remaining.`, color: "#3b82f6" },
            tasksDone < todos.length * 0.7 && { icon: "✅", text: `Complete at least ${Math.ceil(todos.length * 0.7)} tasks today. Currently at ${tasksDone}/${todos.length}.`, color: "#f59e0b" },
            { icon: "🌙", text: "Remember to sleep by 10:30 PM to maintain your sleep streak!", color: "#8b5cf6" },
          ].filter(Boolean).map((r, i) => (
            <div key={i} style={{ ...css.row, background: r.color + "12", borderRadius: 10, padding: "10px 14px", borderLeft: `3px solid ${r.color}` }}>
              <span style={{ fontSize: 18 }}>{r.icon}</span>
              <span style={{ fontSize: 13, color: th.text }}>{r.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ── SCHEDULE TAB ──────────────────────────────────────────────────────
  const Schedule = () => (
    <div>
      <div style={css.card}>
        <div style={{ ...css.row, justifyContent: "space-between", marginBottom: 16 }}>
          <div style={css.h2}>Today's Schedule</div>
          <div style={{ ...css.row, gap: 8 }}>
            {Object.entries(CAT_COLORS).map(([k, v]) => (
              <span key={k} style={{ ...css.badge(v), display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: v, display: "inline-block" }} />
                {k}
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {SCHEDULE.map((item) => {
            const key = `${todayKey}_${item.id}`;
            const done = !!scheduleCheck[key];
            const now = new Date();
            const [h, m] = item.time.split(":").map(Number);
            const itemDate = new Date(now); itemDate.setHours(h, m, 0, 0);
            const isCurrent = now >= itemDate && now < ((() => { const [eh, em] = item.end.split(":").map(Number); const d = new Date(now); d.setHours(eh, em, 0, 0); return d; })());

            return (
              <div key={item.id} style={{
                display: "flex", alignItems: "center", gap: 12, padding: "12px 16px",
                borderRadius: 12, background: done ? (CAT_COLORS[item.cat] + "18") : (isCurrent ? CAT_COLORS[item.cat] + "25" : th.surface),
                border: `1px solid ${isCurrent ? CAT_COLORS[item.cat] : done ? CAT_COLORS[item.cat] + "40" : th.border}`,
                transition: "all 0.3s", opacity: done ? 0.75 : 1
              }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: CAT_COLORS[item.cat] + "22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
                  {item.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ ...css.row, justifyContent: "space-between" }}>
                    <span style={{ fontWeight: 600, fontSize: 14, color: th.text, textDecoration: done ? "line-through" : "none" }}>{item.label}</span>
                    {isCurrent && <span style={css.badge(CAT_COLORS[item.cat])}>NOW</span>}
                  </div>
                  <div style={{ fontSize: 12, color: th.muted }}>{item.time} – {item.end}
                    {item.hours && <span style={{ marginLeft: 8, color: CAT_COLORS[item.cat] }}>• {item.hours}h</span>}
                  </div>
                </div>
                <button onClick={() => setScheduleCheck(c => ({ ...c, [key]: !done }))}
                  style={{ width: 28, height: 28, borderRadius: "50%", border: `2px solid ${done ? "#10b981" : th.border}`, background: done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {done ? "✓" : ""}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  // ── PRAYERS TAB ───────────────────────────────────────────────────────
  const Prayers = () => {
    const prayerList = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
    const times = { Fajr: "04:15", Dhuhr: "12:15", Asr: "16:00", Maghrib: "19:30", Isha: "21:00" };
    const togglePrayer = (name) => {
      const key = `${todayKey}_${name}`;
      setPrayers(p => ({ ...p, [key]: !p[key] }));
    };
    return (
      <div>
        <div style={css.card}>
          <div style={css.h2}>🕌 Prayer Tracker</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {prayerList.map(name => {
              const key = `${todayKey}_${name}`;
              const done = !!prayers[key];
              return (
                <div key={name} onClick={() => togglePrayer(name)} style={{
                  ...css.row, justifyContent: "space-between", padding: "16px 20px",
                  borderRadius: 14, background: done ? "#10b98122" : th.surface,
                  border: `1px solid ${done ? "#10b981" : th.border}`, cursor: "pointer",
                  transition: "all 0.3s"
                }}>
                  <div style={css.row}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: done ? "#10b981" : th.border, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>
                      🕌
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 16, color: th.text }}>{name}</div>
                      <div style={{ fontSize: 13, color: th.muted }}>{times[name]}</div>
                    </div>
                  </div>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: done ? "#10b981" : "transparent", border: `2px solid ${done ? "#10b981" : th.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, color: "#fff" }}>
                    {done ? "✓" : ""}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 20 }}>
            <div style={{ ...css.row, justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontWeight: 600, color: th.text }}>Today's prayer score</span>
              <span style={{ fontWeight: 800, color: "#10b981", fontSize: 18 }}>{prayersDone}/5</span>
            </div>
            <div style={css.progress(prayerScore, "#10b981").outer}><div style={css.progress(prayerScore, "#10b981").inner} /></div>
          </div>
        </div>

        <div style={css.card}>
          <div style={css.h2}>Weekly Prayer Consistency</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke={th.border} />
              <XAxis dataKey="day" tick={{ fill: th.muted, fontSize: 12 }} />
              <YAxis domain={[0, 5]} tick={{ fill: th.muted, fontSize: 11 }} />
              <Tooltip contentStyle={{ background: th.card, border: `1px solid ${th.border}`, borderRadius: 8, color: th.text }} />
              <Bar dataKey="prayer" fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  // ── TODOS TAB ─────────────────────────────────────────────────────────
  const Todos = () => (
    <div>
      <div style={css.card}>
        <div style={css.h2}>📋 Task Manager</div>
        <div style={{ ...css.row, marginBottom: 16, gap: 8 }}>
          <input value={newTodo} onChange={e => setNewTodo(e.target.value)}
            onKeyDown={e => e.key === "Enter" && addTodo()}
            placeholder="Add a new task..." style={{ ...css.input, flex: 1 }} />
          <select value={newPriority} onChange={e => setNewPriority(e.target.value)}
            style={{ ...css.input, width: 110 }}>
            <option value="high">🔴 High</option>
            <option value="medium">🟡 Medium</option>
            <option value="low">🟢 Low</option>
          </select>
          <button onClick={addTodo} style={css.btn()}>Add</button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {["high", "medium", "low"].flatMap(priority =>
            todos.filter(t => t.priority === priority).map(todo => {
              const pColor = { high: "#ef4444", medium: "#f59e0b", low: "#10b981" }[todo.priority];
              return (
                <div key={todo.id} style={{
                  ...css.row, padding: "12px 16px", borderRadius: 12,
                  background: todo.done ? th.surface : th.card,
                  border: `1px solid ${todo.done ? th.border : pColor + "44"}`,
                  gap: 10, transition: "all 0.2s"
                }}>
                  <button onClick={() => toggleTodo(todo.id)} style={{
                    width: 24, height: 24, borderRadius: 6, border: `2px solid ${pColor}`,
                    background: todo.done ? pColor : "transparent", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 12, flexShrink: 0
                  }}>{todo.done ? "✓" : ""}</button>

                  {editId === todo.id ? (
                    <input value={editText} onChange={e => setEditText(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && saveEdit(todo.id)}
                      style={{ ...css.input, flex: 1 }} autoFocus />
                  ) : (
                    <span style={{ flex: 1, fontSize: 14, color: th.text, textDecoration: todo.done ? "line-through" : "none", opacity: todo.done ? 0.6 : 1 }}>
                      {todo.text}
                    </span>
                  )}

                  <span style={css.badge(pColor)}>{todo.priority}</span>

                  {editId === todo.id ? (
                    <button onClick={() => saveEdit(todo.id)} style={css.btnSm("#10b981")}>Save</button>
                  ) : (
                    <button onClick={() => { setEditId(todo.id); setEditText(todo.text); }} style={css.btnSm(th.accent, true)}>Edit</button>
                  )}
                  <button onClick={() => deleteTodo(todo.id)} style={css.btnSm("#ef4444", true)}>✕</button>
                </div>
              );
            })
          )}
        </div>

        <div style={{ marginTop: 20, ...css.row, justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 13, color: th.muted }}>Completion Rate</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#f59e0b" }}>{taskScore}%</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 13, color: th.muted }}>Remaining</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: th.accent }}>{todos.filter(t => !t.done).length}</div>
          </div>
        </div>
        <div style={css.progress(taskScore, "#f59e0b").outer}><div style={css.progress(taskScore, "#f59e0b").inner} /></div>
      </div>
    </div>
  );

  // ── ANALYTICS TAB ─────────────────────────────────────────────────────
  const Analytics = () => {
    const catData = Object.entries(CAT_COLORS).map(([name, color]) => ({
      name, value: SCHEDULE.filter(s => s.cat === name).reduce((a, s) => a + (s.hours || 0.25), 0).toFixed(1), color
    })).filter(d => d.value > 0);

    const monthlyScores = Array.from({ length: 30 }, (_, i) => ({
      day: i + 1,
      score: Math.floor(50 + Math.random() * 45),
      study: +(4 + Math.random() * 4).toFixed(1),
    }));

    return (
      <div>
        <div style={css.card}>
          <div style={css.h2}>📊 Analytics Dashboard</div>
          <div style={css.grid4}>
            {[
              { label: "Daily Score", val: dailyScore, color: "#6366f1", max: 100 },
              { label: "Study Efficiency", val: `${studyScore}%`, color: "#6366f1" },
              { label: "Prayer Consistency", val: `${prayerScore}%`, color: "#10b981" },
              { label: "Sleep Quality", val: `${sleepScore}%`, color: "#8b5cf6" },
            ].map((s, i) => (
              <div key={i} style={css.stat(s.color)}>
                <div style={css.label}>{s.label}</div>
                <div style={{ fontSize: 28, fontWeight: 900, color: s.color }}>{s.val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Category breakdown */}
        <div style={{ ...css.grid2, marginBottom: 20 }}>
          <div style={css.card}>
            <div style={css.h2}>Daily Time Distribution</div>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={catData} dataKey="value" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}h`} labelLine>
                  {catData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: th.card, border: `1px solid ${th.border}`, borderRadius: 8, color: th.text }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div style={css.card}>
            <div style={css.h2}>Score Breakdown</div>
            <div style={{ paddingTop: 8 }}>
              <ProgressBar pct={prayerScore} color="#10b981" label="🕌 Prayer Score" value={`${prayerScore}%`} />
              <ProgressBar pct={studyScore} color="#6366f1" label="📚 Study Score" value={`${studyScore}%`} />
              <ProgressBar pct={taskScore} color="#f59e0b" label="✅ Task Score" value={`${taskScore}%`} />
              <ProgressBar pct={mobileScore} color="#3b82f6" label="📱 Screen Score" value={`${mobileScore}%`} />
              <ProgressBar pct={sleepScore} color="#8b5cf6" label="😴 Sleep Score" value={`${sleepScore}%`} />
            </div>
          </div>
        </div>

        {/* Monthly trend */}
        <div style={css.card}>
          <div style={css.h2}>30-Day Productivity Trend</div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={monthlyScores}>
              <CartesianGrid strokeDasharray="3 3" stroke={th.border} />
              <XAxis dataKey="day" tick={{ fill: th.muted, fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fill: th.muted, fontSize: 11 }} />
              <Tooltip contentStyle={{ background: th.card, border: `1px solid ${th.border}`, borderRadius: 8, color: th.text }} />
              <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Weekly comparison */}
        <div style={css.card}>
          <div style={css.h2}>Weekly Comparison</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke={th.border} />
              <XAxis dataKey="day" tick={{ fill: th.muted, fontSize: 12 }} />
              <YAxis tick={{ fill: th.muted, fontSize: 11 }} />
              <Tooltip contentStyle={{ background: th.card, border: `1px solid ${th.border}`, borderRadius: 8, color: th.text }} />
              <Legend wrapperStyle={{ color: th.muted, fontSize: 12 }} />
              <Bar dataKey="study" fill="#6366f1" radius={[4, 4, 0, 0]} name="Study (h)" />
              <Bar dataKey="prayer" fill="#10b981" radius={[4, 4, 0, 0]} name="Prayers" />
              <Bar dataKey="mobile" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Mobile (h)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  // ── MOBILE TRACKER TAB ────────────────────────────────────────────────
  const MobileTracker = () => (
    <div>
      <div style={css.card}>
        <div style={css.h2}>📱 Screen Time Tracker</div>
        <div style={{ textAlign: "center", padding: "20px 0" }}>
          <div style={{ fontSize: 60, fontWeight: 900, color: mobileMin > 120 ? "#ef4444" : "#3b82f6" }}>
            {Math.floor(mobileMin)}m
          </div>
          <div style={{ fontSize: 16, color: th.muted }}>of 120 minute daily limit</div>
          <div style={{ marginTop: 16, marginBottom: 24 }}>
            <div style={css.progress(Math.min(100, (mobileMin / 120) * 100), mobileMin > 120 ? "#ef4444" : "#3b82f6").outer}>
              <div style={css.progress(Math.min(100, (mobileMin / 120) * 100), mobileMin > 120 ? "#ef4444" : "#3b82f6").inner} />
            </div>
            <div style={{ ...css.row, justifyContent: "space-between", marginTop: 6 }}>
              <span style={{ fontSize: 12, color: th.muted }}>0m</span>
              <span style={{ fontSize: 12, color: th.muted }}>120m limit</span>
            </div>
          </div>
          <div style={{ ...css.row, justifyContent: "center", gap: 12, marginBottom: 20 }}>
            <button onClick={() => setTimerOn(t => !t)}
              style={{ ...css.btn(timerOn ? "#ef4444" : "#3b82f6"), padding: "12px 32px", fontSize: 16, borderRadius: 12 }}>
              {timerOn ? "⏸ Stop Timer" : "▶ Start Timer"}
            </button>
            <button onClick={() => { setTimerOn(false); setMobileMin(0); }}
              style={{ ...css.btn("#6b7280"), padding: "12px 24px", fontSize: 16, borderRadius: 12 }}>
              Reset
            </button>
          </div>
        </div>

        {/* Schedule blocks */}
        <div style={{ marginTop: 8 }}>
          <div style={{ fontWeight: 600, color: th.text, marginBottom: 12 }}>Scheduled Phone Blocks</div>
          {SCHEDULE.filter(s => s.cat === "mobile").map(block => (
            <div key={block.id} style={{ ...css.row, justifyContent: "space-between", padding: "10px 14px", borderRadius: 10, background: th.surface, marginBottom: 8 }}>
              <div style={css.row}>
                <span style={{ fontSize: 20 }}>📱</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, color: th.text }}>{block.label}</div>
                  <div style={{ fontSize: 12, color: th.muted }}>{block.time} – {block.end}</div>
                </div>
              </div>
              <span style={{ ...css.badge("#3b82f6") }}>{(block.hours * 60).toFixed(0)}m</span>
            </div>
          ))}
        </div>

        {/* Tips */}
        <div style={{ marginTop: 20, background: "#3b82f622", borderRadius: 12, padding: "14px 16px", borderLeft: "3px solid #3b82f6" }}>
          <div style={{ fontWeight: 600, color: "#3b82f6", marginBottom: 8 }}>📌 Screen Time Tips</div>
          {["Use phone only during designated blocks", "Keep phone in another room during study", "Enable grayscale mode to reduce temptation", "Use Do Not Disturb during prayer times"].map((t, i) => (
            <div key={i} style={{ fontSize: 13, color: th.text, padding: "4px 0" }}>• {t}</div>
          ))}
        </div>
      </div>

      <div style={css.card}>
        <div style={css.h2}>Weekly Screen Time</div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={weeklyData}>
            <CartesianGrid strokeDasharray="3 3" stroke={th.border} />
            <XAxis dataKey="day" tick={{ fill: th.muted, fontSize: 12 }} />
            <YAxis tick={{ fill: th.muted, fontSize: 11 }} />
            <Tooltip contentStyle={{ background: th.card, border: `1px solid ${th.border}`, borderRadius: 8, color: th.text }} formatter={v => [`${v}h`, "Screen time"]} />
            <Bar dataKey="mobile" fill="#3b82f6" radius={[5, 5, 0, 0]}>
              {weeklyData.map((e, i) => <Cell key={i} fill={e.mobile > 2 ? "#ef4444" : "#3b82f6"} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  // ── CALENDAR TAB ──────────────────────────────────────────────────────
  const Calendar = () => {
    const { first, total } = calDays;
    const cells = [];
    for (let i = 0; i < first; i++) cells.push(null);
    for (let d = 1; d <= total; d++) cells.push(d);
    const todayD = today.getMonth() === calMonth && today.getFullYear() === calYear ? today.getDate() : null;

    return (
      <div>
        <div style={css.card}>
          <div style={{ ...css.row, justifyContent: "space-between", marginBottom: 20 }}>
            <button onClick={() => { if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1); } else setCalMonth(m => m - 1); }} style={css.btn()}>‹</button>
            <div style={{ fontSize: 18, fontWeight: 700, color: th.text }}>{MONTHS[calMonth]} {calYear}</div>
            <button onClick={() => { if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1); } else setCalMonth(m => m + 1); }} style={css.btn()}>›</button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginBottom: 8 }}>
            {DAYS.map(d => <div key={d} style={{ textAlign: "center", fontSize: 11, fontWeight: 700, color: th.muted, padding: "4px 0" }}>{d}</div>)}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
            {cells.map((d, i) => {
              const score = d ? Math.floor(50 + Math.random() * 45) : 0;
              const isToday = d === todayD;
              const color = score > 75 ? "#10b981" : score > 50 ? "#f59e0b" : "#ef4444";
              return (
                <div key={i} style={{
                  aspectRatio: "1", borderRadius: 10, display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center",
                  background: isToday ? th.accent : d ? th.surface : "transparent",
                  border: isToday ? `2px solid ${th.accent}` : `1px solid ${d ? th.border : "transparent"}`,
                  cursor: d ? "pointer" : "default"
                }}>
                  {d && <>
                    <span style={{ fontSize: 13, fontWeight: isToday ? 800 : 500, color: isToday ? "#fff" : th.text }}>{d}</span>
                    {d < (todayD || 32) && <span style={{ fontSize: 9, color: isToday ? "#fff" : color, fontWeight: 600 }}>{score}</span>}
                  </>}
                </div>
              );
            })}
          </div>

          <div style={{ ...css.row, marginTop: 16, gap: 16, justifyContent: "center" }}>
            {[["#10b981", "75-100 (Excellent)"], ["#f59e0b", "50-75 (Good)"], ["#ef4444", "<50 (Needs work)"]].map(([c, l]) => (
              <div key={l} style={{ ...css.row, gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: c }} />
                <span style={{ fontSize: 11, color: th.muted }}>{l}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={css.card}>
          <div style={css.h2}>Monthly Study Hours</div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={weeklyData.concat(weeklyData).concat(weeklyData).concat(weeklyData).slice(0, 30).map((d, i) => ({ ...d, day: i + 1 }))}>
              <defs>
                <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={th.border} />
              <XAxis dataKey="day" tick={{ fill: th.muted, fontSize: 10 }} />
              <YAxis tick={{ fill: th.muted, fontSize: 11 }} />
              <Tooltip contentStyle={{ background: th.card, border: `1px solid ${th.border}`, borderRadius: 8, color: th.text }} />
              <Area type="monotone" dataKey="study" stroke="#6366f1" fill="url(#studyGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const TABS = [
    { id: "dashboard", label: "Dashboard" },
    { id: "schedule", label: "Schedule" },
    { id: "prayers", label: "Prayers" },
    { id: "todos", label: "Tasks" },
    { id: "mobile", label: "Screen Time" },
    { id: "analytics", label: "Analytics" },
    { id: "calendar", label: "Calendar" },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { margin: 0; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #6366f155; border-radius: 3px; }
        input, select { outline: none; }
        button:hover { opacity: 0.85; }
      `}</style>
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css" />
      <div style={css.app}>
        <nav style={css.nav}>
          <div style={css.navBrand}>✨ Daily Planner</div>
          <div style={{ display: "flex", overflowX: "auto", flex: 1 }}>
            {TABS.map(t => (
              <div key={t.id} style={css.navTab(tab === t.id)} onClick={() => setTab(t.id)}>{t.label}</div>
            ))}
          </div>
          <button onClick={() => setDark(d => !d)} style={{ ...css.btnSm(th.accent, true), marginLeft: 12, padding: "7px 14px" }}>
            {dark ? "☀️ Light" : "🌙 Dark"}
          </button>
        </nav>

        <main style={css.main}>
          {tab === "dashboard" && <Dashboard />}
          {tab === "schedule" && <Schedule />}
          {tab === "prayers" && <Prayers />}
          {tab === "todos" && <Todos />}
          {tab === "mobile" && <MobileTracker />}
          {tab === "analytics" && <Analytics />}
          {tab === "calendar" && <Calendar />}
        </main>
      </div>
    </>
  );
}
