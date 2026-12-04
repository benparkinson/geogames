import { screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

/** Takes a hint as a player does: the button asks for a second tap. */
export async function takeHint(user: UserEvent): Promise<void> {
  await user.click(screen.getByRole("button", { name: /^Use a hint/ }));
  await user.click(screen.getByRole("button", { name: "Tap again to spend a hint" }));
}
