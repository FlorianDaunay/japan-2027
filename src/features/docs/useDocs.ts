import { useMemo } from "react";
import {
  MAX_SHARED_PDF,
  base64Size,
  extensionFor,
  formatSize,
  isDefaultDocCategory,
  kindOf,
  mergeDocs,
  normalizeSharedDoc,
  sharedFilePath,
  titleFromFileName,
  type DocEntry,
  type LocalDoc,
  type SharedDoc,
} from "@/core/docs";
import { newId } from "@/core/paths";
import { useT } from "@/i18n";
import { groupFiles, syncEnabled, useData } from "@/store/data";
import { blobToBase64, compressImage, deleteFile, displayUrl, hasFile, openExternally, readBase64, writeFile, type Place } from "@/store/files";
import { useLocalDocs } from "@/store/localDocs";
import { useMe } from "@/store/me";

export class DocError extends Error {}

/** File name a document has in its storage place. */
const fileOf = (entry: DocEntry): { place: Place; name: string } =>
  entry.source === "local" ? { place: "mine", name: entry.doc.file } : { place: "group", name: `${entry.doc.id}.${extensionFor(entry.doc.mime)}` };

export function useDocCategoryLabel() {
  const t = useT();
  return (category: string) => (isDefaultDocCategory(category) ? t(`doccat.${category}`) : category);
}

export function useDocs() {
  const t = useT();
  const local = useLocalDocs((s) => s.docs);
  const { upsert, drop } = useLocalDocs();
  const rawShared = useData((s) => s.data.docs);
  const { save, remove } = useData();
  const profileId = useMe((s) => s.profileId)!;
  const shared = useMemo(() => Object.values(rawShared).map(normalizeSharedDoc), [rawShared]);
  const entries = useMemo(() => mergeDocs(local, shared), [local, shared]);

  /** Copies picked files into the app's private storage. Unsupported files are skipped. */
  async function importFiles(files: File[]): Promise<{ added: LocalDoc[]; skipped: number }> {
    const added: LocalDoc[] = [];
    for (const file of files) {
      if (!kindOf(file.type)) continue;
      const id = newId();
      const name = `${id}.${extensionFor(file.type)}`;
      await writeFile("mine", name, await blobToBase64(file));
      const doc: LocalDoc = { id, title: titleFromFileName(file.name), category: "other", mime: file.type, size: file.size, createdAt: Date.now(), file: name };
      upsert(doc);
      added.push(doc);
    }
    return { added, skipped: files.length - added.length };
  }

  /** Group copy of a local document: compressed image or PDF within the size limit. */
  async function publish(doc: LocalDoc): Promise<SharedDoc> {
    if (!syncEnabled) throw new DocError(t("docs.syncOff"));
    let base64 = await readBase64("mine", doc.file);
    let mime = doc.mime;
    if (kindOf(mime) === "image") ({ base64, mime } = await compressImage(base64, mime));
    else if (base64Size(base64) > MAX_SHARED_PDF) throw new DocError(t("docs.tooBig", { max: formatSize(MAX_SHARED_PDF) }));
    const path = sharedFilePath(doc.id, mime);
    try {
      await groupFiles.upload(path, base64, profileId);
    } catch {
      throw new DocError(t("docs.shareError"));
    }
    const now = Date.now();
    return { id: doc.id, title: doc.title, category: doc.category, ...(doc.note ? { note: doc.note } : {}), mime, size: base64Size(base64), path, ownerId: profileId, createdAt: doc.createdAt || now, updatedAt: now, updatedBy: profileId };
  }

  /** Saves edits; `share` toggles the group copy. */
  async function update(doc: LocalDoc, share: boolean): Promise<void> {
    const existing = rawShared[doc.id];
    if (share && !existing) {
      save("docs", await publish(doc), profileId);
    } else if (share && existing) {
      const { note: _old, ...rest } = normalizeSharedDoc(existing);
      save("docs", { ...rest, title: doc.title, category: doc.category, ...(doc.note ? { note: doc.note } : {}) }, profileId);
    } else if (!share && existing) {
      const path = normalizeSharedDoc(existing).path;
      remove("docs", doc.id, profileId);
      if (path) groupFiles.remove(path, profileId).catch(() => undefined);
    }
    upsert({ ...doc, shared: share });
  }

  async function deleteDoc(doc: LocalDoc): Promise<void> {
    if (rawShared[doc.id]) await update(doc, false);
    await deleteFile("mine", doc.file);
    drop(doc.id);
  }

  /** Makes the file available locally (downloads group files once) and returns where it is. */
  async function ensureFile(entry: DocEntry): Promise<{ place: Place; name: string }> {
    const file = fileOf(entry);
    if (entry.source === "group" && !(await hasFile("group", file.name))) {
      try {
        await writeFile("group", file.name, await groupFiles.download(entry.doc.path));
      } catch {
        throw new DocError(t("docs.downloadError"));
      }
    }
    return file;
  }

  async function imageUrl(entry: DocEntry): Promise<string> {
    const { place, name } = await ensureFile(entry);
    return displayUrl(place, name, entry.doc.mime);
  }

  async function openWith(entry: DocEntry): Promise<void> {
    const { place, name } = await ensureFile(entry);
    await openExternally(place, name, entry.doc.mime);
  }

  return { entries, importFiles, update, deleteDoc, imageUrl, openWith };
}
