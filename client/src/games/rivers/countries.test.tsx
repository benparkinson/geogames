import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { mockFetch } from "../../test/fetchMock";
import { makeRiverRoundData, makeRoundProps, riverNames } from "../../test/fixtures";
import { renderWithClient } from "../../test/render";
import countries from "./countries";
import type { Country } from "../common/country";
import { takeHint } from "../../test/takeHint";

vi.mock("./RiverCountriesMapWrapper", () => ({
  default: ({ gameOver, hintsUsed }: { gameOver: boolean; hintsUsed: number }) => (
    <div data-testid="map" data-game-over={String(gameOver)} data-hints-used={hintsUsed} />
  ),
}));

function renderGame(round: Parameters<typeof makeRoundProps>[0] = {}, data = makeRiverRoundData()) {
  const submitAnswer = vi.fn();
  const Component = countries.Component;
  mockFetch([{ url: /\/api\/rivers$/, body: riverNames }]);
  renderWithClient(
    <Component
      data={data}
      round={makeRoundProps({ hintCount: 3, ...round })}
      answerCount={1}
      submitAnswer={submitAnswer}
    />,
  );
  return { submitAnswer };
}

const input = () => screen.getByLabelText("River name…");

describe("Follow the River", () => {
  it("is the RIVERS_BY_COUNTRIES game", () => {
    expect(countries.type).toBe("RIVERS_BY_COUNTRIES");
    expect(countries.title).toBe("Follow the River");
    expect(countries.answers(makeRiverRoundData()).map((a) => a.name)).toEqual(["Danube"]);
  });

  it("asks for the river and blanks the map until the round ends", async () => {
    renderGame();
    expect(screen.getByText("Which river flows through all of these countries?")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("data-blank-map");

    await userEvent.setup().type(input(), "Danube{Enter}");

    expect(screen.getByRole("main")).not.toHaveAttribute("data-blank-map");
    expect(screen.getByTestId("map")).toHaveAttribute("data-game-over", "true");
  });

  it.each([
    [2, "Which river flows through both of these countries?"],
    [3, "Which river flows through all of these countries?"],
  ])("with %i countries shown asks: %s", (count, question) => {
    const countries = ["Germany", "Austria", "Hungary"].slice(0, count).map((name) => ({
      name,
      additionalNames: [],
      geoData: {} as Country["geoData"],
    }));
    renderGame({}, makeRiverRoundData({ countries }));

    expect(screen.getByRole("heading", { level: 1, name: question })).toBeInTheDocument();
  });

  it("marks the start and end on the map, then names the main country, then the first letter", async () => {
    const user = userEvent.setup();
    renderGame();

    await takeHint(user);
    expect(screen.getByText("The start and end are marked on the map")).toBeInTheDocument();
    expect(screen.getByTestId("map")).toHaveAttribute("data-hints-used", "1");

    await takeHint(user);
    expect(screen.getByText("Its longest stretch is in Romania")).toBeInTheDocument();

    await takeHint(user);
    expect(screen.getByText("Starts with “D”")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "No hints left" })).toBeDisabled();
  });

  it("says how long the name is instead when it contains the main country", async () => {
    const user = userEvent.setup();
    const { river } = makeRiverRoundData();
    renderGame(
      {},
      makeRiverRoundData({
        river: { ...river, name: "Congo", additionalNames: [], countries: ["Democratic Republic of the Congo"] },
      }),
    );

    await takeHint(user);
    await takeHint(user);

    expect(screen.getByText("Its name has 5 letters")).toBeInTheDocument();
  });

  it("has clues", () => {
    expect(countries.hasClues).toBe(true);
  });

  it.each([
    ["NORMAL", true],
    ["HARD", false],
  ] as const)("in %s mode a wrong guess shows a distance clue: %s", async (difficulty, shown) => {
    renderGame({ hasClues: true, difficulty });
    await screen.findByRole("button", { name: /hint/i });

    await userEvent.setup().type(input(), "Thames{Enter}");

    expect(await screen.findByText("Thames")).toBeInTheDocument();
    if (shown) {
      expect(screen.getByText(/[\d,]+ km (north|south|east|west)/)).toBeInTheDocument();
    } else {
      expect(screen.queryByText(/ km/)).not.toBeInTheDocument();
    }
  });
});
