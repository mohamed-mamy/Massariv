import { describe, expect, it } from "vitest";
import { currentMonthRange, formatLocalDate, formatLocalDateTime, isValidLocalDate, todayLocal } from "./dates";

describe("local dates", () => {
  it("formats the local calendar date rather than a UTC timestamp", () => {
    expect(formatLocalDate(new Date(2026, 5, 15, 23, 30, 0))).toBe("2026-06-15");
    expect(formatLocalDateTime(new Date(2026, 11, 16, 10, 30, 0))).toBe("2026-12-16T10:30:00");
  });

  it("covers the current Gregorian month from the first day through the last", () => {
    expect(currentMonthRange(new Date(2026, 2, 15, 12, 0, 0))).toEqual({
      start: "2026-03-01",
      end: "2026-03-31",
    });
    expect(currentMonthRange(new Date(2024, 1, 10, 12, 0, 0)).end).toBe("2024-02-29");
    expect(currentMonthRange(new Date(2026, 1, 10, 12, 0, 0)).end).toBe("2026-02-28");
  });

  it("changes the local day at midnight", () => {
    expect(todayLocal(new Date(2026, 0, 31, 23, 59, 59))).toBe("2026-01-31");
    expect(todayLocal(new Date(2026, 1, 1, 0, 0, 0))).toBe("2026-02-01");
  });

  it("accepts only real calendar dates", () => {
    expect(isValidLocalDate("2026-12-16")).toBe(true);
    expect(isValidLocalDate("2024-02-29")).toBe(true);
    expect(isValidLocalDate("2026-02-29")).toBe(false);
    expect(isValidLocalDate("2026-13-01")).toBe(false);
    expect(isValidLocalDate("16-12-2026")).toBe(false);
  });
});
