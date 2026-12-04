import { FileOpener } from "@capacitor-community/file-opener";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";

/**
 * Documents live in the app's private storage (on the web build: IndexedDB, through the same
 * Filesystem API). `docs/` holds this phone's documents, the cache holds group files once opened.
 */
export type Place = "mine" | "group";
const location = (place: Place) => (place === "mine" ? { directory: Directory.Data, dir: "docs" } : { directory: Directory.Cache, dir: "group" });

export async function writeFile(place: Place, name: string, base64: string): Promise<void> {
  const { directory, dir } = location(place);
  await Filesystem.writeFile({ path: `${dir}/${name}`, data: base64, directory, recursive: true });
}

export async function deleteFile(place: Place, name: string): Promise<void> {
  const { directory, dir } = location(place);
  await Filesystem.deleteFile({ path: `${dir}/${name}`, directory }).catch(() => undefined);
}

export async function hasFile(place: Place, name: string): Promise<boolean> {
  const { directory, dir } = location(place);
  return Filesystem.stat({ path: `${dir}/${name}`, directory }).then(
    () => true,
    () => false
  );
}

export async function readBase64(place: Place, name: string): Promise<string> {
  const { directory, dir } = location(place);
  const { data } = await Filesystem.readFile({ path: `${dir}/${name}`, directory });
  return typeof data === "string" ? data : blobToBase64(data);
}

/** Something an <img> can show. Native: a WebView URL to the file (no copy in memory). */
export async function displayUrl(place: Place, name: string, mime: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const { directory, dir } = location(place);
    const { uri } = await Filesystem.getUri({ path: `${dir}/${name}`, directory });
    return Capacitor.convertFileSrc(uri);
  }
  return `data:${mime};base64,${await readBase64(place, name)}`;
}

/** Opens a file in the phone's own viewer (PDF reader…); on the web build, in a new tab. */
export async function openExternally(place: Place, name: string, mime: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const { directory, dir } = location(place);
    const { uri } = await Filesystem.getUri({ path: `${dir}/${name}`, directory });
    await FileOpener.open({ filePath: uri, contentType: mime, openWithDefault: true });
    return;
  }
  const bytes = Uint8Array.from(atob(await readBase64(place, name)), (c) => c.charCodeAt(0));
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

/**
 * Shrinks an image for sharing: longest side at most `max` px, JPEG. Never enlarges; returns the
 * original when re-encoding would not make it smaller.
 */
export async function compressImage(base64: string, mime: string, max = 2000): Promise<{ base64: string; mime: string }> {
  const img = new Image();
  img.src = `data:${mime};base64,${base64}`;
  await img.decode();
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF"; // transparent PNG areas would turn black in JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const jpeg = canvas.toDataURL("image/jpeg", 0.82).replace(/^data:[^,]*,/, "");
  return jpeg.length < base64.length ? { base64: jpeg, mime: "image/jpeg" } : { base64, mime };
}
