import { Link, useNavigate } from "react-router-dom";
import { Avatar } from "@/avatars/Avatar";
import { dateRange } from "@/core/itineraries";
import { useLang, useT } from "@/i18n";
import { useData } from "@/store/data";
import { useMe } from "@/store/me";
import { PlusIcon, RouteIcon } from "@/ui/icons";
import { formatDate, newItinerary, useItineraries } from "./useItineraries";

export function TripsScreen() {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const navigate = useNavigate();
  const trips = useItineraries();
  const profiles = useData((s) => s.data.profiles);
  const save = useData((s) => s.save);
  const { profileId, photos } = useMe();

  const create = () => {
    const trip = newItinerary(profileId!, trips.length);
    save("itineraries", trip, profileId!);
    navigate(`/trips/${trip.id}?edit=1`);
  };

  return (
    <div className="pt-safe mx-auto max-w-md px-5 pb-8">
      <div className="mb-5 mt-2 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">{t("trips.title")}</h1>
        <button className="btn-primary px-3 py-2 text-sm" onClick={create}>
          <PlusIcon width={18} height={18} />
          {t("trips.new")}
        </button>
      </div>

      {!trips.length && (
        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-tile bg-accent/10 text-accent">
            <RouteIcon width={28} height={28} />
          </div>
          <p className="text-text-secondary">{t("trips.empty")}</p>
        </div>
      )}

      <div className="space-y-3">
        {trips.map((trip) => {
          const owner = profiles[trip.ownerId];
          const range = dateRange(trip.stops);
          return (
            <Link key={trip.id} to={`/trips/${trip.id}`} className="card flex overflow-hidden transition active:scale-[0.99]">
              <span className="w-2 shrink-0" style={{ background: trip.color }} />
              <span className="min-w-0 flex-1 p-4">
                <span className="block truncate text-lg font-extrabold">{trip.name || t("trips.new")}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-secondary">
                  <span>{t("trips.stops", { count: trip.stops.length })}</span>
                  {range && (
                    <span>
                      {formatDate(range.from, lang)}
                      {range.to !== range.from && ` → ${formatDate(range.to, lang)}`}
                    </span>
                  )}
                </span>
                {owner && (
                  <span className="mt-2 flex items-center gap-1.5 text-xs text-text-muted">
                    <Avatar avatar={owner.avatar} color={owner.color} photo={photos[owner.id]} size={18} />
                    {t("trips.by", { name: owner.name })}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
