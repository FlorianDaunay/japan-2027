import type { GitHubClient } from "./github";
import { diffTree, parsePath } from "./paths";
import { emptyStore, type Store } from "./types";

/** What a phone remembers of the shared data: the records, and the blob sha each came from. */
export interface Snapshot {
  data: Store;
  shas: Record<string, string>;
}

export const emptySnapshot = (): Snapshot => ({ data: emptyStore(), shas: {} });

/** Brings a snapshot up to date with the repo, downloading only the files that changed. */
export async function pull(client: GitHubClient, snapshot: Snapshot): Promise<Snapshot> {
  const tree = await client.tree();
  const { toFetch, removed } = diffTree(snapshot.shas, tree);
  if (!toFetch.length && !removed.length) return snapshot;

  const data = structuredClone(snapshot.data);
  const shas = { ...snapshot.shas };

  for (const path of removed) {
    const ref = parsePath(path)!;
    delete data[ref.collection][ref.id];
    delete shas[path];
  }

  const fetched = await Promise.all(
    toFetch.map(async ({ path, sha }) => {
      try {
        return { path, sha, value: JSON.parse(await client.blob(sha)) };
      } catch {
        return null; // a broken file must not block everyone else's data
      }
    })
  );
  for (const item of fetched) {
    if (!item) continue;
    const ref = parsePath(item.path)!;
    (data[ref.collection] as Record<string, unknown>)[ref.id] = { ...item.value, id: ref.id };
    shas[item.path] = item.sha;
  }
  return { data, shas };
}

/** Runs async jobs one after another (GitHub rejects concurrent commits to one branch). */
export class Queue {
  private tail: Promise<unknown> = Promise.resolve();
  run<T>(job: () => Promise<T>): Promise<T> {
    const next = this.tail.then(job, job);
    this.tail = next.catch(() => undefined);
    return next;
  }
}
