import Link from "next/link";
import { RsaPreview } from "@/components/rsa-preview";
import { ThemeButton } from "@/components/theme-button";
export default function Home() {
  return (
    <>
      <header className="header">
        <span className="brand">CipherLab</span>
        <ThemeButton />
        <Link className="button" href="/login">
          Sign in
        </Link>
      </header>
      <main className="entry-shell">
        <section>
          <h1>
            Cybersecurity
            <br />
            in action.
          </h1>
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
        <RsaPreview />
      </main>
    </>
  );
}
