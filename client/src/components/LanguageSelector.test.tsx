import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { resetLanguageForTests } from "../settings/language";
import LanguageSelector from "./LanguageSelector";
import PrivacyPage from "./PrivacyPage";

beforeEach(() => {
  resetLanguageForTests();
  localStorage.clear();
});

describe("LanguageSelector", () => {
  it("names each language in its own language and stores the choice", async () => {
    render(<LanguageSelector />);
    expect(screen.getByRole("radio", { name: "Deutsch" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Français" }));
    expect(localStorage.getItem("gg-language")).toBe("fr");
    expect(screen.getByText("Langue")).toBeInTheDocument();
  });
});

describe("PrivacyPage language note", () => {
  it("is shown only in German and French", () => {
    const { unmount } = render(<PrivacyPage />);
    expect(screen.queryByText(/nur auf Englisch|qu'en anglais/)).toBeNull();
    unmount();
    localStorage.setItem("gg-language", "de");
    const german = render(<PrivacyPage />);
    expect(screen.getByText("Diese Seite gibt es nur auf Englisch.")).toBeInTheDocument();
    german.unmount();
    localStorage.setItem("gg-language", "fr");
    render(<PrivacyPage />);
    expect(screen.getByText("Cette page n'existe qu'en anglais.")).toBeInTheDocument();
  });
});
