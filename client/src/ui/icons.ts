// The only file that imports react-bootstrap-icons (ESLint enforces it). Icons are named by meaning, so a redesign
// swaps a glyph here and nowhere else.
import type { Icon } from "react-bootstrap-icons";

export type IconComponent = Icon;

export {
  ArrowUp as BearingIcon,
  GearFill as SettingsIcon,
  CalendarCheck as DailyIcon,
  Clock as ClockIcon,
  People as FriendChallengeIcon,
  CheckLg as FoundIcon,
  CupHot as SupportIcon,
  EyeFill as RevealIcon,
  Globe as ContinentIcon,
  LightningChargeFill as StreakIcon,
  ShareFill as ShareIcon,
  X as CloseIcon,
  XLg as OutOfLivesIcon,
  XLg as WrongIcon,
  ArrowRight as NextIcon,
} from "react-bootstrap-icons";

// The hint and life tokens are our own drawings.
export { HintIcon, LifeIcon } from "./tokenIcons";

// The game icons are our own drawings, not Bootstrap glyphs.
export {
  BorderShapeIcon,
  CitiesIcon,
  CoastlineIcon,
  ExtraDifficultIcon,
  FollowTheRiverIcon,
  LakeIcon,
  LandBordersIcon,
  MergedCountriesIcon,
  MergedCountriesTrioIcon,
  NeighboursIcon,
  PlaceholderGameIcon,
  RandomIcon,
  RiverShapesIcon,
  TripointIcon,
  WaterwaysIcon,
} from "./gameIcons";
