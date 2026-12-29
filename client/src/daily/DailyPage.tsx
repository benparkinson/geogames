import { useMessages } from "../i18n/useMessages";
import { useEffect } from "react";
import { hasStatus } from "../api/http";
import { useRound } from "../api/games";
import { FINISHED } from "../games/common/Model";
import GameRoundPage from "../games/common/GameRoundPage";
import LoadingSpinner from "../components/LoadingSpinner";
import DailyIntro from "./DailyIntro";
import DailyResults from "./DailyResults";
import { clearDaily, DailyEntry, entryFor, useDailyEntry, writeDaily } from "./dailyStorage";
import { recordFinished } from "./dailyStreak";
import { resultFromGame } from "./result";
import { shareText } from "./shareText";
import { useToday } from "./useToday";

/**
 * Shows the player's game and keeps their entry up to date: the result and the game's difficulty once it is
 * finished, and no entry if the server has deleted the game. A finished game is the Daily page itself; one the
 * server has deleted still shows the stored result, with no round table.
 */
function Game({ entry }: { entry: DailyEntry }): React.JSX.Element {
  const messages = useMessages();
  const first = useRound(entry.gameId, 0);
  const game = first.data;
  const gone = hasStatus(first.error, 404);
  const hasResult = entry.result !== undefined;

  useEffect(() => {
    // One write: the result and the setting together, so two writes from one stale entry can't overwrite each other.
    if (game?.gameResult.gameState === FINISHED && !hasResult) {
      writeDaily({ ...entry, difficulty: game.difficulty, result: resultFromGame(game.gameResult) });
      recordFinished(entry.date);
    }
  }, [game, hasResult, entry]);

  useEffect(() => {
    // The game is deleted about a day after it is made. A finished entry keeps its result for sharing.
    if (gone && !hasResult) clearDaily();
  }, [gone, hasResult]);

  if (gone && entry.result) {
    return (
      <DailyResults
        date={entry.date}
        difficulty={entry.difficulty}
        score={entry.result.score}
        maxScore={entry.result.maxScore}
        share={shareText({ date: entry.date, difficulty: entry.difficulty, result: entry.result }, messages)}
      />
    );
  }
  return <GameRoundPage gameId={entry.gameId} daily={{ date: entry.date }} />;
}

export default function DailyPage(): React.JSX.Element {
  const today = useToday();
  const stored = useDailyEntry();
  const entry = entryFor(stored, today);

  if (today === null) {
    return <LoadingSpinner fullPage className="gg-text-correct" />;
  }
  if (entry === null) {
    return <DailyIntro />;
  }
  return <Game entry={entry} />;
}
