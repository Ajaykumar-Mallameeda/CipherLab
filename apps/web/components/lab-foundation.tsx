const layouts: Record<string, [string, string, string, string]> = {
  studio: [
    "Parameters",
    "Experiment visualization",
    "Mathematical inspector",
    "Results and event log",
  ],
  playground: [
    "Scenario selection",
    "Baseline comparison",
    "Modified experiment",
    "First divergence and interpretation",
  ],
  sandbox: [
    "Node palette",
    "Topology canvas",
    "Contextual inspector",
    "Results and trace",
  ],
  challenges: ["Challenge list", "Challenge panel", "Feedback", "Completion"],
  notebook: [
    "Record list",
    "Experiment report",
    "Student observations",
    "Calculated results",
  ],
};

function PendingPanel({ title }: { title: string }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      <p>Pending migration</p>
    </section>
  );
}

function PendingCanvas({ title }: { title: string }) {
  return (
    <figure className="instrument">
      <figcaption>{title}</figcaption>
      <div className="channel-canvas">
        <p className="pending-visual">Visualization available in P2</p>
      </div>
    </figure>
  );
}

export function LabFoundation({ section }: { section: string }) {
  const regions = layouts[section];
  if (!regions)
    return (
      <section className="panel">
        <h2 id="hardware">Hardware availability</h2>
        <p>
          Virtual learning is available. Physical execution awaits device
          specifications.
        </p>
        <h2 id="documentation">Documentation</h2>
        <p>
          Start with RSA orientation in Learning Paths. Full laboratory
          documentation is pending.
        </p>
        <h2 id="glossary">Glossary</h2>
        <dl>
          <dt>
            <strong>Public key</strong>
          </dt>
          <dd>Shareable key used to encrypt a message for Bob.</dd>
          <dt>
            <strong>Private key</strong>
          </dt>
          <dd>Bob’s private key is used to recover the message.</dd>
          <dt>
            <strong>Ciphertext</strong>
          </dt>
          <dd>
            The encrypted numerical message transmitted through the channel.
          </dd>
        </dl>
      </section>
    );
  return (
    <section aria-label="Pending workspace layout" className="stack">
      <p>
        Migration pending. The layout below identifies the future laboratory
        regions.
      </p>
      {section === "studio" ? (
        <div className="dashboard-lower">
          <div className="stack">
            <PendingCanvas title={regions[1]} />
            <PendingPanel title="Execution controls" />
          </div>
          <aside className="stack">
            <PendingPanel title={regions[0]} />
            <PendingPanel title={regions[2]} />
          </aside>
        </div>
      ) : section === "playground" ? (
        <div className="dashboard-lower">
          <div className="stack">
            <div className="grid">
              <PendingCanvas title={regions[1]} />
              <PendingCanvas title={regions[2]} />
            </div>
          </div>
          <aside className="stack">
            <PendingPanel title={regions[0]} />
            <PendingPanel title="Mathematical inspector" />
          </aside>
        </div>
      ) : section === "sandbox" ? (
        <div className="lab-foundation">
          <PendingPanel title={regions[0]} />
          <PendingCanvas title={regions[1]} />
          <PendingPanel title={regions[2]} />
        </div>
      ) : (
        <div className="dashboard-lower">
          <PendingPanel title={regions[1]} />
          <aside className="stack">
            <PendingPanel title={regions[0]} />
            <PendingPanel title={regions[2]} />
          </aside>
        </div>
      )}
      <section className="panel">
        <h2>{regions[3]}</h2>
        <p>Available when the experiment engine is migrated.</p>
      </section>
    </section>
  );
}
