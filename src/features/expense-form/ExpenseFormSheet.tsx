import { useEffect, useId, useRef, useState } from "react";
import { todayLocal } from "../../lib/dates";
import { validateExpenseFields, type ExpenseFieldErrors } from "../../lib/validate";
import type { ExpenseFormSession } from "./expenseForm";

/**
 * Rule texts from section 3.2. The exact error sentences are still open,
 * so these are the validation rules already written in the document.
 */
const FIELD_RULES = {
  description: "من 1 إلى 100 حرف بعد حذف الفراغات الزائدة",
  amount: "أكبر من 0، وأقل من أو يساوي 999,999,999",
  date: "تاريخ صالح",
} as const;

type Props = {
  session: ExpenseFormSession;
  onDismiss: () => void;
  onSubmit: (fields: { description: string; amount: number; date: string }) => void;
};

export function ExpenseFormSheet({ session, onDismiss, onSubmit }: Props) {
  const amountId = useId();
  const descriptionId = useId();
  const dateId = useId();
  const amountRef = useRef<HTMLInputElement>(null);
  const [description, setDescription] = useState(session.mode === "edit" ? session.expense.description : "");
  const [amount, setAmount] = useState(session.mode === "edit" ? String(session.expense.amount) : "");
  const [date, setDate] = useState(
    session.mode === "edit" ? session.expense.date : todayLocal(session.openedAt),
  );
  const [errors, setErrors] = useState<ExpenseFieldErrors>({});

  useEffect(() => {
    if (session.mode === "add") {
      amountRef.current?.focus();
    }
  }, [session.mode]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onDismiss();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [onDismiss]);

  function submit(event: { preventDefault: () => void }) {
    event.preventDefault();
    const parsedAmount = /^(?:0|[1-9]\d*)$/.test(amount) ? Number(amount) : amount;
    const nextErrors = validateExpenseFields({ description, amount: parsedAmount, date });
    if (nextErrors.description || nextErrors.amount || nextErrors.date || typeof parsedAmount !== "number") {
      setErrors(nextErrors.amount || typeof parsedAmount !== "number" ? { ...nextErrors, amount: true } : nextErrors);
      return;
    }
    onSubmit({ description, amount: parsedAmount, date });
  }

  return (
    <div className="fixed inset-0 z-20">
      <div className="shade absolute inset-0" onClick={onDismiss} />
      <form
        role="dialog"
        aria-modal="true"
        className="surface absolute start-0 end-0 bottom-0 p-4"
        onSubmit={submit}
      >
        <div className="mb-3">
          <label htmlFor={descriptionId} className="block text-base">
            الوصف
          </label>
          <input
            id={descriptionId}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            aria-invalid={errors.description ? true : undefined}
            className="field mt-1 w-full px-3"
          />
          {errors.description ? <p className="mt-1 text-sm">{FIELD_RULES.description}</p> : null}
        </div>
        <div className="mb-3">
          <label htmlFor={amountId} className="block text-base">
            المبلغ
          </label>
          <input
            id={amountId}
            ref={amountRef}
            inputMode="numeric"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            aria-invalid={errors.amount ? true : undefined}
            className="field mt-1 w-full px-3"
          />
          {errors.amount ? <p className="mt-1 text-sm">{FIELD_RULES.amount}</p> : null}
        </div>
        <div className="mb-4">
          <label htmlFor={dateId} className="block text-base">
            التاريخ
          </label>
          <input
            id={dateId}
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={errors.date ? true : undefined}
            className="field mt-1 w-full px-3"
          />
          {errors.date ? <p className="mt-1 text-sm">{FIELD_RULES.date}</p> : null}
        </div>
        <button type="submit" className="fill min-h-11 w-full font-semibold">
          {session.mode === "edit" ? "تعديل" : "تسجيل مصروف"}
        </button>
      </form>
    </div>
  );
}
