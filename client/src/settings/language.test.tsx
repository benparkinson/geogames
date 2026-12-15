import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDocumentLanguage, useMessages } from "../i18n/useMessages";
import { en } from "../i18n/messages/en";
import { detectLanguage, resetLanguageForTests, setAvailableLanguagesForTests, useLanguage } from "./language";

beforeEach(() => {
  resetLanguageForTests();
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("detectLanguage", () => {
  it("takes the first browser language that is one of ours", () => {
    expect(detectLanguage(["de-AT", "en"])).toBe("de");
    expect(detectLanguage(["es", "fr-CA", "de"])).toBe("fr");
    expect(detectLanguage(["FR"])).toBe("fr");
  });

  it("falls back to English", () => {
    expect(detectLanguage(["es", "ja-JP"])).toBe("en");
    expect(detectLanguage([])).toBe("en");
  });

  it("ignores a language that has no text yet", () => {
    expect(detectLanguage(["de", "fr"], ["en", "fr"])).toBe("fr");
  });
});

describe("useLanguage", () => {
  it("is English when the browser asks for a language we have no text for", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["es-ES"]);
    expect(renderHook(() => useLanguage()).result.current[0]).toBe("en");
  });

  it("follows the browser, and a stored choice wins", () => {
    setAvailableLanguagesForTests(["en", "de", "fr"]);
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["de-AT"]);
    const { result } = renderHook(() => useLanguage());
    expect(result.current[0]).toBe("de");

    act(() => result.current[1]("fr"));
    expect(result.current[0]).toBe("fr");
    expect(localStorage.getItem("gg-language")).toBe("fr");
  });

  it("reads the one browser language when the browser gives no list", () => {
    setAvailableLanguagesForTests(["en", "de", "fr"]);
    vi.spyOn(navigator, "languages", "get").mockReturnValue(undefined as unknown as readonly string[]);
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    expect(renderHook(() => useLanguage()).result.current[0]).toBe("fr");
  });

  it("ignores an unknown stored value", () => {
    setAvailableLanguagesForTests(["en", "de", "fr"]);
    localStorage.setItem("gg-language", "klingon");
    expect(renderHook(() => useLanguage()).result.current[0]).toBe("en");
  });
});

describe("useMessages", () => {
  it("gives the English messages in a browser that asks for English", () => {
    expect(renderHook(() => useMessages()).result.current).toBe(en);
  });

  it("switches with the language, and the page's lang follows", () => {
    setAvailableLanguagesForTests(["en", "de"]);
    const { result } = renderHook(() => {
      useDocumentLanguage();
      return { messages: useMessages(), language: useLanguage() };
    });
    expect(document.documentElement.lang).toBe("en");
    act(() => result.current.language[1]("de"));
    expect(result.current.language[0]).toBe("de");
    expect(document.documentElement.lang).toBe("de");
  });
});
