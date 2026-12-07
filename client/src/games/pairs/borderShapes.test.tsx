import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { mockFetch } from "../../test/fetchMock";
import { countryNames, makeCountryPairRoundData, makeRoundProps } from "../../test/fixtures";
import { renderWithClient } from "../../test/render";
import borderShapes from "./borderShapes";
import { takeHint } from "../../test/takeHint";

vi.mock("./BorderShapesMapWrapper", () => ({
  default: ({ gameOver, hintsUsed }: { gameOver: boolean; hintsUsed: number }) => (
    <div data-testid="map" data-game-over={String(gameOver)} data-hints={hintsUsed} />
  ),
}));

function renderGame(submitAnswer = vi.fn(), data = makeCountryPairRoundData()) {
  const Component = borderShapes.Component;
  mockFetch([{ url: /\/api\/countries$/, body: countryNames }]);
  renderWithClient(
    <Component
      data={data}
      round={makeRoundProps({ hintCount: 3, hasClues: true })}
      answerCount={2}
      submitAnswer={submitAnswer}
    />,
  );
  return submitAnswer;
}

describe("Border Shapes", () => {
  it("is the BORDERS_BY_SHAPE game, in the extra difficult section", () => {
    expect(borderShapes.type).toBe("BORDERS_BY_SHAPE");
    expect(borderShapes.extraDifficult).toBe(true);
    expect(borderShapes.answers(makeCountryPairRoundData()).map((a) => a.name)).toEqual(["Belgium", "Netherlands"]);
  });

  it("shows the prompt", () => {
    renderGame();

    expect(screen.getByText("Which two countries does this border separate?")).toBeInTheDocument();
  });

  it("offers three hints: the other borders and the coastlines on the map, then both first letters", async () => {
    const user = userEvent.setup();
    renderGame();

    await takeHint(user);
    expect(screen.getByText("The rest of both countries' land borders are on the map")).toBeInTheDocument();
    expect(screen.getByTestId("map")).toHaveAttribute("data-hints", "1");

    await takeHint(user);
    expect(screen.getByText("Both coastlines are on the map")).toBeInTheDocument();
    expect(screen.getByTestId("map")).toHaveAttribute("data-hints", "2");

    await takeHint(user);
    expect(screen.getByText("Their names start with “B” and “N”")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "No hints left" })).toBeDisabled();
  });

  it("says why when a map hint has nothing to draw", async () => {
    const user = userEvent.setup();
    const countries = makeCountryPairRoundData().countries.map((country) => ({
      ...country,
      coastKm: 0,
      neighbours: [],
    }));
    renderGame(vi.fn(), makeCountryPairRoundData({ countries }));

    await takeHint(user);
    expect(screen.getByText("Neither country has any other land border")).toBeInTheDocument();

    await takeHint(user);
    expect(screen.getByText("Neither country has a coastline")).toBeInTheDocument();
  });

  it("finishes the round when both countries are named, one by an alias", async () => {
    const user = userEvent.setup();
    const submitAnswer = renderGame();

    await user.type(screen.getByPlaceholderText("Country name…"), "holland{Enter}");
    expect(submitAnswer).not.toHaveBeenCalled();
    await user.type(screen.getByPlaceholderText("Country name…"), "belgium{Enter}");

    expect(submitAnswer).toHaveBeenCalledWith({
      answerState: "CORRECT",
      hintsUsed: 0,
      wrongGuesses: 0,
      answersFound: 2,
    });
  });

  it("says how far the nearest country you still need is after a wrong guess", async () => {
    const user = userEvent.setup();
    renderGame();
    await screen.findByRole("button", { name: /hint/i });

    await user.type(screen.getByPlaceholderText("Country name…"), "France{Enter}");

    expect(screen.getByText(/[\d,]+ km (north|south|east|west)/)).toBeInTheDocument();
  });
});
