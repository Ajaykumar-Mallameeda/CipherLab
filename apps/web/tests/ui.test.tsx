// @vitest-environment jsdom
import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Button, ErrorMessage, Input } from "../components/ui";
import { api, ApiError } from "../lib/api";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("provides an accessible input and error state", () => {
  render(
    <>
      <Input label="Prime" />
      <Button>Calculate</Button>
      <ErrorMessage message="Invalid prime" />
    </>,
  );
  expect(screen.getByRole("textbox", { name: "Prime" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Calculate" })).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toBe("Invalid prime");
});
it("reports API error status", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Authentication required" }), {
        status: 401,
      }),
    ),
  );
  await expect(api("/auth/me")).rejects.toBeInstanceOf(ApiError);
});
