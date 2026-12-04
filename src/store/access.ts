import { tokenFromHash } from "@/core/access";

/**
 * Where the GitHub token comes from: baked into the Android build, or (web app) received once
 * through a private `#acces=…` link and kept on the device. Imported first by `main.tsx`, so the
 * link is read before the router or the data store start.
 */
const KEY = "japan2027-access";
const env = import.meta.env;

/** The web app (GitHub Pages) as opposed to the Android build. */
export const isWebBuild = env.VITE_TARGET === "web";

/** Public address of the web app, used to build invite links (not a secret). */
export const webAppUrl = env.VITE_WEB_URL ?? "";

function stored(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

/** Keeps a token from the address bar, then removes it from the bar and the history. */
function capture(): string | null {
  const token = tokenFromHash(location.hash);
  if (!token) return null;
  try {
    localStorage.setItem(KEY, token);
  } catch {
    // private mode: the token still works for this session
  }
  history.replaceState(null, "", location.pathname + location.search);
  return token;
}

const fromLink = capture();
// The link opened in a tab where the app was already running: take it and restart cleanly.
window.addEventListener("hashchange", () => capture() && location.reload());

export const accessToken: string = env.VITE_GH_TOKEN || fromLink || stored();

/** Whether the app runs as an installed home-screen app (no browser bar). */
export const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
