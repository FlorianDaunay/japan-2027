import { useState } from "react";
import { MAX_SHARED_PDF, docCategoryEmoji, formatSize, kindOf, type LocalDoc } from "@/core/docs";
import { useT } from "@/i18n";
import { Sheet } from "@/ui/Sheet";
import { TrashIcon } from "@/ui/icons";
import { DocError, useDocCategoryLabel } from "./useDocs";

interface Props {
  doc: LocalDoc;
  categories: string[];
  onSave: (doc: LocalDoc, share: boolean) => Promise<void>;
  onDelete: () => void;
  onClose: () => void;
}

/** Title, category, note and the "share with the group" switch of one of my documents. */
export function DocEditor({ doc, categories, onSave, onDelete, onClose }: Props) {
  const t = useT();
  const label = useDocCategoryLabel();
  const [draft, setDraft] = useState(doc);
  const [share, setShare] = useState(!!doc.shared);
  const [newCategory, setNewCategory] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<LocalDoc>) => setDraft((d) => ({ ...d, ...patch }));

  const submit = async () => {
    const { note, ...rest } = draft;
    const next: LocalDoc = { ...rest, title: draft.title.trim() || doc.title, category: newCategory?.trim() || draft.category, ...(note?.trim() ? { note: note.trim() } : {}) };
    setBusy(true);
    setError(null);
    try {
      await onSave(next, share);
      onClose();
    } catch (e) {
      setError(e instanceof DocError ? e.message : t("docs.shareError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title={t("docs.edit")} onClose={onClose}>
      <div className="space-y-5">
        <div>
          <label className="label" htmlFor="doc-title">
            {t("docs.docTitle")}
          </label>
          <input id="doc-title" className="input" value={draft.title} onChange={(e) => set({ title: e.target.value })} />
        </div>

        <div>
          <span className="label">{t("docs.category")}</span>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                aria-pressed={newCategory === null && draft.category === c}
                onClick={() => {
                  set({ category: c });
                  setNewCategory(null);
                }}
                className={`rounded-pill border px-3 py-1.5 text-sm font-semibold transition ${
                  newCategory === null && draft.category === c ? "border-accent bg-accent/15 text-accent" : "border-border text-text-secondary"
                }`}
              >
                {docCategoryEmoji(c)} {label(c)}
              </button>
            ))}
            {newCategory === null ? (
              <button onClick={() => setNewCategory("")} className="rounded-pill border border-dashed border-border px-3 py-1.5 text-sm font-semibold text-text-secondary">
                + {t("docs.newCategory")}
              </button>
            ) : (
              <input className="input py-2" value={newCategory} autoFocus placeholder={t("docs.categoryName")} onChange={(e) => setNewCategory(e.target.value)} />
            )}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="doc-note">
            {t("docs.note")}
          </label>
          <input id="doc-note" className="input" value={draft.note ?? ""} placeholder={t("docs.notePlaceholder")} onChange={(e) => set({ note: e.target.value })} />
        </div>

        <label className="flex items-start gap-3 rounded-tile border border-border p-3">
          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--color-accent))]" checked={share} onChange={(e) => setShare(e.target.checked)} />
          <span>
            <span className="block font-semibold">{t("docs.share")}</span>
            <span className="block text-xs text-text-muted">
              {share && !doc.shared
                ? kindOf(doc.mime) === "image"
                  ? t("docs.shareHintImage")
                  : t("docs.shareHintPdf", { max: formatSize(MAX_SHARED_PDF) })
                : doc.shared && !share
                  ? t("docs.unshareHint")
                  : doc.shared
                    ? t("docs.shared")
                    : t("docs.private")}
            </span>
          </span>
        </label>

        {error && <p className="rounded-tile bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">{error}</p>}

        <div className="flex gap-3">
          <button className="btn-ghost flex-1" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </button>
          <button className="btn-primary flex-1" onClick={submit} disabled={busy}>
            {busy ? t("docs.sharing") : t("point.save")}
          </button>
        </div>

        <button
          className="flex w-full items-center justify-center gap-1.5 py-2 text-sm font-semibold text-danger"
          onClick={() => window.confirm(t(doc.shared ? "docs.confirmDeleteShared" : "docs.confirmDelete", { name: doc.title })) && onDelete()}
          disabled={busy}
        >
          <TrashIcon width={16} height={16} />
          {t("docs.delete")}
        </button>
      </div>
    </Sheet>
  );
}
