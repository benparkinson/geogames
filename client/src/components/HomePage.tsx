import { useState } from "react";
import { useMessages } from "../i18n/useMessages";
import DailyCard from "./DailyCard";
import FooterBar from "./FooterBar";
import GameCardGrid from "./GameCardGrid";
import ResumeCard from "./ResumeCard";
import SettingsMenu from "./SettingsMenu";
import SiteHeader from "./SiteHeader";
import { SiteHeading } from "./SiteTitle";
import StartPanel from "./StartPanel";
import WelcomeCard from "../intro/WelcomeCard";

function HomePage(): React.JSX.Element {
  const m = useMessages().home;
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="home page-bg">
      <SiteHeader title={<SiteHeading />} trailing={<SettingsMenu />} />
      <div className="home-layout">
        <section className="home-daily" aria-label={m.dailySection}>
          <ResumeCard />
          <WelcomeCard />
          <DailyCard />
        </section>
        <section id="free-play" className="home-main">
          <GameCardGrid
            selected={selected}
            onSelect={setSelected}
            renderPanel={(option) => <StartPanel option={option} />}
          />
        </section>
      </div>
      <FooterBar kofi />
    </div>
  );
}

export default HomePage;
