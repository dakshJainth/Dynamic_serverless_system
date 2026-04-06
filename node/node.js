const WebSocket = require("ws");

const ws = new WebSocket("ws://server:8080");

let nodeId = "";

ws.on("message", (data) => {
    const msg = JSON.parse(data.toString());

    if (msg.type === "init") {
        nodeId = msg.nodeId;
        console.log("My ID:", nodeId);
        return;
    }

    console.log(`[${nodeId}] received from ${msg.from}: ${msg.message}`);
});