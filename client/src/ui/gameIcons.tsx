import type { IconComponent } from "./icons";

/** One path of a game icon: a stroke of the given width (optionally dashed), or a filled shape. */
type IconPath = { d: string; width?: number; dash?: string; filled?: boolean };

/** Builds a game icon from its paths on a 40×40 grid, with the same props as the other icons. */
function gameIcon(name: string, paths: IconPath[]): IconComponent {
  const GameIcon: IconComponent = ({ color = "currentColor", size = "1em", title, className, ...rest }) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      width={size}
      height={size}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {paths.map((p) =>
        p.filled ? (
          <path key={p.d} d={p.d} fill={color} stroke="none" />
        ) : (
          <path key={p.d} d={p.d} fill="none" stroke={color} strokeWidth={p.width ?? 2.25} strokeDasharray={p.dash} />
        ),
      )}
    </svg>
  );
  GameIcon.displayName = name;
  return GameIcon;
}

const DASH = "5 3.5 0.01 3.5";

export const TripointIcon = gameIcon("TripointIcon", [
  { d: "M5 20a15 15 0 1 0 30 0a15 15 0 1 0 -30 0Z" },
  { d: "M20 20 18 13 21 5M20 20 13 22 7 27.5M20 20 27 23 33 27.5" },
  { d: "M16.8 20a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0Z", filled: true },
]);

export const CitiesIcon = gameIcon("CitiesIcon", [
  { d: "M5 9l10-4 10 4 10-4v26l-10 4-10-4-10 4Z" },
  { d: "M15 5v26M25 9v26" },
  {
    d: "M7.6 17a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0ZM17.6 25a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0ZM27.6 14a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0Z",
    filled: true,
  },
]);

export const MergedCountriesIcon = gameIcon("MergedCountriesIcon", [
  { d: "M5 11 15 7l8 4 1 13-7 8-10-2-3-9Z" },
  { d: "M16 14l10-5 9 5v12l-7 8-10-2-2-8Z" },
]);

/** The Merged Countries shapes, smaller, with a "3" in the bottom right corner. */
export const MergedCountriesTrioIcon = gameIcon("MergedCountriesTrioIcon", [
  { d: "M4 9 12 6l6 3 1 10-6 6-7-1-3-7Z" },
  { d: "M13 11l8-4 7 4v10l-6 6-8-1-1-7Z" },
  { d: "M29 26h6l-3.5 4a3.5 3.5 0 1 1-3 5.5", width: 2 },
]);

export const NeighboursIcon = gameIcon("NeighboursIcon", [
  { d: "M7 11h7a4 4 0 1 1 8 0h7v7a4 4 0 1 1 0 8v7H7v-7a4 4 0 1 0 0-8Z" },
  { d: "M15.5 18.5a2.5 2.5 0 1 1 3.5 2.3c-1 .5-1 1.2-1 2.2", width: 2 },
  { d: "M16.7 26.5a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0Z", filled: true },
]);

export const FollowTheRiverIcon = gameIcon("FollowTheRiverIcon", [
  { d: "M13 4v32M27 4v32", width: 2, dash: DASH },
  { d: "M3 22c3-5 8-5 11 0s8 5 11 0 8-5 11 0", width: 3 },
]);

export const LandBordersIcon = gameIcon("LandBordersIcon", [
  { d: "M7 31 6 18l8-9 10 2 7-4 4 11-2 8", dash: DASH },
  { d: "M16.6 20a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0Z", filled: true },
]);

export const WaterwaysIcon = gameIcon("WaterwaysIcon", [
  { d: "M5 29a8 5 0 1 0 16 0a8 5 0 1 0-16 0Z" },
  { d: "M34 5c-3 5-2 9-7 12s-9 4-12 7M21 5c-1 5 2 9 6 12" },
  { d: "M10 29c1-1 2-1 3 0s2 1 3 0", width: 1.75 },
]);

export const CoastlineIcon = gameIcon("CoastlineIcon", [
  { d: "M12 4c3 4-2 7 2 10s6 3 4 7 3 5 7 6 4 5 5 9" },
  { d: "M24 10c2-1.5 4-1.5 6 0s4 1.5 6 0M27 19c1.5-1 3-1 4.5 0s3 1 4.5 0", width: 2 },
]);

/** For a game whose own icon isn't drawn yet. */
export const PlaceholderGameIcon = gameIcon("PlaceholderGameIcon", [
  { d: "M12 7h16a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V12a5 5 0 0 1 5-5Z", dash: DASH },
  { d: "M16 16a4 4 0 1 1 6 3.5c-1.3.8-2 1.6-2 3" },
  { d: "M18.6 27.5a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0Z", filled: true },
]);

export const RandomIcon = gameIcon("RandomIcon", [
  { d: "M12 7h16a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V12a5 5 0 0 1 5-5Z" },
  {
    d: "M11.7 14a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0ZM23.7 14a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0ZM17.7 20a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0ZM11.7 26a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0ZM23.7 26a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0Z",
    filled: true,
  },
]);

export const RiverShapesIcon = gameIcon("RiverShapesIcon", [
  { d: "M12 4c-2 6 11 8 9 14s-11 8-9 16M19 4c-2 6 11 8 9 14s-11 8-9 16" },
]);

export const LakeIcon = gameIcon("LakeIcon", [
  { d: "M8 18c0-7 8-11 15-9s10 6 9 13-5 9-12 9-12-6-12-13Z" },
  { d: "M14 18c2-1.5 4-1.5 6 0s4 1.5 6 0M17 24c1.5-1 3-1 4.5 0s3 1 4.5 0", width: 2 },
]);

export const BorderShapeIcon = gameIcon("BorderShapeIcon", [
  { d: "M6 32c5-3 4-10 10-11s6 3 9-4 5-9 9-11", width: 2.5, dash: DASH },
  {
    d: "M3.4 32a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0ZM31.4 6a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z",
    filled: true,
  },
]);

/** A flame, marking the extra difficult games. */
export const ExtraDifficultIcon = gameIcon("ExtraDifficultIcon", [
  { d: "M21 4c1 7 11 11 11 21a12 11 0 0 1-24 0c0-5 2-8 5-11 0 4 2 6 4 6 3-5 1-10 4-16Z", width: 3 },
]);
