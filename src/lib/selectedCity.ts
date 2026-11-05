"use client";

// The visitor's city, shared by the navbar, events list and home page and kept across visits.
import { useSyncExternalStore } from "react";

const KEY = "tixoza-city";
const listeners = new Set<() => void>();

const read = () => {
  try {
    return window.localStorage.getItem(KEY) || null;
  } catch {
    return null;
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // Another tab changed it.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

function setSelectedCity(city: string | null) {
  try {
    if (city) window.localStorage.setItem(KEY, city);
    else window.localStorage.removeItem(KEY);
  } catch {
    // Private mode: the choice just isn't remembered.
  }
  listeners.forEach((l) => l());
}

export const ALL_CITIES = "All Cities";

/** `null` means all cities. The server and the first client render use null, so hydration always matches. */
export function useSelectedCity() {
  const city = useSyncExternalStore(subscribe, read, () => null);
  return [city, setSelectedCity] as const;
}
