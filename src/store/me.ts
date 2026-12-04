import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Who is using this phone. Purely local: never synced. */
interface MeState {
  profileId: string | null;
  /** Data-URL photos by profile id; they never leave the phone. */
  photos: Record<string, string>;
  setProfile: (id: string | null) => void;
  setPhoto: (profileId: string, dataUrl: string | null) => void;
}

export const useMe = create<MeState>()(
  persist(
    (set) => ({
      profileId: null,
      photos: {},
      setProfile: (profileId) => set({ profileId }),
      setPhoto: (profileId, dataUrl) =>
        set((s) => {
          const photos = { ...s.photos };
          if (dataUrl) photos[profileId] = dataUrl;
          else delete photos[profileId];
          return { photos };
        }),
    }),
    { name: "japan2027-me" }
  )
);

/** Shrinks a picked image to a small square JPEG so it fits comfortably in local storage. */
export function resizeToSquare(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      canvas.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}
