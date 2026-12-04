import { useEffect, useState } from "react";
import { categoryOf, searchPlaces, type PlaceResult } from "@/core/points";
import { useLang, useT } from "@/i18n";
import { CloseIcon, SearchIcon } from "@/ui/icons";

interface Props {
  near: () => { lat: number; lng: number } | undefined;
  onPick: (place: PlaceResult) => void;
}

/** OpenStreetMap place search (Photon), debounced. */
export function SearchBar({ near, onPick }: Props) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults(null);
      setState("idle");
      return;
    }
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      setState("loading");
      try {
        setResults(await searchPlaces(q, lang, near(), abort.signal));
        setState("idle");
      } catch {
        if (!abort.signal.aborted) setState("error");
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
    // `near` is read at search time on purpose: moving the map must not restart a search.
  }, [query, lang]);

  const clear = () => {
    setQuery("");
    setResults(null);
  };

  return (
    <div className="pointer-events-auto">
      <div className="surface flex items-center gap-2 rounded-pill px-4 shadow-overlay">
        <SearchIcon width={18} height={18} className="shrink-0 text-text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("map.search")}
          className="min-w-0 flex-1 bg-transparent py-3 text-[15px] outline-none placeholder:text-text-muted"
          enterKeyHint="search"
        />
        {query && (
          <button onClick={clear} aria-label={t("common.cancel")} className="-mr-2 p-2 text-text-muted">
            <CloseIcon width={18} height={18} />
          </button>
        )}
      </div>

      {query.trim().length >= 2 && (
        <div className="card mt-2 max-h-[50vh] overflow-y-auto shadow-overlay">
          {state === "loading" && !results && <p className="p-4 text-sm text-text-muted">{t("map.searching")}</p>}
          {state === "error" && <p className="p-4 text-sm text-warning">{t("map.searchError")}</p>}
          {results && !results.length && state !== "loading" && <p className="p-4 text-sm text-text-muted">{t("map.noResult")}</p>}
          {results?.map((place, i) => (
            <button
              key={`${place.lat},${place.lng},${i}`}
              className="flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left last:border-0 hover:bg-surface-hover"
              onClick={() => {
                onPick(place);
                clear();
              }}
            >
              <span className="text-xl">{categoryOf(place.category).emoji}</span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{place.name}</span>
                {place.localName && <span className="block truncate text-xs text-text-secondary">{place.localName}</span>}
                <span className="block truncate text-xs text-text-muted">{place.address}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
