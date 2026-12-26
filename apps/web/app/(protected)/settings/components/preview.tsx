"use client";

import {useState} from "react";
import {Button, Dialog, EmptyState, Input, Panel} from "@/components/ui";
import {ActorBadge, ExecutionStatus, OperationResult, TraceEvent, Transport} from "@/components/workbench";
import type {WorkbenchState} from "../../../../../../packages/contracts/workbench";
import Link from "next/link";

const states: WorkbenchState[] = ["idle","ready","running","paused","invalid","completed","failed","cancelled"];

export function Preview() {
  const [playing,setPlaying]=useState(false);
  const [stage,setStage]=useState(0);
  return <main className="workbench">
    <h1>Component preview</h1>
    <Link href="/settings">Return to settings</Link>
    <div className="workbench-region">
      <Panel className="workbench">
        <h2>Execution</h2>
        <ActorBadge name="Alice" role="Sender"/>
        <ExecutionStatus state={playing ? "running" : stage ? "paused" : "ready"} announce/>
        <Transport playing={playing} onToggle={()=>setPlaying(!playing)}
          onStep={()=>{setPlaying(false);setStage(1);}} onReplay={()=>{setPlaying(false);setStage(0);}}/>
        <OperationResult values={[{label:"Plaintext",value:"65"},{label:"Ciphertext",value:stage ? "2790" : "Awaiting step"}]}/>
        <ol className="workbench-trace">
          <TraceEvent event={{version:1,runId:"preview",sequence:1,operation:"Encrypt",state:stage ? "completed" : "ready",value:stage ? "2790" : undefined}}/>
        </ol>
        <Dialog title="Execution details"><p>Textbook RSA classroom example.</p></Dialog>
      </Panel>
      <Panel className="workbench">
        <h2>Parameter states</h2>
        <Input label="Plaintext" defaultValue="-1" error="Enter a whole number from 0 to 3232."/>
        <Button type="button" disabled>Apply parameters</Button>
        <ul>{states.map(state=><li key={state}><ExecutionStatus state={state}/></li>)}</ul>
        <EmptyState message="No saved experiments"/>
      </Panel>
    </div>
  </main>;
}
