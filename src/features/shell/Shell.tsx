import type { ComponentType, SVGProps } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Avatar } from "@/avatars/Avatar";
import { useT, type MessageKey } from "@/i18n";
import { useCurrentProfile } from "@/features/profile/useCurrentProfile";
import { DocIcon, LinkIcon, MapIcon, RouteIcon } from "@/ui/icons";

const TABS: { to: string; key: MessageKey; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { to: "/map", key: "tab.map", icon: MapIcon },
  { to: "/trips", key: "tab.trips", icon: RouteIcon },
  { to: "/links", key: "tab.links", icon: LinkIcon },
  { to: "/docs", key: "tab.docs", icon: DocIcon },
];

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold transition-colors ${
    isActive ? "text-accent" : "text-text-muted"
  }`;

export function Shell() {
  const t = useT();
  const { profile, photo } = useCurrentProfile();

  return (
    <div className="flex h-full flex-col">
      <main className="min-h-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
      <nav className="surface pb-safe flex border-x-0 border-b-0">
        {TABS.map(({ to, key, icon: Icon }) => (
          <NavLink key={to} to={to} className={tabClass}>
            <Icon width={22} height={22} />
            {t(key)}
          </NavLink>
        ))}
        <NavLink to="/me" className={tabClass}>
          {profile && <Avatar avatar={profile.avatar} color={profile.color} photo={photo} size={24} />}
          {t("tab.me")}
        </NavLink>
      </nav>
    </div>
  );
}
