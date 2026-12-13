/**
 * Temporary client-side session for the fake login (PL-4). There is no authentication:
 * the user's name and email are kept in localStorage. Real auth will replace this module.
 */

export type SessionUser = { name: string; email: string };

export type LoginErrors = { name?: string; email?: string };

export const SESSION_STORAGE_KEY = "prelegal.session";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A subset of the Web Storage API, so the helpers can be tested without a browser.
export type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function validateLogin(name: string, email: string): LoginErrors {
  const errors: LoginErrors = {};
  if (!name.trim()) errors.name = "Please enter your name.";
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = "Please enter a valid email address.";
  return errors;
}

export function hasErrors(errors: LoginErrors): boolean {
  return Object.keys(errors).length > 0;
}

function isSessionUser(value: unknown): value is SessionUser {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.name === "string" && typeof candidate.email === "string";
}

/** Parses a stored session, returning null when it is missing or malformed. */
export function parseSession(raw: string | null): SessionUser | null {
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isSessionUser(parsed) ? parsed : null;
  } catch {
    // Malformed data (e.g. edited by hand) is treated as signed out rather than crashing the app.
    return null;
  }
}

export function saveSession(storage: KeyValueStorage, user: SessionUser): void {
  const normalized: SessionUser = { name: user.name.trim(), email: user.email.trim() };
  storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(normalized));
}

/**
 * Reads the raw stored session. Browsers that block site storage throw a DOMException as soon as
 * it is accessed; that is treated as signed out so the app still renders.
 */
export function readRawSession(getStorage: () => KeyValueStorage): string | null {
  try {
    return getStorage().getItem(SESSION_STORAGE_KEY);
  } catch (error) {
    if (isStorageBlockedError(error)) return null;
    throw error;
  }
}

export function isStorageBlockedError(error: unknown): boolean {
  return error instanceof DOMException;
}

export function clearSession(storage: KeyValueStorage): void {
  storage.removeItem(SESSION_STORAGE_KEY);
}
