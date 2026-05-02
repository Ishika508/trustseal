"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      className="w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-90"
      style={{ background: "var(--bg-muted)", border: "1px solid var(--border)" }}
    >
      {theme === "dark"
        ? <Sun size={16} style={{ color: "var(--text)" }} />
        : <Moon size={16} style={{ color: "var(--text)" }} />
      }
    </button>
  );
}
