import { findAnimal } from "./animals";

interface Props {
  avatar: string;
  color: string;
  /** Local photo (only for profiles that set one on this phone). */
  photo?: string;
  size?: number;
  className?: string;
}

export function Avatar({ avatar, color, photo, size = 48, className = "" }: Props) {
  if (photo)
    return (
      <img
        src={photo}
        alt=""
        width={size}
        height={size}
        className={`shrink-0 rounded-full object-cover ${className}`}
        style={{ width: size, height: size, boxShadow: `0 0 0 3px ${color}` }}
      />
    );
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden>
      <circle cx="50" cy="50" r="50" fill={color} />
      <g transform="translate(5 6) scale(0.9)">{findAnimal(avatar).art}</g>
    </svg>
  );
}
