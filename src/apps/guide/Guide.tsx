import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { answerGuide, balance, fileAt, guideStep, openFolder, skipGuide, type GameState, type GuideStep } from "../../game";
import { count, fill, guideText as t, messagesText } from "../../text";
import { act, useGame } from "../session";
import "./guide.css";
import { Portrait } from "./Portrait";

const VALUES = { company: messagesText.company, manager: messagesText.manager, total: count(balance.campaignFiles) };

/** L'application où se passe une étape, et l'élément à entourer, que cette application marque de `data-guide`. */
interface Scene {
  app: "explorer" | "inspector";
  target: string;
  /** `false` : le responsable parle de la fenêtre en général, sans rien montrer. */
  ring: boolean;
  /** Où se met la bulle : dans le vide sous les fichiers, à la place des améliorations, ou à leur gauche. */
  room: "below" | "shop" | "beside";
}

function sceneOf(step: GuideStep): Scene {
  const inspector = { app: "inspector", ring: true, room: "shop" } as const;
  switch (step.id) {
    case "welcome": return { app: "explorer", target: "files", ring: false, room: "below" };
    case "open": return { app: "explorer", target: "file", ring: true, room: "below" };
    case "analysis": return { ...inspector, target: "analysis" };
    case "decide": return { ...inspector, target: { none: "validate", twoDigitYear: "correct", damaged: "correct", duplicate: "delete" }[step.problem] };
    case "next":
    case "wrong": return { ...inspector, target: "next" };
    case "upgrades": return { ...inspector, target: "upgrades", room: "beside" };
    case "goodbye": return { ...inspector, target: "next", ring: false };
  }
}

function speech(step: GuideStep): string {
  switch (step.id) {
    case "decide": return t.decide[step.problem];
    case "open":
    case "wrong": return t[step.id][0];
    case "analysis": return t.analysis[Math.min(step.n, t.analysis.length - 1)];
    case "next": return t.next[Math.min(step.n, t.next.length) - 1];
    default: return t[step.id].text;
  }
}

interface Box { left: number; top: number; width: number; height: number }
interface Placement {
  /** Bulle, en pixels depuis le coin de l'écran. */
  x: number;
  y: number;
  ring: Box | null;
  /** Pointe de la bulle : son bord, et sa distance depuis le début de ce bord. */
  tail: { side: "left" | "right" | "top"; at: number } | null;
}

const find = (name: string): HTMLElement | null => document.querySelector(`[data-guide="${name}"]`);
const GAP = 12;
const RING = 5;
/** Délai avant de dire qu'on ne voit plus rien : une fenêtre met un instant à s'ouvrir. */
const LOST_MS = 400;

/** Place la bulle près de sa cible, ou rend `null` si la cible est fermée, réduite ou cachée par une autre fenêtre. */
function place({ target, ring, room }: Scene, bubble: HTMLElement): Placement | null {
  const element = find(target);
  const box = element?.getBoundingClientRect();
  if (!element || !box?.width) return null;
  const above = document
    .elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    .find((candidate) => !bubble.contains(candidate));
  // Rien à cet endroit : la cible est hors de l'écran, mais sa fenêtre n'est pas cachée.
  if (above && !element.closest(".window")!.contains(above)) return null;

  const { offsetWidth: width, offsetHeight: height } = bubble;
  const inside = (value: number, size: number, screen: number) => Math.round(Math.max(GAP, Math.min(value, screen - size - GAP)));
  const middle = box.top + box.height / 2;
  let x: number;
  let y: number;
  if (room === "below") {
    const list = find("files")!.getBoundingClientRect();
    x = list.right - width - GAP;
    y = list.bottom - height - GAP;
  } else {
    const shop = find("upgrades")!.getBoundingClientRect();
    x = room === "shop" ? shop.left + GAP : shop.left - width - 2 * GAP;
    // Jamais plus bas que les améliorations : l'argent gagné reste visible en dessous.
    y = Math.min(middle - height / 2, shop.bottom - height);
  }
  x = inside(x, width, window.innerWidth);
  y = inside(y, height, window.innerHeight);
  const side = room === "below" ? "top" : room === "shop" ? "left" : "right";
  return {
    x,
    y,
    ring: ring ? { left: box.left, top: box.top, width: box.width, height: box.height } : null,
    tail: ring ? { side, at: side === "top" ? width / 2 : Math.max(16, Math.min(middle - y, height - 16)) } : null,
  };
}

/** Le responsable, à côté du joueur, le temps du tutoriel. */
export function Guide({ open }: { open: (id: string) => void }) {
  const game = useGame();
  const step = guideStep(game);
  return step && <Bubble game={game} step={step} open={open} />;
}

function Bubble({ game, step, open }: { game: GameState; step: GuideStep; open: (id: string) => void }) {
  const scene = sceneOf(step);
  const bubble = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<Placement | "lost" | null>(null);
  const lost = placement === "lost";

  // Les fenêtres bougent sans prévenir : la bulle suit sa cible à chaque image.
  useLayoutEffect(() => {
    let seen = performance.now();
    let frame = 0;
    const follow = () => {
      const now = performance.now();
      const found = place(scene, bubble.current!);
      if (found) seen = now;
      const next = found ?? (now - seen > LOST_MS ? "lost" : null);
      if (next) setPlacement((shown) => (JSON.stringify(shown) === JSON.stringify(next) ? shown : next));
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [scene.target, scene.room, scene.ring]);

  const asks = lost || step.id === "welcome" || step.id === "upgrades" || step.id === "goodbye";
  const visible = placement !== null;
  // Quand le responsable attend une réponse, le clavier va sur son bouton.
  useEffect(() => {
    if (visible && asks) bubble.current!.querySelector<HTMLElement>("button")!.focus();
  }, [visible, asks, lost, step.id]);

  /** Le bouton cliqué va disparaître : le clavier revient au travail. */
  const reply = (rule: (state: GameState) => GameState) => {
    act(rule);
    document.querySelector<HTMLElement>(".window.active [data-autofocus]")?.focus();
  };
  const show = () => {
    if (scene.app === "explorer") act((current) => openFolder(current, fileAt(game.seed, 1).path));
    open(scene.app);
    // Le bouton part tout de suite, pour ne pas reprendre le clavier à la fenêtre qui revient.
    setPlacement(null);
  };

  const at = placement && !lost ? placement : null;
  return (
    <div className="guide">
      {at?.ring && <div key={scene.target} className="guide-ring" style={{ left: at.ring.left - RING, top: at.ring.top - RING, width: at.ring.width + 2 * RING, height: at.ring.height + 2 * RING }} />}
      <div
        ref={bubble}
        className={`guide-bubble${lost ? " lost" : ""}`}
        role="group"
        aria-label={VALUES.manager}
        style={at ? { left: at.x, top: at.y } : lost ? undefined : { visibility: "hidden" }}
      >
        {at?.tail && <i className={at.tail.side} style={at.tail.side === "top" ? { left: at.tail.at } : { top: at.tail.at }} />}
        <Portrait />
        <div>
          <b>{VALUES.manager}</b>
          <p role="status">{lost ? t.lost.text : fill(speech(step), VALUES)}</p>
        </div>
        {lost ? (
          <div className="guide-buttons"><button type="button" className="push" onClick={show}>{t.lost.button}</button></div>
        ) : (step.id === "welcome" || step.id === "upgrades" || step.id === "goodbye") && (
          <div className="guide-buttons">
            <button type="button" className="push" onClick={() => reply(answerGuide)}>{fill(t[step.id].button, VALUES)}</button>
            {step.id === "welcome" && <button type="button" className="push" onClick={() => reply(skipGuide)}>{t.welcome.skip}</button>}
          </div>
        )}
      </div>
    </div>
  );
}
