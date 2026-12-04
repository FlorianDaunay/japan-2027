import { useLang, useT } from "@/i18n";
import { syncEnabled, useData } from "@/store/data";
import { SyncIcon } from "@/ui/icons";

export function SyncStatus() {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const { status, lastSync, sync } = useData();

  const text = !syncEnabled
    ? t("sync.disabled")
    : status === "syncing"
      ? t("sync.syncing")
      : status === "error"
        ? t("sync.error")
        : lastSync
          ? t("sync.ok", { time: new Date(lastSync).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) })
          : t("sync.never");

  const dot = !syncEnabled || status === "error" ? "bg-warning" : status === "syncing" ? "bg-accent animate-pulse" : "bg-success";

  return (
    <div className="flex items-center gap-3 text-sm text-text-secondary">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
      <span className="flex-1">{text}</span>
      {syncEnabled && (
        <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => sync()} disabled={status === "syncing"} aria-label={t("sync.now")}>
          <SyncIcon width={16} height={16} className={status === "syncing" ? "animate-spin" : ""} />
        </button>
      )}
    </div>
  );
}
