import { useId, useState } from "react";
import { useSetInitials } from "../api/challenges";
import { hasStatus } from "../api/http";
import { Button, Notice, Spinner } from "../ui";

const MAX_LENGTH = 3;
/** Must match the server's allowlist (`service/challenge/Initials`). */
const NOT_ALLOWED = /[^a-z.,'_!?&*-]/gi;

/** Arcade-style initials for a score near the top of a leaderboard. They are entered once: saving removes the box. */
export default function InitialsForm({ gameId }: { gameId: string }): React.JSX.Element | null {
  const inputId = useId();
  const [value, setValue] = useState("");
  const save = useSetInitials(gameId);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    save.reset();
    // Phone keyboards type curly apostrophes.
    const allowed = e.currentTarget.value.replace(/[\u2018\u2019]/g, "'").replace(NOT_ALLOWED, "");
    setValue(allowed.slice(0, MAX_LENGTH).toUpperCase());
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (value && !save.isPending) save.mutate(value);
  }

  // Not left to the table refetch, so the box doesn't linger after a save.
  if (save.isSuccess) return null;

  return (
    <form className="gg-initials" onSubmit={handleSubmit}>
      <label className="gg-initials__label" htmlFor={inputId}>
        Your initials for the leaderboard
      </label>
      <div className="gg-initials__row">
        <input
          id={inputId}
          className="gg-input gg-mono"
          type="text"
          // Not "initials": that reads as a name field, which phones and password managers offer to fill.
          name="guess"
          maxLength={MAX_LENGTH}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          data-1p-ignore
          data-lpignore="true"
          value={value}
          onChange={handleChange}
        />
        <Button type="submit" variant="secondary" disabled={!value || save.isPending}>
          {save.isPending ? <Spinner size="sm" /> : "Save"}
        </Button>
      </div>
      <p className="gg-initials__caption gg-text-muted">So friends you challenge know who to beat.</p>
      {save.isError && (
        <Notice>
          {hasStatus(save.error, 400)
            ? "Those initials can't be used. Try others."
            : "Couldn't save your initials. Try again."}
        </Notice>
      )}
    </form>
  );
}
