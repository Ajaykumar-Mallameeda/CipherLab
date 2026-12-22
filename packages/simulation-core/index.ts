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
  kind: "one" | "two" | "observe";
}
export interface Topology {
  schemaVersion: 1;
  nodes: Node[];
  edges: Edge[];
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
