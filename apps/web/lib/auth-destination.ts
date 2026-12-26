const protectedPath = /^\/(?:dashboard|settings(?:\/components)?|workspace(?:\/[a-z0-9-]+)+)\/?$/;

export function safeDestination(value: string | null | undefined) {
  if (!value || value.length > 1024 || [...value].some(character =>
    character.charCodeAt(0) < 32 || character === "\\")) return "/dashboard";
  const path = value.split(/[?#]/, 1)[0];
  return protectedPath.test(path) ? value : "/dashboard";
}

export function loginDestination(value: string | undefined, reason?: "expired" | "google") {
  const query = new URLSearchParams({ next: safeDestination(value) });
  if (reason) query.set("reason", reason);
  return "/login?" + query;
}
