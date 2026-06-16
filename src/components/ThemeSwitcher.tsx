"use client";
import { useState, useEffect } from "react";
import { Settings } from "lucide-react";

const THEME_COLORS = [
  "#1a76d1", // Default Blue
  "#2196f3", // Light Blue
  "#2ecc71", // Green
  "#e67e22", // Orange
  "#e74c3c", // Red
  "#1abc9c", // Teal
  "#9b59b6", // Purple
  "#8bc34a", // Light Green
  "#2c3e50", // Dark Blue/Slate
  "#ff7675", // Salmon
  "#cddc39", // Lime
  "#27ae60", // Emerald
];

export function ThemeSwitcher() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeColor, setActiveColor] = useState(THEME_COLORS[0]);

  useEffect(() => {
    // Load saved theme on mount
    const savedColor = localStorage.getItem("themeColor");
    if (savedColor) {
      setActiveColor(savedColor);
      document.documentElement.style.setProperty("--primary-color", savedColor);
      document.documentElement.style.setProperty("--color-primary", savedColor);
      document.documentElement.style.setProperty("--primary", savedColor);
    }
  }, []);

  const changeTheme = (color: string) => {
    setActiveColor(color);
    // Set both variables to ensure Tailwind v4 and Shadcn overrides are handled
    document.documentElement.style.setProperty("--primary-color", color);
    document.documentElement.style.setProperty("--color-primary", color);
    document.documentElement.style.setProperty("--primary", color);
    localStorage.setItem("themeColor", color);
  };

  return (
    <div className={`fixed right-0 top-1/2 -translate-y-1/2 z-[100] transition-transform duration-300 flex ${isOpen ? "translate-x-0" : "translate-x-full"}`}>
      {/* Panel */}
      <div className="bg-white shadow-2xl rounded-l-lg p-5 w-64 border border-gray-100">
        <h4 className="text-gray-800 font-semibold mb-2">Mediplus</h4>
        <p className="text-sm text-gray-500 mb-4 leading-relaxed">
          Here is some awesome color's available on Mediplus Template.
        </p>
        
        <div className="grid grid-cols-4 gap-2">
          {THEME_COLORS.map((color) => (
            <button
              key={color}
              onClick={() => changeTheme(color)}
              className={`w-10 h-10 rounded shadow-sm transition-transform hover:scale-110 ${activeColor === color ? 'ring-2 ring-offset-2 ring-gray-400' : ''}`}
              style={{ backgroundColor: color }}
              aria-label={`Set theme to ${color}`}
            />
          ))}
        </div>
      </div>

      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="absolute -left-12 top-0 bg-primary text-white w-12 h-12 flex items-center justify-center rounded-l-md shadow-md cursor-pointer hover:bg-primary-dark transition-colors"
        aria-label="Toggle Theme Switcher"
      >
        <Settings className="w-6 h-6 animate-[spin_4s_linear_infinite]" />
      </button>
    </div>
  );
}
