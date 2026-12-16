import { useEffect, useState } from "react";
import { deleteExpense, filterByDate, sortExpenses, type Expense } from "../../domain/expenses";
import { openEditForm } from "../expense-form/expenseForm";
import { currentMonthRange } from "../../lib/dates";
import { CURRENCY_LABEL, formatDisplayedAmount, sumAmounts } from "../../lib/money";
import { storage } from "../../storage/storage";
import type { DataDocument } from "../../lib/validate";
import { nextAppliedRange, type DateRange } from "./range";

function currentMonth(): DateRange {
  const month = currentMonthRange(new Date());
  return { start: month.start, end: month.end };
}

function monthStart(): string {
  return currentMonth().start;
}

function monthEnd(): string {
  return currentMonth().end;
}

/**
 * FR-E3 states the rule. The exact error sentence is still open,
 * so the rule text from the requirement is shown until a sentence is supplied.
 */
const RANGE_RULE = "تاريخ البداية لا يتجاوز تاريخ النهاية";

export function ExpensesPage() {
  const [document, setDocument] = useState<DataDocument | null>(() => storage.getDocument());
  const [from, setFrom] = useState(() => monthStart());
  const [to, setTo] = useState(() => monthEnd());
  const [applied, setApplied] = useState<DateRange>(() => currentMonth());
  const [rangeError, setRangeError] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null);

  useEffect(() => storage.subscribe(() => setDocument(storage.getDocument())), []);

  const expenses = document?.expenses ?? [];
  const filtered = filterByDate(expenses, applied.start, applied.end);
  const rows = filtered.applied ? sortExpenses(filtered.expenses) : [];
  const total = sumAmounts(rows.map((row) => row.amount));

  function updateRange(nextFrom: string, nextTo: string) {
    const next = nextAppliedRange(applied, nextFrom, nextTo);
    setRangeError(next.error);
    setApplied(next.applied);
  }

  function resetRange() {
    const month = currentMonthRange(new Date());
    setFrom(month.start);
    setTo(month.end);
    setApplied(month);
    setRangeError(false);
  }

  function confirmDelete() {
    if (!document || !pendingDelete) {
      return;
    }
    storage.update({
      ...document,
      expenses: deleteExpense(document.expenses, pendingDelete.id),
    });
    setPendingDelete(null);
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="line flex flex-col gap-3 border-b pb-4">
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col text-sm">
            من تاريخ
            <input
              type="date"
              value={from}
              onChange={(event) => {
                const value = event.target.value;
                setFrom(value);
                updateRange(value, to);
              }}
              className="field mt-1 w-full px-2"
            />
          </label>
          <label className="flex flex-1 flex-col text-sm">
            إلى تاريخ
            <input
              type="date"
              value={to}
              onChange={(event) => {
                const value = event.target.value;
                setTo(value);
                updateRange(from, value);
              }}
              className="field mt-1 w-full px-2"
            />
          </label>
        </div>
        {rangeError ? <p className="text-sm">{RANGE_RULE}</p> : null}
        <button type="button" onClick={resetRange} className="line min-h-11 self-start border px-3">
          إعادة الضبط
        </button>
        <p className="text-base">
          <span>عدد المصاريف </span>
          <span>{rows.length}</span>
          <span className="ms-4">مجموع التكلفة </span>
          <span>{formatDisplayedAmount(total)}</span>
          <span className="ms-2">{CURRENCY_LABEL}</span>
        </p>
      </div>
      {rows.length === 0 ? (
        <p>لا توجد مصاريف في هذه الفترة</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.id} className="line border p-3">
              <p className="text-base">{row.description}</p>
              <p className="amount mt-1">
                <span>{formatDisplayedAmount(row.amount)}</span>
                <span className="ms-2">{CURRENCY_LABEL}</span>
              </p>
              <p className="mt-1 text-sm">{row.date}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => openEditForm(row)} className="line min-h-11 border px-3">
                  تعديل
                </button>
                <button type="button" onClick={() => setPendingDelete(row)} className="line min-h-11 border px-3">
                  حذف
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {pendingDelete ? (
        <DeleteConfirm onCancel={() => setPendingDelete(null)} onConfirm={confirmDelete} />
      ) : null}
    </div>
  );
}

/**
 * The confirmation widget is not specified. This in-app dialog uses the
 * exact question and button labels from FR-E8.
 */
function DeleteConfirm({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="shade fixed inset-0 z-20 flex items-end justify-center p-4">
      <div role="dialog" aria-modal="true" className="surface w-full p-4">
        <p>حذف هذا المصروف؟</p>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onCancel} className="line min-h-11 flex-1 border">
            إلغاء
          </button>
          <button type="button" onClick={onConfirm} className="fill min-h-11 flex-1">
            حذف
          </button>
        </div>
      </div>
    </div>
  );
}
