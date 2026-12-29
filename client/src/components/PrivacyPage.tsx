import { useMessages } from "../i18n/useMessages";
import { useLanguage } from "../settings/language";
import { SITE_NAME } from "../siteName";
import SiteTitle from "./SiteTitle";
import SiteHeader from "./SiteHeader";

export const OWNER_NAME = "Ben Parkinson";
export const CONTACT_EMAIL = "hello@geoggernaut.com";

function PrivacyPage(): React.JSX.Element {
  const note = useMessages().privacy.englishOnly;
  const [language] = useLanguage();
  return (
    <div className="gg-page page-full-height page-bg">
      <SiteHeader title={<SiteTitle />} />
      <main className="gg-card gg-page__card gg-page__card--roomy">
        <h1 className="gg-page__heading">Credits and privacy</h1>
        {note && <p lang={language}>{note}</p>}

        <h2 className="gg-page__section">Credits</h2>
        <p>
          Maps and relief: <a href="https://www.naturalearthdata.com/">Natural Earth</a> (public domain). Names:{" "}
          <a href="https://www.wikidata.org/">Wikidata</a>. Tripoints:{" "}
          <a href="https://en.wikipedia.org/wiki/List_of_tripoints">Wikipedia</a> (
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, positions adjusted). Fonts:{" "}
          <a href="https://fontsource.org/fonts/archivo">Archivo</a> and{" "}
          <a href="https://fontsource.org/fonts/ibm-plex-mono">IBM Plex Mono</a> (
          <a href="https://openfontlicense.org/">SIL Open Font Licence 1.1</a>), served from this site.{" "}
          <a href="/third-party-licenses.txt">Software licences</a>.
        </p>

        <p>
          Games were inspired by a picture round in the BBC TV programme{" "}
          <a href="https://www.bbc.co.uk/programmes/b006t6l0">University Challenge</a> in 2020. After starting by hand,
          the code has been written with the help of AI tools.
        </p>

        <h2 className="gg-page__section">Who runs this site</h2>
        <p>
          {OWNER_NAME} runs {SITE_NAME}. For privacy questions, write to{" "}
          <a href={"mailto:" + CONTACT_EMAIL}>{CONTACT_EMAIL}</a>.
        </p>

        <h2 className="gg-page__section">What we store</h2>
        <p>
          There are no accounts, no cookies, no analytics and no advertising. Games are stored in the database, and a
          game is a random id plus the questions asked, the guesses made (only names from our lists), the hints taken,
          the difficulty (Easy, Normal or Hard), how each round ended and how many of its answers you found. A game
          started from a challenge also stores the score to beat, and a game that made a challenge or was started from
          one records which, and its score there. It is deleted after a day, or two at most. To stop abuse, and to count
          how many different networks start a game each day, the server keeps a scrambled form of your network address
          in memory for at most a day. It is never stored on disk or logged. When a game is started, the server also
          notes whether the request came from a browser, a program that says it is automated, or a script, and adds one
          to a count for that kind. The request&apos;s details are not kept. Simply put, we do not store any personal
          information and cannot identify you from what is stored.
        </p>

        <h2 className="gg-page__section">Anonymous statistics</h2>
        <p>
          For each answered round we keep the date, the game type, the question, the result, and the hints and wrong
          guesses used, and the difficulty. Nothing in it identifies a person or a device, so it is kept indefinitely.
          To prevent being able to reverse engineer personal information from these statistics, only the date is kept,
          not the time. We also count how many games are started each day, by kind of game and difficulty.
        </p>

        <h2 className="gg-page__section">On your device</h2>
        <p>
          Your browser keeps up to eleven items in its local storage: <code>gg-theme</code>, <code>gg-difficulty</code>{" "}
          (your difficulty setting), <code>gg-units</code>, <code>gg-daily</code>, <code>gg-daily-streak</code>,{" "}
          <code>gg-daily-played</code>, <code>gg-challenges</code>, <code>gg-challenges-played</code>,{" "}
          <code>gg-intro</code>, <code>gg-in-progress</code> and <code>gg-language</code>. The first three are set only
          if you use their control (the Appearance, difficulty and Distances settings; System default removes the first,
          Kilometres removes the third, and it is never sent anywhere). The fourth is set only when you play the daily
          challenge: it holds today&apos;s game id, its difficulty and, once you finish, your score and how each round
          ended. It is replaced the next day and never sent anywhere. The fifth holds the date you last finished the
          daily challenge and how many days in a row you have finished it. It is set only when you finish one and is
          never sent anywhere. The sixth is set when you start a daily challenge and only records that you have played
          one, so the home page can show you today&apos;s games; it is never sent anywhere. The seventh is set when you
          start a game from a challenge and records your latest 20 such games, each with its score to beat if there was
          one yet. The eighth is set when you finish a challenge, or make one, and holds your score in each of the
          latest 50, so that opening its link again shows your result. Neither of these two is ever sent anywhere. The
          ninth is set only if you start the intro round or say no thanks to it: it holds which of the two you did and,
          if you started it, that game&apos;s id, so the intro is not offered again and you can come back to it. The id
          is sent to the server only to load that game. The tenth is set when you start a game other than the daily or
          the intro round. It holds your latest five unfinished games, each with its id, type, round and score, so the
          home page can take you back to them. A game is removed when you finish it, dismiss it or a day after you
          started it, and it is never sent anywhere. The eleventh is set only if you choose a language in the Language
          setting: it holds that choice and is never sent anywhere. Clearing site data removes all eleven.
        </p>
        <p>
          Everyone who plays the daily challenge on a date gets the same rounds. The server stores which rounds those
          are for each date, and nothing about who played them. When you finish the daily challenge, your score is added
          to that day&apos;s anonymous totals for your difficulty (Easy, Normal or Hard): the number of players, the sum
          of their scores, and how many scored in each tenth of the range. Nothing in the totals links back to a game or
          a player, and they are kept indefinitely. Copying your result writes to your clipboard only when you click
          Copy result.
        </p>
        <p>
          If you have played the daily challenge before, the home page also asks the server for the game types of
          today&apos;s challenge. The request holds only the date. It never creates the challenge, and if the server is
          slow or has none for today, the page simply shows no preview. Once you have finished today&apos;s challenge,
          the home page also asks for that day&apos;s anonymous totals, to show where your score stands. The request
          holds only the date and your difficulty.
        </p>

        <p>
          With a game that is not a daily challenge, you can challenge a friend. The server then stores the rounds of
          your game, its mode and difficulty, and the dates the challenge was made and last played (no time), so your
          friend can play the same rounds. Your score, once you have finished, and the score of every finished game
          played from the link are stored with it. If a score is in the top five, its player can add up to three
          initials, which are stored with the challenge and shown to anyone with the link. Apart from those initials it
          holds no player data, no score links back to a game or a player, and it is all deleted seven days after the
          challenge was last played or shared. You also, of course, don&apos;t have to use your real initials :)
        </p>

        <h2 className="gg-page__section">Who else receives data</h2>
        <p>
          Loading any web page sends your IP address to the server that hosts it.{" "}
          <a href="https://render.com/privacy">Render</a> (render.com, a United States company) hosts this site, its map
          images and its game server, so it receives yours.
        </p>
        <p>
          While the site is open it occasionally fetches a small file from the same server to check whether a newer
          version has been published. The request contains nothing about you.
        </p>
        <p>
          <a href="https://grafana.com/legal/privacy-policy/">Grafana Labs</a> (grafana.com) receives counts and timings
          that the server adds up: how many games are started and by which kind of client (browser, automated or
          script), how many different addresses started games in the last ten minutes (a number only), and how many
          answers, hints and wrong guesses there are by game type, how many challenges are shared, opened, played and
          won, how big their leaderboards get, how often a score reaches the top five and initials are saved or refused
          (never the initials themselves), and how many games are finished with what score band, plus request counts and
          response times per API path. Nothing about a single game, player, address or browser is included.
        </p>
        <p>
          Once a day the server emails us a summary of the day before through{" "}
          <a href="https://policies.google.com/privacy">Google Workspace</a>: how many games were started, played and
          finished, by game type, difficulty and kind of game, how the daily challenge went, how many challenges were
          shared, and how many different networks started a game. Nothing about a single game, player, address or
          browser is included.
        </p>
        <p>The &quot;Buy me a coffee&quot; link opens Ko-fi. Nothing is sent to Ko-fi unless you click it.</p>

        <h2 className="gg-page__section">Why this is allowed</h2>
        <p>The legal basis is legitimate interests: the site cannot be delivered without these requests.</p>

        <h2 className="gg-page__section">Your rights</h2>
        <p>
          You can ask what data we hold about you and ask for it to be deleted, using the contact above. We hold nothing
          that identifies you, so there will usually be nothing to find. If you reside in Germany, you can also complain
          to the data protection authority of your German federal state. The{" "}
          <a href="https://www.bfdi.bund.de/DE/Service/Anschriften/Laender/Laender-node.html">
            list of German data protection authorities
          </a>{" "}
          is on the website of the federal commissioner (BfDI).
        </p>

        <h2 className="gg-page__section">Changes</h2>
        <p className="gg-page__last">Last updated: 14 December 2026.</p>
      </main>
    </div>
  );
}

export default PrivacyPage;
