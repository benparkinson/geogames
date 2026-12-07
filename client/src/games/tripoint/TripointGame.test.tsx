import { QueryClientProvider } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { countryNames, makeRoundProps, makeTripointData } from "../../test/fixtures";
import { mockFetch } from "../../test/fetchMock";
import { renderWithClient } from "../../test/render";
import TripointGame from "./TripointGame";
import { hintedCountries, type TripointRoundData } from "./model";
import { takeHint } from "../../test/takeHint";

vi.mock("./TripointMapWrapper", () => ({
  default: ({
    data,
    gameOver,
    gaveUp,
    hintsUsed,
    foundAtHint,
    found,
  }: {
    data: TripointRoundData;
    gameOver: boolean;
    gaveUp: boolean;
    hintsUsed: number;
    foundAtHint?: string[][];
    found?: string[];
  }) => (
    <div data-testid="map" data-game-over={String(gameOver)} data-gave-up={String(gaveUp)}>
      {(data.outlineFound ? (found ?? []) : []).map((name) => (
        <span key={name} data-testid="found-border">
          {name}
        </span>
      ))}
      {hintedCountries(data.hintOrder, hintsUsed, foundAtHint).map((name) => (
        <span key={name} data-testid="hint-border">
          {name}
        </span>
      ))}
    </div>
  ),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

function renderTripoint(tripoint = makeTripointData(), round = makeRoundProps()) {
  const submitAnswer = vi.fn();
  const view = renderWithClient(
    <TripointGame data={tripoint} round={round} answerCount={3} submitAnswer={submitAnswer} />,
  );
  return { ...view, tripoint, submitAnswer };
}

// Once the country list loads the input is a combobox, not a textbox.
const input = () => screen.getByLabelText("Country name…");

async function guess(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(input(), text + "{Enter}");
}

describe("Tripoint guessing", () => {
  it("prompts for the number of countries", () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    renderTripoint();

    expect(screen.getByText("Which 3 countries meet at this point?")).toBeInTheDocument();
  });

  it("accepts names, any case, and aliases, and reports CORRECT after the third", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    const user = userEvent.setup();
    const { submitAnswer } = renderTripoint();

    await guess(user, "Belgium");
    await guess(user, "holland");
    expect(submitAnswer).not.toHaveBeenCalled();

    await guess(user, "GERMANY");
    expect(submitAnswer).toHaveBeenCalledWith({
      answerState: "CORRECT",
      hintsUsed: 0,
      wrongGuesses: 0,
      answersFound: 3,
    });
  });

  it("treats a country that is not part of the tripoint as wrong", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    renderTripoint();

    await guess(userEvent.setup(), "France");

    expect(screen.getByText("France")).toBeInTheDocument();
  });

  it("says how far the nearest country you still need is after a wrong guess", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    const { client } = renderTripoint(makeTripointData(), makeRoundProps({ hasClues: true, difficulty: "NORMAL" }));
    await waitFor(() => expect(client.getQueryData(["placeNames", "countries"])).toBeDefined());

    await guess(userEvent.setup(), "France");

    expect(screen.getByText(/[\d,]+ km (north|south|east|west)/)).toBeInTheDocument();
  });

  it("gives no clue in Hard mode", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    const { client } = renderTripoint(makeTripointData(), makeRoundProps({ hasClues: true, difficulty: "HARD" }));
    await waitFor(() => expect(client.getQueryData(["placeNames", "countries"])).toBeDefined());

    await guess(userEvent.setup(), "France");

    expect(screen.getByText("France")).toBeInTheDocument();
    expect(screen.queryByText(/ km /)).not.toBeInTheDocument();
  });

  it("holds a guess back until the country list has loaded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderTripoint();

    await guess(userEvent.setup(), "Atlantis");

    expect(screen.getByText("Still loading the names. Try again in a moment.")).toBeInTheDocument();
  });

  it("rejects a name that is not a country once the list has loaded, and accepts aliases", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    const user = userEvent.setup();
    const { client } = renderTripoint();
    await waitFor(() => expect(client.getQueryData(["placeNames", "countries"])).toBeDefined());

    await guess(user, "Atlantis");
    expect(screen.getByText(/We don't recognise "Atlantis"/)).toBeInTheDocument();

    await user.clear(input());
    await guess(user, "Deutschland");
  });
});

describe("Tripoint aliases", () => {
  it("counts a country once when it is guessed by alias and then by name", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    const user = userEvent.setup();
    renderTripoint();

    await guess(user, "Deutschland");
    expect(screen.getByRole("group", { name: "Answers: 1 of 3 found" })).toBeInTheDocument();
    await guess(user, "Germany");

    expect(screen.getByText("You've already guessed Germany.")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Answers: 1 of 3 found" })).toBeInTheDocument();
  });

  it("shows a country found by alias under its own name", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    renderTripoint();

    await guess(userEvent.setup(), "holland");

    const slots = screen.getByRole("group", { name: "Answers: 1 of 3 found" });
    expect(slots).toHaveTextContent("Netherlands");
    expect(slots).not.toHaveTextContent("holland");
  });
});

describe("Tripoint hints", () => {
  it("shows one more country border per hint until none are left", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    vi.spyOn(Math, "random").mockReturnValue(0);
    const user = userEvent.setup();
    renderTripoint();
    expect(screen.queryAllByTestId("hint-border")).toHaveLength(0);

    await takeHint(user);
    expect(screen.getAllByTestId("hint-border").map((e) => e.textContent)).toEqual(["Belgium"]);

    await takeHint(user);
    expect(screen.getAllByTestId("hint-border").map((e) => e.textContent)).toEqual(["Belgium", "Netherlands"]);

    await takeHint(user);
    expect(screen.getAllByTestId("hint-border").map((e) => e.textContent)).toEqual([
      "Belgium",
      "Netherlands",
      "Germany",
    ]);
    expect(screen.getByRole("button", { name: "No hints left" })).toBeDisabled();
  });

  it("says in the panel that a missing country is outlined", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderTripoint();

    await takeHint(userEvent.setup());

    expect(screen.getByText("A missing country is outlined on the map")).toBeInTheDocument();
  });

  it("names the outlined country once the player has found the rest", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    vi.spyOn(Math, "random").mockReturnValue(0);
    const user = userEvent.setup();
    renderTripoint();
    await guess(user, "Belgium");
    await guess(user, "Netherlands");

    await takeHint(user);
    expect(screen.getByText("A missing country is outlined on the map")).toBeInTheDocument();

    await takeHint(user);
    expect(screen.getByText("Outlined on the map: Belgium, which you've already found")).toBeInTheDocument();
  });

  it("never shows the same country twice", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const user = userEvent.setup();
    renderTripoint();

    await takeHint(user);
    await takeHint(user);

    const shown = screen.getAllByTestId("hint-border").map((e) => e.textContent);
    expect(new Set(shown).size).toBe(2);
  });

  it("does not modify the tripoint object it was given", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { tripoint } = renderTripoint();
    const before = structuredClone(tripoint);

    await takeHint(userEvent.setup());

    expect(tripoint).toEqual(before);
  });

  it("keeps the same hint order when the round data is refetched", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    vi.spyOn(Math, "random").mockReturnValue(0);
    const user = userEvent.setup();
    const { rerender, client } = renderTripoint();
    await takeHint(user);

    rerender(
      <QueryClientProvider client={client}>
        <TripointGame data={makeTripointData()} round={makeRoundProps()} answerCount={3} submitAnswer={vi.fn()} />
      </QueryClientProvider>,
    );

    expect(screen.getAllByTestId("hint-border").map((e) => e.textContent)).toEqual(["Belgium"]);
  });
});

describe("Tripoint on Easy", () => {
  it("outlines each country as it is named, and shows no continent", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    renderTripoint(makeTripointData(), makeRoundProps({ difficulty: "EASY" }));
    expect(screen.queryByText(/Continent/)).not.toBeInTheDocument();
    expect(screen.queryAllByTestId("found-border")).toHaveLength(0);

    await guess(userEvent.setup(), "holland");

    expect(screen.getAllByTestId("found-border").map((e) => e.textContent)).toEqual(["Netherlands"]);
  });

  it("outlines nothing for a named country on Normal", async () => {
    mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
    renderTripoint();

    await guess(userEvent.setup(), "Belgium");

    expect(screen.queryAllByTestId("found-border")).toHaveLength(0);
  });
});
