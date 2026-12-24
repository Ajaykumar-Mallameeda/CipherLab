"use client";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  SelectHTMLAttributes,
} from "react";
import { useRef } from "react";

export function Button({
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={className} {...props} />;
}
export function Panel(props: HTMLAttributes<HTMLElement>) {
  return <section {...props} className={`panel ${props.className ?? ""}`} />;
}
export function Input({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="stack">
      {label}
      <input {...props} />
    </label>
  );
}
export function Select({
  label,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className="stack">
      {label}
      <select {...props} />
    </label>
  );
}
export function ErrorMessage({ message }: { message: string }) {
  return (
    <p className="error" role="alert">
      {message}
    </p>
  );
}
export function EmptyState({ message }: { message: string }) {
  return (
    <Panel>
      <p>{message}</p>
    </Panel>
  );
}
export function Status({ children }: { children: React.ReactNode }) {
  return (
    <span className="status" role="status">
      {children}
    </span>
  );
}
export function Progress({ value, max }: { value: number; max: number }) {
  return <progress aria-label="Learning progress" value={value} max={max} />;
}
export function Tooltip({
  text,
  children,
}: {
  text: string;
  children: React.ReactNode;
}) {
  return (
    <span title={text} tabIndex={0} aria-label={text}>
      {children}
    </span>
  );
}
export function Dialog({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button onClick={() => ref.current?.showModal()}>{title}</Button>
      <dialog ref={ref} aria-label={title}>
        <h2>{title}</h2>
        {children}
        <Button onClick={() => ref.current?.close()}>Close</Button>
      </dialog>
    </>
  );
}
export function Tabs({
  items,
  selected,
  onSelect,
}: {
  items: string[];
  selected: string;
  onSelect: (item: string) => void;
}) {
  return (
    <div className="row" aria-label="View options">
      {items.map((item) => (
        <Button
          key={item}
          aria-pressed={selected === item}
          onClick={() => onSelect(item)}
        >
          {item}
        </Button>
      ))}
    </div>
  );
}
