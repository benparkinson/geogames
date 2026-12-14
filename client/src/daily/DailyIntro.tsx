import { creationErrorMessage } from "../api/http";
import PageShell from "../components/PageShell";
import DifficultyToggle from "../components/DifficultyToggle";
import Ticket, { ticketDate } from "../components/Ticket";
import WelcomeCard from "../intro/WelcomeCard";
import { Button, Notice, Spinner } from "../ui";
import { useNowSeconds } from "./useNowSeconds";
import { useStartDaily } from "./useStartDaily";

export default function DailyIntro(): React.JSX.Element {
  const { play, isPending, error } = useStartDaily();
  const nowSeconds = useNowSeconds();

  return (
    <PageShell bare>
      <WelcomeCard />
      <Ticket stripTag="h1" meta={nowSeconds === null ? null : ticketDate(new Date(nowSeconds * 1000))}>
        <h2 className="gg-ticket__heading">Today&apos;s five</h2>
        <p className="gg-daily__text">
          Five geography puzzles from a variety of game modes. Each hint costs 2 points and each wrong guess costs 1.
        </p>
        <div className="gg-daily__block">
          <DifficultyToggle />
        </div>
        <div aria-live="polite" className="gg-daily__status">
          {!!error && !isPending && (
            <Notice>{creationErrorMessage(error, "Couldn't start. The server may be down. Try again.")}</Notice>
          )}
        </div>
        <Button variant="primary" block arrow className="gg-ticket__action" onClick={play} disabled={isPending}>
          {isPending ? (
            <>
              <Spinner size="sm" decorative /> Starting…
            </>
          ) : (
            "Start"
          )}
        </Button>
      </Ticket>
    </PageShell>
  );
}
