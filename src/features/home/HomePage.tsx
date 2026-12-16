import { useEffect, useState } from "react";
import { totalForDay, totalForMonth } from "../../domain/expenses";
import { CURRENCY_LABEL, formatDisplayedAmount } from "../../lib/money";
import { storage } from "../../storage/storage";
import type { DataDocument } from "../../lib/validate";
import { openAddForm } from "../expense-form/expenseForm";
import { BackupSheet } from "../backup/BackupSheet";

export function HomePage() {
  const [document, setDocument] = useState<DataDocument | null>(() => storage.getDocument());
  const [now, setNow] = useState(() => new Date());
  const [backupOpen, setBackupOpen] = useState(false);

  useEffect(() => {
    return storage.subscribe(() => {
      setDocument(storage.getDocument());
      setNow(new Date());
    });
  }, []);

  const expenses = document?.expenses ?? [];
  const today = totalForDay(expenses, now);
  const month = totalForMonth(expenses, now);

  return (
    <div className="flex flex-col gap-4 p-4">
      {/*
        Phase 14 reminder is not shown. Dismiss storage and the meaning of
        "7 days" are open, and no banner sentence is specified.
        The header control uses the panel name from section 3.4.
        The icon graphic is still unspecified.
      */}
      <div className="flex justify-start">
        <button type="button" onClick={() => setBackupOpen(true)} className="line min-h-11 border px-3">
          النسخ الاحتياطي
        </button>
      </div>
      <TotalCard title="مجموع مصاريف اليوم" amount={today} />
      <TotalCard title="مجموع مصاريف الشهر الحالي" amount={month} />
      {backupOpen ? <BackupSheet onDismiss={() => setBackupOpen(false)} /> : null}
    </div>
  );
}

function TotalCard({ title, amount }: { title: string; amount: number }) {
  return (
    <section className="surface line border p-4">
      <h2 className="muted text-base">{title}</h2>
      <p className="amount mt-2 text-3xl font-semibold">
        <span>{formatDisplayedAmount(amount)}</span>
        <span className="ms-2 text-lg font-normal">{CURRENCY_LABEL}</span>
      </p>
    </section>
  );
}

export function RegisterButton() {
  return (
    <div className="surface px-4 py-2">
      <button
        type="button"
        onClick={() => openAddForm()}
        className="fill min-h-14 w-full text-lg font-semibold"
      >
        تسجيل مصروف
      </button>
    </div>
  );
}
