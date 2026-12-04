import { useState } from "react";
import { Avatar } from "@/avatars/Avatar";
import { useT } from "@/i18n";
import { isStandalone, isWebBuild } from "@/store/access";
import { useData } from "@/store/data";
import { useMe } from "@/store/me";
import { ChevronLeftIcon, PlusIcon } from "@/ui/icons";
import { LangSwitch } from "./LangSwitch";
import { ProfileEditor } from "./ProfileEditor";
import { SyncStatus } from "./SyncStatus";

/** First screen: pick who you are, or create yourself. */
export function Welcome() {
  const t = useT();
  const profiles = Object.values(useData((s) => s.data.profiles)).sort((a, b) => a.createdAt - b.createdAt);
  const { photos, setProfile } = useMe();
  const [creating, setCreating] = useState(false);

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col px-5 pb-8">
      <div className="flex items-center justify-between py-2">
        {creating ? (
          <button className="-ml-2 flex items-center gap-1 p-2 font-semibold text-text-secondary" onClick={() => setCreating(false)}>
            <ChevronLeftIcon width={20} height={20} />
            {t("common.back")}
          </button>
        ) : (
          <span className="text-sm font-bold tracking-wide text-accent">🗾 {t("app.title")}</span>
        )}
        <LangSwitch />
      </div>

      {creating ? (
        <>
          <h1 className="mb-6 mt-4 text-2xl font-extrabold">{t("profile.create")}</h1>
          <ProfileEditor onDone={(p) => setProfile(p.id)} onCancel={() => setCreating(false)} />
        </>
      ) : (
        <>
          <h1 className="mt-8 text-3xl font-extrabold">{t("welcome.title")}</h1>
          <p className="mb-8 mt-2 text-text-secondary">{t("welcome.subtitle")}</p>
          {isWebBuild && !isStandalone() && <p className="-mt-4 mb-6 rounded-tile bg-accent/10 px-3 py-2 text-sm text-text-secondary">📲 {t("install.hint")}</p>}

          <div className="grid grid-cols-2 gap-3">
            {profiles.map((p) => (
              <button key={p.id} className="card flex flex-col items-center gap-2 p-4 transition hover:bg-surface-hover active:scale-[0.98]" onClick={() => setProfile(p.id)}>
                <Avatar avatar={p.avatar} color={p.color} photo={photos[p.id]} size={72} />
                <span className="w-full truncate text-center font-bold">{p.name}</span>
              </button>
            ))}
            <button
              className="flex flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-border p-4 font-semibold text-text-muted transition hover:border-accent hover:text-accent"
              onClick={() => setCreating(true)}
            >
              <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-surface-hover">
                <PlusIcon width={28} height={28} />
              </span>
              {t("welcome.new")}
            </button>
          </div>
          {!profiles.length && <p className="mt-4 text-center text-sm text-text-muted">{t("welcome.empty")}</p>}

          <div className="mt-auto pt-10">
            <SyncStatus />
          </div>
        </>
      )}
    </div>
  );
}
