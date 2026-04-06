let socket: WebSocket | null = null;

export const connectSocket = () => {
    socket = new WebSocket("ws://localhost:8080");

    socket.onopen = () => {
        console.log("✅ Connected to server");
    };

    socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        console.log("📩", data);
    };

    socket.onerror = (err) => {
        console.error("❌ WebSocket error:", err);
    };
};

export const sendMessage = (data: any) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(data));
    } else {
        console.warn("Socket not connected");
    }
};