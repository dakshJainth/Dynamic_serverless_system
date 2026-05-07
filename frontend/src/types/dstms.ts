export type Topology = "mesh" | "star" | "ring" | "tree" | "hybrid";

export type NodeStatus = "online" | "offline";

export type DstmsNode = {
  nodeId: string;
  status: NodeStatus;
  load: number;
  receivedCount: number;
  lastHeartbeat: string;
  connectedAt: string;
};

export type GraphEdge = {
  source: string;
  target: string;
};

export type DashboardStats = {
  activeNodes: number;
  failedNodes: number;
  edgeCount: number;
  messagesSent: number;
  averageLatencyMs: number;
};

export type LogEntry = {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error";
  message: string;
  meta?: Record<string, unknown>;
};

export type MessageRecord = {
  messageId: string;
  sourceId: string;
  text: string;
  topology: Topology;
  route: GraphEdge[];
  sentAt: string;
};

export type DashboardState = {
  topology: Topology;
  nodes: DstmsNode[];
  edges: GraphEdge[];
  neighbors: Record<string, string[]>;
  stats: DashboardStats;
  recentMessages: MessageRecord[];
  logs: LogEntry[];
};

export type MessageHop = {
  messageId: string;
  from: string;
  to: string;
  text: string;
  timestamp: string;
  hopIndex: number;
  sentAt: number;
};

export type MessageComplete = {
  messageId: string;
  deliveredCount: number;
  latencyMs: number;
  route: GraphEdge[];
};
