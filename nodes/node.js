const { io } = require("socket.io-client");

const NODE_ID = process.env.NODE_ID || `node-${Math.floor(Math.random() * 10000)}`;
const BACKEND_URL = process.env.BACKEND_URL || "http://backend:8080/nodes";
const HEARTBEAT_INTERVAL_MS = Number(process.env.HEARTBEAT_INTERVAL_MS || 3000);

let neighbors = [];
let topology = "mesh";
let receivedCount = 0;
let load = Math.round(Math.random() * 35);

const socket = io(BACKEND_URL, {
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  transports: ["websocket"]
});

function heartbeat() {
  load = Math.max(5, Math.min(100, load + Math.round(Math.random() * 12 - 6)));
  socket.emit("node:heartbeat", {
    nodeId: NODE_ID,
    load,
    receivedCount
  });
}

socket.on("connect", () => {
  console.log(`[${NODE_ID}] connected to ${BACKEND_URL}`);
  socket.emit("node:register", {
    nodeId: NODE_ID,
    load,
    receivedCount
  });
  heartbeat();
});

socket.on("topology:update", (payload) => {
  topology = payload.topology;
  neighbors = payload.neighbors || [];
  console.log(`[${NODE_ID}] topology=${topology} neighbors=${neighbors.join(",") || "none"}`);
});

socket.on("message:deliver", (payload) => {
  receivedCount += 1;
  const latencyMs = Date.now() - Number(payload.sentAt || Date.now());
  console.log(`[${NODE_ID}] message ${payload.messageId} from ${payload.from}: "${payload.text}" (${latencyMs}ms)`);

  socket.emit("message:ack", {
    nodeId: NODE_ID,
    messageId: payload.messageId,
    receivedAt: new Date().toISOString(),
    receivedCount
  });
});

socket.on("node:error", (payload) => {
  console.error(`[${NODE_ID}] registration error: ${payload.message}`);
});

socket.on("disconnect", (reason) => {
  console.warn(`[${NODE_ID}] disconnected: ${reason}`);
});

socket.on("connect_error", (error) => {
  console.error(`[${NODE_ID}] connection error: ${error.message}`);
});

setInterval(() => {
  if (socket.connected) {
    heartbeat();
  }
}, HEARTBEAT_INTERVAL_MS);
