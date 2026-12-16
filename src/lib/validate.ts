import { isValidLocalDate } from "./dates";
import { isValidAmount, MAX_AMOUNT } from "./money";

/**
 * Section 4 document. `lastBackupAt` is a string or null.
 * Its exact textual format is still open.
 */
export type Expense = {
  id: string;
  description: string;
  amount: number;
  date: string;
  createdAt: string;
};

export type DataDocument = {
  version: 1;
  updatedAt: string;
  lastBackupAt: string | null;
  expenses: Expense[];
};

export type ExpenseFieldErrors = {
  description?: true;
  amount?: true;
  date?: true;
};

export type ImportFailure =
  | "empty"
  | "unreadable"
  | "missing-field"
  | "invalid-amount"
  | "invalid-date"
  | "unknown-version"
  | "invalid";

export type ImportValidation =
  | { ok: true; document: DataDocument }
  | { ok: false; reason: ImportFailure };

const DESCRIPTION_MIN = 1;
const DESCRIPTION_MAX = 100;

/**
 * Length is checked on the given string.
 * «حذف الفراغات الزائدة» is not applied: trim-versus-collapse is open.
 * Future dates are allowed (assumption, section 12 decision 4, also section 5).
 */
export function validateExpenseFields(input: {
  description: unknown;
  amount: unknown;
  date: unknown;
}): ExpenseFieldErrors {
  const errors: ExpenseFieldErrors = {};

  if (!isDescriptionLengthValid(input.description)) {
    errors.description = true;
  }

  if (!isAmountInputValid(input.amount)) {
    errors.amount = true;
  }

  if (typeof input.date !== "string" || !isValidLocalDate(input.date)) {
    errors.date = true;
  }

  return errors;
}

export function validateImportJson(text: string): ImportValidation {
  if (text.length === 0) {
    return { ok: false, reason: "empty" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, reason: "unreadable" };
  }

  if (!isRecord(parsed)) {
    return { ok: false, reason: "invalid" };
  }

  if (!Object.hasOwn(parsed, "version")) {
    return { ok: false, reason: "missing-field" };
  }

  if (typeof parsed.version !== "number" || !Number.isInteger(parsed.version)) {
    return { ok: false, reason: "invalid" };
  }

  if (parsed.version !== 1) {
    return { ok: false, reason: "unknown-version" };
  }

  if (!Object.hasOwn(parsed, "updatedAt") || !Object.hasOwn(parsed, "lastBackupAt") || !Object.hasOwn(parsed, "expenses")) {
    return { ok: false, reason: "missing-field" };
  }

  if (typeof parsed.updatedAt !== "string" || parsed.updatedAt.length === 0) {
    return { ok: false, reason: "invalid" };
  }

  if (parsed.lastBackupAt !== null && (typeof parsed.lastBackupAt !== "string" || parsed.lastBackupAt.length === 0)) {
    return { ok: false, reason: "invalid" };
  }

  if (!Array.isArray(parsed.expenses)) {
    return { ok: false, reason: "invalid" };
  }

  const expenses: Expense[] = [];

  for (const entry of parsed.expenses) {
    const expense = readExpense(entry);
    if (!expense.ok) {
      return expense;
    }
    expenses.push(expense.expense);
  }

  return {
    ok: true,
    document: {
      version: 1,
      updatedAt: parsed.updatedAt,
      lastBackupAt: parsed.lastBackupAt,
      expenses,
    },
  };
}

function readExpense(entry: unknown): { ok: true; expense: Expense } | { ok: false; reason: ImportFailure } {
  if (!isRecord(entry)) {
    return { ok: false, reason: "invalid" };
  }

  for (const field of ["id", "description", "amount", "date", "createdAt"] as const) {
    if (!Object.hasOwn(entry, field)) {
      return { ok: false, reason: "missing-field" };
    }
  }

  if (typeof entry.id !== "string" || entry.id.length === 0) {
    return { ok: false, reason: "invalid" };
  }

  if (!isDescriptionLengthValid(entry.description)) {
    return { ok: false, reason: "invalid" };
  }

  if (typeof entry.amount !== "number") {
    return { ok: false, reason: "invalid-amount" };
  }

  if (!isValidAmount(entry.amount)) {
    return { ok: false, reason: "invalid-amount" };
  }

  if (typeof entry.date !== "string" || !isValidLocalDate(entry.date)) {
    return { ok: false, reason: "invalid-date" };
  }

  if (typeof entry.createdAt !== "string" || entry.createdAt.length === 0) {
    return { ok: false, reason: "invalid" };
  }

  return {
    ok: true,
    expense: {
      id: entry.id,
      description: entry.description,
      amount: entry.amount,
      date: entry.date,
      createdAt: entry.createdAt,
    },
  };
}

function isDescriptionLengthValid(value: unknown): value is string {
  return typeof value === "string" && value.length >= DESCRIPTION_MIN && value.length <= DESCRIPTION_MAX;
}

function isAmountInputValid(value: unknown): boolean {
  if (typeof value === "number") {
    return isValidAmount(value);
  }

  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return false;
  }

  const amount = Number(value);
  return amount <= MAX_AMOUNT && isValidAmount(amount);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
