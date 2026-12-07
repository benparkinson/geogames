import IntroPage from "../src/intro/IntroPage";
import { PageMeta } from "../src/components/PageMeta";

function IntroRoute(): React.JSX.Element {
  return (
    <>
      <PageMeta page="intro" />
      <div id="root">
        <IntroPage />
      </div>
    </>
  );
}

export default IntroRoute;
