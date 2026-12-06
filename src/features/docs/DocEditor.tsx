import { useState } from "react";
import { docCategoryEmoji, type LocalDoc } from "@/core/docs";
import { useT } from "@/i18n";
import { Sheet } from "@/ui/Sheet";
import { TrashIcon } from "@/ui/icons";
import { useDocCategoryLabel } from "./useDocs";

interface Props {
  doc: LocalDoc;
  categories: string[];
  onSave: (doc: LocalDoc) => void;
  onDelete: () => void;
  onClose: () => void;
}

/** Title, category and note of one of my documents. */
export function DocEditor({ doc, categories, onSave, onDelete, onClose }: Props) {
  const t = useT();
  const label = useDocCategoryLabel();
  const [draft, setDraft] = useState(doc);
  const [newCategory, setNewCategory] = useState<string | null>(null);
  const set = (patch: Partial<LocalDoc>) => setDraft((d) => ({ ...d, ...patch }));

  const submit = () => {
    const { note, ...rest } = draft;
    onSave({ ...rest, title: draft.title.trim() || doc.title, category: newCategory?.trim() || draft.category, ...(note?.trim() ? { note: note.trim() } : {}) });
    onClose();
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

        <div className="flex gap-3">
          <button className="btn-ghost flex-1" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button className="btn-primary flex-1" onClick={submit}>
            {t("point.save")}
          </button>
        </div>

        <button
          className="flex w-full items-center justify-center gap-1.5 py-2 text-sm font-semibold text-danger"
          onClick={() => window.confirm(t("docs.confirmDelete", { name: doc.title })) && onDelete()}
        >
          <TrashIcon width={16} height={16} />
          {t("docs.delete")}
        </button>
      </div>
    </Sheet>
  );
}
