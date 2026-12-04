import type { ReactNode } from "react";
import { useT } from "@/i18n";
import { CloseIcon } from "./icons";

/** Modal bottom sheet with a dimmed backdrop; tapping outside closes it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const t = useT();
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div className="card pb-safe max-h-[85vh] overflow-y-auto rounded-b-none" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="sticky top-0 z-10 flex items-center justify-between bg-surface px-5 pb-2 pt-4">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button onClick={onClose} className="-mr-2 p-2 text-text-muted" aria-label={t("common.close")}>
            <CloseIcon width={20} height={20} />
          </button>
        </div>
        <div className="px-5 pb-6">{children}</div>
      </div>
    </div>
  );
}
