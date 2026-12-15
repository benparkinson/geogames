import type { AppProps } from "next/app";
import Head from "next/head";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { usePlaceTranslationLoader } from "../src/i18n/placeLabels";
import { useDocumentLanguage } from "../src/i18n/useMessages";
import { queryClient } from "../src/api/queryClient";
import { PageMeta } from "../src/components/PageMeta";
import { UpdateNotice } from "../src/components/UpdateNotice";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "../src/theme/base.css";
import "leaflet/dist/leaflet.css";
import "../src/theme/tokens.css";
import "../src/theme/components.css";
import "../src/styles.css";

/** Keeps the place names of the active language loaded; it needs the query client, so it sits inside the provider. */
function PlaceTranslations(): null {
  usePlaceTranslationLoader();
  return null;
}

export default function MyApp({ Component, pageProps }: AppProps): React.JSX.Element {
  useDocumentLanguage();
  return (
    <>
      <Head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"
        />
      </Head>
      <PageMeta page="site" defaults />
      <QueryClientProvider client={queryClient}>
        <Component {...pageProps} />
        <PlaceTranslations />
        <UpdateNotice />
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </>
  );
}
