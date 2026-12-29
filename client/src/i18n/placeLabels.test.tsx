import { act, renderHook, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { matchAnswer } from "../games/common/answers";
import { useGuessList } from "../games/common/useGuessList";
import { resetLanguageForTests, useLanguage } from "../settings/language";
import { mockFetch } from "../test/fetchMock";
import { clientWrapper } from "../test/render";
import {
  buildPlaceTable,
  placeLabel,
  resetPlaceTranslationsForTests,
  setPlaceTranslations,
  translatedName,
  usePlaceLabel,
  useTranslatedAnswers,
  usePlaceTranslationLoader,
} from "./placeLabels";

const germany = {
  name: "Germany",
  additionalNames: ["Deutschland"],
  translations: { de: ["Deutschland"], fr: ["Allemagne", "RFA"] },
};
const rhine = { name: "Rhine", additionalNames: [], translations: { de: ["Rhein"], fr: ["Rhin"] } };

beforeEach(() => {
  resetLanguageForTests();
  resetPlaceTranslationsForTests();
  localStorage.clear();
});
afterEach(() => localStorage.clear());

describe("place labels", () => {
  it("builds nothing for English and the first translation for another language", () => {
    expect(buildPlaceTable([[germany]], "en").size).toBe(0);
    const table = buildPlaceTable([[germany], [rhine]], "fr");
    expect(table.get("Germany")).toEqual(["Allemagne", "RFA"]);
    expect(table.get("Rhine")).toEqual(["Rhin"]);
  });

  it("labels a place, and leaves an unknown name as it is", () => {
    setPlaceTranslations(buildPlaceTable([[germany]], "de"));
    expect(placeLabel("Germany")).toBe("Deutschland");
    expect(placeLabel("Atlantis")).toBe("Atlantis");
  });

  it("prefers the round's own translations", () => {
    localStorage.setItem("gg-language", "de");
    expect(translatedName("Rhine", { Rhine: { de: ["Rhein"] } })).toBe("Rhein");
    expect(translatedName("Rhine")).toBe("Rhine");
  });

  it("lets a guess in the active language match, and returns the English name", () => {
    setPlaceTranslations(buildPlaceTable([[germany]], "fr"));
    const { result } = renderHook(() => useTranslatedAnswers([{ name: "Germany", additionalNames: [] }]));
    expect(matchAnswer("allemagne", result.current)).toBe("Germany");
  });
  it("renders the English names on the server, before any translation is loaded", () => {
    setPlaceTranslations(buildPlaceTable([[germany]], "de"));
    function Probe() {
      const label = usePlaceLabel();
      const [answer] = useTranslatedAnswers([{ name: "Germany", additionalNames: [] }]);
      return `${label("Atlantis")} ${answer.additionalNames.length}`;
    }
    expect(renderToString(<Probe />)).toBe("Atlantis 0");
  });
});

describe("language-aware lists", () => {
  it("suggests the display name with the English name as an alias, and knows it", async () => {
    localStorage.setItem("gg-language", "fr");
    mockFetch([{ url: /\/api\/countries$/, body: [germany] }]);
    const { result } = renderHook(() => useGuessList("countries"), { wrapper: clientWrapper() });
    await waitFor(() => expect(result.current.suggestions).toBeDefined());
    expect(result.current.suggestions).toEqual([{ name: "Allemagne", aliases: ["Germany", "RFA", "Deutschland"] }]);
    expect(result.current.isKnownGuess!("Allemagne")).toBe(true);
  });

  it("loads the lists when the language isn't English and fills the table", async () => {
    localStorage.setItem("gg-language", "de");
    mockFetch([
      { url: /\/api\/countries$/, body: [germany] },
      { url: /\/api\/rivers$/, body: [rhine] },
      { url: /\/api\/lakes$/, body: [] },
    ]);
    renderHook(() => usePlaceTranslationLoader(), { wrapper: clientWrapper() });
    await waitFor(() => expect(placeLabel("Rhine")).toBe("Rhein"));
    expect(placeLabel("Germany")).toBe("Deutschland");
  });

  it("clears the table when the language goes back to English", async () => {
    localStorage.setItem("gg-language", "de");
    mockFetch([
      { url: /\/api\/countries$/, body: [germany] },
      { url: /\/api\/rivers$/, body: [] },
      { url: /\/api\/lakes$/, body: [] },
    ]);
    const { result } = renderHook(
      () => {
        usePlaceTranslationLoader();
        return useLanguage();
      },
      { wrapper: clientWrapper() },
    );
    await waitFor(() => expect(placeLabel("Germany")).toBe("Deutschland"));
    act(() => result.current[1]("en"));
    await waitFor(() => expect(placeLabel("Germany")).toBe("Germany"));
  });
});
