
import type { ExecutionState } from "./execution";

export type WorkbenchState = ExecutionState | "idle" | "invalid" | "ready" | "paused";
export interface WorkbenchEvent {
  version: 1;
  runId: string;
  sequence: number;
  operation: string;
  state: WorkbenchState;
  actor?: string;
  value?: string;
  reason?: string;
}
