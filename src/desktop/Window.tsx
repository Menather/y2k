import { useEffect, useRef, useState, type Dispatch, type KeyboardEvent, type PointerEvent } from "react";
import { usePhone } from "../phone";
import { desktopText as t, fill } from "../text";
import { Icon } from "./icons";
import { Menu } from "./Menu";
import type { DesktopApp } from "./types";
import type { Area, DesktopAction, WindowState } from "./windows";

interface Props {
  app: DesktopApp;
  state: WindowState;
  area: Area;
  active: boolean;
  dispatch: Dispatch<DesktopAction>;
  open: (id: string) => void;
}

const STEP = 16;
const MENU = { width: 180, height: 142 };
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
};

/** Hauteur de la fenêtre avec tout son contenu, même quand elle défile. 0 si elle est réduite. */
export function fullHeight(frame: HTMLElement): number {
  const body = frame.querySelector(".window-body")!;
  return frame.offsetHeight + (frame.classList.contains("tall") ? body.scrollHeight - body.clientHeight : 0);
}

export function Window({ app, state, area, active, dispatch, open }: Props) {
  const { id, x, y } = state;
  // Sur téléphone, un programme prend tout l'écran et une boîte de message reste au centre : rien ne se déplace.
  const phone = usePhone();
  const maximized = state.maximized || (phone && !app.dialog);
  const tall = !maximized && state.height > area.height;
  const title = app.title ?? app.name;
  const frame = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const grab = useRef<{ x: number; y: number } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  // Position de départ pendant un déplacement au clavier, pour pouvoir annuler.
  const [keyMove, setKeyMove] = useState<{ x: number; y: number } | null>(null);
  const close = () => dispatch({ type: "close", id });
  const toggle = () => dispatch({ type: "toggleMaximize", id });

  // Le contenu peut grandir sans que le bureau le sache : la fenêtre se mesure à chaque changement.
  useEffect(() => {
    if (maximized) return;
    const observer = new ResizeObserver(() => dispatch({ type: "measure", id, height: fullHeight(frame.current!) }));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, [id, maximized, dispatch]);

  // Le menu reste à l'écran même quand la fenêtre en sort à moitié.
  const popup = {
    left: maximized ? 0 : Math.max(-x, Math.min(0, area.width - x - MENU.width)),
    ...(!maximized && y > area.height - MENU.height ? { bottom: 25 } : { top: 25 }),
  };

  const onTitleDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || maximized || phone || (event.target as Element).closest("button, .menu")) return;
    grab.current = { x: event.clientX - x, y: event.clientY - y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onTitleMove = (event: PointerEvent<HTMLElement>) => {
    if (grab.current) dispatch({ type: "move", id, x: event.clientX - grab.current.x, y: event.clientY - grab.current.y });
  };
  const drop = () => {
    grab.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (keyMove) {
      const arrow = ARROWS[event.key];
      if (arrow) dispatch({ type: "move", id, x: x + arrow[0], y: y + arrow[1] });
      else if (event.key === "Enter") setKeyMove(null);
      else if (event.key === "Escape") {
        dispatch({ type: "move", id, ...keyMove });
        setKeyMove(null);
      } else return;
      event.preventDefault();
    } else if (event.key === "Escape" && app.dialog) close();
  };

  return (
    <section
      ref={frame}
      id={`window-${id}`}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      hidden={state.minimized}
      className={`window raised${active ? " active" : ""}${maximized ? " maximized" : ""}${tall ? " tall" : ""}${keyMove ? " moving" : ""}`}
      style={maximized ? { zIndex: state.z } : { left: x, top: y, width: state.width, zIndex: state.z }}
      onFocus={() => dispatch({ type: "focus", id })}
      onPointerDown={() => {
        setKeyMove(null);
        dispatch({ type: "focus", id });
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyMove(null);
      }}
      onKeyDown={onKeyDown}
    >
      <header
        className="title-bar"
        onPointerDown={onTitleDown}
        onPointerMove={onTitleMove}
        onPointerUp={drop}
        onPointerCancel={drop}
        onDoubleClick={(event) => {
          if (!app.dialog && !phone && !(event.target as Element).closest("button, .menu")) toggle();
        }}
      >
        <div className="title-menu" data-menu-owner>
          <button
            ref={menuButton}
            type="button"
            className="title-icon"
            aria-label={fill(t.windowMenu, { title })}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={app.icon} size={18} />
          </button>
          {menuOpen && (
            <div className="title-popup" style={popup}><Menu
              label={fill(t.windowMenu, { title })}
              onClose={(back) => {
                setMenuOpen(false);
                if (back) menuButton.current?.focus();
              }}
              items={[
                ...(phone
                  ? []
                  : [{
                      label: t.move,
                      disabled: maximized,
                      run: () => {
                        frame.current?.focus();
                        setKeyMove({ x, y });
                      },
                    }]),
                ...(app.dialog
                  ? []
                  : [
                      { label: t.minimize, run: () => dispatch({ type: "minimize", id }) },
                      ...(phone ? [] : [{ label: maximized ? t.restore : t.maximize, run: toggle }]),
                    ]),
                { label: t.close, separated: !phone || !app.dialog, run: close },
              ]}
            /></div>
          )}
        </div>
        <span className="title-text">{title}</span>
        {!app.dialog && (
          <>
            <button type="button" className="title-button" aria-label={t.minimize} title={t.minimize} onClick={() => dispatch({ type: "minimize", id })}>
              <Icon name="minimize" size={11} />
            </button>
            {!phone && (
              <button type="button" className="title-button" aria-label={maximized ? t.restore : t.maximize} title={maximized ? t.restore : t.maximize} onClick={toggle}>
                <Icon name={maximized ? "restore" : "maximize"} size={11} />
              </button>
            )}
          </>
        )}
        <button type="button" className="title-button title-close" aria-label={t.close} title={t.close} onClick={close}>
          <Icon name="close" size={11} />
        </button>
      </header>
      <div className="window-body">
        <app.Content close={close} open={open} arrange={phone ? undefined : () => dispatch({ type: "arrange" })} />
      </div>
    </section>
  );
}
