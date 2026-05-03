import { useState, useEffect, useRef, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
} from "recharts";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

// ── Palette ───────────────────────────────────────────────────────────────────
const COLORS = [
  "#6366f1","#06b6d4","#f59e0b","#10b981","#ef4444",
  "#8b5cf6","#ec4899","#14b8a6","#f97316","#84cc16",
];

// ── Utilities ─────────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

function useApi(path, deps = []) {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(null);
  useEffect(() => {
    setLoading(true);
    fetch(`${API}${path}`)
      .then((r) => r.json())
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, loading, error };
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{
      background: "#111827",
      border: "1px solid #1f2937",
      borderRadius: 16,
      padding: "20px 24px",
      minWidth: 160,
      flex: "1 1 160px",
    }}>
      <p style={{ margin: 0, fontSize: 11, color: "#6b7280", letterSpacing: 1, textTransform: "uppercase" }}>{label}</p>
      <p style={{ margin: "8px 0 0", fontSize: 26, fontWeight: 700, color: accent || "#f9fafb" }}>{value}</p>
      {sub && <p style={{ margin: "4px 0 0", fontSize: 12, color: "#9ca3af" }}>{sub}</p>}
    </div>
  );
}

// ── Anomaly Badge ─────────────────────────────────────────────────────────────
function AnomalyBadge({ reason }) {
  return (
    <span title={reason} style={{
      background: "#450a0a", color: "#fca5a5",
      borderRadius: 6, fontSize: 10, padding: "2px 7px", fontWeight: 600,
    }}>⚠ Anomaly</span>
  );
}

// ── Chat Sidebar ──────────────────────────────────────────────────────────────
function ChatSidebar() {
  const [history, setHistory] = useState([]);
  const [input, setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  const SUGGESTIONS = [
    "How much did I spend in March?",
    "What's my biggest spending category?",
    "Show anomalies this year",
    "How much on coffee?",
    "Which month did I spend the most?",
  ];

  const send = useCallback(async (text) => {
    const q = text || input.trim();
    if (!q) return;
    setInput("");
    const newHistory = [...history, { role: "user", content: q }];
    setHistory(newHistory);
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          history: history,
        }),
      });
      const data = await res.json();
      setHistory((h) => [...h, { role: "assistant", content: data.answer }]);
    } catch {
      setHistory((h) => [...h, { role: "assistant", content: "⚠ Connection error. Is the backend running?" }]);
    }
    setLoading(false);
  }, [history, input]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [history]);

  return (
    <aside style={{
      width: 340,
      minWidth: 300,
      background: "#0d1117",
      border: "1px solid #1f2937",
      borderRadius: 20,
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
    }}>
      {/* Header */}
      <div style={{ padding: "18px 20px 14px", borderBottom: "1px solid #1f2937" }}>
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#f9fafb" }}>
          💬 Chat with your Data
        </h2>
        <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b7280" }}>
          Ask anything about your transactions
        </p>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 16px 8px", display: "flex", flexDirection: "column", gap: 10 }}>
        {history.length === 0 && (
          <div style={{ color: "#4b5563", fontSize: 13, textAlign: "center", marginTop: 20 }}>
            Try one of the suggestions below ↓
          </div>
        )}
        {history.map((msg, i) => (
          <div key={i} style={{
            alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
            maxWidth: "88%",
            background: msg.role === "user" ? "#4f46e5" : "#1f2937",
            color: "#f9fafb",
            borderRadius: msg.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
            padding: "10px 14px",
            fontSize: 13,
            lineHeight: 1.5,
          }}>
            {msg.content}
          </div>
        ))}
        {loading && (
          <div style={{
            alignSelf: "flex-start", background: "#1f2937", borderRadius: "16px 16px 16px 4px",
            padding: "10px 14px", fontSize: 13, color: "#9ca3af",
          }}>
            <span style={{ animation: "pulse 1.2s infinite" }}>Thinking…</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      <div style={{ padding: "8px 12px", display: "flex", flexWrap: "wrap", gap: 6 }}>
        {SUGGESTIONS.map((s) => (
          <button key={s} onClick={() => send(s)} style={{
            background: "#1f2937", border: "1px solid #374151",
            borderRadius: 20, padding: "4px 10px", fontSize: 11, color: "#d1d5db",
            cursor: "pointer", whiteSpace: "nowrap",
          }}>
            {s}
          </button>
        ))}
      </div>

      {/* Input */}
      <div style={{ padding: "10px 12px 14px", borderTop: "1px solid #1f2937", display: "flex", gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask a question…"
          style={{
            flex: 1, background: "#1f2937", border: "1px solid #374151",
            borderRadius: 10, padding: "8px 12px", color: "#f9fafb",
            fontSize: 13, outline: "none",
          }}
        />
        <button
          onClick={() => send()}
          disabled={loading || !input.trim()}
          style={{
            background: "#4f46e5", border: "none", borderRadius: 10,
            padding: "8px 14px", color: "#fff", fontSize: 13,
            cursor: "pointer", opacity: (loading || !input.trim()) ? 0.5 : 1,
          }}
        >
          Send
        </button>
      </div>
    </aside>
  );
}

// ── Transactions Table ────────────────────────────────────────────────────────
function TransactionsTable() {
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [anomalyOnly, setAnomalyOnly] = useState(false);
  const [search, setSearch] = useState("");

  const params = new URLSearchParams({ page, page_size: 25 });
  if (category)    params.set("category", category);
  if (anomalyOnly) params.set("anomaly", "true");
  if (search)      params.set("search", search);

  const { data, loading } = useApi(`/api/transactions?${params}`, [page, category, anomalyOnly, search]);
  const { data: cats }    = useApi("/api/categories");

  const totalPages = data ? Math.ceil(data.total / 25) : 1;

  return (
    <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 16, padding: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#f9fafb" }}>Transactions</h2>
        <input
          placeholder="Search…" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          style={{ background: "#1f2937", border: "1px solid #374151", borderRadius: 8, padding: "5px 10px", color: "#f9fafb", fontSize: 12, outline: "none" }}
        />
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          style={{ background: "#1f2937", border: "1px solid #374151", borderRadius: 8, padding: "5px 10px", color: "#9ca3af", fontSize: 12, outline: "none" }}
        >
          <option value="">All Categories</option>
          {cats?.map((c) => <option key={c.category} value={c.category}>{c.category}</option>)}
        </select>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#9ca3af", cursor: "pointer" }}>
          <input type="checkbox" checked={anomalyOnly} onChange={(e) => { setAnomalyOnly(e.target.checked); setPage(1); }} />
          Anomalies only
        </label>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "#6b7280" }}>
          {data ? `${data.total} results` : ""}
        </span>
      </div>

      {loading ? (
        <p style={{ color: "#6b7280", textAlign: "center" }}>Loading…</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #1f2937" }}>
                {["Date","Merchant","Category","Amount","Flag"].map((h) => (
                  <th key={h} style={{ padding: "8px 12px", textAlign: h === "Amount" ? "right" : "left", color: "#6b7280", fontWeight: 600, fontSize: 11, letterSpacing: 0.5, textTransform: "uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data?.transactions.map((t, i) => (
                <tr key={i} style={{ borderBottom: "1px solid #1f2937", background: t.IsAnomaly ? "rgba(239,68,68,0.04)" : "transparent" }}>
                  <td style={{ padding: "9px 12px", color: "#9ca3af" }}>{t.Date}</td>
                  <td style={{ padding: "9px 12px", color: "#f9fafb" }}>{t.CleanDescription || t.Description}</td>
                  <td style={{ padding: "9px 12px" }}>
                    <span style={{ background: "#1f2937", color: "#a5b4fc", borderRadius: 6, padding: "2px 8px", fontSize: 11 }}>
                      {t.Category || "—"}
                    </span>
                  </td>
                  <td style={{ padding: "9px 12px", textAlign: "right", color: t.IsAnomaly ? "#f87171" : "#34d399", fontWeight: 600 }}>
                    {fmt(t.Amount)}
                  </td>
                  <td style={{ padding: "9px 12px" }}>
                    {t.IsAnomaly && <AnomalyBadge reason={t.AnomalyReason} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 16 }}>
        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
          style={{ background: "#1f2937", border: "1px solid #374151", borderRadius: 8, padding: "5px 12px", color: "#d1d5db", cursor: "pointer" }}>
          ← Prev
        </button>
        <span style={{ color: "#6b7280", fontSize: 13, lineHeight: "30px" }}>Page {page} / {totalPages}</span>
        <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
          style={{ background: "#1f2937", border: "1px solid #374151", borderRadius: 8, padding: "5px 12px", color: "#d1d5db", cursor: "pointer" }}>
          Next →
        </button>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const { data: summary } = useApi("/api/summary");
  const { data: cats }    = useApi("/api/categories");
  const { data: monthly } = useApi("/api/monthly");

  return (
    <div style={{ minHeight: "100vh", background: "#030712", color: "#f9fafb", fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* Top bar */}
      <header style={{ padding: "18px 32px", borderBottom: "1px solid #111827", display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 22 }}>📊</span>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: -0.5 }}>Smart Transaction Ledger</h1>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "#4b5563" }}>2024 · AI-powered</span>
      </header>

      <div style={{ display: "flex", gap: 24, padding: "24px 32px", height: "calc(100vh - 65px)", overflow: "hidden" }}>
        {/* Left column */}
        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Stat cards */}
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            <StatCard label="Total Spent"       value={summary ? fmt(summary.total_spent) : "…"}        accent="#a5b4fc" />
            <StatCard label="Transactions"      value={summary?.transaction_count ?? "…"}                />
            <StatCard label="Top Category"      value={summary?.top_category ?? "…"}                    sub={summary ? fmt(summary.top_category_amount) : ""} accent="#34d399" />
            <StatCard label="Anomalies"         value={summary?.anomaly_count ?? "…"}                   accent="#f87171" sub="flagged by AI" />
            <StatCard label="Avg. Transaction"  value={summary ? fmt(summary.average_txn) : "…"}        />
          </div>

          {/* Charts row */}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {/* Category pie */}
            <div style={{ flex: "1 1 300px", background: "#111827", border: "1px solid #1f2937", borderRadius: 16, padding: 20 }}>
              <h3 style={{ margin: "0 0 16px", fontSize: 14, fontWeight: 600, color: "#9ca3af" }}>Spending by Category</h3>
              {cats && (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={cats} dataKey="total" nameKey="category" cx="50%" cy="50%" outerRadius={80} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {cats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => fmt(v)} contentStyle={{ background: "#1f2937", border: "none", borderRadius: 8, color: "#f9fafb", fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Monthly trend */}
            <div style={{ flex: "2 1 400px", background: "#111827", border: "1px solid #1f2937", borderRadius: 16, padding: 20 }}>
              <h3 style={{ margin: "0 0 16px", fontSize: 14, fontWeight: 600, color: "#9ca3af" }}>Monthly Spending</h3>
              {monthly && (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={monthly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="month" tick={{ fill: "#6b7280", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v) => fmt(v)} contentStyle={{ background: "#1f2937", border: "none", borderRadius: 8, color: "#f9fafb", fontSize: 12 }} />
                    <Line type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2} dot={{ fill: "#6366f1", r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Category bar chart */}
          <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 16, padding: 20 }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 14, fontWeight: 600, color: "#9ca3af" }}>Category Breakdown</h3>
            {cats && (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={cats} layout="vertical">
                  <XAxis type="number" tick={{ fill: "#6b7280", fontSize: 11 }} tickFormatter={(v) => `$${(v/1000).toFixed(1)}k`} />
                  <YAxis type="category" dataKey="category" tick={{ fill: "#d1d5db", fontSize: 12 }} width={130} />
                  <Tooltip formatter={(v) => fmt(v)} contentStyle={{ background: "#1f2937", border: "none", borderRadius: 8, color: "#f9fafb", fontSize: 12 }} />
                  <Bar dataKey="total" radius={4}>
                    {cats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Transaction table */}
          <TransactionsTable />
        </div>

        {/* Chat sidebar */}
        <ChatSidebar />
      </div>
    </div>
  );
}
