import { loginDestination, safeDestination } from "./auth-destination";
import { z } from "zod";
const errorSchema = z.object({ detail: z.string() });

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...options.headers },
    signal: options.signal ?? AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") {
      const current = window.location.pathname + window.location.search;
      if (safeDestination(current) === current) window.location.replace(loginDestination(current, "expired"));
    }
    const data = errorSchema.safeParse(await response.json().catch(() => ({})));
    throw new ApiError(
      response.status,
      data.success ? data.data.detail : "Request failed",
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
