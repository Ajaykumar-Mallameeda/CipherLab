// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Button, ErrorMessage, Input } from "../components/ui";
import { api, ApiError } from "../lib/api";
import { RsaPreview } from "../components/rsa-preview";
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
it("updates the RSA preview and invalidates an out-of-range value", () => {
  render(<RsaPreview />);
  const input = screen.getByRole("textbox", { name: "Plaintext" });
  expect(screen.getByText("2790")).toBeTruthy();
  fireEvent.change(input, { target: { value: "0" } });
  expect(screen.getByText("Verified · recovered 0")).toBeTruthy();
  fireEvent.change(input, { target: { value: "3233" } });
  expect(screen.getByText("Invalid plaintext")).toBeTruthy();
  expect(input.getAttribute("aria-invalid")).toBe("true");
});
