import { useEffect } from "react";
import type { ContentProps } from "../../desktop/types";
import { balance, currentMail, readMail } from "../../game";
import { count, fill, messagesText as t } from "../../text";
import { act, useGame } from "../session";
import { workplace } from "../workplace";
import "./messages.css";

const VALUES = {
  company: t.company,
  manager: t.manager,
  count: count(balance.demoFiles),
  total: count(balance.campaignFiles),
};

/** La messagerie ne garde qu'un message : le dernier de la direction. */
export function Messages({ close, open }: ContentProps) {
  const game = useGame();
  const id = currentMail(game);
  const mail = t.items[id];
  useEffect(() => act(readMail), [id]);

  return (
    <div className="mail">
      <dl>
        <dt>{t.from}</dt>
        <dd>{fill(t.fromValue, VALUES)}</dd>
        <dt>{t.subject}</dt>
        <dd>{fill(mail.subject, VALUES)}</dd>
      </dl>
      <div className="mail-body sunken" aria-live="polite">
        <p className="mail-headline">{fill(mail.headline, VALUES)}</p>
        {mail.body.map((line) => <p key={line}>{line}</p>)}
        <p>{t.manager}</p>
      </div>
      <button
        type="button"
        className="push"
        data-autofocus
        onClick={() => {
          close();
          open(workplace(game));
        }}
      >
        {mail.button}
      </button>
    </div>
  );
}
