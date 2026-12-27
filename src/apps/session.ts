import { useSyncExternalStore } from "react";
import { advance, loadGame, saveGame, type GameState } from "../game";

// La partie en cours, partagée par les applications. Elle vit hors des fenêtres : en fermer une ne perd rien.

const TICK_MS = 100;

let state = loadGame();
let timer: ReturnType<typeof setInterval> | undefined;
let lastTick = 0;
const listeners = new Set<() => void>();

function replace(next: GameState): void {
  if (next === state) return;
  // Le temps qui passe ne suffit pas à sauvegarder : seulement une action, ou une analyse finie.
  const onlyTime = next.phase === state.phase && next.processed === state.processed && next.upgrades === state.upgrades;
  state = next;
  if (!onlyTime) saveGame(state);
  listeners.forEach((listener) => listener());
}

function tick(): void {
  const now = performance.now();
  const elapsed = now - lastTick;
  lastTick = now;
  // Onglet caché : la partie attend le joueur.
  if (!document.hidden) replace(advance(state, elapsed));
}

// Le temps ne passe que si une application du jeu est ouverte.
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    lastTick = performance.now();
    timer = setInterval(tick, TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) clearInterval(timer);
  };
}

export const useGame = (): GameState => useSyncExternalStore(subscribe, () => state);

/** Applique une règle de src/game/ à la partie en cours, et sauvegarde. */
export const act = (rule: (current: GameState) => GameState): void => replace(rule(state));
