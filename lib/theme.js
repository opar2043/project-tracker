const KEY = "pt-theme";
const EVENT = "pt:theme";

// Runs before first paint, so a dark-mode page never flashes white.
export const themeScript = `try{if(localStorage.getItem("${KEY}")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

export function subscribeTheme(listener) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export const isDark = () => document.documentElement.classList.contains("dark");

export function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem(KEY, dark ? "dark" : "light");
  } catch {
    // Storage is blocked: the theme still applies until reload.
  }
  window.dispatchEvent(new Event(EVENT));
}
