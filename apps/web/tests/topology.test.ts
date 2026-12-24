import { expect, it } from "vitest";
import {
  connect,
  route,
  type Topology,
} from "../../../packages/simulation-core";

it("routes data through relay nodes, excluding observer links", () => {
  let graph: Topology = {
    schemaVersion: 1,
    nodes: [
      { id: "a", type: "Alice", x: 0, y: 0 },
      { id: "b", type: "Bob", x: 0, y: 0 },
      { id: "r", type: "Relay", x: 0, y: 0 },
      { id: "e", type: "Eve", x: 0, y: 0 },
    ],
    edges: [],
  };
  graph = connect(graph, { id: "1", from: "a", to: "r", kind: "two" });
  graph = connect(graph, { id: "2", from: "r", to: "b", kind: "one" });
  graph = connect(graph, { id: "3", from: "r", to: "e", kind: "observe" });
  expect(route(graph, "a", "b")).toEqual(["a", "r", "b"]);
  expect(() => route(graph, "b", "a")).toThrow("No data route");
  expect(() =>
    connect(graph, { id: "4", from: "e", to: "b", kind: "two" }),
  ).toThrow("Invalid link");
  expect(() =>
    connect(graph, { id: "5", from: "r", to: "a", kind: "one" }),
  ).toThrow("already have a connection");
});
