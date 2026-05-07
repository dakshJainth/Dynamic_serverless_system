const TOPOLOGIES = ["mesh", "star", "ring", "tree", "hybrid"];

function sortNodeIds(nodeIds) {
  return [...nodeIds].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function addEdge(edgeSet, source, target) {
  if (!source || !target || source === target) {
    return;
  }

  const [a, b] = [source, target].sort((x, y) => x.localeCompare(y, undefined, { numeric: true }));
  edgeSet.add(`${a}|${b}`);
}

function edgeSetToGraph(edgeSet, nodeIds) {
  const edges = [...edgeSet]
    .map((key) => {
      const [source, target] = key.split("|");
      return { source, target };
    })
    .sort((a, b) => `${a.source}-${a.target}`.localeCompare(`${b.source}-${b.target}`, undefined, { numeric: true }));

  const neighbors = Object.fromEntries(nodeIds.map((nodeId) => [nodeId, []]));

  edges.forEach(({ source, target }) => {
    neighbors[source].push(target);
    neighbors[target].push(source);
  });

  Object.keys(neighbors).forEach((nodeId) => {
    neighbors[nodeId].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  });

  return { nodes: nodeIds, edges, neighbors };
}

function buildTopology(topology, activeNodeIds) {
  if (!TOPOLOGIES.includes(topology)) {
    throw new Error(`Unsupported topology: ${topology}`);
  }

  const nodeIds = sortNodeIds(activeNodeIds);
  const edgeSet = new Set();

  if (topology === "mesh") {
    for (let i = 0; i < nodeIds.length; i += 1) {
      for (let j = i + 1; j < nodeIds.length; j += 1) {
        addEdge(edgeSet, nodeIds[i], nodeIds[j]);
      }
    }
  }

  if (topology === "star") {
    const hub = nodeIds[0];
    nodeIds.slice(1).forEach((nodeId) => addEdge(edgeSet, hub, nodeId));
  }

  if (topology === "ring") {
    if (nodeIds.length === 2) {
      addEdge(edgeSet, nodeIds[0], nodeIds[1]);
    }

    if (nodeIds.length > 2) {
      nodeIds.forEach((nodeId, index) => {
        addEdge(edgeSet, nodeId, nodeIds[(index + 1) % nodeIds.length]);
      });
    }
  }

  if (topology === "tree") {
    for (let index = 1; index < nodeIds.length; index += 1) {
      const parentIndex = Math.floor((index - 1) / 2);
      addEdge(edgeSet, nodeIds[parentIndex], nodeIds[index]);
    }
  }

  if (topology === "hybrid") {
    const splitIndex = Math.ceil(nodeIds.length / 2);
    const firstCluster = nodeIds.slice(0, splitIndex);
    const secondCluster = nodeIds.slice(splitIndex);

    [firstCluster, secondCluster].forEach((cluster) => {
      const hub = cluster[0];
      cluster.slice(1).forEach((nodeId) => addEdge(edgeSet, hub, nodeId));
    });

    if (firstCluster.length > 0 && secondCluster.length > 0) {
      addEdge(edgeSet, firstCluster[0], secondCluster[0]);
    }

    if (firstCluster.length > 1 && secondCluster.length > 1) {
      addEdge(edgeSet, firstCluster[firstCluster.length - 1], secondCluster[secondCluster.length - 1]);
    }
  }

  return edgeSetToGraph(edgeSet, nodeIds);
}

function findBroadcastRoute(sourceId, neighbors) {
  if (!sourceId || !neighbors[sourceId]) {
    return [];
  }

  const visited = new Set([sourceId]);
  const queue = [sourceId];
  const route = [];

  while (queue.length > 0) {
    const current = queue.shift();
    const nextNodes = neighbors[current] || [];

    nextNodes.forEach((next) => {
      if (visited.has(next)) {
        return;
      }

      visited.add(next);
      queue.push(next);
      route.push({ from: current, to: next });
    });
  }

  return route;
}

module.exports = {
  TOPOLOGIES,
  buildTopology,
  findBroadcastRoute,
  sortNodeIds
};
