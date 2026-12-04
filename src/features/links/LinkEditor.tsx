import { useState } from "react";
import { categoryEmoji, domainOf, normalizeUrl, type Link } from "@/core/links";
import { useT } from "@/i18n";
import { Sheet } from "@/ui/Sheet";
import { TrashIcon } from "@/ui/icons";
import { useCategoryLabel } from "./useLinks";

interface Props {
  link: Link;
  isNew: boolean;
  categories: string[];
  onSave: (link: Link) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function LinkEditor({ link, isNew, categories, onSave, onDelete, onClose }: Props) {
  const t = useT();
  const label = useCategoryLabel();
  const [draft, setDraft] = useState(link);
  const [newCategory, setNewCategory] = useState<string | null>(null);
  const [urlError, setUrlError] = useState(false);
  const set = (patch: Partial<Link>) => setDraft((d) => ({ ...d, ...patch }));

  const submit = () => {
    const url = normalizeUrl(draft.url);
    if (!url) return setUrlError(true);
    const category = newCategory?.trim() || draft.category;
    const { emoji, note, ...rest } = draft;
    onSave({
      ...rest,
      url,
      category,
      title: draft.title.trim() || domainOf(url),
      ...(emoji?.trim() ? { emoji: emoji.trim() } : {}),
      ...(note?.trim() ? { note: note.trim() } : {}),
    });
  };

  return (
    <Sheet title={isNew ? t("links.newLink") : t("links.editLink")} onClose={onClose}>
      <div className="space-y-5">
        <div>
          <label className="label" htmlFor="link-url">
            {t("links.url")}
          </label>
          <input
            id="link-url"
            className={`input ${urlError ? "border-danger" : ""}`}
            value={draft.url}
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            placeholder="https://"
            autoFocus={isNew}
            onChange={(e) => {
              set({ url: e.target.value });
              setUrlError(false);
            }}
          />
          {urlError && <p className="mt-1 text-sm text-danger">{t("links.badUrl")}</p>}
        </div>

        <div>
          <label className="label" htmlFor="link-title">
            {t("links.linkTitle")}
          </label>
          <input id="link-title" className="input" value={draft.title} placeholder={t("links.titlePlaceholder")} onChange={(e) => set({ title: e.target.value })} />
        </div>

        <div>
          <span className="label">{t("links.category")}</span>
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
                {categoryEmoji(c)} {label(c)}
              </button>
            ))}
            {newCategory === null ? (
              <button onClick={() => setNewCategory("")} className="rounded-pill border border-dashed border-border px-3 py-1.5 text-sm font-semibold text-text-secondary">
                + {t("links.newCategory")}
              </button>
            ) : (
              <input className="input py-2" value={newCategory} autoFocus placeholder={t("links.categoryName")} onChange={(e) => setNewCategory(e.target.value)} />
            )}
          </div>
        </div>

        <div className="grid grid-cols-[6rem_1fr] gap-3">
          <div>
            <label className="label" htmlFor="link-emoji">
              Emoji
            </label>
            <input
              id="link-emoji"
              className="input text-center text-xl"
              value={draft.emoji ?? ""}
              placeholder={categoryEmoji(newCategory?.trim() || draft.category)}
              maxLength={8}
              onChange={(e) => set({ emoji: e.target.value })}
              aria-label={t("links.emoji")}
            />
          </div>
          <div>
            <label className="label" htmlFor="link-note">
              {t("links.note")}
            </label>
            <input id="link-note" className="input" value={draft.note ?? ""} placeholder={t("links.notePlaceholder")} onChange={(e) => set({ note: e.target.value })} />
          </div>
        </div>

        <div className="flex gap-3">
          <button className="btn-ghost flex-1" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button className="btn-primary flex-1" disabled={!draft.url.trim()} onClick={submit}>
            {t("point.save")}
          </button>
        </div>

        {!isNew && (
          <button
            className="flex w-full items-center justify-center gap-1.5 py-2 text-sm font-semibold text-danger"
            onClick={() => window.confirm(t("links.confirmDelete", { name: link.title })) && onDelete()}
          >
            <TrashIcon width={16} height={16} />
            {t("links.delete")}
          </button>
        )}
      </div>
    </Sheet>
  );
}
