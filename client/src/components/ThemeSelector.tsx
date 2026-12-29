import { useId } from "react";
import { useMessages } from "../i18n/useMessages";
import { ToggleGroup } from "../ui";
import { useThemeChoice } from "../settings/theme";

/** The Appearance control: System default, Light or Dark. */
export default function ThemeSelector(): React.JSX.Element {
  const m = useMessages().theme;
  const [choice, setChoice] = useThemeChoice();
  const id = useId();
  const labelId = `${id}-label`;

  return (
    <div className="gg-difficulty">
      <span id={labelId} className="gg-label">
        {m.label}
      </span>
      <ToggleGroup
        size="sm"
        name={`theme-${id}`}
        aria-labelledby={labelId}
        value={choice}
        onChange={setChoice}
        options={[
          { value: "system", label: m.system },
          { value: "light", label: m.light },
          { value: "dark", label: m.dark },
        ]}
      />
    </div>
  );
}
