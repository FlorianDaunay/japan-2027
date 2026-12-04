import { useEffect, useState } from "react";
import type { DocEntry } from "@/core/docs";
import { useT } from "@/i18n";
import { CloseIcon, ExternalIcon } from "@/ui/icons";
import { DocError } from "./useDocs";

interface Props {
  entry: DocEntry;
  loadUrl: (entry: DocEntry) => Promise<string>;
  onOpenWith: () => void;
  onClose: () => void;
}

/** Full-screen image. Double-tap zooms in (then scroll around), double-tap again to fit. */
export function DocViewer({ entry, loadUrl, onOpenWith, onClose }: Props) {
  const t = useT();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let live = true;
    loadUrl(entry).then(
      (u) => live && setUrl(u),
      (e) => live && setError(e instanceof DocError ? e.message : t("docs.downloadError"))
    );
    return () => {
      live = false;
    };
  }, [entry.doc.id]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="pt-safe flex items-center gap-2 px-3 pb-2">
        <button onClick={onClose} className="p-2" aria-label={t("common.close")}>
          <CloseIcon width={22} height={22} />
        </button>
        <span className="min-w-0 flex-1 truncate font-semibold">{entry.doc.title}</span>
        <button onClick={onOpenWith} className="flex items-center gap-1.5 rounded-pill bg-white/15 px-3 py-1.5 text-sm font-semibold">
          <ExternalIcon width={16} height={16} />
          {t("docs.openWith")}
        </button>
      </div>
      <div className={`min-h-0 flex-1 ${zoomed ? "overflow-auto" : "flex items-center justify-center overflow-hidden"}`} onDoubleClick={() => setZoomed(!zoomed)}>
        {url && <img src={url} alt={entry.doc.title} className={zoomed ? "max-w-none" : "max-h-full max-w-full object-contain"} style={zoomed ? { width: "250%" } : undefined} />}
        {!url && !error && <p className="text-white/60">{t("docs.downloading")}</p>}
        {error && <p className="px-6 text-center text-white/80">{error}</p>}
      </div>
    </div>
  );
}
