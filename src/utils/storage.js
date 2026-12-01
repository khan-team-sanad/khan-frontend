const PREFIX = 'khan:';

function backend() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Namespaced, exception-safe JSON storage. Private mode or blocked storage
 * degrades to "nothing stored" instead of crashing.
 */
export const storage = {
  key(name) {
    return `${PREFIX}${name}`;
  },
  get(name, fallback = null) {
    try {
      const raw = backend()?.getItem(PREFIX + name);
      return raw === null || raw === undefined ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(name, value) {
    try {
      backend()?.setItem(PREFIX + name, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(name) {
    try {
      backend()?.removeItem(PREFIX + name);
    } catch {
      /* storage unavailable */
    }
  },
};

/** Raw string storage for zustand's createJSONStorage(() => zustandStorage). */
export const zustandStorage = {
  getItem(name) {
    try {
      return backend()?.getItem(name) ?? null;
    } catch {
      return null;
    }
  },
  setItem(name, value) {
    try {
      backend()?.setItem(name, value);
    } catch {
      /* storage unavailable */
    }
  },
  removeItem(name) {
    try {
      backend()?.removeItem(name);
    } catch {
      /* storage unavailable */
    }
  },
};
