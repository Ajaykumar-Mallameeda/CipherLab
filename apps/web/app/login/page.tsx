"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { ErrorMessage } from "@/components/ui";
import { ThemeButton } from "@/components/theme-button";
export default function Login() {
  const router = useRouter();
  const [options, setOptions] = useState<{
    development: boolean;
    google: boolean;
  }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<{ development: boolean; google: boolean }>("/auth/options")
      .then(setOptions)
      .catch((e) => setError(e.message));
  }, []);
  async function login() {
    setBusy(true);
    setError("");
    try {
      await api("/auth/development", { method: "POST" });
      router.replace("/dashboard");
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header className="header">
        <Link className="brand" href="/">
          CipherLab
        </Link>
        <ThemeButton />
      </header>
      <main className="entry-shell">
        <section>
          <h1>Learn cybersecurity by doing.</h1>
          <p>
            Discover the mathematics behind encryption and practice in
            interactive virtual laboratories. Your learning progress stays with
            your account.
          </p>
        </section>
        <section className="panel stack">
          <h1>Welcome to CipherLab</h1>
          <p>Sign in to access your learning workspaces.</p>
          {error && <ErrorMessage message={error} />}{" "}
          {!options && !error && <p role="status">Checking sign-in options…</p>}
          {options?.google && (
            <a className="button primary" href="/api/v1/auth/google">
              Continue with Google
            </a>
          )}
          {options && !options.google && (
            <p>Google sign-in integration pending.</p>
          )}
          {options?.development && (
            <>
              <button className="primary" onClick={login} disabled={busy}>
                Development sign in
              </button>
              <p>Local development account only.</p>
            </>
          )}
          {options && !options.google && !options.development && (
            <p>Sign-in is unavailable. Contact the administrator.</p>
          )}
        </section>
      </main>
    </>
  );
}
