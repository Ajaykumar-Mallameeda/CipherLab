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
              Open Experiment Studio
            </Link>
            <Link className="button" href={`/workspace/${domain}/sandbox`}>
              Open Sandbox
            </Link>
          </div>
        </section>
        <RsaPreview />
      </div>
      <div className="dashboard-lower">
        <section className="panel">
          <h2>Recommended experiments</h2>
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
              <Link
                className="button"
                href={`/workspace/${domain}/${id}${id === "sandbox" ? "?preset=relay" : id === "studio" ? "?preset=standard" : "?scenario=tamper"}`}
              >
                Open experiment
              </Link>
            </article>
          ))}
        </section>
        <aside className="stack">
          <section className="panel">
            <h2>Learning progress</h2>
            <OrientationProgress domain={domain} />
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
              Virtual execution available. Physical integration pending device
              specifications.
            </p>
            <Link
              className="button"
              href={`/workspace/${domain}/resources#hardware`}
            >
              Hardware Lab
            </Link>
          </section>
        </aside>
      </div>
    </main>
  );
}
