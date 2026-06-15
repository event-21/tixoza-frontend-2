/**
 * Enterprise Platform Design System - Layout and Spacing Tokens
 * Used to construct consistent data-dense screens without hardcoding values.
 */

export const tokens = {
  // Layout Container and Spacing Rules
  layout: {
    sidebarWidth: "260px",
    sidebarCollapsedWidth: "68px",
    headerHeight: "60px",
    maxContentWidth: "1400px",
  },

  // Spacing Scale (High Density SaaS Focus)
  spacing: {
    xs: "4px",    // 0.25rem - Micro elements
    sm: "8px",    // 0.5rem - Small gaps/labels
    md: "12px",   // 0.75rem - Standard high density gap
    base: "16px", // 1rem - Inner card layouts, dashboard gaps
    lg: "24px",   // 1.5rem - Page margins, sections
    xl: "32px",   // 2rem - Hero layouts
    xxl: "48px",  // 3rem - Outer landing sections
  },

  // Border Radius
  radius: {
    none: "0px",
    sm: "4px",    // Input controls, small buttons
    md: "8px",    // Standard buttons, alerts, dropdowns
    lg: "12px",   // Cards, panels, modal boxes
    xl: "16px",   // Dialog containers
    full: "9999px",
  },

  // Premium High-Fidelity Box Shadows (Stripe-like subtle depth)
  shadows: {
    sm: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
    md: "0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)",
    lg: "0 10px 15px -3px rgba(0, 0, 0, 0.04), 0 4px 6px -2px rgba(0, 0, 0, 0.02)",
    xl: "0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 10px 10px -5px rgba(0, 0, 0, 0.03)",
    // Subtle border glow effect
    card: "0 0 0 1px rgba(226, 232, 240, 0.8), 0 1px 3px 0 rgba(0, 0, 0, 0.02)",
    focus: "0 0 0 2px hsl(250 84% 96%), 0 0 0 4px hsl(250 84% 54%)",
  },

  // Transitions
  transitions: {
    fast: "all 100ms cubic-bezier(0.4, 0, 0.2, 1)",
    normal: "all 200ms cubic-bezier(0.4, 0, 0.2, 1)",
    slow: "all 300ms cubic-bezier(0.4, 0, 0.2, 1)",
  },

  // Z-Indices
  zIndex: {
    dropdown: 50,
    sticky: 100,
    fixed: 200,
    sidebar: 300,
    header: 310,
    modal: 400,
    popover: 410,
    toast: 500,
  },
} as const;
