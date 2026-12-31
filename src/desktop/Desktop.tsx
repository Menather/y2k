import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, type ComponentType } from "react";
import { play, playIfQuiet } from "../sound";
import { desktopText as t, fill } from "../text";
import "./desktop.css";
import { Icon } from "./icons";
import { moveFocus } from "./Menu";
import { Taskbar } from "./Taskbar";
import type { DesktopApp } from "./types";
import { Window } from "./Window";
import { initialState, reduce } from "./windows";

const TASKBAR = 38; // même hauteur que --taskbar dans desktop.css
const readArea = () => ({ width: window.innerWidth, height: window.innerHeight - TASKBAR });

interface Props {
  apps: DesktopApp[];
  /** Programme sans fenêtre, lancé avec le bureau, qui peut ouvrir des applications. */
  Background: ComponentType<{ open: (id: string) => void }>;
}

export function Desktop({ apps, Background }: Props) {
  const [state, dispatch] = useReducer(reduce, undefined, () => initialState(readArea()));
  const { activeId, focusRequest, left } = state;
  const icons = useRef<HTMLDivElement>(null);
  const open = useCallback((app: DesktopApp) => dispatch({ type: "open", id: app.id, width: app.width, dialog: app.dialog }), []);
  const openById = useCallback(
    (id: string) => open(apps.find((app) => app.id === id)!),
    [apps, open],
  );

  // Une nouvelle fenêtre trouve sa place avant d'apparaître : il faut d'abord connaître les hauteurs.
  useLayoutEffect(() => {
    if (state.windows.every((w) => w.placed)) return;
    const heights = state.windows.map(({ id }) => [id, document.getElementById(`window-${id}`)?.offsetHeight ?? 0]);
    dispatch({ type: "place", heights: Object.fromEntries(heights) });
  }, [state.windows]);

  useEffect(() => play("startup"), []);

  // Une fenêtre qui s'ouvre ou se ferme fait un petit bruit, une boîte de message un vrai son.
  const heard = useRef(state.windows);
  useEffect(() => {
    const before = heard.current;
    heard.current = state.windows;
    const opened = state.windows.find((w) => !before.some((old) => old.id === w.id));
    if (opened) {
      if (apps.find((app) => app.id === opened.id)!.dialog) play("alert");
      else playIfQuiet("open");
    } else if (state.windows.length < before.length) playIfQuiet("close");
  }, [state.windows, apps]);

  useEffect(() => {
    const onResize = () => dispatch({ type: "resize", area: readArea() });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Le clavier suit la fenêtre active, et retrouve sa place quand la dernière part.
  useEffect(() => {
    if (activeId) {
      const frame = document.getElementById(`window-${activeId}`);
      if (frame && !frame.contains(document.activeElement)) (frame.querySelector<HTMLElement>("[data-autofocus]") ?? frame).focus();
    } else if (left) {
      const origin = document.getElementById(`${left.how === "closed" ? "icon" : "task"}-${left.id}`);
      (origin ?? document.getElementById("start-button"))?.focus();
    }
  }, [activeId, focusRequest, left]);

  return (
    <div className="desktop">
      <Background open={openById} />
      <main
        className="workspace"
        onPointerDown={(event) => {
          if (event.target === event.currentTarget || event.target === icons.current) dispatch({ type: "deactivate" });
        }}
      >
        <div
          ref={icons}
          className="icons"
          role="group"
          aria-label={t.desktopIcons}
          onKeyDown={(event) => {
            if (moveFocus(event.key, event.currentTarget)) event.preventDefault();
          }}
        >
          {apps.filter((app) => app.place === "both").map((app) => (
            <button
              key={app.id}
              id={`icon-${app.id}`}
              type="button"
              className="desktop-icon"
              onFocus={() => dispatch({ type: "deactivate" })}
              onDoubleClick={() => open(app)}
              // Un « clic » sans souris vient du clavier ou d'un lecteur d'écran : il ouvre tout de suite.
              onClick={(event) => event.detail === 0 && open(app)}
            >
              <Icon name={app.shortcutIcon ?? app.icon} size={40} />
              <span>{app.name}</span>
            </button>
          ))}
        </div>
        <p className="watermark">
          {t.system}
          <br />
          {fill(t.watermark, { version: __VERSION__ })}
        </p>
        {state.windows.map((w) => (
          <Window key={w.id} app={apps.find((a) => a.id === w.id)!} state={w} area={state.area} active={w.id === activeId} dispatch={dispatch} open={openById} />
        ))}
      </main>
      <Taskbar apps={apps} state={state} open={open} dispatch={dispatch} />
    </div>
  );
}
