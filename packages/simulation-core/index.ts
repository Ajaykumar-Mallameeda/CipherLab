import { modPow } from "../crypto-education";
import type {
  ExecutionAdapter,
  ExperimentRequest,
  ExecutionResult,
} from "../contracts/execution";
export interface Node {
  id: string;
  type: "Alice" | "Bob" | "Eve" | "Relay" | "CA";
  x: number;
  y: number;
}
export interface Edge {
  id: string;
  from: string;
  to: string;
  kind: "one" | "two" | "observe" | "trust";
}
export interface Topology {
  schemaVersion: 1;
  nodes: Node[];
  edges: Edge[];
}
const participant = (node?: Node) =>
  node?.type === "Alice" || node?.type === "Bob";
const dataNode = (node?: Node) => participant(node) || node?.type === "Relay";

export function connect(topology: Topology, edge: Edge): Topology {
  const from = topology.nodes.find((node) => node.id === edge.from);
  const to = topology.nodes.find((node) => node.id === edge.to);
  if (!from || !to || from.id === to.id)
    throw new Error("Choose distinct existing endpoints.");
  if (
    topology.edges.some(
      (link) =>
        (link.from === edge.from && link.to === edge.to) ||
        (link.from === edge.to && link.to === edge.from),
    )
  )
    throw new Error("These endpoints already have a connection.");
  if (
    edge.kind === "observe"
      ? !dataNode(from) || to.type !== "Eve"
      : edge.kind === "trust"
        ? from.type !== "CA" || !participant(to)
        : !dataNode(from) || !dataNode(to)
  )
    throw new Error("Invalid link for these node types.");
  return { ...topology, edges: [...topology.edges, edge] };
}

export function route(topology: Topology, from: string, to: string): string[] {
  if (
    from === to ||
    !participant(topology.nodes.find((node) => node.id === from)) ||
    !participant(topology.nodes.find((node) => node.id === to))
  )
    throw new Error("Choose distinct communication participants.");
  const visited = new Set([from]);
  const queue = [[from]];
  for (const path of queue) {
    const last = path[path.length - 1];
    if (last === to) return path;
    for (const edge of topology.edges) {
      if (edge.kind !== "one" && edge.kind !== "two") continue;
      const next =
        edge.from === last
          ? edge.to
          : edge.kind === "two" && edge.to === last
            ? edge.from
            : undefined;
      if (
        !next ||
        visited.has(next) ||
        (next !== to &&
          topology.nodes.find((node) => node.id === next)?.type !== "Relay")
      )
        continue;
      visited.add(next);
      queue.push([...path, next]);
    }
  }
  throw new Error(
    "No data route reaches the recipient. Connect participants directly or through relays.",
  );
}
export const virtualAdapter: ExecutionAdapter = {
  mode: "virtual",
  getCapabilities: () => ["modular-power"],
  validate(request) {
    if (request.schemaVersion !== 1 || request.operation !== "modular-power")
      throw new Error("Unsupported experiment");
    for (const value of [request.base, request.exponent, request.modulus])
      if (!/^(0|[1-9][0-9]{0,255})$/.test(value))
        throw new Error("Invalid decimal input");
    if (BigInt(request.modulus) < 2n)
      throw new Error("Modulus must exceed one");
  },
  async execute(request, signal): Promise<ExecutionResult> {
    if (signal?.aborted)
      return {
        runId: request.runId,
        state: "cancelled",
        events: [
          {
            sequence: 1,
            state: "cancelled",
            message: "Cancelled before computation",
          },
        ],
      };
    try {
      this.validate(request);
      const value = modPow(request.base, request.exponent, request.modulus);
      return {
        runId: request.runId,
        state: "completed",
        value,
        events: [
          { sequence: 1, state: "validated", message: "Inputs validated" },
          { sequence: 2, state: "completed", message: "Calculation complete" },
        ],
      };
    } catch (error) {
      return {
        runId: request.runId,
        state: "failed",
        error: String(error),
        events: [
          { sequence: 1, state: "failed", message: "Calculation rejected" },
        ],
      };
    }
  },
};
export const physicalAdapter: ExecutionAdapter = {
  mode: "physical",
  getCapabilities: () => [],
  validate() {
    throw new Error(
      "Physical execution unavailable: device specifications pending",
    );
  },
  async execute(request) {
    return {
      runId: request.runId,
      state: "failed",
      error: "Physical execution unavailable",
      events: [],
    };
  },
};
