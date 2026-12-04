/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  readonly VITE_GH_OWNER?: string;
  readonly VITE_GH_REPO?: string;
  readonly VITE_GH_BRANCH?: string;
  readonly VITE_GH_TOKEN?: string;
  /** "web" for the GitHub Pages build. */
  readonly VITE_TARGET?: string;
  /** Public address of the web app, for invite links. */
  readonly VITE_WEB_URL?: string;
}
