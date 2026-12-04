import { useData } from "@/store/data";
import { useMe } from "@/store/me";

export function useCurrentProfile() {
  const profileId = useMe((s) => s.profileId);
  const photo = useMe((s) => (profileId ? s.photos[profileId] : undefined));
  const profile = useData((s) => (profileId ? s.data.profiles[profileId] : undefined));
  return { profile, photo };
}
