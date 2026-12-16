import { currentMonthRange, todayLocal } from "../lib/dates";
import { isValidAmount, sumAmounts } from "../lib/money";
import { validateExpenseFields, type Expense } from "../lib/validate";

export type { Expense };

export type ExpenseInput = {
  description: string;
  amount: number;
  date: string;
};

export type DatedFilter = {
  applied: true;
  expenses: Expense[];
} | {
  applied: false;
  expenses: readonly Expense[];
};

export function addExpense(
  expenses: readonly Expense[],
  input: ExpenseInput & { createdAt: string },
  randomUUID: () => string = () => crypto.randomUUID(),
): Expense[] {
  assertFields(input);
  return [
    ...expenses,
    {
      id: randomUUID(),
      description: input.description,
      amount: input.amount,
      date: input.date,
      createdAt: input.createdAt,
    },
  ];
}

/**
 * Updates description, amount, and date.
 * `createdAt` is not part of the edit input. Whether an edit must preserve it
 * is still open, so this function does not invent a new value for it.
 */
export function editExpense(expenses: readonly Expense[], id: string, input: ExpenseInput): Expense[] {
  assertFields(input);
  return expenses.map((expense) =>
    expense.id === id
      ? { ...expense, description: input.description, amount: input.amount, date: input.date }
      : expense,
  );
}

export function deleteExpense(expenses: readonly Expense[], id: string): Expense[] {
  return expenses.filter((expense) => expense.id !== id);
}

export function totalForDay(expenses: readonly Expense[], now: Date): number {
  const today = todayLocal(now);
  return sumAmounts(expenses.filter((expense) => expense.date === today).map((expense) => expense.amount));
}

export function totalForMonth(expenses: readonly Expense[], now: Date): number {
  const month = currentMonthRange(now);
  const filtered = filterByDate(expenses, month.start, month.end);
  return sumAmounts(filtered.expenses.map((expense) => expense.amount));
}

/**
 * Inclusive of both ends (section 9.1).
 * When the start is after the end, the filter is not applied and the input list is unchanged.
 */
export function filterByDate(expenses: readonly Expense[], from: string, to: string): DatedFilter {
  if (from > to) {
    return { applied: false, expenses };
  }

  return {
    applied: true,
    expenses: expenses.filter((expense) => expense.date >= from && expense.date <= to),
  };
}

/** Newest date first. Same date: newest `createdAt` first. No further tie-break. */
export function sortExpenses(expenses: readonly Expense[]): Expense[] {
  return [...expenses].sort((left, right) => {
    if (left.date !== right.date) {
      return left.date < right.date ? 1 : -1;
    }
    if (left.createdAt !== right.createdAt) {
      return left.createdAt < right.createdAt ? 1 : -1;
    }
    return 0;
  });
}

/** Same `id`: keep the device row and do not add a second copy. */
export function mergeExpenses(device: readonly Expense[], incoming: readonly Expense[]): Expense[] {
  const known = new Set(device.map((expense) => expense.id));
  const added = incoming.filter((expense) => !known.has(expense.id));
  return [...device, ...added];
}

/**
 * Replaces the expense list.
 * `version`, `updatedAt`, and `lastBackupAt` are not arguments here.
 * What replace does to those fields is still open.
 */
export function replaceExpenses(incoming: readonly Expense[]): Expense[] {
  return [...incoming];
}

function assertFields(input: ExpenseInput): void {
  const errors = validateExpenseFields(input);
  if (errors.description || errors.date || !isValidAmount(input.amount)) {
    throw new Error("Invalid expense");
  }
}
