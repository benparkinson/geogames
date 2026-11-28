import { OLD_SITE_HOST, SITE_NAME, SITE_URL } from "../siteName";
import { useState } from "react";
import { useRouter } from "next/router";
import { useUpdateAvailable } from "../api/version";
import { Button, Toast } from "../ui";

/** A wrapper so a test can replace the address and the navigation. */
export const pageActions = {
  url: (): string => window.location.href,
  reload: (): void => window.location.reload(),
  goTo: (url: string): void => window.location.replace(url),
};

/** Loads the new build: a reload, except on the old host, which is left for the same page on the site's address. */
function refresh(): void {
  const { host, pathname, search, hash } = new URL(pageActions.url());
  if (host === OLD_SITE_HOST) pageActions.goTo(SITE_URL + pathname + search + hash);
  else pageActions.reload();
}

/**
 * Offers a refresh when a newer build is deployed. Never shown on a game page: it would interrupt a
 * round, and the jar can't reload `/games/{id}`.
 */
export function UpdateNotice(): React.JSX.Element | null {
  const router = useRouter();
  const { updateAvailable, latestBuildId } = useUpdateAvailable();
  // Kept in memory only: a dismissal needs no storage.
  const [dismissedId, setDismissedId] = useState<string | null>(null);

  if (router.pathname === "/games/[gameId]") return null;
  if (!updateAvailable || latestBuildId === dismissedId) return null;
  return (
    <Toast
      onDismiss={() => setDismissedId(latestBuildId)}
      action={
        <Button variant="primary" size="sm" onClick={refresh}>
          Refresh
        </Button>
      }
    >
      A new version of {SITE_NAME} is available.
    </Toast>
  );
}
