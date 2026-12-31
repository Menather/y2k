import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "../../desktop/icons";
import { play } from "../../sound";
import { desktopText, loginText as t } from "../../text";
import { Settings } from "../settings/Settings";
import { StartOver } from "../start-over/StartOver";
import "./login.css";

// Les fenêtres que l'écran de connexion peut ouvrir, avec leur nom d'application et leur retour.
const windows = {
  settings: { icon: "settings", Content: Settings, back: null },
  startOver: { icon: "warning", Content: StartOver, back: "settings" },
} as const satisfies Record<string, { icon: IconName; Content: unknown; back: string | null }>;

type WindowId = keyof typeof windows;

/** L'écran de connexion, à l'ouverture du jeu : entrer, ou passer par les réglages. Une seule fenêtre à la fois. */
export function Login({ enter }: { enter: () => void }) {
  const [shown, setShown] = useState<WindowId | null>(null);
  const frame = useRef<HTMLElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const visited = useRef(false);

  // Le clavier suit la fenêtre affichée. De retour des réglages, il retrouve le bouton qui les a ouverts.
  useEffect(() => {
    if (shown) visited.current = true;
    if (!shown && visited.current) settingsButton.current?.focus();
    else frame.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [shown]);

  const open = (id: string) => {
    play(id === "startOver" ? "alert" : "open");
    setShown(id as WindowId);
  };

  if (!shown) {
    return (
      <main className="login">
        <section ref={frame} className="window raised active" aria-label={t.title}>
          <header className="title-bar"><span className="title-text">{t.title}</span></header>
          <div className="login-body">
            <Icon name="logo" size={64} />
            <div>
              <p className="login-message">{t.message}</p>
              <dl>
                <dt>{t.user}</dt>
                <dd>{t.userValue}</dd>
                <dt>{t.password}</dt>
                <dd>{t.passwordValue}</dd>
              </dl>
              <p>{t.detail}</p>
            </div>
          </div>
          <div className="login-buttons">
            <button type="button" className="push" onClick={enter} data-autofocus>{t.login}</button>
            <button ref={settingsButton} type="button" className="push" onClick={() => open("settings")}>{t.settings}</button>
          </div>
        </section>
      </main>
    );
  }

  const { icon, Content, back } = windows[shown];
  const title = desktopText.apps[shown];
  const close = () => {
    play("close");
    setShown(back);
  };
  return (
    <main className="login">
      <section
        ref={frame}
        key={shown}
        role="dialog"
        aria-label={title}
        className="window raised active"
        onKeyDown={(event) => event.key === "Escape" && close()}
      >
        <header className="title-bar">
          <Icon name={icon} size={18} />
          <span className="title-text">{title}</span>
          <button type="button" className="title-button title-close" aria-label={desktopText.close} title={desktopText.close} onClick={close}>
            <Icon name="close" size={11} />
          </button>
        </header>
        <Content close={close} open={open} />
      </section>
    </main>
  );
}
