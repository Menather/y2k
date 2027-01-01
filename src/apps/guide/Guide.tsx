import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { answerGuide, balance, fileAt, guideStep, openFolder, skipGuide, type GameState, type GuideStep } from "../../game";
import { chatText, count, desktopText, fill, guideText as t, messagesText } from "../../text";
import { onPhone, usePhone } from "../../phone";
import { act, useGame } from "../session";
import { showTab } from "../Tabs";
import "./guide.css";
import { Portrait } from "./Portrait";

const VALUES = { chat: desktopText.apps.chat, intern: chatText.names.first, company: messagesText.company, manager: messagesText.manager, total: count(balance.campaignFiles), fee: `${Math.round(balance.autoexec.fee * 100)}%` };

/** L'application où se passe une étape, et l'élément à entourer, que cette application marque de `data-guide`. */
interface Scene {
  app: "explorer" | "inspector" | "autoexec";
  target: string;
  /** `false` : le responsable parle de la fenêtre en général, sans rien montrer. */
  ring: boolean;
  /** Où se met la bulle : dans le vide sous les fichiers, à la place des améliorations, à leur gauche, ou sur le journal d'AutoExec 2000. */
  room: "below" | "shop" | "beside" | "log";
}

function sceneOf(step: GuideStep): Scene {
  const autoexec = { app: "autoexec", ring: true, room: "log" } as const;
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
    case "monday": return { app: "explorer", target: "files", ring: false, room: "below" };
    case "zip":
    case "exe":
    case "dll":
    case "dat":
    case "intern":
    case "lesson":
    case "crew":
    case "lineup":
    case "armchair": return { app: "explorer", target: "files", ring: false, room: "below" };
    case "delivery":
    case "shipment":
    case "handover":
    case "crate":
    case "convoy":
    case "gift":
    case "ferry":
    case "hike":
    case "moving":
    case "drive": return { app: "explorer", target: "tree", ring: true, room: "below" };
    case "hole":
    case "wrongBlock": return { ...autoexec, target: "blocks" };
    case "save":
    case "folder":
    case "run": return { ...autoexec, target: step.id };
    case "farewell": return { ...autoexec, target: "shop" };
    case "autoexec":
    case "running":
    case "works":
    case "fee": return { ...autoexec, target: "autoexec", ring: false };
  }
}

function speech(step: GuideStep, phone: boolean): string {
  switch (step.id) {
    case "open": return phone ? t.openPhone : t.open[0];
    case "decide": return t.decide[step.problem];
    case "wrong":
    case "hole":
    case "wrongBlock":
    case "save":
    case "run":
    case "running": return t[step.id][0];
    case "analysis": return t.analysis[Math.min(step.n, t.analysis.length - 1)];
    case "next": return t.next[Math.min(step.n, t.next.length) - 1];
    default: return t[step.id].text;
  }
}

/** Sur téléphone, l'onglet où se trouve la cible. */
function showTabOf({ app, target }: Scene): void {
  if (app === "inspector") showTab(app, target === "upgrades" ? "upgrades" : "file");
  if (app === "autoexec") showTab(app, target === "shop" ? "scripts" : "run");
}

interface Box { left: number; top: number; width: number; height: number }
interface Placement {
  /** Bulle, en pixels depuis le coin de l'écran. */
  x: number;
  y: number;
  ring: Box | null;
  /** Pointe de la bulle : son bord, et sa distance depuis le début de ce bord. */
  tail: { side: "left" | "right" | "top" | "bottom"; at: number } | null;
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

  if (onPhone()) return placeOnPhone(box, ring, element.closest(".window")!.getBoundingClientRect(), bubble);

  const { offsetWidth: width, offsetHeight: height } = bubble;
  const inside = (value: number, size: number, screen: number) => Math.round(Math.max(GAP, Math.min(value, screen - size - GAP)));
  const middle = box.top + box.height / 2;
  const shop = find("upgrades")?.getBoundingClientRect() ?? box;
  let x: number;
  let y: number;
  if (room === "below") {
    const list = find("files")!.getBoundingClientRect();
    x = list.right - width - GAP;
    y = list.bottom - height - GAP;
  } else if (room === "log") {
    // Le bas du journal et la barre d'état : les blocs et les boutons restent libres.
    const frame = element.closest(".window")!.getBoundingClientRect();
    x = frame.right - width - GAP;
    y = frame.bottom - height - GAP;
  } else {
    x = room === "shop" ? shop.left + GAP : shop.left - width - 2 * GAP;
    // Jamais plus bas que les améliorations : l'argent gagné reste visible en dessous.
    y = Math.min(middle - height / 2, shop.bottom - height);
  }
  x = inside(x, width, window.innerWidth);
  y = inside(y, height, window.innerHeight);
  let side: "left" | "right" | "top" | "bottom" = room === "below" ? "top" : room === "shop" ? "left" : "right";
  if (room === "shop" && x < box.right) {
    // Fenêtre au bord droit de l'écran : la bulle passe sous sa cible, ou au-dessus du bouton du bas pour laisser voir l'argent.
    side = target === "next" ? "bottom" : "top";
    y = inside(side === "top" ? box.bottom + GAP + RING : box.top - height - GAP - RING, height, window.innerHeight);
    x = inside(Math.min(box.left + box.width / 2 - width / 2, shop.right - width), width, window.innerWidth);
  }
  return {
    x,
    y,
    ring: ring ? { left: box.left, top: box.top, width: box.width, height: box.height } : null,
    tail: ring && room !== "log" && target !== "tree" ? { side, at: side === "top" && room === "below" ? width / 2 : side === "top" || side === "bottom" ? Math.max(16, Math.min(box.left + box.width / 2 - x, width - 16)) : Math.max(16, Math.min(middle - y, height - 16)) } : null,
  };
}

/** Sur téléphone, la bulle prend la largeur : sous la cible s'il y a la place, sinon au-dessus, sinon en bas de la fenêtre. */
function placeOnPhone(box: DOMRect, ring: boolean, frame: DOMRect, bubble: HTMLElement): Placement {
  const { offsetWidth: width, offsetHeight: height } = bubble;
  const x = (window.innerWidth - width) / 2;
  const below = box.bottom + GAP + RING;
  const above = box.top - height - GAP - RING;
  const side = below + height <= window.innerHeight ? "top" : above >= 0 ? "bottom" : null;
  return {
    x,
    y: Math.round(!ring || !side ? frame.bottom - height - GAP : side === "top" ? below : above),
    ring: ring ? { left: box.left, top: box.top, width: box.width, height: box.height } : null,
    tail: ring && side ? { side, at: Math.max(16, Math.min(box.left + box.width / 2 - x, width - 16)) } : null,
  };
}

/** Le responsable, à côté du joueur, le temps du tutoriel. */
export function Guide({ open }: { open: (id: string) => void }) {
  const game = useGame();
  const step = guideStep(game);
  return step && <Bubble game={game} step={step} open={open} />;
}

function Bubble({ game, step, open }: { game: GameState; step: GuideStep; open: (id: string) => void }) {
  const phone = usePhone();
  const scene = sceneOf(step);
  // L'arborescence n'est pas montrée sur téléphone : la liste des dossiers la remplace.
  if (phone && scene.target === "tree") scene.target = "files";
  useLayoutEffect(() => {
    if (phone) showTabOf(scene);
  }, [phone, scene.app, scene.target]);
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

  const answer = "button" in t[step.id] ? (t[step.id] as { button: string }).button : null;
  const asks = lost || answer !== null;
  const visible = placement !== null;
  // Quand le responsable attend une réponse, le clavier va sur son bouton.
  useEffect(() => {
    if (visible && asks) bubble.current!.querySelector<HTMLElement>("button")!.focus();
  }, [visible, asks, lost, step.id]);

  /** Le bouton cliqué va disparaître : le clavier revient au travail. */
  const reply = (rule: (state: GameState) => GameState) => {
    const next = guideStep(rule(game));
    act(rule);
    if (next && sceneOf(next).app !== scene.app) return open(sceneOf(next).app);
    document.querySelector<HTMLElement>(".window.active [data-autofocus]")?.focus();
  };
  const show = () => {
    if (step.id === "welcome" || step.id === "open") act((current) => openFolder(current, fileAt(game.seed, 1).path));
    if (phone) showTabOf(scene);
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
        {at?.tail && <i className={at.tail.side} style={at.tail.side === "top" || at.tail.side === "bottom" ? { left: at.tail.at } : { top: at.tail.at }} />}
        <Portrait />
        <div>
          <b>{VALUES.manager}</b>
          <p role="status">{lost ? t.lost.text : fill(speech(step, phone), VALUES)}</p>
        </div>
        {lost ? (
          <div className="guide-buttons"><button type="button" className="push" onClick={show}>{t.lost.button}</button></div>
        ) : answer && (
          <div className="guide-buttons">
            <button type="button" className="push" onClick={() => reply(answerGuide)}>{fill(answer, VALUES)}</button>
            {(step.id === "welcome" || step.id === "monday") && <button type="button" className="push" onClick={() => reply(skipGuide)}>{t.welcome.skip}</button>}
          </div>
        )}
      </div>
    </div>
  );
}
