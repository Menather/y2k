import type { ContentProps } from "../../desktop/types";
import { settingsText as t } from "../../text";
import "./settings.css";

export function Settings({ open, arrange }: ContentProps) {
  return (
    <div className="settings">
      {arrange && (
        <fieldset>
          <legend>{t.windows}</legend>
          <p>{t.windowsDetail}</p>
          <button type="button" className="push" onClick={arrange} data-autofocus>{t.windowsButton}</button>
        </fieldset>
      )}
      <fieldset>
        <legend>{t.game}</legend>
        <p>{t.gameDetail}</p>
        <button type="button" className="push" onClick={() => open("startOver")} data-autofocus={arrange ? undefined : true}>{t.gameButton}</button>
      </fieldset>
    </div>
  );
}
