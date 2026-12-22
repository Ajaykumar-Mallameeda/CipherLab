"use client";
import { useState } from "react";
import { rsaReference } from "../../../packages/crypto-education";

export function RsaPreview() {
  const [message, setMessage] = useState("65");
  const valid = /^\d{1,4}$/.test(message) && BigInt(message) < 3233n;
  const result = valid ? rsaReference(message) : null;
  return (
    <section className="converter" aria-label="RSA preview">
      <header className="row converter-title">
        <h2>Try an RSA round trip</h2>
        <small>Public key (17, 3233)</small>
      </header>
      <label className="amount">
        <span>Plaintext</span>
        <input
          inputMode="numeric"
          autoComplete="off"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          aria-invalid={!valid}
          aria-describedby="preview-range"
        />
        <span aria-hidden="true" className="amount-icon">
          ✉
        </span>
      </label>
      <div className="calculation">↓ &nbsp; m^17 mod 3233</div>
      <div className="amount result">
        <span>Ciphertext</span>
        <output aria-live="polite">{result?.ciphertext ?? "—"}</output>
        <span aria-hidden="true" className="amount-icon">
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <rect x="6" y="10" width="12" height="10" rx="2" />
            <path d="M9 10V7a3 3 0 0 1 6 0v3m-3 4v3" />
          </svg>
        </span>
      </div>
      <p id="preview-range">Enter a whole number from 0 to 3232.</p>
      <p role="status" className={valid ? "status" : "error"}>
        {result
          ? `Verified · recovered ${result.recovered}`
          : "Invalid plaintext"}
      </p>
    </section>
  );
}
