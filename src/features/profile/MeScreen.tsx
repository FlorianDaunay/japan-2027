import { useState } from "react";
import { Link } from "react-router-dom";
import { Avatar } from "@/avatars/Avatar";
import { useT } from "@/i18n";
import { useData } from "@/store/data";
import { useMe } from "@/store/me";
import { themes, themeToStyle, useActiveTheme, useThemeStore } from "@/themes";
import { InviteSection } from "./InviteSection";
import { LangSwitch } from "./LangSwitch";
import { ProfileEditor } from "./ProfileEditor";
import { SyncStatus } from "./SyncStatus";
import { useCurrentProfile } from "./useCurrentProfile";

export function MeScreen() {
  const t = useT();
  const { profile, photo } = useCurrentProfile();
  const profiles = Object.values(useData((s) => s.data.profiles)).sort((a, b) => a.createdAt - b.createdAt);
  const { photos, setProfile } = useMe();
  const [editing, setEditing] = useState(false);

  if (!profile) return null;

  if (editing)
    return (
      <div className="pt-safe mx-auto max-w-md px-5 pb-8">
        <h1 className="mb-6 mt-2 text-2xl font-extrabold">{t("profile.edit")}</h1>
        <ProfileEditor profile={profile} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </div>
    );

  return (
    <div className="pt-safe mx-auto max-w-md space-y-6 px-5 pb-8">
      <section className="card flex items-center gap-4 p-4">
        <Avatar avatar={profile.avatar} color={profile.color} photo={photo} size={64} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-xl font-extrabold">{profile.name}</div>
          <button className="text-sm font-semibold text-accent" onClick={() => setEditing(true)}>
            {t("profile.edit")}
          </button>
        </div>
        <button className="btn-ghost px-3 py-2 text-xs" onClick={() => setProfile(null)}>
          {t("profile.switch")}
        </button>
      </section>

      <section>
        <h2 className="section-title">{t("profile.group")}</h2>
        <div className="card flex flex-wrap gap-4 p-4">
          {profiles.map((p) => (
            <div key={p.id} className="flex w-14 flex-col items-center gap-1">
              <Avatar avatar={p.avatar} color={p.color} photo={photos[p.id]} size={48} />
              <span className="w-full truncate text-center text-xs font-semibold text-text-secondary">{p.name}</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">{t("settings.title")}</h2>
        <div className="card divide-y divide-border">
          <div className="flex items-center justify-between p-4">
            <span className="font-semibold">{t("settings.language")}</span>
            <LangSwitch />
          </div>
          <div className="p-4">
            <span className="mb-1 block font-semibold">{t("settings.sync")}</span>
            <SyncStatus />
          </div>
        </div>
      </section>

      <section>
        <h2 className="section-title">{t("import.section")}</h2>
        <Link to="/import" className="card flex items-center gap-3 p-4">
          <span className="text-2xl">🗺️</span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t("import.title")}</span>
            <span className="block text-xs text-text-muted">{t("import.entryHint")}</span>
          </span>
        </Link>
      </section>

      <InviteSection />

      <ThemePicker />

      <p className="text-center text-xs text-text-muted">{t("settings.version", { version: __APP_VERSION__ })}</p>
    </div>
  );
}

function ThemePicker() {
  const t = useT();
  const active = useActiveTheme();
  const { followSystem, selectTheme, setFollowSystem } = useThemeStore();

  return (
    <section>
      <h2 className="section-title">{t("settings.theme")}</h2>
      <label className="card mb-3 flex items-center justify-between p-4">
        <span className="font-semibold">{t("settings.followSystem")}</span>
        <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--color-accent))]" checked={followSystem} onChange={(e) => setFollowSystem(e.target.checked)} />
      </label>
      <div className="grid grid-cols-3 gap-2">
        {themes.map((theme) => (
          <button
            key={theme.id}
            style={themeToStyle(theme)}
            onClick={() => selectTheme(theme.id)}
            aria-pressed={active.id === theme.id}
            className={`flex flex-col gap-1.5 rounded-tile border border-border bg-canvas p-2 text-left ${active.id === theme.id ? "ring-2 ring-accent" : ""}`}
          >
            <span className="flex gap-1">
              <span className="h-4 flex-1 rounded-sm bg-surface" />
              <span className="h-4 w-4 rounded-sm bg-accent" />
            </span>
            <span className="truncate text-[11px] font-semibold text-text-primary">{theme.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
