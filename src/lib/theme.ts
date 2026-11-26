export type ThemePreference = "system" | "light" | "dark";

export const THEME_KEY = "bitbybit:theme";

/** Runs before first paint (inlined in <head>) to avoid a flash of the wrong theme. */
export const THEME_BOOT_SCRIPT = `(function(){try{var p=localStorage.getItem("${THEME_KEY}")||"system";var d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";}catch(e){}})();`;

let mediaCleanup: (() => void) | null = null;

export function applyTheme(pref: ThemePreference) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {
    // storage unavailable: theme still applies for this session
  }
  mediaCleanup?.();
  mediaCleanup = null;
  const root = document.documentElement;
  if (pref === "system") {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const set = () => (root.dataset.theme = mq.matches ? "dark" : "light");
    set();
    mq.addEventListener("change", set);
    mediaCleanup = () => mq.removeEventListener("change", set);
  } else {
    root.dataset.theme = pref;
  }
}
