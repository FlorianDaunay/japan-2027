import { create } from "zustand";
import { persist } from "zustand/middleware";
import { GitHubClient } from "@/core/github";
import { pathFor } from "@/core/paths";
import { Queue, emptySnapshot, pull, type Snapshot } from "@/core/sync";
import type { Collection, EntityMap } from "@/core/types";
import { accessToken } from "./access";

const env = import.meta.env;
const client = accessToken
  ? new GitHubClient({
      owner: env.VITE_GH_OWNER ?? "FlorianDaunay",
      repo: env.VITE_GH_REPO ?? "japan-2027",
      branch: env.VITE_GH_BRANCH ?? "main",
      token: accessToken,
    })
  : null;

export const syncEnabled = client !== null;

const writes = new Queue();
/** Per file: the newest content to push, and the queued write that will push it. */
const latest = new Map<string, { text: string; message: string }>();
const waiting = new Map<string, Promise<void>>();

type Status = "idle" | "syncing" | "error";

interface DataState extends Snapshot {
  status: Status;
  lastSync: number | null;
  sync: () => Promise<void>;
  /** Saves locally right away, then pushes to GitHub in the background. */
  save: <C extends Collection>(collection: C, entity: EntityMap[C], author: string) => Promise<void>;
  remove: (collection: Collection, id: string, author: string) => Promise<void>;
}

export const useData = create<DataState>()(
  persist(
    (set, get) => ({
      ...emptySnapshot(),
      status: "idle",
      lastSync: null,

      sync: async () => {
        if (!client || get().status === "syncing") return;
        set({ status: "syncing" });
        const startedAt = Date.now();
        try {
          const next = await writes.run(() => pull(client, { data: get().data, shas: get().shas }));
          // Records edited on this phone while the pull was in flight win over what it brought back.
          const data = structuredClone(next.data);
          for (const collection of Object.keys(data) as Collection[]) {
            for (const [id, local] of Object.entries(get().data[collection])) {
              if (local.updatedAt >= startedAt) (data[collection] as Record<string, unknown>)[id] = local;
            }
          }
          set({ data, shas: next.shas, status: "idle", lastSync: Date.now() });
        } catch {
          set({ status: "error" });
        }
      },

      save: async (collection, entity, author) => {
        const record = { ...entity, updatedAt: Date.now(), updatedBy: author };
        set((s) => ({ data: { ...s.data, [collection]: { ...s.data[collection], [entity.id]: record } } }));
        if (!client) return;
        const path = pathFor(collection, entity.id);
        // Rapid edits of one file (reordering stops…) become one commit: a write still waiting in
        // the queue just picks up the latest version when its turn comes.
        latest.set(path, { text: JSON.stringify(record, null, 2) + "\n", message: `${collection}: ${author} saves ${entity.id}` });
        const queued = waiting.get(path);
        if (queued) return queued;
        const job = writes
          .run(async () => {
            waiting.delete(path);
            const { text, message } = latest.get(path)!;
            latest.delete(path);
            const sha = await client.put(path, text, message, get().shas[path]);
            set((s) => ({ shas: { ...s.shas, [path]: sha } }));
          })
          .catch(() => set({ status: "error" }));
        waiting.set(path, job);
        return job;
      },

      remove: async (collection, id, author) => {
        set((s) => {
          const items = { ...s.data[collection] };
          delete items[id];
          return { data: { ...s.data, [collection]: items } };
        });
        if (!client) return;
        const path = pathFor(collection, id);
        try {
          await writes.run(() => client.remove(path, `${collection}: ${author} deletes ${id}`, get().shas[path]));
          set((s) => {
            const shas = { ...s.shas };
            delete shas[path];
            return { shas };
          });
        } catch {
          set({ status: "error" });
        }
      },
    }),
    {
      name: "japan2027-data",
      version: 1,
      partialize: ({ data, shas, lastSync }) => ({ data, shas, lastSync }),
      // Collections added in later versions must exist even in an old cache.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<DataState>;
        return { ...current, ...p, data: { ...emptySnapshot().data, ...p.data } };
      },
    }
  )
);

/** Group files (shared documents) live next to the data, at `data/files/…`; they bypass the JSON cache. */
export const groupFiles = {
  upload: (path: string, base64: string, author: string) => {
    if (!client) return Promise.reject(new Error("sync disabled"));
    return writes.run(() => client.putBase64(path, base64, `files: ${author} shares ${path.split("/").pop()}`));
  },
  download: async (path: string) => {
    if (!client) throw new Error("sync disabled");
    const sha = await client.sha(path);
    if (!sha) throw new Error("missing");
    return client.blobBase64(sha);
  },
  remove: (path: string, author: string) => {
    if (!client) return Promise.resolve();
    return writes.run(() => client.remove(path, `files: ${author} unshares ${path.split("/").pop()}`));
  },
};
