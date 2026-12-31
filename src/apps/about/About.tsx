import { Icon } from "../../desktop/icons";
import type { ContentProps } from "../../desktop/types";
import { desktopText as t, fill } from "../../text";
import { usePhone } from "../../phone";
import { ISSUES } from "../links";
import "./about.css";

export function About({ close }: ContentProps) {
  const phone = usePhone();
  return (
    <div className="about">
      <div className="about-head">
        <Icon name="logo" size={56} />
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
      {!phone && <p>{t.about.keyboard}</p>}
      {!phone && <dl className="about-keys sunken">
        {t.about.keys.map(([key, use]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{use}</dd>
          </div>
        ))}
      </dl>}
      <div className="about-foot">
        <button type="button" className="push" onClick={close} data-autofocus>{t.ok}</button>
      </div>
    </div>
  );
}
