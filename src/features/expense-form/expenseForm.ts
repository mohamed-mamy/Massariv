import type { Expense } from "../../domain/expenses";

export type ExpenseFormSession =
  | { mode: "add"; openedAt: Date }
  | { mode: "edit"; expense: Expense; openedAt: Date };

let session: ExpenseFormSession | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function getExpenseFormSession(): ExpenseFormSession | null {
  return session;
}

export function openAddForm(openedAt = new Date()): void {
  session = { mode: "add", openedAt };
  emit();
}

export function openEditForm(expense: Expense, openedAt = new Date()): void {
  session = { mode: "edit", expense, openedAt };
  emit();
}

export function closeExpenseForm(): void {
  session = null;
  emit();
}

export function subscribeExpenseForm(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
