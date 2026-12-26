"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { Identity } from "../lib/types";

const IdentityContext = createContext<Identity | null>(null);
export function useIdentity() {
  return useContext(IdentityContext);
}
export function IdentityProvider({
  user,
  children,
}: {
  user: Identity;
  children: React.ReactNode;
}) {
  return (
    <IdentityContext.Provider value={user}>{children}</IdentityContext.Provider>
  );
}

export function useRsaDraft(
  scope: string,
  initial: { p: string; q: string; e: string; m: string },
) {
  const user = useContext(IdentityContext);
  const key = user ? `cipherlab-draft-v1:${user.id}:${scope}` : null;
  const [draft, setDraft] = useState(initial);
  const [loaded, setLoaded] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    queueMicrotask(() => {
      try {
        const stored = JSON.parse(localStorage.getItem(key) ?? "null");
        if (
          stored &&
          ["p", "q", "e", "m"].every(
            (field) =>
              typeof stored[field] === "string" && stored[field].length <= 10,
          )
        )
          setDraft({ p: stored.p, q: stored.q, e: stored.e, m: stored.m });
      } catch {}
      setLoaded(key);
    });
  }, [key]);
  useEffect(() => {
    if (key && loaded === key) {
      try {
        localStorage.setItem(key, JSON.stringify(draft));
      } catch {}
    }
  }, [key, loaded, draft]);
  return [draft, setDraft] as const;
}
