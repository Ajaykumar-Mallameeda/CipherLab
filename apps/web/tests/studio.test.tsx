// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Studio } from "../features/studio";

it("runs a configurable experiment and invalidates results when inputs change", () => {
  render(<Studio />);
  fireEvent.click(screen.getByRole("button", { name: "9" }));
  expect(screen.getAllByText("2790").length).toBeGreaterThan(0);
  expect(screen.getAllByText(/Decrypt at Bob/).length).toBeGreaterThan(0);
  fireEvent.change(screen.getByLabelText("Filter events"), {
    target: { value: "Ciphertext 2790 travels" },
  });
  expect(screen.getByText(/Transmit ciphertext · ok/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Clear log" }));
  expect(screen.getByText("No events at this stage.")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Prime p"), {
    target: { value: "60" },
  });
  expect(screen.queryByText("2790")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Run experiment" }));
  expect(screen.getByRole("alert").textContent).toContain("must be prime");
});
