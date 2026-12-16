import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "@capacitor/app";
import {
  BACKUP_FILE,
  DATA_FILE,
  SAVE_DELAY_MS,
  TEMP_FILE,
  createStorage,
  type TextFiles,
} from "./storage";

const listeners = new Map<string, () => void>();

vi.mock("@capacitor/app", () => ({
  App: {
    addListener: vi.fn(async (event: string, listener: () => void) => {
      listeners.set(event, listener);
      return { remove: async () => undefined };
    }),
  },
}));

function memoryFiles(options?: { tempReadsAs?: string }): { files: Map<string, string>; writes: string[]; api: TextFiles } {
  const files = new Map<string, string>();
  const writes: string[] = [];
  return {
    files,
    writes,
    api: {
      async exists(path) {
        return files.has(path);
      },
      async read(path) {
        if (path === TEMP_FILE && options?.tempReadsAs !== undefined) {
          return options.tempReadsAs;
        }
        return files.get(path) ?? null;
      },
      async write(path, data) {
        writes.push(path);
        files.set(path, data);
      },
      async remove(path) {
        files.delete(path);
      },
    },
  };
}

const sample = {
  version: 1,
  updatedAt: "2026-12-16T10:30:00",
  lastBackupAt: null,
  expenses: [
    {
      id: "b3f1c2a4-5d6e-4f70-8a9b-0c1d2e3f4a5b",
      description: "غداء",
      amount: 150,
      date: "2026-12-16",
      createdAt: "2026-12-16T13:05:12",
    },
  ],
};

afterEach(() => {
  listeners.clear();
  vi.useRealTimers();
});

describe("load and save", () => {
  it("creates an empty data.json when the file is missing", async () => {
    const disk = memoryFiles();
    const clock = new Date(2026, 11, 16, 10, 30, 0);
    const store = createStorage(disk.api, () => clock);

    const result = await store.load();

    expect(result.status).toBe("ready");
    expect(JSON.parse(disk.files.get(DATA_FILE) ?? "")).toEqual({
      version: 1,
      updatedAt: "2026-12-16T10:30:00",
      lastBackupAt: null,
      expenses: [],
    });
    expect(disk.files.has(TEMP_FILE)).toBe(false);
    expect(disk.files.has(BACKUP_FILE)).toBe(false);
  });

  it("writes updatedAt as local time and waits about 300ms", async () => {
    vi.useFakeTimers();
    const disk = memoryFiles();
    let clock = new Date(2026, 11, 16, 10, 30, 0);
    const store = createStorage(disk.api, () => clock);
    await store.load();

    clock = new Date(2026, 11, 16, 11, 0, 0);
    const current = store.getDocument();
    if (!current) {
      throw new Error("expected a document");
    }
    store.update({ ...current, expenses: sample.expenses });

    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS - 1);
    expect(JSON.parse(disk.files.get(DATA_FILE) ?? "").expenses).toEqual([]);

    await vi.advanceTimersByTimeAsync(1);
    expect(JSON.parse(disk.files.get(DATA_FILE) ?? "")).toMatchObject({
      updatedAt: "2026-12-16T11:00:00",
      expenses: sample.expenses,
    });
  });

  it("flushes immediately without waiting for the delay", async () => {
    vi.useFakeTimers();
    const disk = memoryFiles();
    const store = createStorage(disk.api, () => new Date(2026, 11, 16, 10, 30, 0));
    await store.load();
    const current = store.getDocument();
    if (!current) {
      throw new Error("expected a document");
    }

    store.update({ ...current, expenses: sample.expenses });
    await store.flush();

    expect(JSON.parse(disk.files.get(DATA_FILE) ?? "").expenses).toEqual(sample.expenses);
  });
});

describe("safe write and recovery", () => {
  it("keeps data.bak.json and replaces data.json from the temporary file", async () => {
    const disk = memoryFiles();
    const store = createStorage(disk.api, () => new Date(2026, 11, 16, 10, 30, 0));
    await store.load();
    const first = disk.files.get(DATA_FILE);
    const current = store.getDocument();
    if (!current || first === undefined) {
      throw new Error("expected a document");
    }

    store.update({ ...current, expenses: sample.expenses });
    await store.flush();

    expect(disk.files.get(BACKUP_FILE)).toBe(first);
    expect(JSON.parse(disk.files.get(DATA_FILE) ?? "").expenses).toEqual(sample.expenses);
    expect(disk.files.has(TEMP_FILE)).toBe(false);
    expect(disk.writes.indexOf(TEMP_FILE)).toBeLessThan(disk.writes.lastIndexOf(DATA_FILE));
  });

  it("does not replace data.json when the temporary file cannot be read back", async () => {
    const disk = memoryFiles({ tempReadsAs: "not-the-payload" });
    const store = createStorage(disk.api, () => new Date(2026, 11, 16, 10, 30, 0));
    await store.load();
    const original = disk.files.get(DATA_FILE);
    const current = store.getDocument();
    if (!current) {
      throw new Error("expected a document");
    }

    store.update({ ...current, expenses: sample.expenses });
    await store.flush();

    expect(disk.files.get(DATA_FILE)).toBe(original);
  });

  it("loads data.bak.json when data.json is corrupt and does not write over it", async () => {
    const disk = memoryFiles();
    disk.files.set(DATA_FILE, "{");
    disk.files.set(BACKUP_FILE, JSON.stringify(sample));

    const result = await createStorage(disk.api).load();

    expect(result.status).toBe("ready");
    if (result.status === "ready") {
      expect(result.document.expenses).toEqual(sample.expenses);
    }
    expect(disk.files.get(DATA_FILE)).toBe("{");
    expect(disk.writes).toEqual([]);
  });

  it("does not write when both files are corrupt", async () => {
    const disk = memoryFiles();
    disk.files.set(DATA_FILE, "{");
    disk.files.set(BACKUP_FILE, "not-json");

    const result = await createStorage(disk.api).load();

    expect(result).toEqual({ status: "unrecoverable" });
    expect(disk.writes).toEqual([]);
    expect(disk.files.get(DATA_FILE)).toBe("{");
  });

  it("does not write when the local version is not 1", async () => {
    const disk = memoryFiles();
    const original = JSON.stringify({ ...sample, version: 2 });
    disk.files.set(DATA_FILE, original);

    const result = await createStorage(disk.api).load();

    expect(result).toEqual({ status: "unsupported-version", version: 2 });
    expect(disk.writes).toEqual([]);
    expect(disk.files.get(DATA_FILE)).toBe(original);
  });

  it("saves on the Capacitor pause event without waiting", async () => {
    vi.useFakeTimers();
    const disk = memoryFiles();
    const store = createStorage(disk.api, () => new Date(2026, 11, 16, 10, 30, 0));
    await store.load();
    await store.watchBackground();
    const current = store.getDocument();
    if (!current) {
      throw new Error("expected a document");
    }

    store.update({ ...current, expenses: sample.expenses });
    listeners.get("pause")?.();
    await vi.advanceTimersByTimeAsync(0);

    expect(App.addListener).toHaveBeenCalledWith("pause", expect.any(Function));
    expect(JSON.parse(disk.files.get(DATA_FILE) ?? "").expenses).toEqual(sample.expenses);
  });
});
