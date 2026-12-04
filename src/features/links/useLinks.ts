import { useMemo } from "react";
import { isDefaultCategory, normalizeLink, type Link } from "@/core/links";
import { useT } from "@/i18n";
import { useData } from "@/store/data";

export function useLinks(): Link[] {
  const raw = useData((s) => s.data.links);
  return useMemo(() => Object.values(raw).map(normalizeLink), [raw]);
}

/** Built-in categories are translated; custom ones are shown as the group named them. */
export function useCategoryLabel() {
  const t = useT();
  return (category: string) => (isDefaultCategory(category) ? t(`linkcat.${category}`) : category);
}
