import { useEffect, useState } from "react";
import { HashRouter, Route, Routes, useLocation } from "react-router";
import { addExpense, editExpense } from "../domain/expenses";
import { ExpenseFormSheet } from "../features/expense-form/ExpenseFormSheet";
import {
  closeExpenseForm,
  getExpenseFormSession,
  subscribeExpenseForm,
  type ExpenseFormSession,
} from "../features/expense-form/expenseForm";
import { HomePage, RegisterButton } from "../features/home/HomePage";
import { ExpensesPage } from "../features/expenses/ExpensesPage";
import { formatLocalDateTime } from "../lib/dates";
import { storage, type LoadResult } from "../storage/storage";
import { CorruptFileScreen } from "./CorruptFileScreen";
import { TabBar } from "./TabBar";
import { expensesPath, homePath } from "./routes";

type Startup = LoadResult | { status: "loading" };

export function App() {
  const [startup, setStartup] = useState<Startup>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    void storage.watchBackground();
    void storage.watchForeground();
    void storage.load().then((result) => {
      if (!cancelled) {
        setStartup(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (startup.status === "unrecoverable") {
    return (
      <CorruptFileScreen
        onRecovered={() => {
          const document = storage.getDocument();
          if (document) {
            setStartup({ status: "ready", document });
          }
        }}
      />
    );
  }

  if (startup.status === "unsupported-version") {
    return <div data-screen="unsupported-version" className="screen min-h-dvh" />;
  }

  if (startup.status === "loading") {
    return <div className="screen min-h-dvh" />;
  }

  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}

function Shell() {
  const location = useLocation();
  const [session, setSession] = useState<ExpenseFormSession | null>(() => getExpenseFormSession());
  const [saved, setSaved] = useState(false);
  const onHome = location.pathname === homePath;

  useEffect(() => subscribeExpenseForm(() => setSession(getExpenseFormSession())), []);

  useEffect(() => {
    if (session) {
      setSaved(false);
    }
  }, [session]);

  function save(fields: { description: string; amount: number; date: string }) {
    const document = storage.getDocument();
    if (!document || !session) {
      return;
    }

    const expenses =
      session.mode === "edit"
        ? editExpense(document.expenses, session.expense.id, fields)
        : addExpense(document.expenses, { ...fields, createdAt: formatLocalDateTime(new Date()) });

    storage.update({ ...document, expenses });
    closeExpenseForm();
    setSaved(true);
  }

  return (
    <div className="screen flex min-h-dvh flex-col">
      {saved ? (
        <p role="status" className="px-4 pt-4 text-base">
          تم الحفظ
        </p>
      ) : null}
      <main className="flex-1">
        <Routes>
          <Route path={homePath} element={<HomePage />} />
          <Route path={expensesPath} element={<ExpensesPage />} />
        </Routes>
      </main>
      {/*
        Provisional stacking only: the register button sits above the tab bar
        so both stay on screen. How they share the bottom edge is still open.
      */}
      <div className="surface sticky bottom-0">
        {onHome ? <RegisterButton /> : null}
        <TabBar />
      </div>
      {session ? (
        <ExpenseFormSheet session={session} onDismiss={closeExpenseForm} onSubmit={save} />
      ) : null}
    </div>
  );
}
