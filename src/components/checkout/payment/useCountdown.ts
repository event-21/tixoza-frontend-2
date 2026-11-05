"use client";

import { useEffect, useState } from "react";

export const formatCountdown = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** Seconds until `iso`, floored at 0; null when there is no valid deadline. */
export function useCountdown(iso: string | undefined) {
  const [now, setNow] = useState(() => Date.now());
  const deadline = iso ? Date.parse(iso) : NaN;
  const known = Number.isFinite(deadline);

  useEffect(() => {
    if (!known) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [known]);

  return known ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
}
