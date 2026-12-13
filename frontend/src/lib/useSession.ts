"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  clearSession,
  parseSession,
  readRawSession,
  saveSession,
  type KeyValueStorage,
  type SessionUser,
} from "./session";

// `storage` events only fire in other tabs, so same-tab changes are announced with this event.
const SESSION_CHANGE_EVENT = "prelegal:session-change";

const getBrowserStorage = (): KeyValueStorage => window.localStorage;

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(SESSION_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SESSION_CHANGE_EVENT, onChange);
  };
}

// The raw string is a stable snapshot; parsing it here would return a new object every render.
const getSnapshot = (): string | null => readRawSession(getBrowserStorage);

// During the static build there is no storage yet, which callers see as `isReady: false`.
const getServerSnapshot = (): undefined => undefined;

function updateSession(write: (storage: KeyValueStorage) => void): void {
  write(getBrowserStorage());
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
}

/** Throws a DOMException if the browser blocks site storage. */
function signIn(user: SessionUser): void {
  updateSession((storage) => saveSession(storage, user));
}

function signOut(): void {
  updateSession(clearSession);
}

export type Session = {
  user: SessionUser | null;
  isReady: boolean;
  signIn: (user: SessionUser) => void;
  signOut: () => void;
};

export function useSession(): Session {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const user = useMemo(() => (raw === undefined ? null : parseSession(raw)), [raw]);
  return { user, isReady: raw !== undefined, signIn, signOut };
}
