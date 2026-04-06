const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: 8080 });

// ✅ STEP 2: Topology State (PUT HERE — GLOBAL)
let nodes = {};
let nodeCount = 0;

let currentTopology = "mesh";
let connections = {};


// ✅ STEP 3: Build Topology Function (PUT HERE — OUTSIDE)
function buildTopology() {
    const nodeIds = Object.keys(nodes);
    connections = {};

    if (currentTopology === "mesh") {
        nodeIds.forEach(id => {
            connections[id] = nodeIds.filter(n => n !== id);
        });
    }

    if (currentTopology === "star") {
        const center = nodeIds[0];

        nodeIds.forEach(id => {
            if (id === center) {
                connections[id] = nodeIds.filter(n => n !== id);
            } else {
                connections[id] = [center];
            }
        });
    }

    if (currentTopology === "ring") {
        nodeIds.forEach((id, index) => {
            const next = nodeIds[(index + 1) % nodeIds.length];
            connections[id] = [next];
        });
    }

    if (currentTopology === "bus") {
        nodeIds.forEach(id => {
            connections[id] = nodeIds.filter(n => n !== id);
        });
    }

    if (currentTopology === "tree") {
        nodeIds.forEach((id, index) => {
            const parentIndex = Math.floor((index - 1) / 2);
            connections[id] = [];

            if (parentIndex >= 0) {
                connections[id].push(nodeIds[parentIndex]);
            }
        });
    }

    console.log("🔥 Topology:", currentTopology);
    console.log("🔗 Connections:", connections);
}


// ✅ STEP 4: Message Handler (PUT HERE — OUTSIDE)
function handleMessage(senderId, data) {

    if (data.type === "topology") {
        currentTopology = data.value;
        buildTopology();
        return;
    }

    if (data.type === "message") {
        const targets = connections[senderId] || [];

        targets.forEach(targetId => {
            const targetSocket = nodes[targetId];

            if (targetSocket && targetSocket.readyState === WebSocket.OPEN) {
                targetSocket.send(JSON.stringify({
                    from: senderId,
                    message: data.value
                }));
            }
        });
    }
}


// ✅ STEP 1 + STEP 5: CONNECTION HANDLING
wss.on("connection", (ws) => {

    const nodeId = `node-${nodeCount++}`;
    nodes[nodeId] = ws;

    console.log(`✅ ${nodeId} connected`);

    // Send ID to node
    ws.send(JSON.stringify({
        type: "init",
        nodeId: nodeId
    }));

    // 🔥 STEP 5: rebuild topology when node joins
    buildTopology();

    ws.on("message", (message) => {
        const data = JSON.parse(message.toString());
        handleMessage(nodeId, data);
    });

    ws.on("close", () => {
        delete nodes[nodeId];
        console.log(`❌ ${nodeId} disconnected`);
        buildTopology();
    });
});

console.log("🚀 Server running on ws://localhost:8080");