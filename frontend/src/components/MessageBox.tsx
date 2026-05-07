import { useEffect, useMemo, useState } from "react";
import type { DstmsNode } from "../types/dstms";

type MessageBoxProps = {
  nodes: DstmsNode[];
  connected: boolean;
  onSend: (sourceId: string, text: string) => void;
};

export default function MessageBox({ nodes, connected, onSend }: MessageBoxProps) {
  const onlineNodes = useMemo(() => nodes.filter((node) => node.status === "online"), [nodes]);
  const [sourceId, setSourceId] = useState("");
  const [text, setText] = useState("");

  useEffect(() => {
    if (onlineNodes.length === 0) {
      setSourceId("");
      return;
    }

    if (!onlineNodes.some((node) => node.nodeId === sourceId)) {
      setSourceId(onlineNodes[0].nodeId);
    }
  }, [onlineNodes, sourceId]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedText = text.trim();
    if (!sourceId || !trimmedText) {
      return;
    }

    onSend(sourceId, trimmedText);
    setText("");
  }

  return (
    <form className="message-bar" onSubmit={handleSubmit}>
      <label className="field">
        <span>Source</span>
        <select value={sourceId} onChange={(event) => setSourceId(event.target.value)} disabled={!connected || onlineNodes.length === 0}>
          {onlineNodes.map((node) => (
            <option key={node.nodeId} value={node.nodeId}>
              {node.nodeId}
            </option>
          ))}
        </select>
      </label>

      <label className="field message-field">
        <span>Message</span>
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Send a packet through the active topology"
          disabled={!connected || onlineNodes.length === 0}
        />
      </label>

      <button className="primary-action" disabled={!connected || !sourceId || !text.trim()} type="submit">
        Send
      </button>
    </form>
  );
}
