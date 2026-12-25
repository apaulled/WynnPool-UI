import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowUpRight,
  ChevronDown,
  CircleHelp,
  Database,
  RefreshCw,
  Search,
  ShieldCheck,
  Swords,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getGraph, getOdds } from "./api";
import { chartData, oddsSummary, poolLabel, rewardLabel, SERIES_COLORS } from "./format";
import type { GraphResponse, OddsResponse, PoolType } from "./types";

type View = "history" | "odds";
type LoadState<T> = { data: T | null; error: string | null; loading: boolean };

function useRemote<T>(loader: () => Promise<T>, dependencies: unknown[]) {
  const [state, setState] = useState<LoadState<T>>({
    data: null,
    error: null,
    loading: true,
  });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    loader()
      .then((data) => {
        if (active) setState({ data, error: null, loading: false });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            data: null,
            error:
              error instanceof Error ? error.message : "Could not reach the WynnPool API.",
            loading: false,
          });
        }
      });
    return () => {
      active = false;
    };
    // dependencies intentionally control refresh of the request
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencies, reloadKey]);

  return { ...state, refresh: () => setReloadKey((key) => key + 1) };
}

function App() {
  const [view, setView] = useState<View>("history");
  const [poolType, setPoolType] = useState<PoolType | "all">("all");
  const [poolName, setPoolName] = useState("");
  const [rewardName, setRewardName] = useState("");
  const [poolSearch, setPoolSearch] = useState("");

  const graphRequest = useRemote<GraphResponse>(
    () =>
      getGraph({
        name: poolName || undefined,
        reward: rewardName || undefined,
        type: poolType,
      }),
    [poolName, poolType, rewardName],
  );
  const oddsRequest = useRemote<OddsResponse>(() => getOdds({ type: poolType }), [poolType]);

  const graph = graphRequest.data;
  const odds = oddsRequest.data;
  const activeRequest = view === "history" ? graphRequest : oddsRequest;
  const summaries = useMemo(() => oddsSummary(odds?.pools ?? []), [odds]);
  const filteredPools = useMemo(() => {
    const needle = poolSearch.trim().toLowerCase();
    return (odds?.pools ?? []).filter((pool) =>
      `${pool.internalName} ${pool.type}`.toLowerCase().includes(needle),
    );
  }, [odds, poolSearch]);
  const plottedData = useMemo(() => chartData(graph?.series ?? []), [graph]);

  function chooseType(type: PoolType | "all") {
    setPoolType(type);
    setPoolName("");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="WynnPool home">
          <span className="brand-mark"><Swords size={19} /></span>
          <span>WYNN<span className="brand-light">POOL</span></span>
        </a>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main views">
          <button
            className={`side-link ${view === "history" ? "selected" : ""}`}
            onClick={() => setView("history")}
          >
            <Activity size={17} /> <span>Pool history</span>
            {view === "history" && <span className="nav-indicator" />}
          </button>
          <button
            className={`side-link ${view === "odds" ? "selected" : ""}`}
            onClick={() => setView("odds")}
          >
            <ArrowDownWideNarrow size={17} /> <span>Reward odds</span>
            {view === "odds" && <span className="nav-indicator" />}
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-status"><span className="status-dot" /> Snapshot archive</div>
          <div className="sidebar-caption">Weekly pool snapshots</div>
          <div className="sidebar-caption">Wynncraft public data</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>WynnPool</span><span className="crumb-slash">/</span>{view === "history" ? "Pool history" : "Reward odds"}</div>
          <div className="topbar-right">
            <span className="live-label"><span className="status-dot" /> ARCHIVE</span>
            <button className="icon-button" aria-label="Refresh data" onClick={activeRequest.refresh} disabled={activeRequest.loading}>
              <RefreshCw size={16} className={activeRequest.loading ? "spin" : ""} />
            </button>
          </div>
        </header>

        <div className="page-wrap">
          <section className="page-heading">
            <div className="eyebrow"><span className="eyebrow-line" /> WYNNCRAFT · LOOT INTELLIGENCE</div>
            <div className="heading-row">
              <div>
                <h1>{view === "history" ? <>Pool <span>history</span></> : <>Reward <span>odds</span></>}</h1>
                <p className="subtitle">
                  {view === "history"
                    ? "Explore how camp and raid rewards change from week to week."
                    : "See how often each reward appears across recorded weekly snapshots."}
                </p>
              </div>
              <div className="data-badge"><Database size={15} /><span>{weekCountLabel(odds?.recorded_weeks ?? graph?.weeks.length ?? 0).toUpperCase()} RECORDED</span></div>
            </div>
          </section>

          <div className="type-filter" role="group" aria-label="Filter pool type">
            {(["all", "camp", "raid"] as const).map((type) => (
              <button
                key={type}
                className={`type-chip ${poolType === type ? "active" : ""}`}
                onClick={() => chooseType(type)}
              >
                {type === "all" ? "All pools" : type === "camp" ? "Camps" : "Raids"}
              </button>
            ))}
          </div>

          {activeRequest.error && (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <div><strong>Couldn’t load pool data</strong><span>{activeRequest.error}. Check the backend is running and VITE_API_URL is correct.</span></div>
              <button onClick={activeRequest.refresh}>Retry</button>
            </div>
          )}

          {view === "history" ? (
            <HistoryView
              graph={graph}
              plottedData={plottedData}
              loading={graphRequest.loading}
              poolName={poolName}
              rewardName={rewardName}
              onPoolName={setPoolName}
              onRewardName={setRewardName}
            />
          ) : (
            <OddsView
              odds={odds}
              pools={filteredPools}
              search={poolSearch}
              onSearch={setPoolSearch}
              loading={oddsRequest.loading}
              summary={summaries}
            />
          )}

          <footer className="footer">
            <span><ShieldCheck size={14} /> Historical pool data, not a prediction of actual drop chance.</span>
            <a href="https://docs.wynncraft.com/modules/map/list-map-loot-pools" target="_blank" rel="noreferrer">Wynncraft API <ArrowUpRight size={13} /></a>
          </footer>
        </div>
      </main>
    </div>
  );
}

interface HistoryViewProps {
  graph: GraphResponse | null;
  plottedData: Record<string, string | number>[];
  loading: boolean;
  poolName: string;
  rewardName: string;
  onPoolName: (value: string) => void;
  onRewardName: (value: string) => void;
}

function HistoryView({
  graph,
  plottedData,
  loading,
  poolName,
  rewardName,
  onPoolName,
  onRewardName,
}: HistoryViewProps) {
  const selectedReward = graph?.filters.rewards.find((reward) => reward.name === rewardName);
  const selectedPool = graph?.filters.names.find((pool) => pool.internalName === poolName);
  const metric = poolName ? "REWARD TYPES" : "POOLS TRACKED";
  const summaryValue = poolName
    ? graph?.series.length ?? 0
    : rewardName
      ? graph?.series.length ?? 0
      : graph?.filters.names.length ?? 0;
  const chartTitle = rewardName
    ? `${selectedReward?.name ?? rewardName} by pool`
    : poolName
      ? `${selectedPool?.internalName ?? poolName} reward history`
      : "Choose a reward or pool to explore";
  const legendLabel = poolName && !rewardName ? "REWARDS IN SELECTED POOL" : "POOLS WITH SELECTED REWARD";

  return (
    <>
      <section className="filter-card">
        <div className="section-title"><span className="section-icon"><Search size={16} /></span><div><h2>Explore history</h2><p>Choose a pool, a reward, or both to compare.</p></div></div>
        <div className="filter-grid">
          <label className="select-field">
            <span>NAME <small>POOL / CAMP / RAID</small></span>
            <div className="select-wrap">
              <select value={poolName} onChange={(event) => onPoolName(event.target.value)}>
                <option value="">All names</option>
                {(graph?.filters.names ?? []).map((pool) => (
                  <option key={`${pool.type}-${pool.internalName}`} value={pool.internalName}>
                    {poolLabel(pool)}
                  </option>
                ))}
              </select><ChevronDown size={16} />
            </div>
          </label>
          <label className="select-field">
            <span>REWARD <small>ITEM OR REWARD TYPE</small></span>
            <div className="select-wrap">
              <select value={rewardName} onChange={(event) => onRewardName(event.target.value)}>
                <option value="">All rewards</option>
                {Array.from(
                  new Map((graph?.filters.rewards ?? []).map((reward) => [reward.name, reward])).values(),
                ).map((reward) => (
                  <option key={`${reward.name}-${reward.type}-${reward.tier ?? ""}`} value={reward.name}>
                    {rewardLabel(reward)}
                  </option>
                ))}
              </select><ChevronDown size={16} />
            </div>
          </label>
        </div>
      </section>

      <section className="chart-card">
        <div className="chart-heading">
          <div><div className="card-kicker">WEEKLY SNAPSHOTS</div><h2>{chartTitle}</h2></div>
          <div className="metric-pill">
            <span className="metric-dot" /> {graph?.weeks.length ?? 0} DATA{" "}
            {(graph?.weeks.length ?? 0) === 1 ? "POINT" : "POINTS"}
          </div>
        </div>
        {loading && !graph ? <LoadingState /> : graph?.weeks.length ? (
          <>
            <div className="chart-area">
              {graph.series.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={plottedData} margin={{ top: 14, right: 18, left: -12, bottom: 4 }}>
                    <CartesianGrid stroke="#28333a" strokeDasharray="3 5" vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: "#829099", fontSize: 11 }} axisLine={{ stroke: "#354148" }} tickLine={false} tickMargin={12} />
                    <YAxis allowDecimals={false} width={44} tick={{ fill: "#829099", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    {graph.series.map((series, index) => (
                      <Line
                        key={series.id}
                        type="monotone"
                        dataKey={series.id}
                        name={series.label}
                        stroke={SERIES_COLORS[index % SERIES_COLORS.length]}
                        strokeWidth={2}
                        dot={{ r: 3, strokeWidth: 0, fill: SERIES_COLORS[index % SERIES_COLORS.length] }}
                        activeDot={{ r: 5, stroke: "#11181d", strokeWidth: 2 }}
                        connectNulls
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState icon={<Activity size={22} />} title="Select a filter to draw the chart" text="Choose a reward to compare pools, or choose a pool to see its reward history." />
              )}
            </div>
            {graph.series.length > 0 && (
              <div className="legend-area">
                <div className="legend-heading">{legendLabel}</div>
                <div className="legend-items">
                  {graph.series.map((series, index) => (
                    <span className="legend-item" key={series.id}>
                      <i style={{ backgroundColor: SERIES_COLORS[index % SERIES_COLORS.length] }} />
                      {series.label}
                      {poolName && rewardName && <small>{series.reward.type.toLowerCase()}</small>}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : loading ? <LoadingState /> : (
          <EmptyState icon={<Database size={22} />} title="No snapshots recorded yet" text="Once the backend records its first weekly snapshot, reward history will appear here." />
        )}
      </section>

      <div className="insight-strip">
        <div className="insight-icon"><CircleHelp size={17} /></div>
        <p><strong>{metric}:</strong> {summaryValue}. The chart counts matching reward entries per pool and week; it does not sum the reward amount.</p>
      </div>
    </>
  );
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <div className="tooltip-date">{label}</div>
      {payload.map((point) => (
        <div className="tooltip-row" key={point.name}>
          <span><i style={{ backgroundColor: point.color }} />{point.name}</span><strong>{point.value}</strong>
        </div>
      ))}
    </div>
  );
}

interface OddsViewProps {
  odds: OddsResponse | null;
  pools: OddsResponse["pools"];
  search: string;
  onSearch: (value: string) => void;
  loading: boolean;
  summary: { pools: number; rewards: number };
}

function OddsView({ odds, pools, search, onSearch, loading, summary }: OddsViewProps) {
  return (
    <>
      <section className="stats-grid">
        <StatCard label="RECORDED WEEKS" value={odds?.recorded_weeks ?? 0} caption="Weekly API snapshots" icon={<Database size={17} />} />
        <StatCard label="CAMPS & RAIDS" value={summary.pools} caption="Pools with history" icon={<Swords size={17} />} />
        <StatCard label="REWARD ENTRIES" value={summary.rewards} caption="Across visible pools" icon={<Activity size={17} />} />
      </section>
      <section className="odds-card">
        <div className="odds-header">
          <div><div className="card-kicker">POOL BREAKDOWN</div><h2>Reward appearance</h2><p>Historical frequency and average quantity from recorded snapshots.</p></div>
          <label className="search-box"><Search size={16} /><input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Find a camp or raid" aria-label="Search camps and raids" /></label>
        </div>
        {loading && !odds ? <LoadingState /> : pools.length ? (
          <div className="pool-list">
            {pools.map((pool) => (
              <details className="pool-panel" key={`${pool.type}-${pool.internalName}`} open>
                <summary>
                  <span className={`pool-type-icon ${pool.type}`}><Swords size={16} /></span>
                  <span className="pool-summary-name">{pool.internalName}<small>{pool.type === "camp" ? "CAMP" : "RAID"} · {pool.rewards.length} REWARDS</small></span>
                  <span className="pool-summary-weeks">{weekCountLabel(odds?.recorded_weeks ?? 0)}</span>
                  <ChevronDown size={17} className="pool-chevron" />
                </summary>
                <div className="table-scroll">
                  <table>
                    <thead><tr><th>REWARD</th><th>TYPE</th><th>APPEARED IN WEEKS</th><th>APPEARANCE RATE</th><th>AVG. AMOUNT / WEEK</th></tr></thead>
                    <tbody>
                      {pool.rewards.map((reward) => (
                        <tr key={`${reward.name}-${reward.type}-${reward.tier ?? ""}`}>
                          <td className="reward-name">{reward.name}{reward.tier && <span className={`tier tier-${reward.tier.toLowerCase()}`}>{reward.tier}</span>}</td>
                          <td><span className="reward-type">{reward.type.toLowerCase()}</span></td>
                          <td className="week-count">{reward.weeks_present}<span> / {odds?.recorded_weeks ?? 0}</span></td>
                          <td><div className="rate-cell"><div className="rate-track"><div className="rate-fill" style={{ width: `${Math.min(reward.appearance_percent, 100)}%` }} /></div><strong>{reward.appearance_percent.toFixed(1)}%</strong></div></td>
                          <td className="amount-cell">{formatAmount(reward.amount_share_per_week)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            ))}
          </div>
        ) : loading ? <LoadingState /> : (
          <EmptyState icon={<Search size={22} />} title={search ? "No matching pools" : "No snapshots recorded yet"} text={search ? "Try a different name or clear the search." : "Pool statistics will appear once the first API snapshot is saved."} />
        )}
      </section>
      <div className="insight-strip">
        <div className="insight-icon"><CircleHelp size={17} /></div>
        <p><strong>How to read this:</strong> appearance rate is the share of recorded weeks containing the reward. Average amount per week is the sum of listed amounts divided by all recorded weeks, including weeks when it was absent.</p>
      </div>
    </>
  );
}

function StatCard({ label, value, caption, icon }: { label: string; value: number; caption: string; icon: React.ReactNode }) {
  return <div className="stat-card"><span className="stat-icon">{icon}</span><span className="stat-label">{label}</span><strong>{value.toLocaleString()}</strong><span className="stat-caption">{caption}</span></div>;
}

function LoadingState() {
  return <div className="loading-state"><span className="loader" />Loading weekly pool data…</div>;
}

function EmptyState({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <div className="empty-state"><span className="empty-icon">{icon}</span><strong>{title}</strong><p>{text}</p></div>;
}

function formatAmount(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
}

function weekCountLabel(count: number) {
  return `${count.toLocaleString()} ${count === 1 ? "week" : "weeks"}`;
}

export default App;
