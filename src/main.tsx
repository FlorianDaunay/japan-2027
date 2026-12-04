import { isWebBuild } from "./store/access"; // first: reads an access link before anything else starts
import "./themes/store"; // applies the saved theme before the first paint
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Web app only: keep the app shell available offline (the Android build ships its files).
if (isWebBuild && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => undefined));
}
