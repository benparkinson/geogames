import { useState } from "react";
import { useWakeServer } from "../api/health";
import DailyCard from "./DailyCard";
import GameCardGrid from "./GameCardGrid";
import KofiBadge from "./KofiBadge";
import SettingsMenu from "./SettingsMenu";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";
import { SiteHeading } from "./SiteTitle";
import StartPanel from "./StartPanel";

function HomePage(): React.JSX.Element {
  const [selected, setSelected] = useState<string | null>(null);
  useWakeServer();

  return (
    <div className="home page-bg">
      <SiteHeader title={<SiteHeading />} trailing={<SettingsMenu />} />
      <div className="home-layout">
        <section className="home-daily" aria-label="Daily challenge">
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
      <div className="home-after">
        <div className="home-after__inner">
          <KofiBadge />
          <SiteFooter />
        </div>
      </div>
    </div>
  );
}

export default HomePage;
