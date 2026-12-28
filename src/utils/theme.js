// The theme lives on <html data-theme="dark|light">. index.html sets it before
// the first paint, so the page never flashes the wrong colours.
export const THEME_KEY = "theme";
export const THEME_EVENT = "themechange";
const THEME_COLORS = { dark: "#0d0718", light: "#fff1e6" };

export function normalizeTheme(value) {
  return value === "light" ? "light" : "dark";
}

export function nextTheme(theme) {
  return normalizeTheme(theme) === "dark" ? "light" : "dark";
}

export function getTheme() {
  return normalizeTheme(document.documentElement.dataset.theme);
}

export function applyTheme(theme) {
  const value = normalizeTheme(theme);
  document.documentElement.dataset.theme = value;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLORS[value]);
  try {
    localStorage.setItem(THEME_KEY, value);
  } catch {
    // Private browsing can block storage; the switch still works for this visit.
  }
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: value }));
}
