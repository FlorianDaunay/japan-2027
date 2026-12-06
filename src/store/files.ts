import { FileOpener } from "@capacitor-community/file-opener";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";

/**
 * Documents live in the app's private storage, under `docs/` (on the web build: IndexedDB, through
 * the same Filesystem API).
 */
const at = (name: string) => ({ path: `docs/${name}`, directory: Directory.Data });

export async function writeFile(name: string, base64: string): Promise<void> {
  await Filesystem.writeFile({ ...at(name), data: base64, recursive: true });
}

export async function deleteFile(name: string): Promise<void> {
  await Filesystem.deleteFile(at(name)).catch(() => undefined);
}

export async function readBase64(name: string): Promise<string> {
  const { data } = await Filesystem.readFile(at(name));
  return typeof data === "string" ? data : blobToBase64(data);
}

/** Something an <img> can show. Native: a WebView URL to the file (no copy in memory). */
export async function displayUrl(name: string, mime: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.getUri(at(name));
    return Capacitor.convertFileSrc(uri);
  }
  return `data:${mime};base64,${await readBase64(name)}`;
}

/** Opens a file in the phone's own viewer (PDF reader…); on the web build, in a new tab. */
export async function openExternally(name: string, mime: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.getUri(at(name));
    await FileOpener.open({ filePath: uri, contentType: mime, openWithDefault: true });
    return;
  }
  const bytes = Uint8Array.from(atob(await readBase64(name)), (c) => c.charCodeAt(0));
  // Web app (iPhone): the share sheet offers "Open in Books/Files…"; elsewhere, a new tab.
  const file = new File([bytes], name, { type: mime });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch(() => undefined);
    return;
  }
  window.open(URL.createObjectURL(file), "_blank");
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
