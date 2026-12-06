import type { TreeEntry } from "./paths";

export interface GitHubConfig {
  owner: string;
  repo: string;
  branch: string;
  token: string;
}

export class GitHubError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

/** UTF-8 safe base64 (the Contents API speaks base64). */
export function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function fromBase64(b64: string): string {
  const binary = atob(b64.replace(/\s/g, ""));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

/** Git's id for a file's content, so a bulk commit needs no download to know its shas. */
export async function gitBlobSha(text: string): Promise<string> {
  const body = new TextEncoder().encode(text);
  const header = new TextEncoder().encode(`blob ${body.length}\0`);
  const bytes = new Uint8Array(header.length + body.length);
  bytes.set(header);
  bytes.set(body, header.length);
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

type Fetch = typeof fetch;

/** The handful of GitHub REST calls the app needs. `fetch` is injected for tests. */
export class GitHubClient {
  constructor(
    private config: GitHubConfig,
    private fetchImpl: Fetch = (...args) => fetch(...args)
  ) {}

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const { owner, repo, token } = this.config;
    const response = await this.fetchImpl(`https://api.github.com/repos/${owner}/${repo}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
    if (!response.ok) throw new GitHubError(response.status, `${init.method ?? "GET"} ${path} → ${response.status}`);
    return (await response.json()) as T;
  }

  /** Every file of the branch, in one call. */
  async tree(): Promise<TreeEntry[]> {
    const data = await this.request<{ tree: { path: string; sha: string; type: string }[] }>(
      `/git/trees/${encodeURIComponent(this.config.branch)}?recursive=1`
    );
    return data.tree.filter((e) => e.type === "blob").map(({ path, sha }) => ({ path, sha }));
  }

  async blob(sha: string): Promise<string> {
    return fromBase64(await this.blobBase64(sha));
  }

  /** Raw file content as base64 (for images, PDFs). */
  async blobBase64(sha: string): Promise<string> {
    const data = await this.request<{ content: string }>(`/git/blobs/${sha}`);
    return data.content.replace(/\s/g, "");
  }

  /** Current sha of a file, or undefined if it does not exist. */
  async sha(path: string): Promise<string | undefined> {
    try {
      const data = await this.request<{ sha: string }>(`/contents/${path}?ref=${encodeURIComponent(this.config.branch)}`);
      return data.sha;
    } catch (error) {
      if (error instanceof GitHubError && error.status === 404) return undefined;
      throw error;
    }
  }

  /**
   * Creates or replaces a file and returns its new blob sha. A stale `sha` (someone wrote in
   * between) is retried once against the latest version: last write wins, per file.
   */
  async put(path: string, text: string, message: string, sha?: string): Promise<string> {
    return this.putBase64(path, toBase64(text), message, sha);
  }

  /** Same as `put`, for content that is already base64 (binary files). */
  async putBase64(path: string, content: string, message: string, sha?: string): Promise<string> {
    const send = (s?: string) =>
      this.request<{ content: { sha: string } }>(`/contents/${path}`, {
        method: "PUT",
        body: JSON.stringify({ message, content, branch: this.config.branch, ...(s ? { sha: s } : {}) }),
      });
    try {
      return (await send(sha)).content.sha;
    } catch (error) {
      if (!(error instanceof GitHubError) || (error.status !== 409 && error.status !== 422)) throw error;
      return (await send(await this.sha(path))).content.sha;
    }
  }

  /**
   * Writes many files in ONE commit (imports): a single commit instead of one per file, which
   * would be slow and hit GitHub's limits on content creation. Returns each file's blob sha.
   * Retried once if someone pushed in between.
   */
  async commitFiles(files: { path: string; text: string }[], message: string): Promise<Record<string, string>> {
    const { branch } = this.config;
    const attempt = async () => {
      const head = await this.request<{ object: { sha: string } }>(`/git/ref/heads/${encodeURIComponent(branch)}`);
      const commit = await this.request<{ tree: { sha: string } }>(`/git/commits/${head.object.sha}`);
      const tree = await this.request<{ sha: string }>(`/git/trees`, {
        method: "POST",
        body: JSON.stringify({ base_tree: commit.tree.sha, tree: files.map((f) => ({ path: f.path, mode: "100644", type: "blob", content: f.text })) }),
      });
      const next = await this.request<{ sha: string }>(`/git/commits`, { method: "POST", body: JSON.stringify({ message, tree: tree.sha, parents: [head.object.sha] }) });
      await this.request(`/git/refs/heads/${encodeURIComponent(branch)}`, { method: "PATCH", body: JSON.stringify({ sha: next.sha }) });
    };
    try {
      await attempt();
    } catch (error) {
      if (!(error instanceof GitHubError) || error.status !== 422) throw error;
      await attempt();
    }
    const shas = await Promise.all(files.map((f) => gitBlobSha(f.text)));
    return Object.fromEntries(files.map((f, i) => [f.path, shas[i]]));
  }

  async remove(path: string, message: string, sha?: string): Promise<void> {
    const current = sha ?? (await this.sha(path));
    if (!current) return;
    const send = (s: string) =>
      this.request(`/contents/${path}`, { method: "DELETE", body: JSON.stringify({ message, sha: s, branch: this.config.branch }) });
    try {
      await send(current);
    } catch (error) {
      if (!(error instanceof GitHubError) || (error.status !== 409 && error.status !== 422)) throw error;
      const latest = await this.sha(path);
      if (latest) await send(latest);
    }
  }
}
