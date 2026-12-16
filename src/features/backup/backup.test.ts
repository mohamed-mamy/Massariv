import { describe, expect, it, vi } from "vitest";
import type { DataDocument } from "../../lib/validate";
import { applyImport, backupFileName, readImportFile, runExport, summarizeImport } from "./backup";

const current: DataDocument = {
  version: 1,
  updatedAt: "2026-12-16T10:30:00",
  lastBackupAt: null,
  expenses: [
    {
      id: "device",
      description: "جهاز",
      amount: 10,
      date: "2026-12-01",
      createdAt: "2026-12-01T08:00:00",
    },
  ],
};

const incoming: DataDocument = {
  version: 1,
  updatedAt: "2026-11-01T00:00:00",
  lastBackupAt: "2026-11-02T00:00:00",
  expenses: [
    {
      id: "device",
      description: "ملف",
      amount: 99,
      date: "2026-11-01",
      createdAt: "2026-11-01T08:00:00",
    },
    {
      id: "new",
      description: "جديد",
      amount: 5,
      date: "2026-12-20",
      createdAt: "2026-12-20T08:00:00",
    },
  ],
};

describe("backup file", () => {
  it("names the export masarif-YYYY-MM-DD.json", () => {
    expect(backupFileName(new Date(2026, 11, 16, 9, 0, 0))).toBe("masarif-2026-12-16.json");
  });

  it("summarizes count, oldest date, newest date, and total", () => {
    expect(summarizeImport(incoming)).toEqual({
      count: 2,
      oldest: "2026-11-01",
      newest: "2026-12-20",
      total: 104,
    });
  });

  it("rejects an unknown version without a document", () => {
    const text = JSON.stringify({ ...incoming, version: 2 });
    expect(readImportFile(text)).toEqual({ ok: false, reason: "unknown-version" });
  });

  it("merges by id and does not copy file metadata", () => {
    const merged = applyImport("merge", current, incoming);
    expect(merged.expenses.map((expense) => expense.id)).toEqual(["device", "new"]);
    expect(merged.expenses[0]).toEqual(current.expenses[0]);
    expect(merged.version).toBe(current.version);
    expect(merged.updatedAt).toBe(current.updatedAt);
    expect(merged.lastBackupAt).toBe(current.lastBackupAt);
  });

  it("replaces the expense list and does not copy file metadata", () => {
    const replaced = applyImport("replace", current, incoming);
    expect(replaced.expenses).toEqual(incoming.expenses);
    expect(replaced.updatedAt).toBe(current.updatedAt);
    expect(replaced.lastBackupAt).toBeNull();
  });
});

describe("export share", () => {
  const now = new Date(2026, 11, 16, 10, 30, 0);

  it("sets lastBackupAt only when the share call fulfills", async () => {
    const writes: string[] = [];
    const onSuccess = vi.fn();
    await runExport({
      now,
      text: "{}",
      writeTextFile: async (name) => {
        writes.push(name);
      },
      share: async () => undefined,
      onSuccess,
    });
    expect(writes).toEqual(["masarif-2026-12-16.json"]);
    expect(onSuccess).toHaveBeenCalledWith("2026-12-16T10:30:00");
  });

  it("does not set lastBackupAt when the share call rejects", async () => {
    const onSuccess = vi.fn();
    await runExport({
      now,
      text: "{}",
      writeTextFile: async () => undefined,
      share: async () => {
        throw new Error("cancelled");
      },
      onSuccess,
    });
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
