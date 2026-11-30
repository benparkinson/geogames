import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { mockFetch } from "../../test/fetchMock";
import { countryNames, makeCountryTrioRoundData, makeRoundProps } from "../../test/fixtures";
import { renderWithClient } from "../../test/render";
import mergedCountriesTrio from "./mergedCountriesTrio";

vi.mock("./MergedCountriesTrioMapWrapper", () => ({
  default: ({ gameOver, hintsUsed }: { gameOver: boolean; hintsUsed: number }) => (
    <div data-testid="map" data-game-over={String(gameOver)} data-hints={hintsUsed} />
  ),
}));

function renderGame(submitAnswer = vi.fn()) {
  const Component = mergedCountriesTrio.Component;
  mockFetch([
    {
      url: /\/api\/countries$/,
      body: [...countryNames, { name: "Luxembourg", additionalNames: [], lat: 49.8, lon: 6.1 }],
    },
  ]);
  renderWithClient(
    <Component
      data={makeCountryTrioRoundData()}
      round={makeRoundProps({ hintCount: 3 })}
      answerCount={3}
      submitAnswer={submitAnswer}
    />,
  );
  return submitAnswer;
}

describe("Merged Countries Trio", () => {
  it("is the MERGED_COUNTRIES_TRIO game, in the extra difficult section", () => {
    expect(mergedCountriesTrio.type).toBe("MERGED_COUNTRIES_TRIO");
    expect(mergedCountriesTrio.extraDifficult).toBe(true);
    expect(mergedCountriesTrio.answers(makeCountryTrioRoundData()).map((a) => a.name)).toEqual([
      "Belgium",
      "Luxembourg",
      "Netherlands",
    ]);
  });

  it("shows the prompt", () => {
    renderGame();

    expect(screen.getByText("Which three neighbouring countries make this shape?")).toBeInTheDocument();
  });

  it("offers three hints: the surroundings and the border on the map, then all three first letters", async () => {
    const user = userEvent.setup();
    renderGame();

    await user.click(screen.getByRole("button", { name: /Hint .*· 3 left/ }));
    expect(screen.getByText("The surrounding countries are on the map")).toBeInTheDocument();
    expect(screen.getByTestId("map")).toHaveAttribute("data-hints", "1");

    await user.click(screen.getByRole("button", { name: /Hint .*· 2 left/ }));
    expect(screen.getByText("The borders between them are on the map")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Hint .*· 1 left/ }));
    expect(screen.getByText("Their names start with “B”, “L” and “N”")).toBeInTheDocument();
  });

  it("finishes the round when all three countries are named", async () => {
    const user = userEvent.setup();
    const submitAnswer = renderGame();

    await user.type(screen.getByPlaceholderText("Country name…"), "belgium{Enter}");
    await user.type(screen.getByPlaceholderText("Country name…"), "netherlands{Enter}");
    expect(submitAnswer).not.toHaveBeenCalled();
    await user.type(screen.getByPlaceholderText("Country name…"), "luxembourg{Enter}");

    expect(submitAnswer).toHaveBeenCalledWith({
      answerState: "CORRECT",
      hintsUsed: 0,
      wrongGuesses: 0,
      answersFound: 3,
    });
  });
});
