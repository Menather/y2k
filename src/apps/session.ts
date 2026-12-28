import { useEffect, useSyncExternalStore } from "react";
import { advance, currentMail, loadGame, resetGame, saveGame, type GameState } from "../game";
import { play, playRepeated } from "../sound";

// La partie en cours, partagée par les applications. Elle vit hors des fenêtres : en fermer une ne perd rien.

const TICK_MS = 100;

let state = loadGame();
let run = 0;
let lastTick = 0;
const listeners = new Set<() => void>();

function replace(next: GameState): void {
  if (next === state) return;
  // Le temps qui passe ne suffit pas à sauvegarder : seulement une action, ou une analyse finie.
  const onlyTime =
    next.phase === state.phase &&
    next.processed === state.processed &&
    next.fileId === state.fileId &&
    next.folder === state.folder &&
    next.upgrades === state.upgrades &&
    next.readMail === state.readMail &&
    next.guide === state.guide;
  if (!onlyTime) playChange(state, next);
  state = next;
  if (!onlyTime) saveGame(state);
  listeners.forEach((listener) => listener());
}

/** Le son de ce qui vient d'arriver dans la partie. */
function playChange(before: GameState, after: GameState): void {
  const decision = after.lastDecision;
  if (after.processed > before.processed && decision) playRepeated(decision.right ? decision.action : "wrong");
  if (after.upgrades.length > before.upgrades.length) play("upgrade");
  if (currentMail(after) !== currentMail(before)) play("mail");
}

function tick(): void {
  const now = performance.now();
  const elapsed = now - lastTick;
  lastTick = now;
  // Onglet caché : la partie attend le joueur.
  if (!document.hidden) replace(advance(state, elapsed));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useGame = (): GameState => useSyncExternalStore(subscribe, () => state);

/** Le temps de jeu passe tant que l'application qui appelle ceci est ouverte. */
export function useGameClock(): void {
  useEffect(() => {
    lastTick = performance.now();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, []);
}

/** Applique une règle de src/game/ à la partie en cours, et sauvegarde. */
export const act = (rule: (current: GameState) => GameState): void => replace(rule(state));

/** Numéro de la partie depuis l'ouverture de la page. Il change quand on recommence : l'ordinateur redémarre. */
export const useRun = (): number => useSyncExternalStore(subscribe, () => run);

export function startOver(): void {
  state = resetGame();
  run++;
  listeners.forEach((listener) => listener());
}
