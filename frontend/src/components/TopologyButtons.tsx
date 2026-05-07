import type { Topology } from "../types/dstms";

const TOPOLOGIES: Array<{ key: Topology; label: string; symbol: string }> = [
  { key: "mesh", label: "Mesh", symbol: "M" },
  { key: "star", label: "Star", symbol: "*" },
  { key: "ring", label: "Ring", symbol: "O" },
  { key: "tree", label: "Tree", symbol: "T" },
  { key: "hybrid", label: "Hybrid", symbol: "H" }
];

type TopologyButtonsProps = {
  currentTopology: Topology;
  disabled: boolean;
  onSelect: (topology: Topology) => void;
};

export default function TopologyButtons({ currentTopology, disabled, onSelect }: TopologyButtonsProps) {
  return (
    <div className="segmented-controls" aria-label="Topology controls">
      {TOPOLOGIES.map((topology) => (
        <button
          className={topology.key === currentTopology ? "topology-button active" : "topology-button"}
          disabled={disabled}
          key={topology.key}
          onClick={() => onSelect(topology.key)}
          type="button"
        >
          <span className="button-symbol" aria-hidden="true">
            {topology.symbol}
          </span>
          {topology.label}
        </button>
      ))}
    </div>
  );
}
