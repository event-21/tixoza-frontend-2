"use client";

import React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Light / dark mode. next-themes puts `class="dark"` on <html> (globals.css flips the colour tokens under it) and
 * remembers the choice in localStorage ("theme"). Default follows the device setting.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
