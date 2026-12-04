import { create } from "zustand";
import { persist } from "zustand/middleware";
import { en } from "./en";
import { fr, type Messages } from "./fr";

export type Lang = "fr" | "en";
export type MessageKey = keyof Messages;

const dictionaries: Record<Lang, Messages> = { fr, en };

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

export const useLang = create<LangState>()(
  persist(
    (set) => ({
      lang: navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en",
      setLang: (lang) => set({ lang }),
    }),
    { name: "japan2027-lang" }
  )
);

/** `{name}` placeholders are filled from `params`. */
export function translate(lang: Lang, key: MessageKey, params?: Record<string, string | number>): string {
  const text = dictionaries[lang][key] ?? fr[key] ?? key;
  return params ? text.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`)) : text;
}

export function useT() {
  const lang = useLang((s) => s.lang);
  return (key: MessageKey, params?: Record<string, string | number>) => translate(lang, key, params);
}
