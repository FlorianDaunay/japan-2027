import { useEffect, useState } from "react";
import type { LocalDoc } from "@/core/docs";
import { useT } from "@/i18n";
import { CloseIcon, ExternalIcon } from "@/ui/icons";

interface Props {
  doc: LocalDoc;
  loadUrl: (doc: LocalDoc) => Promise<string>;
  onOpenWith: () => void;
  onClose: () => void;
}

/** Full-screen image. Double-tap zooms in (then scroll around), double-tap again to fit. */
export function DocViewer({ doc, loadUrl, onOpenWith, onClose }: Props) {
  const t = useT();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let live = true;
    loadUrl(doc).then(
      (u) => live && setUrl(u),
      () => live && setError(t("docs.openError"))
    );
    return () => {
      live = false;
    };
  }, [doc.id]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="pt-safe flex items-center gap-2 px-3 pb-2">
        <button onClick={onClose} className="p-2" aria-label={t("common.close")}>
          <CloseIcon width={22} height={22} />
        </button>
        <span className="min-w-0 flex-1 truncate font-semibold">{doc.title}</span>
        <button onClick={onOpenWith} className="flex items-center gap-1.5 rounded-pill bg-white/15 px-3 py-1.5 text-sm font-semibold">
          <ExternalIcon width={16} height={16} />
          {t("docs.openWith")}
        </button>
      </div>
      <div className={`min-h-0 flex-1 ${zoomed ? "overflow-auto" : "flex items-center justify-center overflow-hidden"}`} onDoubleClick={() => setZoomed(!zoomed)}>
        {url && <img src={url} alt={doc.title} className={zoomed ? "max-w-none" : "max-h-full max-w-full object-contain"} style={zoomed ? { width: "250%" } : undefined} />}
        {!url && !error && <p className="text-white/60">{t("docs.opening")}</p>}
        {error && <p className="px-6 text-center text-white/80">{error}</p>}
      </div>
    </div>
  );
}
