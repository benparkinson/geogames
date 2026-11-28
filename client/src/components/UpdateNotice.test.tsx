import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { pageActions, UpdateNotice } from "./UpdateNotice";

const router = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/router", () => ({ useRouter: () => router }));

const update = vi.hoisted(() => ({ value: { updateAvailable: false, latestBuildId: null as string | null } }));
vi.mock("../api/version", () => ({ useUpdateAvailable: () => update.value }));

const TEXT = "A new version of Geoggernaut is available.";

beforeEach(() => {
  vi.restoreAllMocks();
  router.pathname = "/";
  update.value = { updateAvailable: true, latestBuildId: "b" };
});

describe("UpdateNotice", () => {
  it("shows the toast when an update is available", () => {
    render(<UpdateNotice />);
    expect(screen.getByRole("status").textContent).toContain(TEXT);
  });

  it("shows nothing when there is no update", () => {
    update.value = { updateAvailable: false, latestBuildId: "a" };
    render(<UpdateNotice />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows nothing on a game page", () => {
    router.pathname = "/games/[gameId]";
    render(<UpdateNotice />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("hides when dismissed and returns for a different newer build", async () => {
    const { rerender } = render(<UpdateNotice />);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("status")).toBeNull();

    rerender(<UpdateNotice />);
    expect(screen.queryByRole("status")).toBeNull();

    update.value = { updateAvailable: true, latestBuildId: "c" };
    act(() => rerender(<UpdateNotice />));
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("reloads on Refresh", async () => {
    const reload = vi.spyOn(pageActions, "reload").mockImplementation(() => {});
    const goTo = vi.spyOn(pageActions, "goTo").mockImplementation(() => {});
    render(<UpdateNotice />);
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(reload).toHaveBeenCalledOnce();
    expect(goTo).not.toHaveBeenCalled();
  });

  it("goes to the same page on the site's address when Refresh is pressed on the old host", async () => {
    vi.spyOn(pageActions, "url").mockReturnValue("https://geogauntlet.onrender.com/challenge?id=abc#top");
    const reload = vi.spyOn(pageActions, "reload").mockImplementation(() => {});
    const goTo = vi.spyOn(pageActions, "goTo").mockImplementation(() => {});
    render(<UpdateNotice />);
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(goTo).toHaveBeenCalledExactlyOnceWith("https://geoggernaut.com/challenge?id=abc#top");
    expect(reload).not.toHaveBeenCalled();
  });
});
