import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Identity } from "@/lib/types";
import { SessionHeader } from "@/components/session-header";
import { IdentityProvider } from "@/components/identity-context";
export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = (await cookies()).get("cipherlab_session")?.value;
  if (!token) redirect("/login");
  const response = await fetch(
    `${process.env.API_INTERNAL_URL ?? "http://127.0.0.1:8000"}/api/v1/auth/me`,
    {
      headers: { cookie: `cipherlab_session=${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (response.status === 401) redirect("/login");
  if (!response.ok) throw new Error("Session verification unavailable");
  const user: Identity = await response.json();
  return (
    <IdentityProvider key={user.id} user={user}>
      <SessionHeader user={user} />
      {children}
    </IdentityProvider>
  );
}
