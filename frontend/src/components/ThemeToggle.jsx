import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

function applyTheme(isDark) {
  const theme = isDark ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", theme);
  window.localStorage.setItem("hospital-theme", theme);
}

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(
    () => window.localStorage.getItem("hospital-theme") === "dark"
  );

  useEffect(() => {
    applyTheme(isDark);
  }, [isDark]);

  function toggleTheme() {
    const nextIsDark = !isDark;
    applyTheme(nextIsDark);
    setIsDark(nextIsDark);
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
