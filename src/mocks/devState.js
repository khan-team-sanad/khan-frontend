/**
 * Developer controls for the mock server (§7.12): mock clock offset, simulated network
 * failure and latency. Persisted so a page reload keeps the scenario.
 */
const KEY = 'khan:mock:dev';

const defaults = {
  clockOffsetMs: 0,
  networkFailure: false,
  latency: true,
};

function load() {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    return raw ? { ...defaults, ...JSON.parse(raw) } : { ...defaults };
  } catch {
    return { ...defaults };
  }
}

let state = load();
const listeners = new Set();

function save() {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

export const devState = {
  get: () => state,
  set(patch) {
    state = { ...state, ...patch };
    save();
  },
  reset() {
    state = { ...defaults };
    save();
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

/** Mock clock: real time plus the developer offset. All mock rules use this, never Date.now(). */
export const mockClock = {
  nowMs: () => Date.now() + state.clockOffsetMs,
  now: () => new Date(Date.now() + state.clockOffsetMs),
  iso: () => new Date(Date.now() + state.clockOffsetMs).toISOString(),
  advance(ms) {
    devState.set({ clockOffsetMs: state.clockOffsetMs + ms });
  },
  resetOffset() {
    devState.set({ clockOffsetMs: 0 });
  },
};
