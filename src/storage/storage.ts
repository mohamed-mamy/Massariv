import { App } from "@capacitor/app";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { formatLocalDateTime } from "../lib/dates";
import { validateImportJson, type DataDocument } from "../lib/validate";

export const DATA_FILE = "data.json";
export const BACKUP_FILE = "data.bak.json";
export const TEMP_FILE = "data.tmp.json";

/**
 * Section 7.3: حفظ مؤجَّل قصيرًا (نحو 300 مللي ثانية).
 * 300 is the figure written there. It is not a new timing rule.
 */
export const SAVE_DELAY_MS = 300;

export type TextFiles = {
  exists(path: string): Promise<boolean>;
  read(path: string): Promise<string | null>;
  write(path: string, data: string): Promise<void>;
  remove(path: string): Promise<void>;
};

export type LoadResult =
  | { status: "ready"; document: DataDocument }
  | { status: "unrecoverable" }
  | { status: "unsupported-version"; version: number };

export type DocumentMigration = (parsed: unknown) => unknown;

/**
 * Slot for a future version bump (section 7.3 point 6).
 * Startup when the local file's version is not 1 is still open, so an
 * unregistered version is reported and nothing is written.
 */
const migrations = new Map<number, DocumentMigration>();

export function registerMigration(fromVersion: number, migrate: DocumentMigration): void {
  migrations.set(fromVersion, migrate);
}

export function createStorage(files: TextFiles, now: () => Date = () => new Date()) {
  let document: DataDocument | null = null;
  let lastGoodRaw: string | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let queue: Promise<void> = Promise.resolve();
  let backgroundWatch: Promise<void> | null = null;
  let foregroundWatch: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  function notify(): void {
    for (const listener of listeners) {
      listener();
    }
  }

  async function persist(): Promise<void> {
    if (!document) {
      return;
    }

    const previous = lastGoodRaw;
    const nextDocument: DataDocument = { ...document, updatedAt: formatLocalDateTime(now()) };
    const payload = serializeDocument(nextDocument);

    if (previous !== null) {
      await files.write(BACKUP_FILE, previous);
    }

    await files.write(TEMP_FILE, payload);
    const written = await files.read(TEMP_FILE);
    if (written !== payload) {
      return;
    }

    await files.write(DATA_FILE, payload);
    await files.remove(TEMP_FILE);
    document = nextDocument;
    lastGoodRaw = payload;
  }

  function enqueuePersist(): Promise<void> {
    queue = queue.then(() => persist());
    return queue;
  }

  async function flushNow(): Promise<void> {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    await enqueuePersist();
  }

  return {
    getDocument(): DataDocument | null {
      return document;
    },

    async load(): Promise<LoadResult> {
      const result = await readBestDocument(files);
      if (result.status === "missing") {
        document = {
          version: 1,
          updatedAt: formatLocalDateTime(now()),
          lastBackupAt: null,
          expenses: [],
        };
        lastGoodRaw = null;
        await enqueuePersist();
        if (!document) {
          return { status: "unrecoverable" };
        }
        return { status: "ready", document };
      }

      if (result.status === "ready") {
        document = result.document;
        lastGoodRaw = result.raw;
        return { status: "ready", document: result.document };
      }

      document = null;
      lastGoodRaw = null;
      return result.status === "unsupported-version"
        ? { status: "unsupported-version", version: result.version }
        : { status: "unrecoverable" };
    },

    /**
     * Holds the changed document here until a state library is chosen.
     * Zustand and React Context are both still open (section 7.1).
     */
    update(next: DataDocument): void {
      document = next;
      notify();
      if (timer !== null) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        timer = null;
        void enqueuePersist();
      }, SAVE_DELAY_MS);
    },

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async flush(): Promise<void> {
      await flushNow();
    },

    /**
     * Writes a named file in the same app-data directory as `data.json`.
     * The directory for `data.pre-import.json` is still open; this uses that
     * existing directory rather than choosing a new one.
     */
    async writeTextFile(path: string, data: string): Promise<void> {
      await files.write(path, data);
    },

    /**
     * Section 7.3 point 3: save immediately when the app goes to the background.
     * `@capacitor/app` `pause` is that transition.
     */
    watchBackground(): Promise<void> {
      if (backgroundWatch === null) {
        backgroundWatch = App.addListener("pause", () => {
          void flushNow();
        }).then(() => undefined);
      }
      return backgroundWatch;
    },

    /**
     * FR-H4: totals must refresh when the app returns to the foreground,
     * so a day change is picked up even when the file did not change.
     */
    watchForeground(): Promise<void> {
      if (foregroundWatch === null) {
        foregroundWatch = App.addListener("resume", () => {
          notify();
        }).then(() => undefined);
      }
      return foregroundWatch;
    },
  };
}

const capacitorFiles: TextFiles = {
  async exists(path) {
    try {
      await Filesystem.stat({ path, directory: Directory.Data });
      return true;
    } catch {
      return false;
    }
  },
  async read(path) {
    try {
      const result = await Filesystem.readFile({
        path,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });
      return typeof result.data === "string" ? result.data : null;
    } catch {
      return null;
    }
  },
  async write(path, data) {
    await Filesystem.writeFile({
      path,
      data,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
  },
  async remove(path) {
    try {
      await Filesystem.deleteFile({ path, directory: Directory.Data });
    } catch {
      // Already gone.
    }
  },
};

/**
 * Section 7.3 point 4 and section 11: write to a temporary file, then replace
 * `data.json`, and keep `data.bak.json`. Replace behavior differs between
 * Android and iOS and must be tried on both. Phase 16 does that on devices.
 * This module does not claim the two platforms behave the same.
 */
export const storage = createStorage(capacitorFiles);

type ReadBest =
  | { status: "missing" }
  | { status: "ready"; document: DataDocument; raw: string }
  | { status: "unrecoverable" }
  | { status: "unsupported-version"; version: number };

async function readBestDocument(files: TextFiles): Promise<ReadBest> {
  if (!(await files.exists(DATA_FILE))) {
    return { status: "missing" };
  }

  const primary = await interpret(files, DATA_FILE);
  if (primary.status === "ready" || primary.status === "unsupported-version") {
    return primary;
  }

  if (!(await files.exists(BACKUP_FILE))) {
    return { status: "unrecoverable" };
  }

  const backup = await interpret(files, BACKUP_FILE);
  if (backup.status === "ready" || backup.status === "unsupported-version") {
    return backup;
  }

  return { status: "unrecoverable" };
}

async function interpret(files: TextFiles, path: string): Promise<Exclude<ReadBest, { status: "missing" }>> {
  const raw = await files.read(path);
  if (raw === null || raw.length === 0) {
    return { status: "unrecoverable" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: "unrecoverable" };
  }

  const version = readVersion(parsed);
  if (version === null) {
    return { status: "unrecoverable" };
  }

  if (version !== 1) {
    const migrate = migrations.get(version);
    if (!migrate) {
      return { status: "unsupported-version", version };
    }

    const migrated = validateImportJson(JSON.stringify(migrate(parsed)));
    if (!migrated.ok) {
      return { status: "unrecoverable" };
    }

    return { status: "ready", document: migrated.document, raw: JSON.stringify(migrated.document) };
  }

  const validated = validateImportJson(raw);
  if (!validated.ok) {
    return { status: "unrecoverable" };
  }

  return { status: "ready", document: validated.document, raw };
}

function readVersion(parsed: unknown): number | null {
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return null;
  }
  if (!Object.hasOwn(parsed, "version")) {
    return null;
  }
  const version = (parsed as { version: unknown }).version;
  return typeof version === "number" && Number.isInteger(version) ? version : null;
}

function serializeDocument(document: DataDocument): string {
  return JSON.stringify({
    version: document.version,
    updatedAt: document.updatedAt,
    lastBackupAt: document.lastBackupAt,
    expenses: document.expenses.map((expense) => ({
      id: expense.id,
      description: expense.description,
      amount: expense.amount,
      date: expense.date,
      createdAt: expense.createdAt,
    })),
  });
}

export { serializeDocument };

export const PRE_IMPORT_FILE = "data.pre-import.json";
