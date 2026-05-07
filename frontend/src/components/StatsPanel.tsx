import type { DashboardStats, Topology } from "../types/dstms";

type StatsPanelProps = {
  topology: Topology;
  stats: DashboardStats;
  connected: boolean;
};

export default function StatsPanel({ topology, stats, connected }: StatsPanelProps) {
  const items = [
    { label: "Topology", value: topology },
    { label: "Active nodes", value: stats.activeNodes },
    { label: "Edges", value: stats.edgeCount },
    { label: "Messages", value: stats.messagesSent },
    { label: "Avg latency", value: `${stats.averageLatencyMs}ms` },
    { label: "Offline", value: stats.failedNodes }
  ];

  return (
    <section className="stats-grid" aria-label="Dashboard statistics">
      <div className={connected ? "status-pill online" : "status-pill offline"}>{connected ? "Backend online" : "Backend offline"}</div>
      {items.map((item) => (
        <div className="stat-tile" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </section>
  );
}
