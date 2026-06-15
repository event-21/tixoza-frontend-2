/**
 * Enterprise Platform Design System - Colors
 * Tailwind v4 harmonious palettes based on HSL color space.
 * Theme: Light Mode Only (Enterprise, high-contrast, clean).
 */

export const colors = {
  // Brand color (Stripe/Linear inspired Royal Indigo)
  brand: {
    50: "hsl(250 100% 98%)",
    100: "hsl(250 100% 96%)",
    200: "hsl(250 95% 92%)",
    300: "hsl(250 90% 84%)",
    400: "hsl(250 88% 72%)",
    500: "hsl(250 84% 54%)", // Core Brand Primary
    600: "hsl(250 78% 46%)",
    700: "hsl(250 72% 38%)",
    800: "hsl(250 68% 30%)",
    900: "hsl(250 64% 20%)",
    950: "hsl(250 64% 10%)",
  },
  // Neutrals (Sophisticated Slate Grays)
  neutral: {
    50: "hsl(210 40% 98%)",
    100: "hsl(210 40% 96.1%)",
    200: "hsl(214 32% 91%)",
    300: "hsl(213 27% 84%)",
    400: "hsl(215 20% 65%)",
    500: "hsl(215 16% 47%)",
    600: "hsl(215 19% 35%)",
    700: "hsl(215 25% 27%)",
    800: "hsl(217 33% 17%)",
    900: "hsl(222 47% 11%)",
    950: "hsl(222 47% 6%)",
  },
  // Semantic Indicators
  success: {
    50: "hsl(143 85% 96%)",
    500: "hsl(142 76% 36%)",
    700: "hsl(142 72% 29%)",
  },
  warning: {
    50: "hsl(48 100% 96%)",
    500: "hsl(38 92% 50%)",
    700: "hsl(35 92% 33%)",
  },
  danger: {
    50: "hsl(355 100% 97%)",
    500: "hsl(346 84% 50%)",
    700: "hsl(346 84% 38%)",
  },
  info: {
    50: "hsl(204 100% 97%)",
    500: "hsl(199 89% 48%)",
    700: "hsl(201 94% 30%)",
  },
  // Structural mappings
  background: "hsl(0 0% 100%)",
  foreground: "hsl(222 47% 11%)",
  card: {
    background: "hsl(0 0% 100%)",
    border: "hsl(214 32% 91%)",
  },
  table: {
    header: "hsl(210 40% 96.1%)",
    rowHover: "hsl(210 40% 98%)",
    border: "hsl(214 32% 91%)",
  },
} as const;
