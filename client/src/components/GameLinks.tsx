import Link from "next/link";
import { LANDING_TYPES, landingPath, type LandingType } from "../games/landing";
import { useMessages } from "../i18n/useMessages";
import { gameName } from "../games/names";

/** A link to every game's landing page, but for `except`. */
export default function GameLinks({
  className,
  except,
}: {
  className: string;
  except?: LandingType;
}): React.JSX.Element {
  const m = useMessages();
  return (
    <ul className={className}>
      {LANDING_TYPES.filter((type) => type !== except).map((type) => (
        <li key={type}>
          {/* No prefetch: a footer on every page would fetch every landing page. */}
          <Link href={landingPath(type)} prefetch={false}>
            {gameName(m, type)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
