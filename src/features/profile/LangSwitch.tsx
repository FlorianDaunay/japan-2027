import { useLang, type Lang } from "@/i18n";

const LANGS: Lang[] = ["fr", "en"];

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="surface flex rounded-pill p-0.5 text-xs font-bold">
      {LANGS.map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded-pill px-3 py-1 uppercase transition ${lang === l ? "bg-accent text-accent-foreground" : "text-text-muted"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
