import { useEffect, useRef, useState } from "react";
import { ACCEPTED, allDocCategories, docCategoryEmoji, formatSize, groupDocs, kindOf, matchesQuery, type LocalDoc } from "@/core/docs";
import { useT } from "@/i18n";
import { DocIcon, PencilIcon, PlusIcon, SearchIcon } from "@/ui/icons";
import { DocEditor } from "./DocEditor";
import { DocViewer } from "./DocViewer";
import { useDocCategoryLabel, useDocs } from "./useDocs";

export function DocsScreen() {
  const t = useT();
  const label = useDocCategoryLabel();
  const { docs, importFiles, update, deleteDoc, imageUrl, openWith } = useDocs();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<LocalDoc | null>(null);
  const [viewing, setViewing] = useState<LocalDoc | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const groups = groupDocs(docs.filter((d) => matchesQuery(d, query)));

  const pick = async (files: File[]) => {
    const { added, skipped } = await importFiles(files);
    setMessage(skipped ? t("docs.unsupported") : null);
    if (added.length === 1) setEditing(added[0]);
  };

  const open = async (doc: LocalDoc) => {
    setMessage(null);
    if (kindOf(doc.mime) === "image") return setViewing(doc);
    setBusyId(doc.id);
    try {
      await openWith(doc);
    } catch {
      setMessage(t("docs.openError"));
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

      {docs.length > 0 && (
        <div className="input mb-5 flex items-center gap-2 py-0">
          <SearchIcon width={18} height={18} className="shrink-0 text-text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("docs.search")} className="min-w-0 flex-1 bg-transparent py-2.5 outline-none" />
        </div>
      )}

      {message && <p className="mb-4 rounded-tile bg-warning/10 px-3 py-2 text-sm font-semibold text-warning">{message}</p>}

      {!docs.length && (
        <button onClick={() => input.current?.click()} className="card flex w-full flex-col items-center gap-3 p-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-tile bg-accent/10 text-accent">
            <DocIcon width={28} height={28} />
          </span>
          <span className="text-text-secondary">{t("docs.empty")}</span>
          <span className="btn-primary text-sm">{t("docs.add")}</span>
        </button>
      )}
      {docs.length > 0 && !groups.length && <p className="py-6 text-center text-text-muted">{t("docs.noResult")}</p>}

      <div className="space-y-6">
        {groups.map(({ category, docs: section }) => (
          <section key={category}>
            <h2 className="section-title flex items-center gap-1.5">
              <span className="text-sm">{docCategoryEmoji(category)}</span>
              {label(category)}
            </h2>
            <div className="card divide-y divide-border">
              {section.map((doc) => (
                <div key={doc.id} className="flex items-center gap-3 p-2.5 pl-3">
                  <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => open(doc)} disabled={busyId === doc.id}>
                    <Thumb doc={doc} loadUrl={imageUrl} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{doc.title}</span>
                      <span className="block truncate text-xs text-text-muted">
                        {busyId === doc.id ? t("docs.opening") : doc.note || `${kindOf(doc.mime) === "pdf" ? "PDF" : "Image"} · ${formatSize(doc.size)}`}
                      </span>
                    </span>
                  </button>
                  <button className="p-2 text-text-secondary" onClick={() => setEditing(doc)} aria-label={t("docs.edit")}>
                    <PencilIcon width={18} height={18} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {editing && (
        <DocEditor
          doc={editing}
          categories={allDocCategories(docs)}
          onClose={() => setEditing(null)}
          onSave={update}
          onDelete={() => {
            deleteDoc(editing);
            setEditing(null);
          }}
        />
      )}
      {viewing && <DocViewer doc={viewing} loadUrl={imageUrl} onOpenWith={() => openWith(viewing).catch(() => undefined)} onClose={() => setViewing(null)} />}
    </div>
  );
}

/** Small preview: the image itself, an icon for PDFs. */
function Thumb({ doc, loadUrl }: { doc: LocalDoc; loadUrl: (d: LocalDoc) => Promise<string> }) {
  const [url, setUrl] = useState<string | null>(null);
  const isImage = kindOf(doc.mime) === "image";
  useEffect(() => {
    if (!isImage) return;
    let live = true;
    loadUrl(doc).then((u) => live && setUrl(u), () => undefined);
    return () => {
      live = false;
    };
  }, [doc.id, isImage]);

  if (url) return <img src={url} alt="" className="h-12 w-12 shrink-0 rounded-tile object-cover" />;
  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-tile bg-surface-hover text-xl">
      {kindOf(doc.mime) === "pdf" ? "📕" : "🖼️"}
    </span>
  );
}
