import type { ComponentType, SVGProps } from "react";
import { useT, type MessageKey } from "@/i18n";

export function Placeholder({ titleKey, icon: Icon }: { titleKey: MessageKey; icon: ComponentType<SVGProps<SVGSVGElement>> }) {
  const t = useT();
  return (
    <div className="pt-safe flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-tile bg-accent/10 text-accent">
        <Icon width={32} height={32} />
      </div>
      <h1 className="text-xl font-extrabold">{t(titleKey)}</h1>
      <p className="text-text-muted">{t("common.soon")}</p>
    </div>
  );
}
