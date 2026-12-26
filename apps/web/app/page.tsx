import Link from "next/link";
import { ThemeButton } from "@/components/theme-button";
import { LandingRsaDemo } from "@/components/landing-rsa-demo";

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
                16 guided RSA scenes · Cryptography available
              </p>
            </div>
            <LandingRsaDemo />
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
                Review your Cryptography work and pick up where you left off.
                Additional domain workspaces are planned.
              </p>
            </article>
          </section>
        </div>
      </main>
    </>
  );
}
