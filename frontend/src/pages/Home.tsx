import { useEffect } from "react";
import { connectSocket } from "../services/websocket";
import TopologyButtons from "../components/TopologyButtons";
import MessageBox from "../components/MessageBox";

const Home = () => {

    useEffect(() => {
        connectSocket();
    }, []);

    return (
  <div>
    <h1>Dynamic Topology Dashboard</h1>

    <div style={{ marginBottom: "20px" }}>
      <TopologyButtons />
    </div>

    <MessageBox />
  </div>
);
};

export default Home;