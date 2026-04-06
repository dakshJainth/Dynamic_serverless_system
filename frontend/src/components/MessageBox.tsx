import { useState } from "react";
import { sendMessage } from "../services/websocket";

const MessageBox = () => {
    const [msg, setMsg] = useState("");

    const handleSend = () => {
        sendMessage({
            type: "message",
            value: msg,
        });
    };

    return (
        <div>
            <input 
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                placeholder="Enter message"
            />
            <button onClick={handleSend}>Send</button>
        </div>
    );
};

export default MessageBox;