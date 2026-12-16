import { useEffect, useState } from "react";
import { Share } from "@capacitor/share";
import { CURRENCY_LABEL, formatDisplayedAmount } from "../../lib/money";
import { serializeDocument, storage, PRE_IMPORT_FILE } from "../../storage/storage";
import { applyImport, readImportFile, runExport, type ImportSummary } from "./backup";
import type { DataDocument, ImportFailure } from "../../lib/validate";
import { formatLocalDateTime } from "../../lib/dates";

type ReadyImport = {
  document: DataDocument;
  summary: ImportSummary;
};

export function BackupSheet({ onDismiss }: { onDismiss: () => void }) {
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

  return (
    <div className="fixed inset-0 z-20">
      <div className="shade absolute inset-0" onClick={onDismiss} />
      <div role="dialog" aria-modal="true" className="surface absolute start-0 end-0 bottom-0 max-h-[80vh] overflow-auto p-4">
        <button type="button" onClick={() => void exportBackup()} className="fill min-h-11 w-full font-semibold">
          تصدير
        </button>
        <div className="mt-4">
          <ImportPanel />
        </div>
      </div>
    </div>
  );
}

export function ImportPanel({ onApplied }: { onApplied?: () => void }) {
  const [failure, setFailure] = useState<ImportFailure | null>(null);
  const [ready, setReady] = useState<ReadyImport | null>(null);

  async function onFile(file: File | undefined) {
    setFailure(null);
    setReady(null);
    if (!file) {
      return;
    }
    const text = await file.text();
    const result = readImportFile(text);
    if (!result.ok) {
      setFailure(result.reason);
      return;
    }
    setReady({ document: result.document, summary: result.summary });
  }

  async function confirm(mode: "merge" | "replace") {
    if (!ready) {
      return;
    }
    const current = storage.getDocument();
    const base = current ?? emptyDocument();
    if (mode === "replace" && current) {
      await storage.writeTextFile(PRE_IMPORT_FILE, serializeDocument(current));
    }
    storage.update(applyImport(mode, base, ready.document));
    setReady(null);
    setFailure(null);
    onApplied?.();
  }

  return (
    <div>
      <input
        type="file"
        accept=".json,application/json"
        data-action="import-backup"
        className="field w-full"
        onChange={(event) => {
          void onFile(event.target.files?.[0]);
        }}
      />
      {failure ? <div role="alert" data-import-error={failure} className="line mt-3 min-h-11 border p-3" /> : null}
      {ready ? (
        <div className="mt-3 flex flex-col gap-2">
          <p>
            <span>عدد المصاريف </span>
            <span>{ready.summary.count}</span>
          </p>
          <p>
            <span>أقدم تاريخ </span>
            <span>{ready.summary.oldest ?? ""}</span>
          </p>
          <p>
            <span>أحدث تاريخ </span>
            <span>{ready.summary.newest ?? ""}</span>
          </p>
          <p>
            <span>المجموع </span>
            <span>{formatDisplayedAmount(ready.summary.total)}</span>
            <span className="ms-2">{CURRENCY_LABEL}</span>
          </p>
          <button type="button" onClick={() => void confirm("replace")} className="line min-h-11 border">
            استبدال
          </button>
          <button type="button" onClick={() => void confirm("merge")} className="line min-h-11 border">
            دمج
          </button>
        </div>
      ) : null}
    </div>
  );
}

async function exportBackup(): Promise<void> {
  const document = storage.getDocument();
  if (!document) {
    return;
  }
  const now = new Date();
  await runExport({
    now,
    text: serializeDocument(document),
    writeTextFile: (name, text) => storage.writeTextFile(name, text),
    share: async ({ title, text }) => {
      await Share.share({ title, text, dialogTitle: title });
    },
    onSuccess: (lastBackupAt) => {
      const latest = storage.getDocument();
      if (!latest) {
        return;
      }
      storage.update({ ...latest, lastBackupAt });
    },
  });
}

function emptyDocument(): DataDocument {
  return {
    version: 1,
    updatedAt: formatLocalDateTime(new Date()),
    lastBackupAt: null,
    expenses: [],
  };
}
