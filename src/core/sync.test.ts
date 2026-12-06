import { describe, expect, it } from "vitest";
import { GitHubClient, fromBase64, gitBlobSha, toBase64 } from "./github";
import { diffTree, parsePath, pathFor } from "./paths";
import { Queue, emptySnapshot, pull } from "./sync";

/** A tiny in-memory GitHub: files by path, blobs by sha. */
function fakeGitHub(files: Record<string, string>) {
  let n = 0;
  const repo = new Map<string, { sha: string; text: string }>();
  const set = (path: string, text: string) => repo.set(path, { sha: `sha${++n}`, text });
  for (const [p, t] of Object.entries(files)) set(p, t);
  const calls: string[] = [];

  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    const path = url.replace("https://api.github.com/repos/o/r", "");
    const method = init.method ?? "GET";
    calls.push(`${method} ${path}`);
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
    if (path.startsWith("/git/trees/"))
      return json(200, { tree: [...repo].map(([p, f]) => ({ path: p, sha: f.sha, type: "blob" })) });
    if (path.startsWith("/git/blobs/")) {
      const sha = path.split("/").pop();
      const file = [...repo.values()].find((f) => f.sha === sha);
      return file ? json(200, { content: toBase64(file.text) }) : json(404, {});
    }
    if (path.startsWith("/contents/")) {
      const filePath = path.slice("/contents/".length).split("?")[0];
      const current = repo.get(filePath);
      if (method === "GET") return current ? json(200, { sha: current.sha }) : json(404, {});
      const body = JSON.parse(String(init.body));
      if (current && body.sha !== current.sha) return json(409, {});
      if (method === "PUT") {
        set(filePath, fromBase64(body.content));
        return json(200, { content: { sha: repo.get(filePath)!.sha } });
      }
      repo.delete(filePath);
      return json(200, {});
    }
    return json(404, {});
  }) as typeof fetch;

  return { repo, calls, set, client: new GitHubClient({ owner: "o", repo: "r", branch: "main", token: "t" }, fetchImpl) };
}

describe("paths", () => {
  it("round-trips entity paths and ignores other files", () => {
    expect(parsePath(pathFor("points", "a_B-1"))).toEqual({ collection: "points", id: "a_B-1" });
    expect(parsePath("README.md")).toBeNull();
    expect(parsePath("data/unknown/x.json")).toBeNull();
    expect(parsePath("data/points/../x.json")).toBeNull();
  });

  it("diffs a tree against known shas", () => {
    const known = { "data/points/a.json": "1", "data/points/b.json": "2" };
    const tree = [
      { path: "data/points/a.json", sha: "1" },
      { path: "data/points/c.json", sha: "3" },
      { path: "src/main.tsx", sha: "9" },
    ];
    expect(diffTree(known, tree)).toEqual({ toFetch: [{ path: "data/points/c.json", sha: "3" }], removed: ["data/points/b.json"] });
  });
});

describe("base64", () => {
  it("keeps UTF-8 (Japanese, accents, emoji)", () => {
    const text = "東京タワー — café 🍣";
    expect(fromBase64(toBase64(text))).toBe(text);
  });
});

describe("pull", () => {
  it("downloads only what changed and drops deleted files", async () => {
    const gh = fakeGitHub({
      "data/profiles/p1.json": JSON.stringify({ name: "Flo" }),
      "data/points/x.json": JSON.stringify({ name: "Fushimi Inari" }),
    });
    const first = await pull(gh.client, emptySnapshot());
    expect(first.data.profiles.p1).toMatchObject({ id: "p1", name: "Flo" });
    expect(gh.calls.filter((c) => c.includes("/blobs/"))).toHaveLength(2);

    gh.calls.length = 0;
    gh.repo.delete("data/points/x.json");
    gh.set("data/profiles/p2.json", JSON.stringify({ name: "Sam" }));
    const second = await pull(gh.client, first);
    expect(gh.calls.filter((c) => c.includes("/blobs/"))).toHaveLength(1);
    expect(second.data.points.x).toBeUndefined();
    expect(Object.keys(second.data.profiles).sort()).toEqual(["p1", "p2"]);
    expect(first.data.points.x).toBeDefined(); // input not mutated
  });

  it("skips a corrupted file instead of failing", async () => {
    const gh = fakeGitHub({ "data/points/bad.json": "{oops", "data/points/ok.json": "{}" });
    const snap = await pull(gh.client, emptySnapshot());
    expect(Object.keys(snap.data.points)).toEqual(["ok"]);
  });
});

describe("put / remove", () => {
  it("retries once with the latest sha when someone wrote in between", async () => {
    const gh = fakeGitHub({ "data/points/a.json": "{}" });
    const sha = await gh.client.put("data/points/a.json", '{"v":2}', "msg", "stale");
    expect(gh.repo.get("data/points/a.json")).toEqual({ sha, text: '{"v":2}' });
  });

  it("creates then deletes a file", async () => {
    const gh = fakeGitHub({});
    await gh.client.put("data/links/l.json", "{}", "add");
    expect(gh.repo.has("data/links/l.json")).toBe(true);
    await gh.client.remove("data/links/l.json", "del");
    expect(gh.repo.has("data/links/l.json")).toBe(false);
  });
});

describe("commitFiles", () => {
  it("computes git's blob sha", async () => {
    expect(await gitBlobSha("hello\n")).toBe("ce013625030ba8dba906f756967f9e9ca394464a");
  });

  it("writes every file in one commit and retries once when the branch moved", async () => {
    const calls: string[] = [];
    let patches = 0;
    const fetchImpl = (async (url: string, init: RequestInit = {}) => {
      const path = url.replace("https://api.github.com/repos/o/r", "");
      calls.push(`${init.method ?? "GET"} ${path}`);
      const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
      if (path === "/git/ref/heads/main") return json(200, { object: { sha: "head" } });
      if (path === "/git/commits/head") return json(200, { tree: { sha: "tree0" } });
      if (path === "/git/trees") {
        expect(JSON.parse(String(init.body)).tree).toHaveLength(2);
        return json(201, { sha: "tree1" });
      }
      if (path === "/git/commits") return json(201, { sha: "c1" });
      if (path === "/git/refs/heads/main") return ++patches === 1 ? json(422, {}) : json(200, {});
      return json(404, {});
    }) as typeof fetch;
    const client = new GitHubClient({ owner: "o", repo: "r", branch: "main", token: "t" }, fetchImpl);

    const shas = await client.commitFiles(
      [
        { path: "data/points/a.json", text: "hello\n" },
        { path: "data/points/b.json", text: "{}\n" },
      ],
      "import"
    );
    expect(shas["data/points/a.json"]).toBe("ce013625030ba8dba906f756967f9e9ca394464a");
    expect(calls.filter((c) => c === "PATCH /git/refs/heads/main")).toHaveLength(2);
  });
});

describe("Queue", () => {
  it("runs jobs in order and survives a failing job", async () => {
    const q = new Queue();
    const log: number[] = [];
    const wait = (ms: number, v: number) => () => new Promise<number>((r) => setTimeout(() => (log.push(v), r(v)), ms));
    const a = q.run(wait(20, 1));
    const b = q.run(() => Promise.reject(new Error("x")));
    const c = q.run(wait(1, 3));
    await expect(b).rejects.toThrow();
    expect(await Promise.all([a, c])).toEqual([1, 3]);
    expect(log).toEqual([1, 3]);
  });
});
