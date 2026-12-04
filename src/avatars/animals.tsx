import type { ReactNode } from "react";

/**
 * Cartoon farm-and-forest animals, chunky outlines and flat colours. Illustration colours are
 * fixed on purpose (they do not follow the UI theme). Drawn in a 100×100 box.
 */
const INK = "#2A1E17";
const line = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Eye({ x, y, r = 4.5 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={INK} />
      <circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.35} fill="#FFFFFF" />
    </g>
  );
}

const Cheeks = ({ y = 62, dx = 20 }: { y?: number; dx?: number }) => (
  <g fill="#F49A9A" opacity={0.7}>
    <ellipse cx={50 - dx} cy={y} rx={5} ry={3} />
    <ellipse cx={50 + dx} cy={y} rx={5} ry={3} />
  </g>
);

export interface Animal {
  id: string;
  name: { fr: string; en: string };
  art: ReactNode;
}

export const ANIMALS: Animal[] = [
  {
    id: "chicken",
    name: { fr: "Poulet", en: "Chicken" },
    art: (
      <g {...line}>
        <path d="M37 33 q-3 -12 8 -11 q3 -10 11 -3 q9 -5 9 7 q0 6 -6 8 z" fill="#E8473B" />
        <circle cx="50" cy="57" r="28" fill="#FFF8EC" />
        <ellipse cx="50" cy="72" rx="3.5" ry="5" fill="#E8473B" />
        <path d="M42 57 L58 57 L50 67 Z" fill="#F5B731" />
        <Eye x={39} y={50} />
        <Eye x={61} y={50} />
        <g stroke="none">
          <Cheeks y={62} dx={21} />
        </g>
      </g>
    ),
  },
  {
    id: "horse",
    name: { fr: "Cheval", en: "Horse" },
    art: (
      <g {...line}>
        <path d="M30 34 L34 12 L45 29 Z" fill="#A86B3C" />
        <path d="M70 34 L66 12 L55 29 Z" fill="#A86B3C" />
        <ellipse cx="50" cy="52" rx="24" ry="28" fill="#B97A45" />
        <path d="M47 27 L53 27 L52 56 L48 56 Z" fill="#FFF8EC" stroke="none" />
        <path d="M39 27 q11 -12 23 -2 q-3 9 -12 9 q-7 0 -11 -7 z" fill="#4A2C1A" />
        <ellipse cx="50" cy="71" rx="18" ry="13" fill="#E8C9A0" />
        <ellipse cx="44" cy="72" rx="2.2" ry="3.2" fill={INK} stroke="none" />
        <ellipse cx="56" cy="72" rx="2.2" ry="3.2" fill={INK} stroke="none" />
        <Eye x={39} y={47} />
        <Eye x={61} y={47} />
      </g>
    ),
  },
  {
    id: "sheep",
    name: { fr: "Mouton", en: "Sheep" },
    art: (
      <g {...line}>
        {/* Wool: outlined puffs, then the same puffs unoutlined on top to merge them. */}
        {[[31, 40, 14], [50, 30, 16], [69, 40, 14], [29, 60, 12], [71, 60, 12], [50, 72, 12]].map(([x, y, r]) => (
          <circle key={`o${x}${y}`} cx={x} cy={y} r={r} fill="#FFFDF7" />
        ))}
        {[[31, 40, 14], [50, 30, 16], [69, 40, 14], [29, 60, 12], [71, 60, 12], [50, 72, 12]].map(([x, y, r]) => (
          <circle key={`f${x}${y}`} cx={x} cy={y} r={r - 1.8} fill="#FFFDF7" stroke="none" />
        ))}
        <ellipse cx="22" cy="54" rx="10" ry="5" fill="#3B302A" transform="rotate(20 22 54)" />
        <ellipse cx="78" cy="54" rx="10" ry="5" fill="#3B302A" transform="rotate(-20 78 54)" />
        <ellipse cx="50" cy="57" rx="16" ry="20" fill="#3B302A" />
        <circle cx="43" cy="53" r="5" fill="#FFFFFF" stroke="none" />
        <circle cx="57" cy="53" r="5" fill="#FFFFFF" stroke="none" />
        <Eye x={44} y={54} r={2.8} />
        <Eye x={58} y={54} r={2.8} />
        <ellipse cx="50" cy="66" rx="4" ry="2.6" fill="#F49A9A" stroke="none" />
      </g>
    ),
  },
  {
    id: "raccoon",
    name: { fr: "Raton laveur", en: "Raccoon" },
    art: (
      <g {...line}>
        <circle cx="27" cy="30" r="10" fill="#7D7F86" />
        <circle cx="73" cy="30" r="10" fill="#7D7F86" />
        <circle cx="27" cy="31" r="4.5" fill="#3A3A40" stroke="none" />
        <circle cx="73" cy="31" r="4.5" fill="#3A3A40" stroke="none" />
        <ellipse cx="50" cy="55" rx="31" ry="27" fill="#A5A7AE" />
        <ellipse cx="50" cy="67" rx="18" ry="13" fill="#ECEAE4" stroke="none" />
        <path d="M21 50 q14 -13 29 -2 q15 -11 29 2 q-5 13 -16 11 q-8 -2 -13 -6 q-5 4 -13 6 q-11 2 -16 -11 z" fill="#2F2F35" />
        <circle cx="37" cy="51" r="4.5" fill="#FFFFFF" stroke="none" />
        <circle cx="63" cy="51" r="4.5" fill="#FFFFFF" stroke="none" />
        <Eye x={37.5} y={51.5} r={2.6} />
        <Eye x={63.5} y={51.5} r={2.6} />
        <ellipse cx="50" cy="63" rx="4.5" ry="3.2" fill={INK} stroke="none" />
        <path d="M45 70 q5 4 10 0" fill="none" />
      </g>
    ),
  },
  {
    id: "fox",
    name: { fr: "Renard", en: "Fox" },
    art: (
      <g {...line}>
        <path d="M22 42 L29 11 L47 30 Z" fill="#E8772E" />
        <path d="M78 42 L71 11 L53 30 Z" fill="#E8772E" />
        <path d="M29 34 L31 20 L40 30 Z" fill="#3A2A22" stroke="none" />
        <path d="M71 34 L69 20 L60 30 Z" fill="#3A2A22" stroke="none" />
        <path d="M18 42 Q50 20 82 42 Q80 70 50 86 Q20 70 18 42 Z" fill="#E8772E" />
        <path d="M20 47 Q36 58 50 85 Q27 76 20 47 Z" fill="#FFF8EC" stroke="none" />
        <path d="M80 47 Q64 58 50 85 Q73 76 80 47 Z" fill="#FFF8EC" stroke="none" />
        <path d="M18 42 Q50 20 82 42 Q80 70 50 86 Q20 70 18 42 Z" fill="none" />
        <Eye x={39} y={50} />
        <Eye x={61} y={50} />
        <circle cx="50" cy="78" r="3.8" fill={INK} stroke="none" />
      </g>
    ),
  },
  {
    id: "cat",
    name: { fr: "Chat", en: "Cat" },
    art: (
      <g {...line}>
        <path d="M22 44 L26 14 L46 32 Z" fill="#F29B3C" />
        <path d="M78 44 L74 14 L54 32 Z" fill="#FFFDF7" />
        <ellipse cx="50" cy="56" rx="31" ry="26" fill="#FFFDF7" />
        <path d="M21 50 Q22 32 44 31 Q46 42 36 48 Q28 52 21 50 Z" fill="#F29B3C" stroke="none" />
        <path d="M62 31 Q76 33 79 47 Q70 46 64 40 Z" fill="#2F2F35" stroke="none" />
        <ellipse cx="50" cy="56" rx="31" ry="26" fill="none" />
        <Eye x={39} y={53} />
        <Eye x={61} y={53} />
        <path d="M47 61 L53 61 L50 64.5 Z" fill="#F49A9A" strokeWidth={2} />
        <path d="M44 67 q3 3 6 0 q3 3 6 0" fill="none" strokeWidth={2.5} />
        <g strokeWidth={2}>
          <path d="M14 58 L28 60 M14 66 L28 64 M86 58 L72 60 M86 66 L72 64" />
        </g>
      </g>
    ),
  },
  {
    id: "frog",
    name: { fr: "Grenouille", en: "Frog" },
    art: (
      <g {...line}>
        <circle cx="32" cy="35" r="13" fill="#7BC86C" />
        <circle cx="68" cy="35" r="13" fill="#7BC86C" />
        <ellipse cx="50" cy="61" rx="35" ry="24" fill="#7BC86C" />
        <circle cx="32" cy="37" r="11" fill="#7BC86C" stroke="none" />
        <circle cx="68" cy="37" r="11" fill="#7BC86C" stroke="none" />
        <circle cx="32" cy="35" r="7.5" fill="#FFFFFF" />
        <circle cx="68" cy="35" r="7.5" fill="#FFFFFF" />
        <Eye x={33} y={36} r={3.6} />
        <Eye x={69} y={36} r={3.6} />
        <path d="M33 64 Q50 77 67 64" fill="none" />
        <g stroke="none">
          <Cheeks y={64} dx={26} />
        </g>
      </g>
    ),
  },
  {
    id: "panda",
    name: { fr: "Panda", en: "Panda" },
    art: (
      <g {...line}>
        <circle cx="27" cy="30" r="11" fill="#2F2F35" />
        <circle cx="73" cy="30" r="11" fill="#2F2F35" />
        <ellipse cx="50" cy="56" rx="31" ry="27" fill="#FFFDF7" />
        <ellipse cx="38" cy="53" rx="8" ry="11" fill="#2F2F35" stroke="none" transform="rotate(25 38 53)" />
        <ellipse cx="62" cy="53" rx="8" ry="11" fill="#2F2F35" stroke="none" transform="rotate(-25 62 53)" />
        <circle cx="39" cy="52" r="3.6" fill="#FFFFFF" stroke="none" />
        <circle cx="61" cy="52" r="3.6" fill="#FFFFFF" stroke="none" />
        <circle cx="39.5" cy="52.5" r="2" fill={INK} stroke="none" />
        <circle cx="61.5" cy="52.5" r="2" fill={INK} stroke="none" />
        <ellipse cx="50" cy="65" rx="5" ry="3.5" fill={INK} stroke="none" />
        <path d="M45 71 q5 4 10 0" fill="none" strokeWidth={2.5} />
        <g stroke="none">
          <Cheeks y={66} dx={20} />
        </g>
      </g>
    ),
  },
];

/** Background colours a profile can pick (fixed illustration palette). */
export const PROFILE_COLORS = ["#F6C6A8", "#F4D58D", "#BFE3B4", "#A8D8E8", "#C9C2F0", "#F5B8CF", "#E3D3C0", "#B8E0D2"];

export const findAnimal = (id: string) => ANIMALS.find((a) => a.id === id) ?? ANIMALS[0];
