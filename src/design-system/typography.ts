/**
 * Enterprise Platform Design System - Typography Settings
 * Tailored for high density UI dashboard layouts (text-sm defaults, clean letter tracking).
 */

export const typography = {
  fontFamily: {
    sans: "var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif)",
    mono: "var(--font-mono, 'JetBrains Mono', SFMono-Regular, Consolas, 'Liberation Mono', Menlo, monospace)",
  },

  // Sizing scale optimal for SaaS layout dashboards
  fontSize: {
    xs: "0.75rem",    // 12px - Secondary table cells, captions
    sm: "0.875rem",   // 14px - Default body, input values, sidebar labels
    base: "0.9375rem", // 15px - Read-only copy, articles
    lg: "1.0625rem",  // 17px - Card headers, section summaries
    xl: "1.25rem",    // 20px - Sub-section headers
    "2xl": "1.5rem",   // 24px - Page headers, modal titles
    "3xl": "1.875rem", // 30px - Stats counters, public page hero subheaders
    "4xl": "2.25rem",  // 36px - Main landing page title headers
  },

  // Font weights
  fontWeight: {
    normal: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
  },

  // Tight letter-spacing for modern readability
  tracking: {
    tighter: "-0.05em",
    tight: "-0.025em",
    normal: "0em",
    wide: "0.025em",
  },
} as const;
