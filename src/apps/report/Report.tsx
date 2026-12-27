import type { ContentProps } from "../../desktop/types";
import { summary } from "../../game";
import { count, fill, reportText as t } from "../../text";
import { ISSUES } from "../links";
import { useGame } from "../session";
import "./report.css";

/** Le bilan de fin de démo. */
export function Report({ open }: ContentProps) {
  const { playedMs, processed, right, earned, remaining } = summary(useGame());
  const seconds = Math.round(playedMs / 1000);
  const rows = [
    [t.time, fill(t.timeValue, { minutes: String(Math.floor(seconds / 60)), seconds: String(seconds % 60) })],
    [t.right, fill(t.rightValue, { right: count(right), count: count(processed) })],
    [t.earned, fill(t.earnedValue, { money: count(earned) })],
  ];
  return (
    <div className="report" tabIndex={-1} data-autofocus>
      <div className="report-page sunken">
        <dl>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="report-remaining">{fill(t.remaining, { count: count(remaining) })}</p>
      </div>
      <p>{t.ending}</p>
      <div className="report-foot">
        <a href={ISSUES} target="_blank" rel="noreferrer">{t.feedback}</a>
        <button type="button" className="push" onClick={() => open("startOver")}>{t.startOver}</button>
      </div>
    </div>
  );
}
