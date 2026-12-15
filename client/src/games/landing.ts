import { en } from "../i18n/messages/en";
import type { GameTypeName } from "./names";

/** A game with its own landing page: every game but Mixed. */
export type LandingType = Exclude<GameTypeName, "RANDOM">;

/** The page's metadata: English only, as it is read at build time (translated page metadata is out of scope). */
interface LandingMeta {
  /** The game's name in kebab-case. It is a public URL: don't change it. */
  slug: string;
  /** The `<title>`, at most 60 characters. */
  title: string;
  /** The meta description, at most 155 characters. */
  description: string;
}

/**
 * The words of a game's landing page, `/play/<slug>`. The game's name comes from `GAME_NAMES`. The page itself
 * shows `heading`, `intro` and `howToPlay` from the active language's `landingPages` messages; `LANDING` has the
 * English ones.
 */
export interface Landing extends LandingMeta {
  /** The page's h1: the game and the task. */
  heading: string;
  intro: readonly string[];
  /** Never states hint counts or guess limits, which change. */
  howToPlay: readonly string[];
}

const META: Record<LandingType, LandingMeta> = {
  TRIPOINT: {
    slug: "tripoints",
    title: "Tripoints: how to play | Geoggernaut",
    description:
      "A free map quiz about tripoints: a pin marks where three borders meet. Can you name all three countries?",
  },
  COUNTRIES_BY_CITIES: {
    slug: "city-map",
    title: "City Map: how to play | Geoggernaut",
    description:
      "A free city map quiz: every dot is a city, sized by its population. Name the country from the pattern.",
  },
  MERGED_COUNTRIES: {
    slug: "merged-countries",
    title: "Merged Countries: how to play | Geoggernaut",
    description:
      "Two neighbouring countries are fused into a single shape with no border between them. Can you name both?",
  },
  COUNTRIES_BY_NEIGHBOURS: {
    slug: "missing-country",
    title: "Missing Country: how to play | Geoggernaut",
    description: "The map shows a country's neighbours and leaves a gap where it should be. Which country is missing?",
  },
  RIVERS_BY_COUNTRIES: {
    slug: "follow-the-river",
    title: "Follow the River: how to play | Geoggernaut",
    description: "A river quiz: see the outlines of every country one river flows through, then name the river.",
  },
  COUNTRIES_BY_LAND_BORDERS: {
    slug: "land-borders",
    title: "Land Borders: how to play | Geoggernaut",
    description:
      "Only the land borders of a country are drawn, with no coast and no neighbours. Can you tell which it is?",
  },
  COUNTRIES_BY_RIVERS: {
    slug: "waterways",
    title: "Waterways: how to play | Geoggernaut",
    description: "A map of rivers and lakes with the borders taken away. Can you name the country they run through?",
  },
  COUNTRIES_BY_COASTLINE: {
    slug: "coastlines",
    title: "Coastlines: how to play | Geoggernaut",
    description: "Guess the country from its coastline alone. A free geography quiz of bays, peninsulas and islands.",
  },
  RIVERS_BY_SHAPE: {
    slug: "river-shapes",
    title: "River Shapes: how to play | Geoggernaut",
    description:
      "A hard river quiz: one river's course on a blank map, with no countries around it. Which river is it?",
  },
  LAKES_BY_SHAPE: {
    slug: "lake-shapes",
    title: "Lake Shapes: how to play | Geoggernaut",
    description: "A hard lake quiz: the outline of a single lake on a blank map. Can you name it from its shape?",
  },
  BORDERS_BY_SHAPE: {
    slug: "border-shapes",
    title: "Border Shapes: how to play | Geoggernaut",
    description:
      "A hard border quiz: one line on the map divides two countries. Name both from the shape of the border.",
  },
  MERGED_COUNTRIES_TRIO: {
    slug: "merged-countries-trio",
    title: "Merged Countries Trio: how to play | Geoggernaut",
    description:
      "A hard map quiz: three neighbouring countries are fused into one shape with no borders inside. Can you name all three?",
  },
};

export const LANDING = Object.fromEntries(
  (Object.keys(META) as LandingType[]).map((type) => [type, { ...META[type], ...en.landingPages[type] }]),
) as unknown as Record<LandingType, Landing>; // `Object.fromEntries` types its keys as strings

/** The path of a game's landing page. */
export function landingPath(type: LandingType): string {
  return `/play/${LANDING[type].slug}`;
}

/** Every game with a landing page, in the home page's order. */
export const LANDING_TYPES = Object.keys(LANDING) as LandingType[];
