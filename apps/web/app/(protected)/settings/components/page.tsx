"use client";
import { useState } from "react";
import {
  Button,
  Panel,
  Input,
  Select,
  Dialog,
  Tabs,
  Status,
  Progress,
  Tooltip,
  ErrorMessage,
  EmptyState,
} from "@/components/ui";
import Link from "next/link";
export default function Preview() {
  const [selected, setSelected] = useState("Learn");
  return (
    <main className="stack">
      <h1>Component preview</h1>
      <Link href="/settings">Return to settings</Link>
      <Panel className="stack">
        <div className="row">
          <Button className="primary">Primary</Button>
          <Button>Secondary</Button>
          <Tooltip text="Example tooltip">ⓘ</Tooltip>
        </div>
        <Input label="Example input" />
        <Select label="Example selection">
          <option>Virtual</option>
        </Select>
        <Dialog title="Example dialog">
          <p>Dialog content</p>
        </Dialog>
        <Tabs
          items={["Learn", "Experiment"]}
          selected={selected}
          onSelect={setSelected}
        />
        <Status>Ready</Status>
        <Progress value={1} max={4} />
        <ErrorMessage message="Example validation feedback" />
        <EmptyState message="No records" />
      </Panel>
    </main>
  );
}
