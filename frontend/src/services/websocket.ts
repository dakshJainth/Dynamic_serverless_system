import { io, type Socket } from "socket.io-client";
import type { DashboardState, MessageComplete, MessageHop, Topology } from "../types/dstms";

const SOCKET_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8080/ui";

export type SocketHandlers = {
  onState: (state: DashboardState) => void;
  onHop: (hop: MessageHop) => void;
  onComplete: (message: MessageComplete) => void;
  onError: (message: string) => void;
  onConnectionChange: (connected: boolean) => void;
};

export function connectDashboardSocket(handlers: SocketHandlers): Socket {
  const socket = io(SOCKET_URL, {
    transports: ["websocket"],
    reconnection: true
  });

  socket.on("connect", () => {
    handlers.onConnectionChange(true);
    socket.emit("state:request");
  });

  socket.on("disconnect", () => {
    handlers.onConnectionChange(false);
  });

  socket.on("state:update", handlers.onState);
  socket.on("message:hop", handlers.onHop);
  socket.on("message:complete", handlers.onComplete);
  socket.on("message:error", (payload: { message?: string }) => handlers.onError(payload.message || "Message failed"));
  socket.on("topology:error", (payload: { message?: string }) => handlers.onError(payload.message || "Topology change failed"));
  socket.on("connect_error", (error) => handlers.onError(error.message));

  return socket;
}

export function setTopology(socket: Socket | null, topology: Topology) {
  socket?.emit("topology:set", { topology });
}

export function sendMessage(socket: Socket | null, sourceId: string, text: string) {
  socket?.emit("message:send", { sourceId, text });
}
