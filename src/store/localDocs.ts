import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LocalDoc } from "@/core/docs";

/** Index of the documents stored on this phone (the files themselves are in `store/files`). Never synced. */
interface LocalDocsState {
  docs: LocalDoc[];
  upsert: (doc: LocalDoc) => void;
  drop: (id: string) => void;
}

export const useLocalDocs = create<LocalDocsState>()(
  persist(
    (set) => ({
      docs: [],
      upsert: (doc) => set((s) => ({ docs: [...s.docs.filter((d) => d.id !== doc.id), doc] })),
      drop: (id) => set((s) => ({ docs: s.docs.filter((d) => d.id !== id) })),
    }),
    { name: "japan2027-local-docs" }
  )
);
