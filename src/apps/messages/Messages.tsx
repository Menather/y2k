import { useEffect } from "react";
import type { ContentProps } from "../../desktop/types";
import { balance, currentMail, filesIn, readMail } from "../../game";
import { chatText, count, desktopText, fill, messagesText as t } from "../../text";
import { act, useGame } from "../session";
import { workplace } from "../workplace";
import "./messages.css";

const COMMON = {
  company: t.company,
  manager: t.manager,
  chat: desktopText.apps.chat,
  intern: chatText.names.first,
  total: count(balance.campaignFiles),
};

/** La messagerie ne garde qu'un message : le dernier de la direction. */
export function Messages({ close, open }: ContentProps) {
  const game = useGame();
  const id = currentMail(game);
  const mail = t.items[id];
  const values = { ...COMMON, count: count(filesIn(game.disk)) };
  useEffect(() => act(readMail), [id]);

  return (
    <div className="mail">
      <dl>
        <dt>{t.from}</dt>
        <dd>{fill(t.fromValue, values)}</dd>
        <dt>{t.subject}</dt>
        <dd>{fill(mail.subject, values)}</dd>
      </dl>
      <div className="mail-body sunken" aria-live="polite">
        <p className="mail-headline">{fill(mail.headline, values)}</p>
        {mail.body.map((line) => <p key={line}>{fill(line, values)}</p>)}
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
