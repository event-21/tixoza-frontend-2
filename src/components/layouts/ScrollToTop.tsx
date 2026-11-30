"use client";

// Opens every new page at the very top, on the first paint.
//
// Next scrolls to a new page only after it is on screen, and only when the page's top isn't already visible. On a
// phone (iPhone Safari above all) that meant landing part-way down the new page, or on its loading skeleton, and
// then being thrown to the top once the details arrived. Resetting as soon as the path changes stops both.
import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function ScrollToTop() {
  const pathname = usePathname();
  const first = useRef(true);
  const backOrForward = useRef(false);

  // Back/forward should return to where the user was, so leave those to the browser.
  useEffect(() => {
    const mark = () => {
      backOrForward.current = true;
    };
    window.addEventListener("popstate", mark);
    return () => window.removeEventListener("popstate", mark);
  }, []);

  useLayoutEffect(() => {
    if (first.current) {
      // A fresh load or refresh: the browser already put the page where it belongs.
      first.current = false;
      return;
    }
    if (backOrForward.current) {
      backOrForward.current = false;
      return;
    }
    // A #anchor in the URL means "go to that part", not the top.
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
