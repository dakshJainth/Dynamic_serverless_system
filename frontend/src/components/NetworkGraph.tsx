import type { DstmsNode, GraphEdge, MessageHop, Topology } from "../types/dstms";

type Point = {
  x: number;
  y: number;
};

type NetworkGraphProps = {
  nodes: DstmsNode[];
  edges: GraphEdge[];
  topology: Topology;
  activeHop: MessageHop | null;
};

function computePositions(nodes: DstmsNode[], topology: Topology): Record<string, Point> {
  const onlineNodes = nodes.filter((node) => node.status === "online");
  const positions: Record<string, Point> = {};
  const center = { x: 460, y: 260 };
  const radius = 175;

  if (topology === "tree") {
    onlineNodes.forEach((node, index) => {
      const level = Math.floor(Math.log2(index + 1));
      const levelStart = 2 ** level - 1;
      const indexInLevel = index - levelStart;
      const nodesInLevel = 2 ** level;
      positions[node.nodeId] = {
        x: 140 + ((indexInLevel + 1) * 640) / (nodesInLevel + 1),
        y: 90 + level * 115
      };
    });
  } else if (topology === "star" && onlineNodes.length > 0) {
    positions[onlineNodes[0].nodeId] = center;
    onlineNodes.slice(1).forEach((node, index) => {
      const angle = (Math.PI * 2 * index) / Math.max(1, onlineNodes.length - 1) - Math.PI / 2;
      positions[node.nodeId] = {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius
      };
    });
  } else if (topology === "hybrid") {
    const splitIndex = Math.ceil(onlineNodes.length / 2);
    const clusters = [
      { nodes: onlineNodes.slice(0, splitIndex), center: { x: 310, y: 260 } },
      { nodes: onlineNodes.slice(splitIndex), center: { x: 610, y: 260 } }
    ];

    clusters.forEach((cluster) => {
      cluster.nodes.forEach((node, index) => {
        if (index === 0) {
          positions[node.nodeId] = cluster.center;
          return;
        }

        const angle = (Math.PI * 2 * (index - 1)) / Math.max(1, cluster.nodes.length - 1) - Math.PI / 2;
        positions[node.nodeId] = {
          x: cluster.center.x + Math.cos(angle) * 115,
          y: cluster.center.y + Math.sin(angle) * 115
        };
      });
    });
  } else {
    onlineNodes.forEach((node, index) => {
      const angle = (Math.PI * 2 * index) / Math.max(1, onlineNodes.length) - Math.PI / 2;
      positions[node.nodeId] = {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius
      };
    });
  }

  nodes
    .filter((node) => node.status === "offline")
    .forEach((node, index) => {
      positions[node.nodeId] = {
        x: 100 + index * 72,
        y: 495
      };
    });

  return positions;
}

function edgeIsActive(edge: GraphEdge, activeHop: MessageHop | null) {
  if (!activeHop) {
    return false;
  }

  return (
    (edge.source === activeHop.from && edge.target === activeHop.to) ||
    (edge.source === activeHop.to && edge.target === activeHop.from)
  );
}

export default function NetworkGraph({ nodes, edges, topology, activeHop }: NetworkGraphProps) {
  const positions = computePositions(nodes, topology);

  return (
    <section className="graph-panel" aria-label="Network graph">
      <svg viewBox="0 0 920 540" role="img" aria-label={`${topology} topology graph`}>
        <defs>
          <filter id="nodeShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#132238" floodOpacity="0.18" />
          </filter>
        </defs>

        {edges.map((edge) => {
          const source = positions[edge.source];
          const target = positions[edge.target];
          if (!source || !target) {
            return null;
          }

          const active = edgeIsActive(edge, activeHop);
          return (
            <line
              className={active ? "graph-edge active" : "graph-edge"}
              key={`${edge.source}-${edge.target}`}
              x1={source.x}
              y1={source.y}
              x2={target.x}
              y2={target.y}
            />
          );
        })}

        {nodes.map((node) => {
          const position = positions[node.nodeId];
          if (!position) {
            return null;
          }

          const isActiveNode = activeHop?.from === node.nodeId || activeHop?.to === node.nodeId;

          return (
            <g className={isActiveNode ? "graph-node active" : "graph-node"} key={node.nodeId} transform={`translate(${position.x} ${position.y})`}>
              <circle className={node.status === "online" ? "node-circle online" : "node-circle offline"} r="31" />
              <text className="node-label" textAnchor="middle" y="-3">
                {node.nodeId.replace("node-", "N")}
              </text>
              <text className="node-load" textAnchor="middle" y="15">
                {node.status === "online" ? `${node.load}%` : "off"}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}
