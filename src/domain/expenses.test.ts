import { describe, expect, it } from "vitest";
import {
  addExpense,
  deleteExpense,
  editExpense,
  filterByDate,
  mergeExpenses,
  replaceExpenses,
  sortExpenses,
  totalForDay,
  totalForMonth,
  type Expense,
} from "./expenses";

function expense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: "id-1",
    description: "غداء",
    amount: 150,
    date: "2026-01-15",
    createdAt: "2026-01-15T12:00:00",
    ...overrides,
  };
}

describe("day and month totals", () => {
  const expenses = [
    expense({ id: "prev", date: "2025-12-31", amount: 10 }),
    expense({ id: "first", date: "2026-01-01", amount: 20 }),
    expense({ id: "mid", date: "2026-01-15", amount: 30 }),
    expense({ id: "last", date: "2026-01-31", amount: 40 }),
    expense({ id: "next", date: "2026-02-01", amount: 50 }),
  ];

  it("includes the first and last day of the month and excludes the neighbours", () => {
    expect(totalForMonth(expenses, new Date(2026, 0, 15, 12, 0, 0))).toBe(90);
  });

  it("changes the day and the month at midnight", () => {
    expect(totalForDay(expenses, new Date(2026, 0, 31, 23, 59, 59))).toBe(40);
    expect(totalForDay(expenses, new Date(2026, 1, 1, 0, 0, 0))).toBe(50);
    expect(totalForMonth(expenses, new Date(2026, 0, 31, 23, 59, 59))).toBe(90);
    expect(totalForMonth(expenses, new Date(2026, 1, 1, 0, 0, 0))).toBe(50);
  });
});

describe("date filter", () => {
  const expenses = [
    expense({ id: "start", date: "2026-12-01" }),
    expense({ id: "mid", date: "2026-12-15" }),
    expense({ id: "end", date: "2026-12-31" }),
  ];

  it("includes both ends", () => {
    const result = filterByDate(expenses, "2026-12-01", "2026-12-15");
    expect(result.applied).toBe(true);
    if (result.applied) {
      expect(result.expenses.map((item) => item.id)).toEqual(["start", "mid"]);
    }
  });

  it("does not apply a range whose start is after its end", () => {
    const result = filterByDate(expenses, "2026-12-20", "2026-12-01");
    expect(result.applied).toBe(false);
    expect(result.expenses).toEqual(expenses);
  });
});

describe("expense changes", () => {
  it("adds an expense with crypto.randomUUID", () => {
    const added = addExpense([], { description: "شاي", amount: 25, date: "2026-12-16", createdAt: "2026-12-16T13:05:12" }, () => "uuid-1");
    expect(added).toEqual([
      { id: "uuid-1", description: "شاي", amount: 25, date: "2026-12-16", createdAt: "2026-12-16T13:05:12" },
    ]);
  });

  it("edits the visible fields and does not write a new createdAt", () => {
    const original = expense({ createdAt: "2026-01-15T12:00:00" });
    const edited = editExpense([original], original.id, { description: "عشاء", amount: 80, date: "2026-01-16" });
    expect(edited[0]).toEqual({ ...original, description: "عشاء", amount: 80, date: "2026-01-16" });
  });

  it("deletes by id", () => {
    const kept = expense({ id: "keep" });
    expect(deleteExpense([kept, expense({ id: "drop" })], "drop")).toEqual([kept]);
  });

  it("sorts newest date first, then newest createdAt", () => {
    const sorted = sortExpenses([
      expense({ id: "older-day", date: "2026-12-01", createdAt: "2026-12-01T18:00:00" }),
      expense({ id: "same-day-earlier", date: "2026-12-16", createdAt: "2026-12-16T08:00:00" }),
      expense({ id: "same-day-later", date: "2026-12-16", createdAt: "2026-12-16T21:00:00" }),
    ]);
    expect(sorted.map((item) => item.id)).toEqual(["same-day-later", "same-day-earlier", "older-day"]);
  });
});

describe("merge and replace", () => {
  it("keeps the device row when the id already exists", () => {
    const device = [expense({ id: "same", description: "جهاز", amount: 10 })];
    const incoming = [
      expense({ id: "same", description: "ملف", amount: 99 }),
      expense({ id: "new", description: "جديد", amount: 5 }),
    ];
    expect(mergeExpenses(device, incoming)).toEqual([...device, incoming[1]]);
  });

  it("replaces the expense list", () => {
    const incoming = [expense({ id: "only", amount: 7 })];
    expect(replaceExpenses(incoming)).toEqual(incoming);
  });
});

describe("section 6 volume", () => {
  function many(count: number): Expense[] {
    return Array.from({ length: count }, (_, index) =>
      expense({
        id: String(index),
        amount: (index % 50) + 1,
        date: index % 2 === 0 ? "2026-12-16" : "2026-11-02",
        createdAt: `2026-12-16T12:${String(index % 60).padStart(2, "0")}:00`,
      }),
    );
  }

  function calculate(rows: Expense[]): void {
    const now = new Date(2026, 11, 16, 12, 0, 0);
    totalForDay(rows, now);
    totalForMonth(rows, now);
    const filtered = filterByDate(rows, "2026-12-01", "2026-12-31");
    if (filtered.applied) {
      sortExpenses(filtered.expenses);
    }
  }

  it("calculates 5000 expenses in under a second", () => {
    const rows = many(5000);
    const started = performance.now();
    calculate(rows);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it("calculates 20000 expenses in under a second", () => {
    const rows = many(20000);
    const started = performance.now();
    calculate(rows);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
