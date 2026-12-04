import { useEffect } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "@/features/shell/Shell";
import { Placeholder } from "@/features/shell/Placeholder";
import { MapScreen } from "@/features/map/MapScreen";
import { LinksScreen } from "@/features/links/LinksScreen";
import { TripScreen } from "@/features/trips/TripScreen";
import { TripsScreen } from "@/features/trips/TripsScreen";
import { MeScreen } from "@/features/profile/MeScreen";
import { Welcome } from "@/features/profile/Welcome";
import { useData } from "@/store/data";
import { useMe } from "@/store/me";
import { DocIcon } from "@/ui/icons";

/** Pull on start, every time the app comes back to the foreground, and every 2 minutes. */
function useAutoSync() {
  const sync = useData((s) => s.sync);
  useEffect(() => {
    sync();
    const onVisible = () => document.visibilityState === "visible" && sync();
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(sync, 120_000);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, [sync]);
}

export function App() {
  useAutoSync();
  const profileId = useMe((s) => s.profileId);
  const me = useData((s) => (profileId ? s.data.profiles[profileId] : undefined));

  if (!me) return <Welcome />;

  return (
    <HashRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/map" element={<MapScreen />} />
          <Route path="/trips" element={<TripsScreen />} />
          <Route path="/trips/:id" element={<TripScreen />} />
          <Route path="/links" element={<LinksScreen />} />
          <Route path="/docs" element={<Placeholder titleKey="tab.docs" icon={DocIcon} />} />
          <Route path="/me" element={<MeScreen />} />
          <Route path="*" element={<Navigate to="/map" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
