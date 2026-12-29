import type { ContentProps } from "../../desktop/types";
import { canContinue, summary } from "../../game";
import { count, fill, reportText as t } from "../../text";
import { ISSUES } from "../links";
import { comeBack, useGame } from "../session";
import "./report.css";

/** Le bilan de fin de disque. */
export function Report({ open }: ContentProps) {
  const game = useGame();
  const { playedMs, processed, byHand, right, earned, fees, remaining } = summary(game);
  const automated = game.disk > 0;
  const next = canContinue(game) ? t.next[game.disk] : undefined;
  const seconds = Math.round(playedMs / 1000);
  const rows = [
    [t.time, fill(t.timeValue, { minutes: String(Math.floor(seconds / 60)), seconds: String(seconds % 60) })],
    ...(automated ? [[t.byHand, count(byHand)], [t.byScripts, count(processed - byHand)]] : []),
    [t.right, fill(t.rightValue, { right: count(right), count: count(byHand) })],
    [t.earned, fill(t.earnedValue, { money: count(earned) })],
    ...(automated ? [[t.fees, fill(t.earnedValue, { money: count(fees) })]] : []),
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
      <p>{next?.text ?? t.ending}</p>
      <div className="report-foot">
        <a href={ISSUES} target="_blank" rel="noreferrer">{t.feedback}</a>
        {next
          ? <button type="button" className="push" onClick={comeBack}>{next.button}</button>
          : <button type="button" className="push" onClick={() => open("startOver")}>{t.startOver}</button>}
      </div>
    </div>
  );
}
