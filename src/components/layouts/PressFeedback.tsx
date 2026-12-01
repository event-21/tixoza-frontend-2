"use client";

import { useEffect } from "react";

/**
 * iOS Safari only applies :active styles once the page has a touch listener. This empty one turns on the press
 * feedback in globals.css for every button, link and card on iPhone/iPad.
 */
export function PressFeedback() {
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);
  return null;
}
