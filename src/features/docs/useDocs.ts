import { extensionFor, isDefaultDocCategory, kindOf, titleFromFileName, type LocalDoc } from "@/core/docs";
import { newId } from "@/core/paths";
import { useT } from "@/i18n";
import { blobToBase64, deleteFile, displayUrl, openExternally, writeFile } from "@/store/files";
import { useLocalDocs } from "@/store/localDocs";

export function useDocCategoryLabel() {
  const t = useT();
  return (category: string) => (isDefaultDocCategory(category) ? t(`doccat.${category}`) : category);
}

/** Documents stay on this phone: nothing here touches the repo. */
export function useDocs() {
  const docs = useLocalDocs((s) => s.docs);
  const { upsert, drop } = useLocalDocs();

  /** Copies picked files into the app's private storage. Unsupported files are skipped. */
  async function importFiles(files: File[]): Promise<{ added: LocalDoc[]; skipped: number }> {
    const added: LocalDoc[] = [];
    for (const file of files) {
      if (!kindOf(file.type)) continue;
      const id = newId();
      const name = `${id}.${extensionFor(file.type)}`;
      await writeFile(name, await blobToBase64(file));
      const doc: LocalDoc = { id, title: titleFromFileName(file.name), category: "other", mime: file.type, size: file.size, createdAt: Date.now(), file: name };
      upsert(doc);
      added.push(doc);
    }
    return { added, skipped: files.length - added.length };
  }

  async function deleteDoc(doc: LocalDoc): Promise<void> {
    await deleteFile(doc.file);
    drop(doc.id);
  }

  const imageUrl = (doc: LocalDoc) => displayUrl(doc.file, doc.mime);
  const openWith = (doc: LocalDoc) => openExternally(doc.file, doc.mime);

  return { docs, importFiles, update: upsert, deleteDoc, imageUrl, openWith };
}
