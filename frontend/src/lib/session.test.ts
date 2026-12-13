import { describe, expect, it } from "vitest";
import {
  clearSession,
  hasErrors,
  isStorageBlockedError,
  parseSession,
  readRawSession,
  saveSession,
  SESSION_STORAGE_KEY,
  validateLogin,
  type KeyValueStorage,
  type SessionUser,
} from "./session";

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

describe("validateLogin", () => {
  it("accepts a name and a valid email", () => {
    expect(validateLogin("Ada Lovelace", "ada@example.com")).toEqual({});
  });

  it("rejects an empty or whitespace-only name", () => {
    expect(validateLogin("", "ada@example.com").name).toBeDefined();
    expect(validateLogin("   ", "ada@example.com").name).toBeDefined();
  });

  it.each(["", "ada", "ada@", "ada@example", "ada @example.com"])(
    "rejects the invalid email %j",
    (email) => {
      expect(validateLogin("Ada", email).email).toBeDefined();
    },
  );

  it("accepts an email with surrounding whitespace", () => {
    expect(validateLogin("Ada", "  ada@example.com  ")).toEqual({});
  });
});

describe("hasErrors", () => {
  it("is false for no errors and true otherwise", () => {
    expect(hasErrors({})).toBe(false);
    expect(hasErrors({ email: "bad" })).toBe(true);
  });
});

describe("parseSession", () => {
  it("returns null when nothing is stored", () => {
    expect(parseSession(null)).toBeNull();
  });

  it("returns null for malformed JSON", () => {
    expect(parseSession("{not json")).toBeNull();
  });

  it.each(['"just a string"', "null", "42", '{"name":"Ada"}', '{"name":1,"email":"a@b.co"}'])(
    "returns null for the wrongly shaped value %s",
    (raw) => {
      expect(parseSession(raw)).toBeNull();
    },
  );

  it("returns the user for a valid stored session", () => {
    expect(parseSession('{"name":"Ada","email":"ada@example.com"}')).toEqual({
      name: "Ada",
      email: "ada@example.com",
    });
  });
});

function loadSession(storage: KeyValueStorage): SessionUser | null {
  return parseSession(readRawSession(() => storage));
}

describe("session storage round trip", () => {
  it("loads what was saved, trimmed", () => {
    const storage = memoryStorage();
    saveSession(storage, { name: "  Ada ", email: " ada@example.com " });
    expect(loadSession(storage)).toEqual({ name: "Ada", email: "ada@example.com" });
  });

  it("returns null after the session is cleared", () => {
    const storage = memoryStorage();
    saveSession(storage, { name: "Ada", email: "ada@example.com" });
    clearSession(storage);
    expect(loadSession(storage)).toBeNull();
  });

  it("treats a corrupt stored value as signed out", () => {
    const storage = memoryStorage({ [SESSION_STORAGE_KEY]: "corrupt" });
    expect(loadSession(storage)).toBeNull();
  });
});

describe("readRawSession", () => {
  it("returns null when nothing is stored", () => {
    expect(readRawSession(() => memoryStorage())).toBeNull();
  });

  it("treats storage blocked by the browser as signed out", () => {
    const blockedStorage = (): KeyValueStorage => {
      throw new DOMException("The operation is insecure.", "SecurityError");
    };
    expect(readRawSession(blockedStorage)).toBeNull();
  });

  it("rethrows errors that are not storage being blocked", () => {
    const brokenStorage = (): KeyValueStorage => {
      throw new TypeError("unexpected");
    };
    expect(() => readRawSession(brokenStorage)).toThrow(TypeError);
  });
});

describe("isStorageBlockedError", () => {
  it("recognizes a DOMException and nothing else", () => {
    expect(isStorageBlockedError(new DOMException("quota", "QuotaExceededError"))).toBe(true);
    expect(isStorageBlockedError(new Error("other"))).toBe(false);
    expect(isStorageBlockedError("string")).toBe(false);
  });
});
