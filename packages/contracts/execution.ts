export type ExecutionState =
  | "created"
  | "validated"
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "cancelled"
  | "timed_out";
export interface ExperimentRequest {
  schemaVersion: 1;
  runId: string;
  operation: "modular-power";
  base: string;
  exponent: string;
  modulus: string;
}
export interface ExecutionEvent {
  sequence: number;
  state: ExecutionState;
  message: string;
}
export interface ExecutionResult {
  runId: string;
  state: "completed" | "failed" | "cancelled" | "timed_out";
  value?: string;
  error?: string;
  events: ExecutionEvent[];
}
export interface ExecutionAdapter {
  mode: "virtual" | "physical";
  getCapabilities(): readonly string[];
  validate(request: ExperimentRequest): void;
  execute(
    request: ExperimentRequest,
    signal?: AbortSignal,
  ): Promise<ExecutionResult>;
}
export interface LearningScene {
  schemaVersion: 1;
  id: string;
  title: string;
  objective: string;
  explanation: string;
  formula?: string;
  visualization: string;
  operation: string;
  inputs: Record<string, { type: "decimal" | "choice"; label: string }>;
  completionCondition: string;
  hints: string[];
  assessmentRefs: string[];
  experimentPreset?: string;
}
