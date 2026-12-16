import { describe, expect, it } from "vitest";
import {
  CURRENCY_LABEL,
  createAmountFormatter,
  formatDisplayedAmount,
  clearAmountFormatter,
  isValidAmount,
  MAX_AMOUNT,
  setAmountFormatter,
  sumAmounts,
} from "./money";

describe("money", () => {
  it("uses the assumed currency label", () => {
    expect(CURRENCY_LABEL).toBe("أوقية");
  });

  it("sums integers without a fractional result", () => {
    expect(sumAmounts([150, 20, 1])).toBe(171);
    expect(sumAmounts([])).toBe(0);
    expect(Number.isInteger(sumAmounts([MAX_AMOUNT, 1]))).toBe(true);
  });

  it("accepts only a positive integer up to the maximum", () => {
    expect(isValidAmount(1)).toBe(true);
    expect(isValidAmount(MAX_AMOUNT)).toBe(true);
    expect(isValidAmount(0)).toBe(false);
    expect(isValidAmount(-1)).toBe(false);
    expect(isValidAmount(1.5)).toBe(false);
    expect(isValidAmount(MAX_AMOUNT + 1)).toBe(false);
  });

  it("groups thousands when a locale is supplied", () => {
    expect(createAmountFormatter("en-US").format(1500)).toBe("1,500");
  });

  it("does not invent a locale before one is set", () => {
    clearAmountFormatter();
    expect(formatDisplayedAmount(1500)).toBe("1500");
    setAmountFormatter("en-US");
    expect(formatDisplayedAmount(1500)).toBe("1,500");
    clearAmountFormatter();
  });
});
