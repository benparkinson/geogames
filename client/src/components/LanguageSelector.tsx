import { useId } from "react";
import { en } from "../i18n/messages/en";
import { useMessages } from "../i18n/useMessages";
import { LANGUAGES, useLanguage } from "../settings/language";
import { ToggleGroup } from "../ui";

/** The Language control. Each language is named in its own language, whatever the page is in. */
export default function LanguageSelector(): React.JSX.Element {
  const m = useMessages().language;
  const [language, setLanguage] = useLanguage();
  const id = useId();
  const labelId = `${id}-label`;

  return (
    <div className="gg-difficulty">
      <span id={labelId} className="gg-label">
        {m.label}
      </span>
      <ToggleGroup
        size="sm"
        name={`language-${id}`}
        aria-labelledby={labelId}
        value={language}
        onChange={setLanguage}
        options={LANGUAGES.map((value) => ({ value, label: en.language[value] }))}
      />
    </div>
  );
}
