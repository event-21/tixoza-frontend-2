"use client";

import { useSyncExternalStore } from "react";

const TEXT_INPUTS = new Set(["text", "email", "tel", "url", "search", "password", "number", "date", "datetime-local", "time", "month", "week"]);

/** A field that brings up the on-screen keyboard. */
function isTypingTarget(el: Element | null) {
  if (!el) return false;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
  if (el instanceof HTMLInputElement) return TEXT_INPUTS.has(el.type);
  return el instanceof HTMLElement && el.isContentEditable;
}

function subscribe(onChange: () => void) {
  // focusout fires before focus lands on the next field; wait a tick so tabbing between fields doesn't flicker.
  const later = () => setTimeout(onChange, 0);
  document.addEventListener("focusin", onChange);
  document.addEventListener("focusout", later);
  return () => {
    document.removeEventListener("focusin", onChange);
    document.removeEventListener("focusout", later);
  };
}

const snapshot = () => window.matchMedia("(pointer: coarse)").matches && isTypingTarget(document.activeElement);

/**
 * True while someone on a touch screen is typing into a field, i.e. while the on-screen keyboard is most likely up.
 * Always false on the server and with a mouse and keyboard.
 */
export function useTyping() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
