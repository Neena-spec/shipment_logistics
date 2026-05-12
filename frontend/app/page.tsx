"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  ChevronRight,
  Clock,
  Gauge,
  MapPin,
  Moon,
  PackageCheck,
  Radar,
  RefreshCw,
  Route,
  Search,
  Send,
  ShieldCheck,
  Sun,
  Truck,
  Zap
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type Shipment = {
  id: string;
  origin: string;
  destination: string;
  status: string;
  eta: string;
  carrier: string;
  route: string;
  primary_disruption: string;
  recommended_action: string;
  risk: {
    risk_score: number;
    risk_level: string;
    delay_probability: number;
    confidence: number;
    factor_breakdown: { factor: string; score: number; importance: number }[];
    reasoning: string;
  };
  prediction: {
    estimated_delay_hours: number;
    congestion_probability: number;
    weather_impact_score: number;
    route_efficiency_score: number;
  };
  analysis_source?: string;
};

type AgentLog = {
  timestamp: string;
  agent: string;
  message: string;
  icon: string;
};

type Metrics = {
  prediction_accuracy: number;
  alert_precision: number;
  response_latency_ms: number;
  retrieval_quality: number;
  ai_reasoning_confidence: number;
  risk_reduction_estimate: number;
  ragas: Record<string, number>;
};

function riskClass(level: string) {
  if (level === "Critical") return "bg-rose-50 text-rose-700 border-rose-200";
  if (level === "High") return "bg-amber-50 text-amber-700 border-amber-200";
  if (level === "Medium") return "bg-sky-50 text-sky-700 border-sky-200";
  return "bg-emerald-50 text-emerald-700 border-emerald-200";
}

function pct(value: number) {
  return `${Math.round(value * 100)}%`;
}

export default function Dashboard() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedId, setSelectedId] = useState("S-104");
  const [query, setQuery] = useState("");
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [activeAgents, setActiveAgents] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [apiStatus, setApiStatus] = useState<"Connecting" | "OpenAI API" | "API unavailable">("Connecting");
  const [assistantInput, setAssistantInput] = useState("Which shipments are most likely to be delayed?");
  const [assistantAnswer, setAssistantAnswer] = useState("Ask the AI assistant about risks, mitigation plans, or shipment exceptions.");
  const [scenario, setScenario] = useState("weather");
  const [simulation, setSimulation] = useState<string>("Run a what-if scenario to estimate downstream risk.");
  const [dark, setDark] = useState(false);

  const selected = shipments.find((item) => item.id === selectedId) ?? shipments[0];
  const sidebarLinks = [
    { label: "Shipments", icon: Radar, target: "shipments-panel" },
    { label: "Tracking", icon: Activity, target: "tracking-panel" },
    { label: "Assistant", icon: Bot, target: "assistant-panel" },
    { label: "Simulation", icon: Route, target: "simulation-panel" },
    { label: "Agents", icon: PackageCheck, target: "agents-panel" }
  ];

  function scrollToPanel(target: string) {
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function refreshData() {
    try {
      const [shipmentRes, logRes, metricRes] = await Promise.all([
        fetch(`${API}/api/shipments`, { cache: "no-store" }),
        fetch(`${API}/api/logs`, { cache: "no-store" }),
        fetch(`${API}/api/metrics`, { cache: "no-store" })
      ]);
      if (!shipmentRes.ok || !logRes.ok || !metricRes.ok) {
        throw new Error("API unavailable");
      }
      const shipmentJson = await shipmentRes.json();
      const logJson = await logRes.json();
      setShipments(shipmentJson.shipments);
      if (!selectedId && shipmentJson.shipments.length) {
        setSelectedId(shipmentJson.shipments[0].id);
      }
      setLogs(logJson.logs);
      setActiveAgents(logJson.active_agents);
      setMetrics(await metricRes.json());
      setApiStatus("OpenAI API");
    } catch {
      setApiStatus("API unavailable");
    }
  }

  useEffect(() => {
    refreshData().catch(() => undefined);
    const timer = window.setInterval(() => refreshData().catch(() => undefined), 4500);
    return () => window.clearInterval(timer);
  }, []);

  const filtered = useMemo(() => {
    const text = query.toLowerCase();
    return shipments.filter((item) => `${item.id} ${item.origin} ${item.destination} ${item.status}`.toLowerCase().includes(text));
  }, [shipments, query]);

  const kpis = useMemo(() => {
    const highRisk = shipments.filter((item) => item.risk.risk_score >= 60).length;
    const avgRisk = shipments.length ? Math.round(shipments.reduce((sum, item) => sum + item.risk.risk_score, 0) / shipments.length) : 0;
    return [
      { label: "Active Shipments", value: shipments.length, icon: Truck, tone: "text-signal" },
      { label: "High Risk", value: highRisk, icon: AlertTriangle, tone: "text-rose" },
      { label: "Avg Delay Risk", value: `${avgRisk}%`, icon: Gauge, tone: "text-amber" },
      { label: "AI Confidence", value: metrics ? pct(metrics.ai_reasoning_confidence) : "84%", icon: ShieldCheck, tone: "text-teal" }
    ];
  }, [shipments, metrics]);

  async function askAssistant() {
    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: assistantInput, shipment_id: selected?.id })
      });
      if (!res.ok) throw new Error("Assistant API unavailable");
      const json = await res.json();
      setAssistantAnswer(json.content);
    } catch {
      setAssistantAnswer("The AI assistant API is unavailable. Check the backend OpenAI configuration and try again.");
    }
  }

  async function runSimulation() {
    try {
      const res = await fetch(`${API}/api/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario_type: scenario, severity: 4, shipment_id: selected?.id })
      });
      if (!res.ok) throw new Error("Simulation API unavailable");
      const json = await res.json();
      setSimulation(json.executive_summary);
    } catch {
      setSimulation("The simulation API is unavailable. Check the backend OpenAI configuration and try again.");
    }
  }

  return (
    <main className={dark ? "dark" : ""}>
      <div className="min-h-screen bg-slate-50 text-ink dark:bg-slate-950 dark:text-slate-100">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-20 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex lg:flex-col lg:items-center lg:gap-5 lg:py-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-signal text-white">
            <Truck size={22} />
          </div>
          {sidebarLinks.map(({ label, icon: Icon, target }) => (
            <button
              key={target}
              onClick={() => scrollToPanel(target)}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-signal focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-2 dark:hover:bg-slate-800 dark:focus:ring-offset-slate-900"
              title={label}
              aria-label={`Go to ${label}`}
              type="button"
            >
              <Icon size={20} />
            </button>
          ))}
        </aside>

        <section className="lg:pl-20">
          <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-teal">AI Logistics Copilot</p>
                <h1 className="text-2xl font-semibold tracking-normal">Shipment Risk & Intelligence Command Center</h1>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-200 sm:inline-flex">{apiStatus}</span>
                <button onClick={() => refreshData()} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200" title="Refresh">
                  <RefreshCw size={18} />
                </button>
                <button onClick={() => setDark(!dark)} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200" title="Toggle theme">
                  {dark ? <Sun size={18} /> : <Moon size={18} />}
                </button>
              </div>
            </div>
          </header>

          <div className="mx-auto grid max-w-7xl gap-5 px-5 py-5 xl:grid-cols-[1fr_360px]">
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {kpis.map(({ label, value, icon: Icon, tone }) => (
                  <div key={label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-500 dark:text-slate-400">{label}</span>
                      <Icon className={tone} size={20} />
                    </div>
                    <div className="mt-3 text-2xl font-semibold">{value}</div>
                  </div>
                ))}
              </div>

              <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
                <div id="shipments-panel" className="scroll-mt-24 rounded-lg border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-lg font-semibold">🚚 Smart Shipment Dashboard</h2>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Live risk scoring, ETA intelligence, and anomaly signals.</p>
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 text-slate-400" size={17} />
                      <input value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-signal dark:border-slate-700 dark:bg-slate-950" placeholder="Search shipments" />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                        <tr>
                          <th className="px-4 py-3">Shipment</th>
                          <th className="px-4 py-3">Lane</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">ETA</th>
                          <th className="px-4 py-3">Delay</th>
                          <th className="px-4 py-3">Risk</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((shipment) => (
                          <tr key={shipment.id} onClick={() => setSelectedId(shipment.id)} className="cursor-pointer border-t border-slate-100 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60">
                            <td className="px-4 py-3 font-semibold">{shipment.id}</td>
                            <td className="px-4 py-3">
                              <div>{shipment.origin}</div>
                              <div className="text-slate-500">{shipment.destination}</div>
                            </td>
                            <td className="px-4 py-3">{shipment.status}</td>
                            <td className="px-4 py-3">{shipment.eta}</td>
                            <td className="px-4 py-3">{shipment.risk.delay_probability}%</td>
                            <td className="px-4 py-3">
                              <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${riskClass(shipment.risk.risk_level)}`}>{shipment.risk.risk_level}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div id="tracking-panel" className="scroll-mt-24 rounded-lg border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                  {selected ? (
                    <>
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-lg font-semibold">📍 Tracking Intelligence</h2>
                          <p className="text-sm text-slate-500 dark:text-slate-400">{selected.route}</p>
                        </div>
                        <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${riskClass(selected.risk.risk_level)}`}>{selected.risk.risk_level}</span>
                      </div>
                      <div className="mt-4 rounded-lg bg-slate-950 p-4 text-white">
                        <div className="flex items-center justify-between text-sm">
                          <span>{selected.origin}</span>
                          <ChevronRight size={18} />
                          <span>{selected.destination}</span>
                        </div>
                        <div className="relative mt-5 h-2 rounded-full bg-slate-700">
                          <div className="h-2 w-2/3 rounded-full bg-teal" />
                          <MapPin className="absolute left-[62%] top-[-18px] text-teal" size={22} />
                        </div>
                        <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
                          <div><Clock size={16} /> {selected.prediction.estimated_delay_hours}h impact</div>
                          <div><Zap size={16} /> {selected.prediction.route_efficiency_score}% route</div>
                          <div><AlertTriangle size={16} /> {selected.prediction.weather_impact_score}% weather</div>
                        </div>
                      </div>
                      <div className="mt-4">
                        <h3 className="text-sm font-semibold">Explainable AI</h3>
                        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{selected.risk.reasoning}</p>
                        <div className="mt-3 space-y-2">
                          {selected.risk.factor_breakdown.map((factor) => (
                            <div key={factor.factor}>
                              <div className="mb-1 flex justify-between text-xs text-slate-500">
                                <span className="capitalize">{factor.factor}</span>
                                <span>{factor.score}%</span>
                              </div>
                              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                                <div className="h-2 rounded-full bg-signal" style={{ width: `${factor.score}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              </section>

              <section className="grid gap-5 xl:grid-cols-2">
                <div id="assistant-panel" className="scroll-mt-24 rounded-lg border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-lg font-semibold">🤖 AI Logistics Assistant</h2>
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-6 dark:border-slate-700 dark:bg-slate-950">{assistantAnswer}</div>
                  <div className="mt-3 flex gap-2">
                    <input value={assistantInput} onChange={(event) => setAssistantInput(event.target.value)} className="h-11 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-signal dark:border-slate-700 dark:bg-slate-950" />
                    <button onClick={askAssistant} className="flex h-11 w-11 items-center justify-center rounded-lg bg-signal text-white" title="Send">
                      <Send size={18} />
                    </button>
                  </div>
                </div>

                <div id="simulation-panel" className="scroll-mt-24 rounded-lg border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-lg font-semibold">🔮 What-If Simulation</h2>
                  <div className="mt-3 flex gap-2">
                    <select value={scenario} onChange={(event) => setScenario(event.target.value)} className="h-11 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                      {["weather", "traffic", "customs", "route", "port", "warehouse"].map((item) => <option key={item}>{item}</option>)}
                    </select>
                    <button onClick={runSimulation} className="rounded-lg bg-ink px-4 text-sm font-semibold text-white dark:bg-white dark:text-ink">Run</button>
                  </div>
                  <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-600 dark:bg-slate-950 dark:text-slate-300">{simulation}</p>
                </div>
              </section>
            </div>

            <aside className="space-y-5">
              <section id="agents-panel" className="scroll-mt-24 rounded-lg border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">AI Agent Activity</h2>
                  <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">Live</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeAgents.slice(0, 4).map((agent) => (
                    <span key={agent} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{agent}</span>
                  ))}
                </div>
                <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-100">
                  {logs.map((log, index) => (
                    <div key={`${log.timestamp}-${index}`} className="activity-row rounded-md border border-slate-800 bg-slate-900 px-3 py-2">
                      <span className="text-teal">[{log.timestamp}]</span> {log.icon} <span className="text-sky-300">{log.agent}:</span> {log.message}
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-lg font-semibold">📊 Evaluation Metrics</h2>
                <div className="mt-3 space-y-3">
                  {metrics ? [
                    ["Prediction accuracy", pct(metrics.prediction_accuracy)],
                    ["Alert precision", pct(metrics.alert_precision)],
                    ["Retrieval quality", pct(metrics.retrieval_quality)],
                    ["Latency", `${metrics.response_latency_ms}ms`],
                    ["Risk reduction", pct(metrics.risk_reduction_estimate)]
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-950">
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  )) : null}
                </div>
              </section>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
