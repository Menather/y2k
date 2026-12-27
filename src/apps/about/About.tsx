import { Icon } from "../../desktop/icons";
import type { ContentProps } from "../../desktop/types";
import { desktopText as t, fill } from "../../text";
import "./about.css";

const ISSUES = "https://github.com/Menather/y2k/issues";

export function About({ close }: ContentProps) {
  return (
    <div className="about">
      <div className="about-head">
        <Icon name="logo" size={48} />
        <div>
          <p className="about-name">{t.system}</p>
          <p>{t.about.tagline}</p>
          <p>
            {fill(t.about.version, { version: __VERSION__ })}
            {" - "}
            <a href={ISSUES} target="_blank" rel="noreferrer">{t.about.feedback}</a>
          </p>
        </div>
      </div>
      <p>{t.about.keyboard}</p>
      <dl className="about-keys sunken">
        {t.about.keys.map(([key, use]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{use}</dd>
          </div>
        ))}
      </dl>
      <div className="about-foot">
        <button type="button" className="push" onClick={close} data-autofocus>{t.ok}</button>
      </div>
    </div>
  );
}
