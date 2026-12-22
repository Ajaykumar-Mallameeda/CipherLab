import Link from "next/link";
export default function Home() {
  return (
    <>
      <header className="header">
        <span className="brand">CipherLab</span>
        <Link className="button" href="/login">
          Sign in
        </Link>
      </header>
      <main>
        <section className="panel stack">
          <h1>Learn cybersecurity by doing.</h1>
          <p>
            Explore cryptography and build your understanding through
            interactive educational experiments.
          </p>
          <div>
            <Link className="button primary" href="/login">
              Enter CipherLab
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
