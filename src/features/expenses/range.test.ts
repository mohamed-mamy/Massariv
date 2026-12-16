import { describe, expect, it } from "vitest";
import { nextAppliedRange } from "./range";

const current = { start: "2026-12-01", end: "2026-12-31" };

describe("nextAppliedRange", () => {
  it("applies an inclusive-ready range", () => {
    expect(nextAppliedRange(current, "2026-12-01", "2026-12-15")).toEqual({
      applied: { start: "2026-12-01", end: "2026-12-15" },
      error: false,
    });
  });

  it("keeps the previous range when the start is after the end", () => {
    expect(nextAppliedRange(current, "2026-12-20", "2026-12-01")).toEqual({
      applied: current,
      error: true,
    });
  });

  it("keeps the previous range while a date is incomplete", () => {
    expect(nextAppliedRange(current, "", "2026-12-31")).toEqual({
      applied: current,
      error: false,
    });
  });
});
