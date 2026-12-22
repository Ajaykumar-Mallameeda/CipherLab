import Link from "next/link";
import { RsaPreview } from "@/components/rsa-preview";
import { OrientationProgress } from "@/components/orientation-progress";
export default async function Workspace({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  return (
    <main className="wise-dashboard">
      <div className="dashboard-hero">
        <section>
          <h1>Learn cryptography by doing.</h1>
          <p>
            Generate RSA keys, exchange encrypted messages, and investigate
            security failures in a virtual lab.
          </p>
          <div className="row">
            <Link
              className="button primary"
              href={`/workspace/${domain}/learn`}
            >
              Continue learning →
            </Link>
            <Link className="button" href={`/workspace/${domain}/studio`}>
              Experiment Studio
            </Link>
            <Link className="button" href={`/workspace/${domain}/sandbox`}>
              Sandbox
            </Link>
          </div>
        </section>
        <RsaPreview />
      </div>
      <div className="dashboard-lower">
        <section className="panel">
          <h2>Recommended learning</h2>
          <article className="recommendation">
            <div>
              <h3>RSA orientation</h3>
              <p>Explore two keys and meet the sender and recipient.</p>
            </div>
            <Link
              className="button"
              href={`/workspace/${domain}/learn/rsa/orientation`}
            >
              Start lesson
            </Link>
          </article>
          {[
            [
              "studio",
              "Standard RSA",
              "Generate a key pair and recover a message.",
            ],
            [
              "playground",
              "Modified transmission",
              "Compare authentic and altered ciphertext.",
            ],
            [
              "sandbox",
              "Relay communication",
              "Build a network route and observe packet flow.",
            ],
          ].map(([id, title, description]) => (
            <article className="recommendation" key={id}>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
              <Link className="button" href={`/workspace/${domain}/${id}`}>
                Planned
              </Link>
            </article>
          ))}
        </section>
        <aside className="stack">
          <section className="panel">
            <h2>Learning progress</h2>
            <OrientationProgress />
            <Link
              className="button"
              href={`/workspace/${domain}/learn/rsa/orientation`}
            >
              Resume lesson
            </Link>
          </section>
          <section className="panel">
            <h2>Hardware availability</h2>
            <p>
              Virtual learning available. Physical integration pending device
              specifications.
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
