import { useEffect } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "@/features/shell/Shell";
import { MapScreen } from "@/features/map/MapScreen";
import { DocsScreen } from "@/features/docs/DocsScreen";
import { ImportScreen } from "@/features/import/ImportScreen";
import { LinksScreen } from "@/features/links/LinksScreen";
import { TripScreen } from "@/features/trips/TripScreen";
import { TripsScreen } from "@/features/trips/TripsScreen";
import { MeScreen } from "@/features/profile/MeScreen";
import { AccessGate } from "@/features/profile/AccessGate";
import { Welcome } from "@/features/profile/Welcome";
import { isWebBuild } from "@/store/access";
import { syncEnabled, useData } from "@/store/data";
import { useMe } from "@/store/me";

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

  if (isWebBuild && !syncEnabled) return <AccessGate />;
  if (!me) return <Welcome />;

  return (
    <HashRouter>
      <Routes>
        <Route
          path="/import"
          element={
            <div className="h-full overflow-y-auto">
              <ImportScreen />
            </div>
          }
        />
        <Route element={<Shell />}>
          <Route path="/map" element={<MapScreen />} />
          <Route path="/trips" element={<TripsScreen />} />
          <Route path="/trips/:id" element={<TripScreen />} />
          <Route path="/links" element={<LinksScreen />} />
          <Route path="/docs" element={<DocsScreen />} />
          <Route path="/me" element={<MeScreen />} />
          <Route path="*" element={<Navigate to="/map" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
