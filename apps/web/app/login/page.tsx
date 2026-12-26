"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { safeDestination } from "@/lib/auth-destination";
import { ErrorMessage } from "@/components/ui";
import { ThemeButton } from "@/components/theme-button";
import { DomainVisual } from "@/components/domain-visuals";

export default function Login() {
  const router = useRouter();
  const [options, setOptions] = useState<{
    development: boolean;
    google: boolean;
  }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState("/dashboard");
  const [notice, setNotice] = useState("");

  async function loadOptions() {
    setError("");
    try {
      setOptions(
        await api<{ development: boolean; google: boolean }>("/auth/options"),
      );
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams(window.location.search);
    void api<{development: boolean; google: boolean}>("/auth/options")
      .then(value => { if (active) setOptions(value); })
      .catch(error => { if (active) setError(error.message); });
    queueMicrotask(() => {
      if (!active) return;
      setNext(safeDestination(query.get("next")));
      if (query.get("reason") === "expired") setNotice("Your session expired. Sign in to continue.");
      if (query.get("reason") === "google") setNotice("Google sign-in could not be completed. Try again.");
    });
    return () => { active = false; };
  }, []);

  async function login() {
    setBusy(true);
    setError("");
    setError("");
    try {
      await api("/auth/development", { method: "POST" });
      router.replace(safeDestination(new URLSearchParams(window.location.search).get("next")));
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
        <div className="row">
          <ThemeButton />
          <Link className="button" href="/">
            Back
          </Link>
        </div>
      </header>
      <main className="p1f-page">
        <div className="p1f-container">
          <div className="p1f-auth-grid">
            <section
              className="p1f-visual-stage"
              aria-label="Secure virtual workspace overview"
            >
              <div className="p1f-visual-svg-wrap">
                <DomainVisual slug="cryptography" />
              </div>
              <div className="p1f-visual-meta">
                <span className="p1f-pill">CipherLab · Authenticated labs</span>
                <h2 className="p1f-visual-title">
                  Learn cybersecurity by doing.
                </h2>
                <p className="p1f-visual-desc">
                  Explore domain-isolated laboratories with guided lessons,
                  interactive simulations, and account-scoped learning progress.
                </p>
              </div>
            </section>

            <section className="p1f-auth-card" aria-labelledby="signin-title">
              <p className="p1f-eyebrow">Account access</p>
              <h1 id="signin-title">Sign in to CipherLab</h1>
              <p>
                Continue to the domain directory to choose your cybersecurity
                workspace.
              </p>

              {notice && <p role="alert">{notice}</p>}
              {error && (
                <div className="stack">
                  <ErrorMessage message={error} />
                  <button
                    className="button"
                    type="button"
                    onClick={() => void loadOptions()}
                  >
                    Retry connection
                  </button>
                </div>
              )}

              {!options && !error && (
                <p role="status">Checking sign-in options…</p>
              )}

              {options?.google && (
                <a className="p1f-google-btn" href={`/api/v1/auth/google?${new URLSearchParams({next})}`}>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </a>
              )}

              {options && !options.google && (
                <p>
                  Google sign-in is currently unavailable.
                </p>
              )}

              {options?.development && (
                <>
                  <div className="p1f-auth-divider">Local development</div>
                  <button
                    className="button primary"
                    style={{ minHeight: "48px", borderRadius: "9999px" }}
                    onClick={login}
                    disabled={busy}
                  >
                    {busy ? "Signing in…" : "Development sign in"}
                  </button>
                  <p className="p1f-meta">
                    Development-only account. Disabled automatically in
                    production.
                  </p>
                </>
              )}

              {options && !options.google && !options.development && (
                <p>Sign-in is unavailable. Contact the administrator.</p>
              )}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
