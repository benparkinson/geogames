import { useMessages } from "../i18n/useMessages";
import { creationErrorMessage } from "../api/http";
import PageShell from "../components/PageShell";
import DifficultyToggle from "../components/DifficultyToggle";
import Ticket, { ticketDate } from "../components/Ticket";
import WelcomeCard from "../intro/WelcomeCard";
import { Button, Notice, Spinner } from "../ui";
import { useNowSeconds } from "./useNowSeconds";
import { useStartDaily } from "./useStartDaily";

export default function DailyIntro(): React.JSX.Element {
  const messages = useMessages();
  const m = messages.daily;
  const { play, isPending, error } = useStartDaily();
  const nowSeconds = useNowSeconds();

  return (
    <PageShell bare>
      <WelcomeCard />
      <Ticket stripTag="h1" meta={nowSeconds === null ? null : ticketDate(new Date(nowSeconds * 1000), messages.date)}>
        <h2 className="gg-ticket__heading">{messages.dailyCard.heading}</h2>
        <p className="gg-daily__text">{m.intro}</p>
        <div className="gg-daily__block">
          <DifficultyToggle />
        </div>
        <div aria-live="polite" className="gg-daily__status">
          {!!error && !isPending && <Notice>{creationErrorMessage(error, m.startError)}</Notice>}
        </div>
        <Button variant="primary" block arrow className="gg-ticket__action" onClick={play} disabled={isPending}>
          {isPending ? (
            <>
              <Spinner size="sm" decorative /> {m.starting}
            </>
          ) : (
            m.start
          )}
        </Button>
      </Ticket>
    </PageShell>
  );
}
