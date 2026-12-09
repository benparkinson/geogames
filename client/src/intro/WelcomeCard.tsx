import { Button, Notice, Spinner } from "../ui";
import { useIntroEntry, writeIntro } from "./introStorage";
import { useStartIntro } from "./useStartIntro";

/** Offers the intro round to a browser that has neither started nor dismissed it. */
export default function WelcomeCard(): React.JSX.Element | null {
  const entry = useIntroEntry();
  const { start, isPending, errorMessage } = useStartIntro();

  if (entry !== null) return null;

  return (
    <section className="gg-card gg-welcome" aria-labelledby="gg-welcome-heading">
      <h2 id="gg-welcome-heading" className="gg-welcome__heading">
        New here?
      </h2>
      <p className="gg-welcome__text">Five &apos;easy&apos; rounds to learn how it works.</p>
      {errorMessage !== null && !isPending && <Notice>{errorMessage}</Notice>}
      <div className="gg-welcome__actions">
        {/* Not just "Start": the daily's own Start button is right below this card. */}
        <Button variant="primary" onClick={start} disabled={isPending}>
          {isPending ? (
            <>
              <Spinner size="sm" decorative /> Starting…
            </>
          ) : (
            "Try the intro"
          )}
        </Button>
        <Button variant="secondary" onClick={() => writeIntro({ v: 1, status: "dismissed" })} disabled={isPending}>
          No thanks
        </Button>
      </div>
    </section>
  );
}
