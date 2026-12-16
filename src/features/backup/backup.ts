import { mergeExpenses } from "../../domain/expenses";
import { formatLocalDate, formatLocalDateTime } from "../../lib/dates";
import { sumAmounts } from "../../lib/money";
import { validateImportJson, type DataDocument, type ImportFailure } from "../../lib/validate";

export function backupFileName(now: Date): string {
  return `masarif-${formatLocalDate(now)}.json`;
}

export type ImportSummary = {
  count: number;
  oldest: string | null;
  newest: string | null;
  total: number;
};

export function summarizeImport(document: DataDocument): ImportSummary {
  const dates = document.expenses.map((expense) => expense.date).sort();
  return {
    count: document.expenses.length,
    oldest: dates[0] ?? null,
    newest: dates[dates.length - 1] ?? null,
    total: sumAmounts(document.expenses.map((expense) => expense.amount)),
  };
}

export function readImportFile(text: string):
  | { ok: true; document: DataDocument; summary: ImportSummary }
  | { ok: false; reason: ImportFailure } {
  const validated = validateImportJson(text);
  if (!validated.ok) {
    return validated;
  }
  return { ok: true, document: validated.document, summary: summarizeImport(validated.document) };
}

/**
 * Merge keeps the device row when the id already exists.
 * Replace swaps the expense list only.
 * `version`, `updatedAt`, and `lastBackupAt` are not taken from the file.
 * Whether replace should overwrite them is still open.
 */
export function applyImport(
  mode: "merge" | "replace",
  current: DataDocument,
  incoming: DataDocument,
): DataDocument {
  const expenses =
    mode === "merge" ? mergeExpenses(current.expenses, incoming.expenses) : [...incoming.expenses];
  return { ...current, expenses };
}

/**
 * `lastBackupAt` is set only when the share call fulfills.
 * A rejection does not set it. Whether a dismissed share sheet is success
 * is still open, so this does not add a separate cancel rule.
 * The timestamp uses the same local form as `updatedAt` because section 4
 * does not give `lastBackupAt` its own format.
 */
export async function runExport(input: {
  now: Date;
  text: string;
  writeTextFile: (name: string, text: string) => Promise<void>;
  share: (payload: { title: string; text: string }) => Promise<void>;
  onSuccess: (lastBackupAt: string) => void;
}): Promise<void> {
  const title = backupFileName(input.now);
  await input.writeTextFile(title, input.text);
  try {
    await input.share({ title, text: input.text });
  } catch {
    return;
  }
  input.onSuccess(formatLocalDateTime(input.now));
}
