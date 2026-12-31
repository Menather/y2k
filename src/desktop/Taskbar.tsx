import { useEffect, useRef, useState, type Dispatch } from "react";
import { isMuted, play, setMuted } from "../sound";
import { desktopText as t } from "../text";
import { Icon } from "./icons";
import { Menu } from "./Menu";
import type { DesktopApp } from "./types";
import type { DesktopAction, DesktopState } from "./windows";

interface Props {
  apps: DesktopApp[];
  state: DesktopState;
  open: (app: DesktopApp) => void;
  dispatch: Dispatch<DesktopAction>;
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time title={t.clock}>
      {now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
    </time>
  );
}

function MuteButton() {
  const [off, setOff] = useState(isMuted);
  const label = off ? t.unmute : t.mute;
  return (
    <button
      type="button"
      className="tray-button"
      aria-label={label}
      title={label}
      // La souris ne prend pas le clavier à la fenêtre en cours.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        setMuted(!off);
        setOff(!off);
        if (off) play("validate");
      }}
    >
      <Icon name={off ? "soundOff" : "soundOn"} size={22} />
    </button>
  );
}

export function Taskbar({ apps, state, open, dispatch }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const startButton = useRef<HTMLButtonElement>(null);
  // Sur téléphone, la barre défile : le programme en cours y reste visible.
  useEffect(() => {
    if (state.activeId) document.getElementById(`task-${state.activeId}`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [state.activeId]);
  const menuApps = [...apps.filter((a) => a.place === "both"), ...apps.filter((a) => a.place === "menuEnd")];

  return (
    <footer className="taskbar" aria-label={t.taskbar}>
      <div className="start" data-menu-owner>
        <button
          ref={startButton}
          id="start-button"
          type="button"
          className={`push start-button${menuOpen ? " pressed" : ""}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Icon name="logo" size={21} />
          {t.start}
        </button>
        {menuOpen && (
          <div className="start-menu raised">
            <div className="start-band" aria-hidden="true"><span>{t.system}</span></div>
            <Menu
              label={t.startMenu}
              onClose={(back) => {
                setMenuOpen(false);
                if (back) startButton.current?.focus();
              }}
              items={menuApps.map((app) => ({
                label: app.name,
                icon: app.shortcutIcon ?? app.icon,
                separated: app.place === "menuEnd",
                run: () => open(app),
              }))}
            />
          </div>
        )}
      </div>
      <div className="tasks">
        {state.windows.map((w) => {
          const app = apps.find((a) => a.id === w.id)!;
          const active = state.activeId === w.id;
          return (
            <button
              key={w.id}
              id={`task-${w.id}`}
              type="button"
              className={`push task${active ? " pressed" : ""}`}
              aria-pressed={active}
              title={app.name}
              // Comme à l'époque : le bouton de la fenêtre active la réduit. Une boîte de message, elle, reste.
              onClick={() => dispatch({ type: active && !app.dialog ? "minimize" : "focus", id: w.id })}
            >
              <Icon name={app.icon} size={18} />
              <span>{app.name}</span>
            </button>
          );
        })}
      </div>
      <div className="tray">
        {apps.filter((app) => app.tray).map((app) => (
          <button
            key={app.id}
            type="button"
            className="tray-button"
            aria-label={app.name}
            title={app.name}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => open(app)}
          >
            <Icon name={app.shortcutIcon ?? app.icon} size={22} />
          </button>
        ))}
        <MuteButton />
        <Clock />
      </div>
    </footer>
  );
}
