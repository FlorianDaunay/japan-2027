import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/avatars/Avatar";
import { ACCEPTED, allDocCategories, docCategoryEmoji, formatSize, groupDocs, kindOf, matchesQuery, type DocEntry, type LocalDoc } from "@/core/docs";
import { useT } from "@/i18n";
import { useData } from "@/store/data";
import { useMe } from "@/store/me";
import { DocIcon, PencilIcon, PlusIcon, SearchIcon } from "@/ui/icons";
import { DocEditor } from "./DocEditor";
import { DocViewer } from "./DocViewer";
import { DocError, useDocCategoryLabel, useDocs } from "./useDocs";

export function DocsScreen() {
  const t = useT();
  const label = useDocCategoryLabel();
  const { entries, importFiles, update, deleteDoc, imageUrl, openWith } = useDocs();
  const profiles = useData((s) => s.data.profiles);
  const photos = useMe((s) => s.photos);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<LocalDoc | null>(null);
  const [viewing, setViewing] = useState<DocEntry | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const groups = groupDocs(entries.filter((e) => matchesQuery(e, query)));

  const pick = async (files: File[]) => {
    const { added, skipped } = await importFiles(files);
    setMessage(skipped ? t("docs.unsupported") : null);
    if (added.length === 1) setEditing(added[0]);
  };

  const open = async (entry: DocEntry) => {
    setMessage(null);
    if (kindOf(entry.doc.mime) === "image") return setViewing(entry);
    setBusyId(entry.doc.id);
    try {
      await openWith(entry);
    } catch (e) {
      setMessage(e instanceof DocError ? e.message : t("docs.downloadError"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="pt-safe mx-auto max-w-md px-5 pb-8">
      <div className="mb-1 mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t("docs.title")}</h1>
        <button className="btn-primary px-3 py-2 text-sm" onClick={() => input.current?.click()}>
          <PlusIcon width={18} height={18} />
          {t("docs.add")}
        </button>
        <input
          ref={input}
          type="file"
          accept={ACCEPTED}
          multiple
          hidden
          onChange={(e) => {
            pick([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      <p className="mb-5 text-sm text-text-muted">{t("docs.subtitle")}</p>

      {entries.length > 0 && (
        <div className="input mb-5 flex items-center gap-2 py-0">
          <SearchIcon width={18} height={18} className="shrink-0 text-text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("docs.search")} className="min-w-0 flex-1 bg-transparent py-2.5 outline-none" />
        </div>
      )}

      {message && <p className="mb-4 rounded-tile bg-warning/10 px-3 py-2 text-sm font-semibold text-warning">{message}</p>}

      {!entries.length && (
        <button onClick={() => input.current?.click()} className="card flex w-full flex-col items-center gap-3 p-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-tile bg-accent/10 text-accent">
            <DocIcon width={28} height={28} />
          </span>
          <span className="text-text-secondary">{t("docs.empty")}</span>
          <span className="btn-primary text-sm">{t("docs.add")}</span>
        </button>
      )}
      {entries.length > 0 && !groups.length && <p className="py-6 text-center text-text-muted">{t("docs.noResult")}</p>}

      <div className="space-y-6">
        {groups.map(({ category, entries: section }) => (
          <section key={category}>
            <h2 className="section-title flex items-center gap-1.5">
              <span className="text-sm">{docCategoryEmoji(category)}</span>
              {label(category)}
            </h2>
            <div className="card divide-y divide-border">
              {section.map((entry) => {
                const owner = entry.source === "group" ? profiles[entry.doc.ownerId] : undefined;
                return (
                  <div key={entry.doc.id} className="flex items-center gap-3 p-2.5 pl-3">
                    <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => open(entry)} disabled={busyId === entry.doc.id}>
                      <Thumb entry={entry} loadUrl={imageUrl} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{entry.doc.title}</span>
                        <span className="block truncate text-xs text-text-muted">
                          {busyId === entry.doc.id ? t("docs.downloading") : entry.doc.note || `${kindOf(entry.doc.mime) === "pdf" ? "PDF" : "Image"} · ${formatSize(entry.doc.size)}`}
                        </span>
                        {entry.source === "local" && entry.doc.shared && <span className="mt-0.5 block text-[11px] font-semibold text-success">👥 {t("docs.shared")}</span>}
                        {owner && (
                          <span className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
                            <Avatar avatar={owner.avatar} color={owner.color} photo={photos[owner.id]} size={14} />
                            {t("docs.sharedBy", { name: owner.name })}
                          </span>
                        )}
                      </span>
                    </button>
                    {entry.source === "local" && (
                      <button className="p-2 text-text-secondary" onClick={() => setEditing(entry.doc)} aria-label={t("docs.edit")}>
                        <PencilIcon width={18} height={18} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {editing && (
        <DocEditor
          doc={editing}
          categories={allDocCategories(entries)}
          onClose={() => setEditing(null)}
          onSave={update}
          onDelete={() => {
            deleteDoc(editing);
            setEditing(null);
          }}
        />
      )}
      {viewing && <DocViewer entry={viewing} loadUrl={imageUrl} onOpenWith={() => openWith(viewing).catch(() => undefined)} onClose={() => setViewing(null)} />}
    </div>
  );
}

/** Small preview: the image itself for my images, an icon otherwise (group files load on open). */
function Thumb({ entry, loadUrl }: { entry: DocEntry; loadUrl: (e: DocEntry) => Promise<string> }) {
  const [url, setUrl] = useState<string | null>(null);
  const isLocalImage = entry.source === "local" && kindOf(entry.doc.mime) === "image";
  useEffect(() => {
    if (!isLocalImage) return;
    let live = true;
    loadUrl(entry).then((u) => live && setUrl(u), () => undefined);
    return () => {
      live = false;
    };
  }, [entry.doc.id, isLocalImage]);

  if (url) return <img src={url} alt="" className="h-12 w-12 shrink-0 rounded-tile object-cover" />;
  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-tile bg-surface-hover text-xl">
      {kindOf(entry.doc.mime) === "pdf" ? "📕" : "🖼️"}
    </span>
  );
}
