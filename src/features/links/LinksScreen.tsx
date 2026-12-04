import { useState } from "react";
import { moveStop } from "@/core/itineraries";
import { allCategories, categoryEmoji, domainOf, groupLinks, type Link } from "@/core/links";
import { newId } from "@/core/paths";
import { useT } from "@/i18n";
import { useData } from "@/store/data";
import { useMe } from "@/store/me";
import { ChevronDownIcon, ChevronUpIcon, LinkIcon, PencilIcon, PlusIcon } from "@/ui/icons";
import { LinkEditor } from "./LinkEditor";
import { useCategoryLabel, useLinks } from "./useLinks";

export function LinksScreen() {
  const t = useT();
  const label = useCategoryLabel();
  const links = useLinks();
  const { save, remove } = useData();
  const profileId = useMe((s) => s.profileId)!;
  const [editMode, setEditMode] = useState(false);
  const [editing, setEditing] = useState<{ link: Link; isNew: boolean } | null>(null);
  const groups = groupLinks(links);

  const startNew = (category = "other") => {
    const now = Date.now();
    setEditing({ isNew: true, link: { id: newId(), title: "", url: "", category, order: now, ownerId: profileId, createdAt: now, updatedAt: now, updatedBy: profileId } });
  };

  /** Moves a link within its section; only the links whose position changed are written. */
  const move = (section: Link[], from: number, to: number) =>
    moveStop(section, from, to).forEach((link, i) => {
      if (link.order !== i) save("links", { ...link, order: i }, profileId);
    });

  return (
    <div className="pt-safe mx-auto max-w-md px-5 pb-8">
      <div className="mb-1 mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t("links.title")}</h1>
        <div className="flex gap-2">
          {links.length > 0 && (
            <button className="btn-ghost px-3 py-2 text-sm" onClick={() => setEditMode(!editMode)}>
              {editMode ? t("links.done") : t("links.edit")}
            </button>
          )}
          <button className="btn-primary px-3 py-2" onClick={() => startNew()} aria-label={t("links.add")}>
            <PlusIcon width={20} height={20} />
          </button>
        </div>
      </div>
      <p className="mb-6 text-sm text-text-muted">{t("links.subtitle")}</p>

      {!links.length && (
        <button onClick={() => startNew()} className="card flex w-full flex-col items-center gap-3 p-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-tile bg-accent/10 text-accent">
            <LinkIcon width={28} height={28} />
          </span>
          <span className="text-text-secondary">{t("links.empty")}</span>
          <span className="btn-primary text-sm">{t("links.add")}</span>
        </button>
      )}

      <div className="space-y-6">
        {groups.map(({ category, links: section }) => (
          <section key={category}>
            <h2 className="section-title flex items-center gap-1.5">
              <span className="text-sm">{categoryEmoji(category)}</span>
              {label(category)}
            </h2>
            <div className="space-y-2.5">
              {section.map((link, i) => {
                const body = (
                  <>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-tile bg-surface-hover text-2xl">{link.emoji || categoryEmoji(link.category)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{link.title}</span>
                      <span className="block truncate text-xs text-text-muted">{link.note || domainOf(link.url)}</span>
                    </span>
                  </>
                );
                return editMode ? (
                  <div key={link.id} className="card flex items-center gap-3 p-2.5 pl-3">
                    {body}
                    <button className="p-2 text-text-secondary" onClick={() => setEditing({ link, isNew: false })} aria-label={t("links.editLink")}>
                      <PencilIcon width={18} height={18} />
                    </button>
                    <span className="flex flex-col">
                      <button className="p-0.5 text-text-muted disabled:opacity-30" disabled={i === 0} onClick={() => move(section, i, i - 1)} aria-label={t("stop.up")}>
                        <ChevronUpIcon width={18} height={18} />
                      </button>
                      <button className="p-0.5 text-text-muted disabled:opacity-30" disabled={i === section.length - 1} onClick={() => move(section, i, i + 1)} aria-label={t("stop.down")}>
                        <ChevronDownIcon width={18} height={18} />
                      </button>
                    </span>
                  </div>
                ) : (
                  <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-3 p-2.5 pl-3 pr-4 transition active:scale-[0.98]">
                    {body}
                  </a>
                );
              })}
              {editMode && (
                <button className="w-full rounded-card border border-dashed border-border py-2.5 text-sm font-semibold text-text-secondary" onClick={() => startNew(category)}>
                  + {t("links.add")}
                </button>
              )}
            </div>
          </section>
        ))}
      </div>

      {editing && (
        <LinkEditor
          link={editing.link}
          isNew={editing.isNew}
          categories={allCategories(links)}
          onClose={() => setEditing(null)}
          onSave={(link) => {
            save("links", link, profileId);
            setEditing(null);
          }}
          onDelete={() => {
            remove("links", editing.link.id, profileId);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
