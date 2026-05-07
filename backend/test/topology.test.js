const assert = require("node:assert/strict");
const test = require("node:test");
const { TOPOLOGIES, buildTopology, findBroadcastRoute } = require("../src/topology");

function nodes(count) {
  return Array.from({ length: count }, (_value, index) => `node-${index + 1}`);
}

test("mesh connects every node to every other node", () => {
  const graph = buildTopology("mesh", nodes(5));
  assert.equal(graph.edges.length, 10);
  assert.equal(graph.neighbors["node-1"].length, 4);
});

test("star uses the first sorted node as hub", () => {
  const graph = buildTopology("star", nodes(5));
  assert.equal(graph.edges.length, 4);
  assert.deepEqual(graph.neighbors["node-1"], ["node-2", "node-3", "node-4", "node-5"]);
  assert.deepEqual(graph.neighbors["node-4"], ["node-1"]);
});

test("ring creates a circular graph without duplicate two-node edges", () => {
  assert.equal(buildTopology("ring", nodes(2)).edges.length, 1);
  assert.equal(buildTopology("ring", nodes(8)).edges.length, 8);
});

test("tree builds parent-child edges from sorted node order", () => {
  const graph = buildTopology("tree", nodes(10));
  assert.equal(graph.edges.length, 9);
  assert.ok(graph.neighbors["node-1"].includes("node-2"));
  assert.ok(graph.neighbors["node-2"].includes("node-4"));
});

test("hybrid combines clustered stars with cross-cluster links", () => {
  const graph = buildTopology("hybrid", nodes(10));
  assert.equal(graph.edges.length, 10);
  assert.ok(graph.neighbors["node-1"].includes("node-6"));
  assert.ok(graph.neighbors["node-5"].includes("node-10"));
});

test("all topologies handle small node counts", () => {
  [1, 2, 5, 8, 10].forEach((count) => {
    TOPOLOGIES.forEach((topology) => {
      const graph = buildTopology(topology, nodes(count));
      assert.equal(graph.nodes.length, count);
      assert.equal(Object.keys(graph.neighbors).length, count);
    });
  });
});

test("broadcast route visits every reachable node once", () => {
  const graph = buildTopology("tree", nodes(10));
  const route = findBroadcastRoute("node-1", graph.neighbors);
  const delivered = new Set(["node-1", ...route.map((hop) => hop.to)]);
  assert.equal(route.length, 9);
  assert.equal(delivered.size, 10);
});
