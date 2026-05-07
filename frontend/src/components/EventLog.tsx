import type { LogEntry, MessageComplete, MessageHop, MessageRecord } from "../types/dstms";

type EventLogProps = {
  logs: LogEntry[];
  recentMessages: MessageRecord[];
  lastHop: MessageHop | null;
  lastComplete: MessageComplete | null;
  error: string | null;
};

export default function EventLog({ logs, recentMessages, lastHop, lastComplete, error }: EventLogProps) {
  return (
    <aside className="activity-panel" aria-label="Activity log">
      <div className="panel-heading">
        <h2>Activity</h2>
        <span>{recentMessages.length} messages</span>
      </div>

      {error ? <div className="inline-alert">{error}</div> : null}

      {lastHop ? (
        <div className="live-hop">
          <span>Live hop</span>
          <strong>
            {lastHop.from} to {lastHop.to}
          </strong>
        </div>
      ) : null}

      {lastComplete ? (
        <div className="complete-line">
          Delivered to {lastComplete.deliveredCount} nodes in {lastComplete.latencyMs}ms
        </div>
      ) : null}

      <div className="log-list">
        {logs.map((log) => (
          <article className={`log-entry ${log.level}`} key={log.id}>
            <time>{new Date(log.timestamp).toLocaleTimeString()}</time>
            <p>{log.message}</p>
          </article>
        ))}
      </div>
    </aside>
  );
}
