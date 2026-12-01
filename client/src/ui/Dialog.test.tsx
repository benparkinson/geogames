import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialog } from "./Dialog";

describe("Dialog", () => {
  it("has a close button in the centre variant", async () => {
    const onClose = vi.fn();
    render(
      <Dialog title="Hello" onClose={onClose}>
        body
      </Dialog>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalled();
  });

  it("closes a sheet with the × and with a click on the backdrop", async () => {
    const onClose = vi.fn();
    render(
      <Dialog title="Sheet" variant="sheet" onClose={onClose}>
        body
      </Dialog>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("dialog", { hidden: true }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("does not close a sheet when its content is clicked", async () => {
    const onClose = vi.fn();
    render(
      <Dialog title="Sheet" variant="sheet" onClose={onClose}>
        <p>body</p>
      </Dialog>,
    );

    await userEvent.click(screen.getByText("body"));

    expect(onClose).not.toHaveBeenCalled();
  });
});
