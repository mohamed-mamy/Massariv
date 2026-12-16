import { describe, expect, it } from "vitest";
import { validateExpenseFields, validateImportJson } from "./validate";

const expense = {
  id: "b3f1c2a4-5d6e-4f70-8a9b-0c1d2e3f4a5b",
  description: "غداء",
  amount: 150,
  date: "2026-12-16",
  createdAt: "2026-12-16T13:05:12",
};

function document(expenses: unknown[] = [expense], version: unknown = 1): string {
  return JSON.stringify({
    version,
    updatedAt: "2026-12-16T10:30:00",
    lastBackupAt: null,
    expenses,
  });
}

describe("expense fields", () => {
  it("accepts a description, a positive integer amount, and a real date", () => {
    expect(validateExpenseFields({ description: "غداء", amount: 150, date: "2026-12-16" })).toEqual({});
    expect(validateExpenseFields({ description: "شاي", amount: "250", date: "2099-01-01" })).toEqual({});
  });

  it("rejects an empty description, a too-long description, and a bad amount or date", () => {
    expect(validateExpenseFields({ description: "", amount: 150, date: "2026-12-16" }).description).toBe(true);
    expect(validateExpenseFields({ description: "ا".repeat(101), amount: 150, date: "2026-12-16" }).description).toBe(true);
    expect(validateExpenseFields({ description: "ا".repeat(100), amount: 150, date: "2026-12-16" })).toEqual({});
    expect(validateExpenseFields({ description: "غداء", amount: 0, date: "2026-12-16" }).amount).toBe(true);
    expect(validateExpenseFields({ description: "غداء", amount: -5, date: "2026-12-16" }).amount).toBe(true);
    expect(validateExpenseFields({ description: "غداء", amount: 1.5, date: "2026-12-16" }).amount).toBe(true);
    expect(validateExpenseFields({ description: "غداء", amount: 1_000_000_000, date: "2026-12-16" }).amount).toBe(true);
    expect(validateExpenseFields({ description: "غداء", amount: 150, date: "2026-02-29" }).date).toBe(true);
  });
});

describe("import file", () => {
  it("rejects a zero-length file", () => {
    expect(validateImportJson("")).toEqual({ ok: false, reason: "empty" });
  });

  it("rejects a missing field", () => {
    const withoutDescription = {
      id: expense.id,
      amount: expense.amount,
      date: expense.date,
      createdAt: expense.createdAt,
    };
    expect(validateImportJson(document([withoutDescription]))).toEqual({ ok: false, reason: "missing-field" });
  });

  it("rejects a negative amount", () => {
    expect(validateImportJson(document([{ ...expense, amount: -1 }]))).toEqual({
      ok: false,
      reason: "invalid-amount",
    });
  });

  it("rejects an invalid date", () => {
    expect(validateImportJson(document([{ ...expense, date: "2026-02-31" }]))).toEqual({
      ok: false,
      reason: "invalid-date",
    });
  });

  it("rejects an unknown version", () => {
    expect(validateImportJson(document([expense], 2))).toEqual({ ok: false, reason: "unknown-version" });
  });

  it("accepts a version 1 document", () => {
    const result = validateImportJson(document());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.document.expenses).toEqual([expense]);
      expect(result.document.lastBackupAt).toBeNull();
    }
  });
});
