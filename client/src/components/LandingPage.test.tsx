import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LandingRoute, { getStaticPaths, getStaticProps } from "../../pages/play/[slug]";
import { LANDING, LANDING_TYPES } from "../games/landing";
import { mockFetch } from "../test/fetchMock";
import { renderWithClient } from "../test/render";
import LandingPage from "./LandingPage";

// The route's test lives here, not under pages/, because Next would treat a test file there as a route.

vi.mock("next/router", () => ({ useRouter: () => ({ push: vi.fn(), query: {} }) }));

const HEALTH = "http://localhost:8080/health";

describe("LandingPage", () => {
  it("names the game, offers to start it and wakes the server", () => {
    const fetchMock = mockFetch([{ url: HEALTH, body: "ok" }]);
    renderWithClient(<LandingPage type="TRIPOINT" />);

    expect(screen.getByRole("heading", { level: 1, name: LANDING.TRIPOINT.heading })).toBeInTheDocument();
    const panel = within(screen.getByRole("complementary", { name: "Start a game" }));
    expect(panel.getByRole("button", { name: "Start game" })).toBeInTheDocument();
    expect(panel.queryByRole("link", { name: "How to play" })).toBeNull();
    expect(screen.getByRole("link", { name: "daily challenge" })).toHaveAttribute("href", "/daily");
    expect(fetchMock).toHaveBeenCalledWith(HEALTH, { mode: "no-cors" });
  });

  it("keeps the game and its Start panel before how to play", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    renderWithClient(<LandingPage type="TRIPOINT" />);

    const inOrder = [
      screen.getByRole("heading", { level: 1 }),
      screen.getByRole("complementary", { name: "Start a game" }),
      screen.getByRole("heading", { level: 2, name: "How to play" }),
    ];
    for (let i = 1; i < inOrder.length; i++) {
      expect(inOrder[i - 1].compareDocumentPosition(inOrder[i])).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    }
  });

  it("says the site is free apart from the scoring", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    renderWithClient(<LandingPage type="TRIPOINT" />);

    const free = screen.getByText(/Geoggernaut is free/);
    expect(free).toHaveTextContent("Geoggernaut is free, needs no account and is played in your browser.");
    expect(screen.getByText(/A correct answer scores/)).not.toHaveTextContent(/free/);
  });

  it("explains the scoring", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    renderWithClient(<LandingPage type="TRIPOINT" />);

    expect(screen.getByText(/A correct answer scores/)).toHaveTextContent(
      "A correct answer scores 9, and you get bonus points for the hints and lives you don't use.",
    );
    const rows = within(screen.getByRole("list", { name: "What earns bonus points" })).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Each hint you don't use+2");
    expect(rows[1]).toHaveTextContent("Each life you have left+1");
    expect(screen.getByText("But if you don't get the correct answer, you score 0.")).toBeInTheDocument();
    expect(screen.getByText(/Easy gives you 3 extra lives/)).toBeInTheDocument();
  });

  it("links to the other games' pages", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    renderWithClient(<LandingPage type="TRIPOINT" />);

    const links = within(screen.getByRole("main")).getAllByRole("link");
    const hrefs = links.map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/play/city-map");
    expect(hrefs).not.toContain("/play/tripoints");
  });
});

describe("the /play/[slug] route", () => {
  it("is built for every landing slug and no other", async () => {
    const { paths, fallback } = await getStaticPaths({});

    expect(fallback).toBe(false);
    expect(paths).toEqual(LANDING_TYPES.map((type) => ({ params: { slug: LANDING[type].slug } })));
  });

  it("finds the game of a slug", async () => {
    expect(await getStaticProps({ params: { slug: "city-map" } })).toEqual({ props: { type: "COUNTRIES_BY_CITIES" } });
    expect(await getStaticProps({ params: { slug: "nowhere" } })).toEqual({ notFound: true });
  });

  it("renders the game's page", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    renderWithClient(<LandingRoute type="LAKES_BY_SHAPE" />);

    expect(screen.getByRole("heading", { level: 1, name: LANDING.LAKES_BY_SHAPE.heading })).toBeInTheDocument();
  });
});
