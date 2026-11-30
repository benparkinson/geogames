---
name: new-game
description: Add a new game type (a new quiz on the home page) end to end, from its name, icon, difficulty section and a description of how it plays. Use for "add a game where ...", "new game type", "make a game that ...".
argument-hint: <name> | icon: <drawing idea or "placeholder"> | extra difficult: yes/no | <how the game works>
---

# Add a game type

The root `CLAUDE.md` ("Game types") gives the four steps; the backend and `client/` `CLAUDE.md` files explain each. This skill adds the decisions to take first and every other file a game touches, which those lists leave out.

## 1. Inputs

From the argument, get:
- **Name**: the player-facing name (two or three words, title case, unlike any existing name in `client/src/games/names.ts`).
- **Icon**: a description of a drawing, or `placeholder`.
- **Extra difficult**: yes or no. Yes puts the game in the home page's "Extra difficult" section and keeps it out of the daily challenge.
- **How it works**: what the map shows, what the player names, and what the hints reveal.

Ask with `AskUserQuestion` only for what is missing or ambiguous, all in one call. Everything else is your decision: record it in the plan or the PR description.

## 2. Design (decide before writing code)

Read the closest existing family in the backend `CLAUDE.md` ("Game families") and `client/CLAUDE.md` ("Game families"), then decide:

| Decision | Where it goes |
|---|---|
| `GameType` constant, `<SUBJECT>S_BY_<CLUE>` (e.g. `COUNTRIES_BY_RIVERS`). It is stored in the database by name: never rename it later. | `model/GameType` |
| `answerCount` (things to name), `hintCount`, `guessLimit` (5 unless there's a reason), `PlaceKind`, `extraDifficult`, `firstHintIsContinent` | `GameType` constructor |
| The answers come from the countries, rivers or lakes list (`PlaceKind`) | if not, see "Size" |
| The round record: an existing one (`CountryShapeRound`, `RiverRound`, `CountryPairRound`, ...) or a new one in `model/` | `GameData` |
| The subject id, shared with the other types about the same thing (`country:<name>`, `river:<QID>`, `lake:<QID>`, `pair:<A>\|<B>`), so a Mixed game never asks about one thing twice | `model/SubjectIds` |
| The eligibility rule (which subjects make a fair round), with the reason for each threshold | `helper/<X>Eligibility` |
| Hints, one builder each, from the vaguest to the most revealing; none may contain a word of the answer | the frontend module |
| `hasClues`: true when the answers are places the map doesn't show | the frontend module |
| `prompt`: one question naming what and how many ("Which country has these rivers?") | the component |
| The map: blank while playing (`blankMap`) or relief; what the end of the round reveals | the `*Map.tsx` |
| Home page position: the end of its section unless the user says otherwise | `GAME_MODULES` |

### Size

- **Existing data and an existing `PlaceKind`** (a new variant of a family, like Coastlines was of the country shapes): the three release PRs below. Go to step 3 and do the backend PR first.
- **New data** (a new loader and `processed/` files) **or a new kind of answer** (mountains, cities as answers: a new `PlaceKind`, `KnownPlaceNames`, a `GET /api/<kind>` name list, `useGuessList` and `usePlaceClues` support): run `/write-plan` instead of coding. Its PRs: 1. the loader and processed data with its service and `ProcessedDataIT` checks, but no `GameType` (the loaders `CLAUDE.md`; `scripts/measure-heap.sh`; a credit on the credits page for a new source); 2. a new name list, if any; then the three release PRs below. Then stop and report the plan.

**The backend and the frontend deploy separately**, so a game is released in three PRs, each merged after the one before is deployed: 1. the backend, with the type marked `Trait.NEW` (Mixed games use only the types the client lists, and `NEW` keeps it out of the daily); 2. the frontend; 3. a one-line backend PR removing `NEW`. Never merge the frontend first: its home card would get a 400. If `model/GameType.java` has no `Trait.NEW` yet, stop and tell the user: a new type would reach Mixed games and the daily before its frontend is live.

## 3. Build it

Work on a worktree as `/ship-plan` describes (steps 2 to 6: worktree, checks, draft PR, stop), one release PR per session. The backend PR is "Backend", "The game list", "Backend tests" and the `api-shapes.json` regeneration; the frontend PR is everything else (it is based on `main` once the backend is deployed). The files, in order:

**Backend** (`src/main/java/com/parkinson/benjamin/geogames/`)
- `model/GameType.java`: the constant (at the end), with `Trait.NEW`.
- `model/<X>Round.java` if new, implementing `GameData`.
- `service/<X>RoundGenerator.java` (extend `SubjectRoundGenerator` for a one-subject round), or another `@Bean` in the family's `config/*GamesConfig`.
- `helper/<X>Eligibility.java` and its test.
- `service/RoundContinents.java`: a case for a new round record (otherwise Easy fails at run time; only `GameApiIT` catches it).

**The game list** (`client/src/test/game-types.json`)
- One line in `client/src/test/game-types.json`, at the game's home page position. The Java, Vitest and Playwright tests that need the list of games read it, so none of them is edited by hand. The backend PR adds the line with `"frontendPending": true` (Vitest and Playwright skip it); the frontend PR removes that field.

**Backend tests** (`src/test/java/com/parkinson/benjamin/geogames/`)
- `model/GameTypeTest.java`: only with `firstHintIsContinent`, `easyDropsTheContinentHint...`.
- `service/RoundRebuildIT.everyRound`: one case (a compile error points at it).
- `service/RoundContinentsTest.java` for a new record; a generator test like `CountryRiversRoundGeneratorTest`.
- The last release PR (removing `NEW`) lets a non-extra-difficult type into the daily rotation: seeded daily tests (`service/daily/`) may pick different rounds. Update their expectations; don't change the picker.

**Contract**: regenerate `client/src/test/api-shapes.json` (root `CLAUDE.md`, "Contract test"), then add `make<X>Round()` / `make<X>RoundData()` to `client/src/test/fixtures.ts` and the type to `roundFixtures()` in `client/src/api/contract.test.ts`.

**Frontend** (`client/src/`)
- `games/names.ts`: the name in `GAME_NAMES`.
- `games/<family>/<x>.ts`: the module, `defineGame<RoundType>({type, description, Icon, extraDifficult?, hasClues?, Component, answers})`. `description` is one short sentence for the home card.
- The component on `PlaceGame` (or the family's `make<Family>Game`), `model.ts` types, the hint builders (in the family's `*Hints.ts`) and the `*Map.tsx` + `*MapWrapper.tsx` pair on `map/GameMap`. Map styles go in `map/constants.ts` or `map/palette.ts`, never a raw colour in a component.
- Tests next to each: the module (answers, hints), the map (with `test/leafletMock`), and `games/hintLeaks.test.ts` when a hint shows text from the data.
- `games/registry.ts`: the module in `GAME_MODULES`. `games/registry.test.ts`: an `answers` test (its ordered lists, and the arrow-key order in `HomePage.test.tsx`, come from `game-types.json`).
- `games/landing.ts` (slug = the name in kebab case; title ≤ 60 characters, description ≤ 155; `howToPlay` with `CLUES` when `hasClues`, `HINTS`, and never a hint count or guess limit), `client/public/sitemap.xml` and `client/public/llms.txt` (`seoFiles.test.ts` checks them).

**Icon** (`client/src/ui/gameIcons.tsx`, re-exported from `ui/icons.ts`)
- Drawn: `export const <Name>Icon = gameIcon("<Name>Icon", [...])` on the 40×40 grid in the style of its neighbours: 2.25 strokes, round caps, at most three paths, `DASH` for borders, `filled: true` for a dot. Keep it legible at 1em.
- Placeholder: use `PlaceholderGameIcon`. Say in the PR description that the icon is a placeholder.

**Browser tests** (`e2e/`)
- The specs that play or list every game read `game-types.json`: nothing to add.
- `fixtures.ts` `Api.round` finds the answers in the round JSON by field name (`river`, `countries`, `lake`, `country`). A record whose answers are in another field needs a branch there.

**Docs**: one line for the new game in the family's paragraph of the backend and `client/` `CLAUDE.md` (what it shows, its record, anything non-obvious). Nothing that the code says.

## 4. Check

`bash scripts/check-java.sh`, `bash scripts/check-frontend.sh`, and `bash scripts/check-it.sh -Dit.test='GameApiIT,RoundRebuildIT,ApiContractIT,ProcessedDataIT'` (the last after regenerating the contract). Run `bash scripts/measure-heap.sh` if the game caches anything new. Then `/ship-plan` step 5: a draft PR whose description lists the design decisions from step 2.
