import { createSeed } from './fixtures/seed';
import { mockClock } from './devState';

/**
 * In-memory database shaped like docs/erd.md (§7.12), seeded from fixtures and persisted
 * to localStorage so a reload keeps the scenario. "Reset data" restores the seed.
 */
const STORAGE_KEY = 'khan:mock:db';
const SCHEMA_VERSION = 5; // 5: TECHNICIAN_COMMISSION_PERCENT (khan-api Full)

function readPersisted() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.version === SCHEMA_VERSION ? parsed.tables : null;
  } catch {
    return null;
  }
}

function writePersisted(tables) {
  try {
    globalThis.localStorage?.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, tables }),
    );
  } catch {
    /* storage full or unavailable: keep working in memory */
  }
}

/**
 * @param {{ persist?: boolean, tables?: ReturnType<typeof createSeed> }} [options]
 */
export function createDb({ persist = true, tables } = {}) {
  let data = tables ?? (persist ? readPersisted() : null) ?? createSeed(mockClock.nowMs());
  const listeners = new Set();
  /** Bumped on every write, so subscribers (the dev panel) can detect changes cheaply. */
  let version = 0;

  function commit() {
    version += 1;
    if (persist) writePersisted(data);
    listeners.forEach((l) => l());
  }

  function table(name) {
    if (!data[name]) throw new Error(`Unknown mock table: ${name}`);
    return data[name];
  }

  return {
    get tables() {
      return data;
    },
    version() {
      return version;
    },
    table,
    nextId(name) {
      return table(name).reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;
    },
    find(name, predicate) {
      return table(name).find(predicate) ?? null;
    },
    findById(name, id) {
      return table(name).find((row) => String(row.id) === String(id)) ?? null;
    },
    filter(name, predicate) {
      return table(name).filter(predicate);
    },
    insert(name, row) {
      const record = { id: row.id ?? this.nextId(name), ...row };
      data[name] = [...table(name), record];
      commit();
      return record;
    },
    update(name, id, patch) {
      let updated = null;
      data[name] = table(name).map((row) => {
        if (String(row.id) !== String(id)) return row;
        updated = { ...row, ...(typeof patch === 'function' ? patch(row) : patch) };
        return updated;
      });
      if (updated) commit();
      return updated;
    },
    /** Patches every row matching `predicate` (tables keyed by something other than id). */
    updateWhere(name, predicate, patch) {
      let changed = 0;
      data[name] = table(name).map((row) => {
        if (!predicate(row)) return row;
        changed += 1;
        return { ...row, ...(typeof patch === 'function' ? patch(row) : patch) };
      });
      if (changed) commit();
      return changed;
    },
    remove(name, predicate) {
      const before = table(name).length;
      data[name] = table(name).filter((row) => !predicate(row));
      if (data[name].length !== before) commit();
    },
    /**
     * Runs `fn` as one atomic step (C1, C9): JS is single-threaded, so a synchronous block
     * cannot interleave with another request. Throwing inside rolls back.
     */
    transaction(fn) {
      const snapshot = structuredClone(data);
      try {
        const result = fn(this);
        commit();
        return result;
      } catch (error) {
        data = snapshot;
        throw error;
      }
    },
    reset() {
      data = createSeed(mockClock.nowMs());
      commit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const db = createDb({
  persist: typeof window !== 'undefined' && import.meta.env.MODE !== 'test',
});
