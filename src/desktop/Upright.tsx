import { useLying } from "../phone";
import { desktopText as t } from "../text";
import { Icon } from "./icons";

/** Téléphone couché : ce message couvre le jeu, qui continue dessous, jusqu'à ce que le joueur le redresse. */
export function Upright() {
  if (!useLying()) return null;
  return (
    <div className="upright" role="alert">
      <section className="window raised active">
        <header className="title-bar"><span className="title-text">{t.system}</span></header>
        <div className="message-box">
          <Icon name="warning" size={40} />
          <div>
            <p>{t.upright.message}</p>
            <p>{t.upright.detail}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
