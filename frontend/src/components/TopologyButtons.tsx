import { sendMessage } from "../services/websocket";

const TopologyButtons = () => {
    const setTopology = (type: string) => {
        sendMessage({
            type: "topology",
            value: type,
        });
    };

    return (
        <div>
            <button onClick={() => setTopology("star")}>Star</button>
            <button onClick={() => setTopology("ring")}>Ring</button>
            <button onClick={() => setTopology("mesh")}>Mesh</button>
            <button onClick={() => setTopology("bus")}>Bus</button>
            <button onClick={() => setTopology("tree")}>Tree</button>
        </div>
    );
};

export default TopologyButtons;