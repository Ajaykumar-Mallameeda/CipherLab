import type { RsaDraft } from "@/lib/experiment-transfer";
import type { SemanticEvent } from "./scene-model";
import { Input } from "@/components/ui";

export function MathematicsProof({
  scene,
  draft,
  event,
  events,
  ready,
  error,
  onChange,
}: {
  scene: string;
  draft: RsaDraft;
  event?: SemanticEvent;
  events: SemanticEvent[];
  ready: boolean;
  error: string;
  onChange: (field: keyof RsaDraft, value: string) => void;
}) {
  const fields: { key: keyof RsaDraft; label: string }[] = [
    { key: "p", label: "Prime p" },
    { key: "q", label: "Prime q" },
    { key: "e", label: "Public exponent e" },
    { key: "m", label: "Plaintext m" },
  ];
  return (
    <section
      className="vt-math-proof workbench"
      aria-label="Mathematical visualization"
    >
      <h2>
        {scene === "modulus" ? "Multiplication trace" : "RSA operation trace"}
      </h2>
      <p>Linked classroom inputs</p>
      <div className="vt-proof-inputs">
        {fields.map(({ key, label }) => (
          <div key={key} data-active={event?.operands.includes(key)}>
            <Input
              label={label}
              value={draft[key]}
              inputMode="numeric"
              disabled={!ready}
              onChange={(e) => onChange(key, e.target.value)}
            />
          </div>
        ))}
      </div>
      <div className="vt-proof-equation" aria-label="Symbolic formula">
        {scene === "modulus"
          ? "n = p × q"
          : event?.sequence === 4
            ? "m′ = c^d mod n"
            : event?.sequence === 2
              ? "c = m^e mod n"
              : "Public key (e, n)"}
      </div>
      {event ? (
        <div className="vt-proof-value">
          <span>{event.payload.label}</span>
          <strong>{event.payload.value}</strong>
          <small>Step {event.sequence}</small>
        </div>
      ) : (
        <p>Play or step to reveal validated results.</p>
      )}
      {event && (
        <ol className="vt-proof-trace" aria-label="Calculation trace">
          {events.slice(0, event.sequence).map((step) => (
            <li
              key={step.id}
              aria-current={step.id === event.id ? "step" : undefined}
            >
              <strong>{step.payload.label}</strong>
              <span>{step.payload.value}</span>
            </li>
          ))}
        </ol>
      )}
      {error && (
        <p className="vt-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
