"use client";

// Opens a page at the very top. Next only scrolls on navigation when the new page isn't already on screen, so a page
// reached from far down another page (an event's "View organizer profile") could open part-way down.
import { useEffect } from "react";

export function ScrollToTop() {
  useEffect(() => {
    // A #anchor in the URL means "go to that part", not the top.
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);
  return null;
}
