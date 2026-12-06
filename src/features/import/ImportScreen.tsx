import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KmlError, parseKml, planImport, type ImportIssue, type ImportRow } from "@/core/kml";
import { CATEGORIES, categoryOf, googleMapsUrl, isDefaultProp, type CategoryId } from "@/core/points";
import { useT, type MessageKey } from "@/i18n";
import { usePoints } from "@/features/map/usePoints";
import { useData } from "@/store/data";
import { useMe } from "@/store/me";
import { ChevronDownIcon, ChevronLeftIcon, ChevronUpIcon, ExternalIcon } from "@/ui/icons";

const ISSUE_STYLE: Record<ImportIssue, string> = {
  onMap: "bg-warning/10 text-warning",
  inFile: "bg-warning/10 text-warning",
  outsideJapan: "bg-danger/10 text-danger",
};

/** Google My Maps (KML) → points, after the user checked the list. */
export function ImportScreen() {
  const t = useT();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const points = usePoints();
  const saveMany = useData((s) => s.saveMany);
  const profileId = useMe((s) => s.profileId)!;

  const [file, setFile] = useState<{ title?: string; ignored: number } | null>(null);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  const read = async (picked?: File) => {
    if (!picked) return;
    setError(null);
    try {
      const parsed = parseKml(await picked.text());
      if (!parsed.places.length) return setError(t("import.empty"));
      setFile({ title: parsed.title, ignored: parsed.ignored });
      setRows(planImport(parsed.places, points, profileId));
    } catch (e) {
      setError(t(e instanceof KmlError && e.reason === "kmz" ? "import.kmz" : "import.notKml"));
    }
  };

  const update = (index: number, patch: Partial<ImportRow>) => setRows((rs) => rs.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  const setCategory = (index: number, category: CategoryId) => update(index, { point: { ...rows[index].point, category } });

  const groups = useMemo(() => {
    const map = new Map<string, number[]>();
    rows.forEach((r, i) => map.set(r.folder ?? "", [...(map.get(r.folder ?? "") ?? []), i]));
    return [...map];
  }, [rows]);
  const chosen = rows.filter((r) => r.selected);
  const count = (issue?: ImportIssue) => rows.filter((r) => r.issue === issue).length;

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveMany(
        "points",
        chosen.map((r) => r.point),
        profileId,
        `points: ${profileId} imports ${chosen.length} places${file?.title ? ` from ${file.title}` : ""}`
      );
      setDone(chosen.length);
    } catch {
      setError(t("import.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <Link to="/me" className="-ml-2 inline-flex items-center gap-1 p-2 font-semibold text-text-secondary">
      <ChevronLeftIcon width={20} height={20} />
      {t("tab.me")}
    </Link>
  );

  if (done !== null)
    return (
      <div className="pt-safe mx-auto max-w-md px-5 pb-8">
        {header}
        <div className="card mt-6 flex flex-col items-center gap-4 p-8 text-center">
          <span className="text-5xl">🎉</span>
          <p className="text-lg font-extrabold">{t("import.done", { count: done })}</p>
          <button className="btn-primary" onClick={() => navigate("/map")}>
            {t("import.seeMap")}
          </button>
        </div>
      </div>
    );

  if (!file)
    return (
      <div className="pt-safe mx-auto max-w-md px-5 pb-8">
        {header}
        <h1 className="mb-2 mt-2 text-2xl font-extrabold">{t("import.title")}</h1>
        <p className="mb-5 text-sm text-text-muted">{t("import.subtitle")}</p>
        <ol className="card mb-5 list-decimal space-y-2 p-4 pl-9 text-[15px]">
          <li>{t("import.step1")}</li>
          <li>{t("import.step2")}</li>
          <li>{t("import.step3")}</li>
          <li>{t("import.step4")}</li>
        </ol>
        {error && <p className="mb-4 rounded-tile bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">{error}</p>}
        <button className="btn-primary w-full" onClick={() => input.current?.click()}>
          {t("import.pick")}
        </button>
        {/* No `accept`: iOS greys out .kml files it has no app for. The content is checked instead. */}
        <input
          ref={input}
          type="file"
          hidden
          onChange={(e) => {
            read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
    );

  return (
    <div className="pt-safe mx-auto max-w-md px-5 pb-32">
      {header}
      <h1 className="mt-2 text-2xl font-extrabold">{file.title || t("import.title")}</h1>
      <p className="mb-4 mt-1 text-sm text-text-muted">{t("import.found", { count: rows.length })}</p>

      <div className="mb-4 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-pill bg-success/10 px-2.5 py-1 text-success">{t("import.new", { count: count(undefined) })}</span>
        {count("onMap") > 0 && <span className={`rounded-pill px-2.5 py-1 ${ISSUE_STYLE.onMap}`}>{t("import.onMapCount", { count: count("onMap") })}</span>}
        {count("inFile") > 0 && <span className={`rounded-pill px-2.5 py-1 ${ISSUE_STYLE.inFile}`}>{t("import.inFileCount", { count: count("inFile") })}</span>}
        {count("outsideJapan") > 0 && <span className={`rounded-pill px-2.5 py-1 ${ISSUE_STYLE.outsideJapan}`}>{t("import.outsideCount", { count: count("outsideJapan") })}</span>}
        {file.ignored > 0 && <span className="rounded-pill bg-surface-hover px-2.5 py-1 text-text-secondary">{t("import.ignored", { count: file.ignored })}</span>}
      </div>
      <p className="mb-5 rounded-tile bg-accent/10 px-3 py-2 text-sm text-text-secondary">{t("import.reviewHint")}</p>

      <div className="space-y-6">
        {groups.map(([folder, indexes]) => {
          const allOn = indexes.every((i) => rows[i].selected);
          return (
            <section key={folder}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="section-title mb-0 min-w-0 truncate">{folder || t("import.noFolder")}</h2>
                <button
                  className="shrink-0 text-xs font-semibold text-accent"
                  onClick={() => setRows((rs) => rs.map((r, i) => (indexes.includes(i) ? { ...r, selected: !allOn } : r)))}
                >
                  {allOn ? t("import.noneInFolder") : t("import.allInFolder")}
                </button>
              </div>
              <div className="card divide-y divide-border">
                {indexes.map((i) => (
                  <ImportRowView key={rows[i].point.id} row={rows[i]} onToggle={() => update(i, { selected: !rows[i].selected })} onCategory={(c) => setCategory(i, c)} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface px-5 pt-3">
        <div className="mx-auto max-w-md pb-3">
          {error && <p className="mb-2 rounded-tile bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">{error}</p>}
          <div className="flex gap-3">
            <button
              className="btn-ghost flex-1"
              disabled={saving}
              onClick={() => {
                setFile(null);
                setRows([]);
                setError(null);
              }}
            >
              {t("common.cancel")}
            </button>
            <button className="btn-primary flex-[2]" disabled={saving || !chosen.length} onClick={submit}>
              {saving ? t("import.saving") : t("import.confirm", { count: chosen.length })}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ImportRowView({ row, onToggle, onCategory }: { row: ImportRow; onToggle: () => void; onCategory: (c: CategoryId) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const { point, issue } = row;
  const detail = point.address || point.notes.split("\n")[0];

  return (
    <div className={`p-3 ${row.selected ? "" : "opacity-60"}`}>
      <div className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--color-accent))]" checked={row.selected} onChange={onToggle} aria-label={point.name} />
        <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(!open)}>
          <span className="block font-bold leading-tight">{point.name}</span>
          {detail && <span className="block truncate text-xs text-text-muted">{detail}</span>}
          {issue && (
            <span className={`mt-1 inline-block rounded-pill px-2 py-0.5 text-[11px] font-semibold ${ISSUE_STYLE[issue]}`}>
              {issue === "onMap" ? t("import.onMap", { name: row.existing?.name ?? "" }) : t(`import.${issue}` as MessageKey)}
            </span>
          )}
        </button>
        <button className="shrink-0 p-1 text-text-muted" onClick={() => setOpen(!open)} aria-label={t("import.details")}>
          {open ? <ChevronUpIcon width={18} height={18} /> : <ChevronDownIcon width={18} height={18} />}
        </button>
      </div>

      <div className="ml-8 mt-2">
        <select
          className="input w-auto py-1.5 pr-8 text-sm"
          value={point.category}
          onChange={(e) => onCategory(e.target.value as CategoryId)}
          aria-label={t("point.category")}
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {categoryOf(c.id).emoji} {t(`cat.${c.id}` as MessageKey)}
            </option>
          ))}
        </select>
      </div>

      {open && (
        <div className="ml-8 mt-3 space-y-2 text-sm">
          {point.notes && <p className="whitespace-pre-wrap rounded-tile bg-surface-hover p-2.5">{point.notes}</p>}
          {point.props.length > 0 && (
            <dl className="space-y-1">
              {point.props.map((p, i) => (
                <div key={i} className="flex gap-2">
                  <dt className="shrink-0 text-text-muted">{isDefaultProp(p.key) ? t(`prop.${p.key}` as MessageKey) : p.key}</dt>
                  <dd className="min-w-0 break-words">{p.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="font-mono text-xs text-text-muted">
            {point.lat.toFixed(5)}, {point.lng.toFixed(5)}
          </p>
          <a href={googleMapsUrl({ name: point.name, lat: point.lat, lng: point.lng })} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-accent">
            <ExternalIcon width={14} height={14} />
            {t("import.check")}
          </a>
        </div>
      )}
    </div>
  );
}
