import type { WorkbenchEvent, WorkbenchState } from "../../../packages/contracts/workbench";
import { Button } from "./ui";

const labels: Record<WorkbenchState, string> = {
  idle: "Idle", created: "Created", validated: "Validated", queued: "Queued",
  invalid: "Invalid parameters", ready: "Ready", running: "Running", paused: "Paused",
  completed: "Completed", failed: "Failed", cancelled: "Cancelled", timed_out: "Timed out",
};

export function ExecutionStatus({state, announce=false}: {state: WorkbenchState; announce?: boolean}) {
  return <span className="workbench-status" data-execution-state={state}
    role={announce ? "status" : undefined} aria-atomic={announce || undefined}>{labels[state]}</span>;
}

export function OperationResult({values}: {values: readonly {label: string; value: string}[]}) {
  return <dl className="workbench-result">{values.map(({label,value})=>(
    <div key={label} className="contents"><dt>{label}</dt><dd>{value}</dd></div>
  ))}</dl>;
}

export function TraceEvent({event}: {event: WorkbenchEvent}) {
  return <li>{event.operation} · {labels[event.state]}{event.value ? ` · ${event.value}` : ""}{event.reason ? ` · ${event.reason}` : ""}</li>;
}

export function ActorBadge({name,role}: {name: string; role: string}) {
  return <span className="workbench-actor"><strong>{name}</strong><span>{role}</span></span>;
}

export function Transport({playing,onToggle,onStep,onReplay}: {
  playing:boolean; onToggle:()=>void; onStep:()=>void; onReplay:()=>void;
}) {
  return <div className="workbench-transport" role="group" aria-label="Playback controls">
    <Button type="button" onClick={onToggle}>{playing ? "Pause" : "Play"}</Button>
    <Button type="button" onClick={onStep}>Step</Button>
    <Button type="button" onClick={onReplay}>Replay</Button>
  </div>;
}
