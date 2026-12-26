import Link from "next/link";
import { ThemeButton } from "@/components/theme-button";
import { DomainVisual } from "@/components/domain-visuals";

export default function Home() {
  return (
    <>
      <header className="header">
        <span className="brand">CipherLab</span>
        <div className="row">
          <ThemeButton />
          <Link className="button" href="/login">
            Sign in
          </Link>
        </div>
      </header>
      <main className="p1f-page">
        <div className="p1f-container">
          <section className="p1f-hero" aria-labelledby="hero-title">
            <div>
              <p className="p1f-eyebrow">CipherLab · Virtual Security Lab</p>
              <h1 id="hero-title" className="p1f-hero-title">
                Cybersecurity
                <br />
                in action.
              </h1>
              <p className="p1f-hero-copy">
                Learn the mathematics, inspect real communication pathways, and
                experiment inside isolated virtual laboratories designed for
                clarity and hands-on understanding.
              </p>
              <div className="p1f-cta-row">
                <Link className="button primary" href="/login">
                  Get started →
                </Link>
              </div>
              <p className="p1f-meta">
                16 guided lessons · Interactive experiments · Domain-isolated
                workspaces
              </p>
            </div>
            <figure
              className="p1f-visual-stage"
              aria-label="Interactive Cryptography communication preview"
            >
              <div className="p1f-visual-svg-wrap">
                <DomainVisual slug="cryptography" />
              </div>
              <figcaption className="p1f-visual-meta">
                <h2 className="p1f-visual-title">Cryptography Lab</h2>
                <p className="p1f-visual-desc">
                  Generate RSA keys, exchange encrypted messages, compare
                  tampered transmissions, and verify certificate chains in real
                  time.
                </p>
                <div className="p1f-visual-foot">
                  <span className="p1f-pill available">
                    Available workspace
                  </span>
                  <span className="p1f-progress-line">
                    Virtual execution · No hardware required
                  </span>
                </div>
              </figcaption>
            </figure>
          </section>

          <section className="p1f-steps" aria-label="How CipherLab works">
            <article className="p1f-step">
              <span className="p1f-step-num">01 / LEARN</span>
              <h2>Guided visual lessons</h2>
              <p>
                Follow step-by-step mathematical scenes from prime selection to
                certificate verification with live inspection.
              </p>
            </article>
            <article className="p1f-step">
              <span className="p1f-step-num">02 / EXPERIMENT</span>
              <h2>Interactive virtual labs</h2>
              <p>
                Configure parameters in Experiment Studio, test assumptions in
                Playground, and build topologies in Sandbox.
              </p>
            </article>
            <article className="p1f-step">
              <span className="p1f-step-num">03 / VERIFY</span>
              <h2>Isolated domain progress</h2>
              <p>
                Enter dedicated workspaces per cybersecurity discipline while
                your progress stays securely tied to your account.
              </p>
            </article>
          </section>
        </div>
      </main>
    </>
  );
}
