import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PrivacyPage, { CONTACT_EMAIL, OWNER_NAME } from "./PrivacyPage";

describe("PrivacyPage", () => {
  it("has one Credits and privacy heading", () => {
    render(<PrivacyPage />);

    expect(screen.getByRole("heading", { name: "Credits and privacy", level: 1 })).toBeInTheDocument();
  });

  it("says the idea is original and the code is AI-assisted", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("link", { name: "University Challenge" })).toBeInTheDocument();
    expect(screen.getByText(/written with the help of AI tools/)).toBeInTheDocument();
  });

  it("names who runs the site and how to reach them", () => {
    render(<PrivacyPage />);

    expect(screen.getByText(new RegExp(OWNER_NAME))).toBeInTheDocument();
    expect(screen.getByText(/Ben Parkinson runs Geoggernaut/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "hello@geoggernaut.com" }).getAttribute("href")).toBe(
      "mailto:hello@geoggernaut.com",
    );
    expect(screen.getByRole("link", { name: CONTACT_EMAIL }).getAttribute("href")).toBe("mailto:" + CONTACT_EMAIL);
  });

  it("links to the companies that receive the visitor's IP address", () => {
    render(<PrivacyPage />);

    expect(screen.getByRole("link", { name: "Render" }).getAttribute("href")).toBe("https://render.com/privacy");
    expect(screen.queryByText(/EOX/)).not.toBeInTheDocument();
  });

  it("says that games started are counted each day", () => {
    render(<PrivacyPage />);

    expect(
      screen.getByText(/We also count how many games are started each day, by kind of game and difficulty\./),
    ).toBeInTheDocument();
  });

  it("says addresses are counted per day in memory and a summary is emailed through Google Workspace", () => {
    render(<PrivacyPage />);

    expect(
      screen.getByText(
        /to count how many different networks start a game each day, the server keeps a scrambled form of your network address in memory for at most a day\./,
      ),
    ).toBeInTheDocument();
    const email = screen.getByText(/Once a day the server emails us a summary of the day before through/);
    expect(email).toHaveTextContent(
      /how many games were started, played and finished, by game type, difficulty and kind of game, how the daily challenge went, how many challenges were shared, and how many different networks started a game\. Nothing about a single game, player, address or browser is included\./,
    );
    expect(screen.getByRole("link", { name: "Google Workspace" })).toHaveAttribute(
      "href",
      "https://policies.google.com/privacy",
    );
  });

  it("says what is kept on the device", () => {
    render(<PrivacyPage />);

    expect(screen.getByText("gg-theme")).toBeInTheDocument();
    expect(screen.getByText("gg-units")).toBeInTheDocument();
    expect(screen.getByText("gg-difficulty")).toBeInTheDocument();
    expect(screen.getByText("gg-daily")).toBeInTheDocument();
    expect(screen.getByText("gg-daily-streak")).toBeInTheDocument();
    expect(screen.getByText("gg-daily-played")).toBeInTheDocument();
    expect(screen.getByText("gg-challenges")).toBeInTheDocument();
    expect(screen.getByText("gg-challenges-played")).toBeInTheDocument();
    expect(screen.getByText("gg-intro")).toBeInTheDocument();
    expect(screen.getByText("gg-in-progress")).toBeInTheDocument();
    expect(screen.getByText(/up to eleven items/)).toBeInTheDocument();
  });

  it("says what a challenge to a friend stores and for how long", () => {
    render(<PrivacyPage />);

    expect(screen.getByText(/you can challenge a friend/)).toHaveTextContent(
      /deleted seven days after the challenge was last played or shared/,
    );
    expect(screen.getByText(/you can challenge a friend/)).toHaveTextContent(/score of every finished game/);
    expect(screen.getByText(/you can challenge a friend/)).toHaveTextContent(
      /initials, which are stored with the challenge and shown to anyone with the link/,
    );
  });

  it("says that a game from a challenge stores the score to beat", () => {
    render(<PrivacyPage />);

    expect(screen.getByText(/a game is a random id/)).toHaveTextContent(/also stores the score to beat/);
  });

  it("says which challenge and score counts Grafana receives", () => {
    render(<PrivacyPage />);

    const sentence = screen.getByText(/receives counts and timings/);
    expect(sentence).toHaveTextContent(/challenges are shared, opened, played and won/);
    expect(sentence).toHaveTextContent(/finished with what score band/);
  });

  it("credits the data and imagery,and links to the software licences", () => {
    render(<PrivacyPage />);

    const href = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
    expect(href("Natural Earth")).toBe("https://www.naturalearthdata.com/");
    expect(href("Wikidata")).toBe("https://www.wikidata.org/");
    expect(href("Wikipedia")).toBe("https://en.wikipedia.org/wiki/List_of_tripoints");
    expect(href("CC BY-SA 4.0")).toBe("https://creativecommons.org/licenses/by-sa/4.0/");
    expect(href("Archivo")).toContain("fontsource.org");
    expect(href("IBM Plex Mono")).toContain("fontsource.org");
    expect(href("SIL Open Font Licence 1.1")).toBe("https://openfontlicense.org/");
    expect(href("Software licences")).toBe("/third-party-licenses.txt");
    expect(screen.getByText(/positions adjusted/)).toBeInTheDocument();
  });
});
