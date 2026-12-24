import type { ExecutionEvent } from "../contracts/execution";
export interface VisualFrame {
  event: ExecutionEvent;
  actors: { id: string; label: string; x: number; y: number }[];
  activePath?: { from: string; to: string; payload: string };
}
export interface EventRenderer {
  render(frame: VisualFrame): void;
  reset(): void;
}
