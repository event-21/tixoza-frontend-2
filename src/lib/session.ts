"use client";

// Mock sign-in state shared by the navbar, mobile tab bar and account pages until real auth exists.
// Kept in localStorage so a refresh keeps the user signed in.
import { useSyncExternalStore } from "react";

const KEY = "tixoza-signed-in";
const listeners = new Set<() => void>();
let cached: boolean | null = null;

function read(): boolean {
  if (cached === null) {
    try {
      cached = window.localStorage.getItem(KEY) === "1";
    } catch {
      cached = false;
    }
  }
  return cached;
}

export function setSignedIn(value: boolean) {
  cached = value;
  try {
    if (value) window.localStorage.setItem(KEY, "1");
    else window.localStorage.removeItem(KEY);
  } catch {
    // Storage blocked (private mode): state still holds for this tab.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSignedIn() {
  return useSyncExternalStore(subscribe, read, () => false);
}
