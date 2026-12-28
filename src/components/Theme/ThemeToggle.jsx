import React, { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { FiMoon, FiSun } from "react-icons/fi";
import {
  THEME_EVENT,
  applyTheme,
  getTheme,
  nextTheme,
} from "../../utils/theme";
import "./ThemeToggle.css";

function ThemeToggle({ className = "" }) {
  const [theme, setTheme] = useState(getTheme);
  const target = nextTheme(theme);

  useEffect(() => {
    const update = (event) => setTheme(event.detail);
    window.addEventListener(THEME_EVENT, update);
    return () => window.removeEventListener(THEME_EVENT, update);
  }, []);

  const handleClick = (event) => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!document.startViewTransition || reduced) {
      applyTheme(target);
      return;
    }

    // The new theme burns outwards from the button.
    const box = event.currentTarget.getBoundingClientRect();
    const root = document.documentElement;
    root.style.setProperty("--theme-x", `${box.left + box.width / 2}px`);
    root.style.setProperty("--theme-y", `${box.top + box.height / 2}px`);
    document.startViewTransition(() => flushSync(() => applyTheme(target)));
  };

  return (
    <button
      type="button"
      className={`theme-toggle ${className}`.trim()}
      onClick={handleClick}
      aria-label={`Switch to ${target} theme`}
      title={`Switch to ${target} theme`}
    >
      {theme === "dark" ? <FiSun aria-hidden /> : <FiMoon aria-hidden />}
    </button>
  );
}

export default ThemeToggle;
