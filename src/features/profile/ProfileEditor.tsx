import { useRef, useState } from "react";
import { Avatar } from "@/avatars/Avatar";
import { ANIMALS, PROFILE_COLORS } from "@/avatars/animals";
import { newId } from "@/core/paths";
import type { Profile } from "@/core/types";
import { useLang, useT } from "@/i18n";
import { useData } from "@/store/data";
import { resizeToSquare, useMe } from "@/store/me";
import { CameraIcon, CheckIcon } from "@/ui/icons";

interface Props {
  /** Editing an existing profile, or creating one when absent. */
  profile?: Profile;
  onDone: (profile: Profile) => void;
  onCancel?: () => void;
}

export function ProfileEditor({ profile, onDone, onCancel }: Props) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const save = useData((s) => s.save);
  const { photos, setPhoto } = useMe();
  const fileInput = useRef<HTMLInputElement>(null);

  const [id] = useState(() => profile?.id ?? newId());
  const [name, setName] = useState(profile?.name ?? "");
  const [avatar, setAvatar] = useState(profile?.avatar ?? ANIMALS[Math.floor(Math.random() * ANIMALS.length)].id);
  const [color, setColor] = useState(profile?.color ?? PROFILE_COLORS[Math.floor(Math.random() * PROFILE_COLORS.length)]);
  const [photo, setLocalPhoto] = useState<string | undefined>(photos[id]);

  const pickPhoto = async (file: File | undefined) => {
    if (file) setLocalPhoto(await resizeToSquare(file));
  };

  const submit = () => {
    const now = Date.now();
    const next: Profile = { id, name: name.trim(), avatar, color, createdAt: profile?.createdAt ?? now, updatedAt: now, updatedBy: id };
    setPhoto(id, photo ?? null);
    save("profiles", next, id);
    onDone(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3">
        <Avatar avatar={avatar} color={color} photo={photo} size={112} />
        <div className="flex gap-2">
          <button type="button" className="btn-ghost text-sm" onClick={() => fileInput.current?.click()}>
            <CameraIcon width={18} height={18} />
            {t("profile.photo")}
          </button>
          {photo && (
            <button type="button" className="btn-ghost text-sm text-danger" onClick={() => setLocalPhoto(undefined)}>
              {t("profile.removePhoto")}
            </button>
          )}
        </div>
        <p className="text-center text-xs text-text-muted">{t("profile.photoHint")}</p>
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
      </div>

      <div>
        <label className="label" htmlFor="profile-name">
          {t("profile.name")}
        </label>
        <input id="profile-name" className="input" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </div>

      <div>
        <span className="label">{t("profile.avatar")}</span>
        <div className="grid grid-cols-4 gap-3">
          {ANIMALS.map((animal) => (
            <button
              key={animal.id}
              type="button"
              onClick={() => setAvatar(animal.id)}
              aria-label={animal.name[lang]}
              aria-pressed={avatar === animal.id}
              className={`flex flex-col items-center gap-1 rounded-tile p-1.5 text-[11px] font-semibold transition ${
                avatar === animal.id ? "bg-accent/15 text-accent ring-2 ring-accent" : "text-text-muted"
              }`}
            >
              <Avatar avatar={animal.id} color={color} size={56} />
              {animal.name[lang]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="label">{t("profile.color")}</span>
        <div className="flex justify-between">
          {PROFILE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={c}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              className={`flex h-9 w-9 items-center justify-center rounded-full border border-border ${color === c ? "ring-2 ring-accent ring-offset-2" : ""}`}
              style={{ background: c }}
            >
              {color === c && <CheckIcon width={18} height={18} color="#2A1E17" />}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        {onCancel && (
          <button type="button" className="btn-ghost flex-1" onClick={onCancel}>
            {t("common.cancel")}
          </button>
        )}
        <button type="button" className="btn-primary flex-1" disabled={!name.trim()} onClick={submit}>
          {profile ? t("profile.save") : t("profile.create")}
        </button>
      </div>
    </div>
  );
}
