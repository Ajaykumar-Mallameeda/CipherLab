"use client";
export function ThemeButton() {
  function toggle() {
    const theme =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("cipherlab-theme", theme);
  }
  return (
    <button className="ghost" onClick={toggle}>
      Theme
    </button>
  );
}
