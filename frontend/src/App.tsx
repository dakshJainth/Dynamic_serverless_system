import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import "./index.css";
import EventLog from "./components/EventLog";
import MessageBox from "./components/MessageBox";
import NetworkGraph from "./components/NetworkGraph";
import StatsPanel from "./components/StatsPanel";
import TopologyButtons from "./components/TopologyButtons";
import { connectDashboardSocket, sendMessage, setTopology } from "./services/websocket";
import type { DashboardState, MessageComplete, MessageHop, Topology } from "./types/dstms";

const INITIAL_STATE: DashboardState = {
  topology: "mesh",
  nodes: [],
  edges: [],
  neighbors: {},
  stats: {
    activeNodes: 0,
    failedNodes: 0,
    edgeCount: 0,
    messagesSent: 0,
    averageLatencyMs: 0
  },
  recentMessages: [],
  logs: []
};

function App() {
  const [dashboard, setDashboard] = useState<DashboardState>(INITIAL_STATE);
  const [connected, setConnected] = useState(false);
  const [activeHop, setActiveHop] = useState<MessageHop | null>(null);
  const [lastComplete, setLastComplete] = useState<MessageComplete | null>(null);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const hopTimerRef = useRef<number | null>(null);

  useEffect(() => {
    socketRef.current = connectDashboardSocket({
      onState: setDashboard,
      onHop: (hop) => {
        setActiveHop(hop);
        setError(null);
        if (hopTimerRef.current) {
          window.clearTimeout(hopTimerRef.current);
        }
        hopTimerRef.current = window.setTimeout(() => setActiveHop(null), 900);
      },
      onComplete: setLastComplete,
      onError: setError,
      onConnectionChange: setConnected
    });

    return () => {
      if (hopTimerRef.current) {
        window.clearTimeout(hopTimerRef.current);
      }
      socketRef.current?.disconnect();
    };
  }, []);

  function handleTopologySelect(topology: Topology) {
    setTopology(socketRef.current, topology);
  }

  function handleSend(sourceId: string, text: string) {
    sendMessage(socketRef.current, sourceId, text);
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Dynamic Serverless Topology Management System</p>
          <h1>DSTMS Control Plane</h1>
        </div>
        <TopologyButtons currentTopology={dashboard.topology} disabled={!connected} onSelect={handleTopologySelect} />
      </header>

      <StatsPanel topology={dashboard.topology} stats={dashboard.stats} connected={connected} />

      <main className="dashboard-layout">
        <div className="workspace">
          <MessageBox nodes={dashboard.nodes} connected={connected} onSend={handleSend} />
          <NetworkGraph nodes={dashboard.nodes} edges={dashboard.edges} topology={dashboard.topology} activeHop={activeHop} />
        </div>

        <EventLog
          logs={dashboard.logs}
          recentMessages={dashboard.recentMessages}
          lastHop={activeHop}
          lastComplete={lastComplete}
          error={error}
        />
      </main>
    </div>
  );
}

export default App;
