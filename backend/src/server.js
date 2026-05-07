const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const { TOPOLOGIES, buildTopology, findBroadcastRoute, sortNodeIds } = require("./topology");

const PORT = Number(process.env.PORT || 8080);
const HEARTBEAT_TIMEOUT_MS = Number(process.env.HEARTBEAT_TIMEOUT_MS || 15000);
const HEARTBEAT_SWEEP_MS = Number(process.env.HEARTBEAT_SWEEP_MS || 5000);
const MESSAGE_HOP_DELAY_MS = Number(process.env.MESSAGE_HOP_DELAY_MS || 450);

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const uiNamespace = io.of("/ui");
const nodeNamespace = io.of("/nodes");

const state = {
  topology: "mesh",
  nodes: new Map(),
  edges: [],
  neighbors: {},
  messagesSent: 0,
  latencySamples: [],
  recentMessages: [],
  logs: []
};

function nowIso() {
  return new Date().toISOString();
}

function log(level, message, meta = {}) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    timestamp: nowIso(),
    level,
    message,
    meta
  };

  state.logs.unshift(entry);
  state.logs = state.logs.slice(0, 80);
  console.log(`[${entry.timestamp}] [${level}] ${message}`, meta);
}

function getActiveNodeIds() {
  return sortNodeIds(
    [...state.nodes.values()]
      .filter((node) => node.status === "online")
      .map((node) => node.nodeId)
  );
}

function rebuildTopology(reason) {
  const graph = buildTopology(state.topology, getActiveNodeIds());
  state.edges = graph.edges;
  state.neighbors = graph.neighbors;

  [...state.nodes.values()].forEach((node) => {
    if (node.status === "online") {
      nodeNamespace.to(node.socketId).emit("topology:update", {
        topology: state.topology,
        nodeId: node.nodeId,
        neighbors: state.neighbors[node.nodeId] || []
      });
    }
  });

  if (reason) {
    log("info", `Topology rebuilt: ${reason}`, {
      topology: state.topology,
      activeNodes: graph.nodes.length,
      edges: graph.edges.length
    });
  }

  emitState();
}

function getDashboardState() {
  const nodes = sortNodeIds([...state.nodes.keys()]).map((nodeId) => {
    const node = state.nodes.get(nodeId);
    return {
      nodeId,
      status: node.status,
      load: node.load,
      receivedCount: node.receivedCount,
      lastHeartbeat: node.lastHeartbeat,
      connectedAt: node.connectedAt
    };
  });

  const activeNodes = nodes.filter((node) => node.status === "online").length;
  const failedNodes = nodes.filter((node) => node.status === "offline").length;
  const averageLatencyMs =
    state.latencySamples.length === 0
      ? 0
      : Math.round(state.latencySamples.reduce((total, value) => total + value, 0) / state.latencySamples.length);

  return {
    topology: state.topology,
    nodes,
    edges: state.edges,
    neighbors: state.neighbors,
    stats: {
      activeNodes,
      failedNodes,
      edgeCount: state.edges.length,
      messagesSent: state.messagesSent,
      averageLatencyMs
    },
    recentMessages: state.recentMessages.slice(0, 20),
    logs: state.logs.slice(0, 40)
  };
}

function emitState() {
  uiNamespace.emit("state:update", getDashboardState());
}

function registerNode(socket, payload = {}) {
  const nodeId = String(payload.nodeId || "").trim();

  if (!nodeId) {
    socket.emit("node:error", { message: "nodeId is required" });
    socket.disconnect(true);
    return;
  }

  const previous = state.nodes.get(nodeId);
  if (previous?.socketId && previous.socketId !== socket.id) {
    nodeNamespace.to(previous.socketId).disconnectSockets(true);
  }

  state.nodes.set(nodeId, {
    nodeId,
    socketId: socket.id,
    status: "online",
    load: Number(payload.load || 0),
    receivedCount: Number(payload.receivedCount || 0),
    lastHeartbeat: nowIso(),
    connectedAt: previous?.connectedAt || nowIso()
  });

  socket.data.nodeId = nodeId;
  socket.join(nodeId);
  log("info", `${nodeId} registered`, { socketId: socket.id });
  rebuildTopology(`${nodeId} joined`);
}

function markOffline(nodeId, reason) {
  const node = state.nodes.get(nodeId);
  if (!node || node.status === "offline") {
    return;
  }

  node.status = "offline";
  node.socketId = null;
  node.lastHeartbeat = nowIso();
  log("warn", `${nodeId} marked offline`, { reason });
  rebuildTopology(`${nodeId} offline`);
}

function handleMessageSend(payload = {}) {
  const sourceId = String(payload.sourceId || "").trim();
  const text = String(payload.text || "").trim();

  if (!sourceId || !text) {
    uiNamespace.emit("message:error", { message: "sourceId and text are required" });
    return;
  }

  if (!state.neighbors[sourceId]) {
    uiNamespace.emit("message:error", { message: `${sourceId} is not online in the current topology` });
    return;
  }

  const messageId = `msg-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const sentAt = Date.now();
  const route = findBroadcastRoute(sourceId, state.neighbors);

  state.messagesSent += 1;
  state.recentMessages.unshift({
    messageId,
    sourceId,
    text,
    topology: state.topology,
    route,
    sentAt: nowIso()
  });
  state.recentMessages = state.recentMessages.slice(0, 50);
  log("info", `Message ${messageId} started from ${sourceId}`, { hops: route.length });
  emitState();

  route.forEach((hop, index) => {
    setTimeout(() => {
      const target = state.nodes.get(hop.to);
      const hopPayload = {
        messageId,
        from: hop.from,
        to: hop.to,
        text,
        timestamp: nowIso(),
        hopIndex: index,
        sentAt
      };

      uiNamespace.emit("message:hop", hopPayload);

      if (target?.status === "online" && target.socketId) {
        nodeNamespace.to(target.socketId).emit("message:deliver", hopPayload);
      }

      if (index === route.length - 1) {
        const latencyMs = Date.now() - sentAt;
        state.latencySamples.push(latencyMs);
        state.latencySamples = state.latencySamples.slice(-100);

        const completePayload = {
          messageId,
          deliveredCount: route.length + 1,
          latencyMs,
          route
        };

        uiNamespace.emit("message:complete", completePayload);
        log("info", `Message ${messageId} completed`, completePayload);
        emitState();
      }
    }, index * MESSAGE_HOP_DELAY_MS);
  });

  if (route.length === 0) {
    const latencyMs = Date.now() - sentAt;
    state.latencySamples.push(latencyMs);
    uiNamespace.emit("message:complete", {
      messageId,
      deliveredCount: 1,
      latencyMs,
      route
    });
    emitState();
  }
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok", topology: state.topology, nodes: getActiveNodeIds().length });
});

app.get("/api/state", (_req, res) => {
  res.json(getDashboardState());
});

uiNamespace.on("connection", (socket) => {
  socket.emit("state:update", getDashboardState());

  socket.on("state:request", () => {
    socket.emit("state:update", getDashboardState());
  });

  socket.on("topology:set", (payload = {}) => {
    const requestedTopology = String(payload.topology || "").toLowerCase();
    if (!TOPOLOGIES.includes(requestedTopology)) {
      socket.emit("topology:error", { message: `Unsupported topology: ${requestedTopology}` });
      return;
    }

    state.topology = requestedTopology;
    log("info", `Topology changed to ${requestedTopology}`, { by: socket.id });
    rebuildTopology("UI request");
  });

  socket.on("message:send", handleMessageSend);
});

nodeNamespace.on("connection", (socket) => {
  socket.on("node:register", (payload) => registerNode(socket, payload));

  socket.on("node:heartbeat", (payload = {}) => {
    const nodeId = socket.data.nodeId || payload.nodeId;
    const node = state.nodes.get(nodeId);
    if (!node) {
      return;
    }

    node.status = "online";
    node.socketId = socket.id;
    node.load = Number(payload.load || 0);
    node.receivedCount = Number(payload.receivedCount || node.receivedCount || 0);
    node.lastHeartbeat = nowIso();
    emitState();
  });

  socket.on("message:ack", (payload = {}) => {
    const nodeId = socket.data.nodeId || payload.nodeId;
    const node = state.nodes.get(nodeId);
    if (node) {
      node.receivedCount = Math.max(node.receivedCount, Number(payload.receivedCount || node.receivedCount || 0));
      node.lastHeartbeat = nowIso();
    }
    log("info", `${nodeId} acknowledged ${payload.messageId}`, { receivedAt: payload.receivedAt });
    emitState();
  });

  socket.on("disconnect", (reason) => {
    if (socket.data.nodeId) {
      markOffline(socket.data.nodeId, reason);
    }
  });
});

setInterval(() => {
  const cutoff = Date.now() - HEARTBEAT_TIMEOUT_MS;
  [...state.nodes.values()].forEach((node) => {
    if (node.status !== "online") {
      return;
    }

    if (new Date(node.lastHeartbeat).getTime() < cutoff) {
      markOffline(node.nodeId, "heartbeat-timeout");
    }
  });
}, HEARTBEAT_SWEEP_MS);

server.listen(PORT, "0.0.0.0", () => {
  log("info", `DSTMS backend listening on port ${PORT}`);
});

module.exports = { app, server, state };
