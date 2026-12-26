import { Studio } from "@/features/studio";
import { Playground } from "@/features/playground";
import { Sandbox } from "@/features/sandbox";
import { Notebook } from "@/features/notebook";
import { Challenges } from "@/features/challenges";
import { PKI } from "@/features/pki";
import Link from "next/link";
import { glossary } from "@/lib/glossary";

export function LabFoundation({
  section,
  domain,
}: {
  section: string;
  domain: string;
}) {
  if (section === "studio") return <Studio />;
  if (section === "playground") return <Playground />;
  if (section === "sandbox") return <Sandbox />;
  if (section === "notebook") return <Notebook />;
  if (section === "challenges") return <Challenges />;
  if (section === "pki") return <PKI />;
  return (
    <div className="stack resource-library">
      <nav className="row" aria-label="Resource sections">
        <a className="button" href="#glossary">
          Glossary
        </a>
        <a className="button" href="#documentation">
          Documentation
        </a>
        <a className="button" href="#hardware">
          Hardware Lab
        </a>
      </nav>
      <section id="hardware" className="panel">
        <h2>Hardware availability</h2>
        <p>
          Virtual execution is available. Physical execution is unavailable
          while device specifications and integration are pending.
        </p>
        <Link className="button" href={`/workspace/${domain}/studio`}>
          Open virtual Studio
        </Link>
      </section>
      <section id="documentation" className="panel">
        <h2>Documentation</h2>
        <p>
          Start with the guided RSA lessons, configure an experiment in Studio,
          then use Sandbox to build a network route. Save completed experiments
          to Notebook for review and printing.
        </p>
        <Link className="button" href={`/workspace/${domain}/learn`}>
          Open Learning Paths
        </Link>
      </section>
      <section id="glossary" className="panel">
        <h2>Glossary</h2>
        <dl>
          {glossary.map(([title, description, lesson], index) => (
            <div id={`concept-${index}`} key={title}>
              <dt>
                <strong>{title}</strong>
              </dt>
              <dd>
                {description}
                {lesson && domain === "cryptography" && (
                  <>
                    {" "}
                    <Link
                      href={`/workspace/${domain}/learn/rsa/${lesson}`}
                      aria-label={`Study ${title}`}
                    >
                      Study concept
                    </Link>
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
