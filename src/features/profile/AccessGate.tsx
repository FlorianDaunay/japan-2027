import { useT } from "@/i18n";
import { LangSwitch } from "./LangSwitch";

/** Web app opened without an access link: nothing of the group's data is reachable. */
export function AccessGate() {
  const t = useT();
  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col px-6">
      <div className="flex justify-end py-2">
        <LangSwitch />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-16 text-center">
        <span className="text-6xl">⛩️</span>
        <h1 className="text-2xl font-extrabold">{t("access.title")}</h1>
        <p className="text-text-secondary">{t("access.body")}</p>
      </div>
    </div>
  );
}
