"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import type { Identity } from "@/lib/types";
export function SessionHeader({ user }: { user: Identity }) {
  const [error, setError] = useState("");
  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      window.location.replace("/login");
    } catch (e) {
      setError(String(e));
    }
  }
  return (
    <header className="header">
      <Link href="/dashboard" className="brand">
        CipherLab
      </Link>
      <div className="row">
        <span>{user.display_name}</span>
        <Link href="/settings">Settings</Link>
        <button onClick={logout}>Sign out</button>
        {error && <p role="alert">{error}</p>}
      </div>
    </header>
  );
}
