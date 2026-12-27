import { useEffect, useRef, useState, type Dispatch } from "react";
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
    <time className="tray sunken" title={t.clock}>
      {now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
    </time>
  );
}

export function Taskbar({ apps, state, open, dispatch }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const startButton = useRef<HTMLButtonElement>(null);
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
                icon: app.icon,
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
      <Clock />
    </footer>
  );
}
