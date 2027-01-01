import { useEffect, useSyncExternalStore } from "react";
import { advance, advanceAway, currentMail, loadGame, loadOther, resetGame, SAVE_KEY, saveGame, startNextDisk, type GameState, type InternId } from "../game";
import { play, playRepeated } from "../sound";

// La partie en cours, partagée par les applications. Elle vit hors des fenêtres : en fermer une ne perd rien.

const TICK_MS = 100;
// Un onglet caché se réveille au moins une fois par minute. Au-delà, l'ordinateur dormait : rien ne tournait. Au réveil,
// l'onglet est souvent déjà visible : la limite vaut aussi pour lui.
const MAX_AWAY_MS = 90_000;

let state = loadGame();
let run = 0;
let lastTick = 0;
const listeners = new Set<() => void>();

function replace(next: GameState): void {
  if (next === state) return;
  const onlyTime = isOnlyTime(state, next);
  const onlyFiles = !onlyTime && isOnlyFiles(state, next);
  if (!onlyTime) playChange(state, next);
  state = next;
  if (!onlyTime) keep(onlyFiles);
  listeners.forEach((listener) => listener());
}

// Une équipe traite des fichiers sans arrêt, et une sauvegarde pèse jusqu'à 150 Ko : ceux-là s'écrivent une fois par seconde, le reste aussitôt.
const SAVE_EVERY_MS = 1000;
let savedAt = -SAVE_EVERY_MS;
let unsaved = false;
/** Le navigateur a refusé une sauvegarde. Le joueur n'est prévenu qu'une fois par ouverture de la page. */
let refusal: "none" | "new" | "told" = "none";

function save(): void {
  if (!saveGame(state) && refusal === "none") refusal = "new";
}

function keep(canWait: boolean): void {
  unsaved = canWait && performance.now() - savedAt < SAVE_EVERY_MS;
  // Un autre onglet a écrit entre-temps : sa partie est la plus récente, celle-ci ne l'écrase pas.
  if (unsaved || catchUp()) return;
  save();
  savedAt = performance.now();
}

// La page se ferme ou se cache : rien ne reste en attente.
const keepNow = () => unsaved && keep(false);
addEventListener("pagehide", keepNow);
document.addEventListener("visibilitychange", keepNow);

// Plusieurs onglets ouverts partagent une seule partie : chacun reprend ce qu'un autre vient d'écrire.
addEventListener("storage", ({ key }) => void (key === SAVE_KEY && catchUp()));

/** Reprend la partie d'un autre onglet, si elle est plus récente. Rend `true` si c'est le cas. */
function catchUp(): boolean {
  const other = loadOther();
  if (!other) return false;
  // Une autre partie ou un autre disque : l'ordinateur redémarre ici aussi.
  if (other.seed !== state.seed || other.disk !== state.disk) run++;
  state = other;
  unsaved = false;
  // Le temps passé jusqu'ici est déjà dans cette partie. Un seul onglet écrit alors le travail des scripts, à tour de rôle.
  lastTick = savedAt = performance.now();
  listeners.forEach((listener) => listener());
  return true;
}

const FILE_KEYS: readonly (keyof GameState)[] = ["playedMs", "analysisLeftMs", "searchLeftMs", "runs", "interns", "processed", "done", "money", "earned", "fees", "byScripts", "scripts", "log"];

/** Des scripts ont traité des fichiers, et rien d'autre : ni lancement fini, ni stagiaire qui parle. */
const isOnlyFiles = (before: GameState, after: GameState): boolean =>
  after.playedMs !== before.playedMs &&
  (Object.keys(after) as (keyof GameState)[]).every((key) => FILE_KEYS.includes(key) || before[key] === after[key]) &&
  sameInterns(before.interns, after.interns) &&
  before.runs.length === after.runs.length;

/** Le temps qui passe ne suffit pas à sauvegarder : seulement une action, une analyse finie ou un fichier passé par un script. */
function isOnlyTime(before: GameState, after: GameState): boolean {
  const keys = Object.keys(after) as (keyof GameState)[];
  return (
    keys.every((key) => ["playedMs", "analysisLeftMs", "searchLeftMs", "runs", "interns"].includes(key) || before[key] === after[key]) &&
    sameInterns(before.interns, after.interns) &&
    before.runs.length === after.runs.length &&
    before.runs.every((run, index) => run.fileId === after.runs[index].fileId)
  );
}

/** Mêmes stagiaires, sauf le temps de leurs recherches. */
const sameInterns = (before: GameState["interns"], after: GameState["interns"]): boolean =>
  before === after || (Object.keys(after) as InternId[]).every((id) => {
    const [old, now] = [before[id], after[id]!];
    return old?.order === now.order && old.chat === now.chat && old.upgrades === now.upgrades;
  });

/** Le son de ce qui vient d'arriver dans la partie. */
function playChange(before: GameState, after: GameState): void {
  const decision = after.lastDecision;
  if (decision && decision !== before.lastDecision) playRepeated(decision.right ? decision.action : "wrong");
  if (after.upgrades.length > before.upgrades.length || Object.keys(after.scripts).length > Object.keys(before.scripts).length) play("upgrade");
  // Un script qui s'arrête le dit, qu'il ait réussi ou non. Chaque fichier qu'il traite reste silencieux.
  if (after.log !== before.log) {
    const kind = after.log.at(-1)?.kind;
    if (kind === "finished") play("validate");
    else if (kind === "error" || kind === "nothing") play("wrong");
  }
  // Un stagiaire répond, mais pas à chaque dossier : confié, le joueur est déjà devant la discussion ; enchaînés seul, ils sonneraient sans fin.
  const speaks = (id: InternId) => {
    const { chat, searchLeftMs } = after.interns[id]!;
    const { kind, n } = chat.at(-1)!;
    return n !== before.interns[id]?.chat.at(-1)?.n && kind !== "accepted" && kind !== "found" && !(kind === "finished" && searchLeftMs > 0);
  };
  if (after.interns !== before.interns && (Object.keys(after.interns) as InternId[]).some(speaks)) play("chat");
  if (currentMail(after) !== currentMail(before)) play("mail");
}

/** Un battement de l'horloge. Exporté pour les tests. */
export function tick(): void {
  const now = performance.now();
  const elapsed = Math.min(now - lastTick, MAX_AWAY_MS);
  lastTick = now;
  // Onglet caché : la partie attend le joueur, mais ses scripts continuent. Le navigateur espace alors les appels.
  replace(document.hidden ? advanceAway(state, elapsed) : advance(state, elapsed));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useGame = (): GameState => useSyncExternalStore(subscribe, () => state);

/** Le temps de jeu passe tant que l'application qui appelle ceci est ouverte, et que `on` est vrai. */
export function useGameClock(on = true): void {
  useEffect(() => {
    if (!on) return;
    lastTick = performance.now();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [on]);
}

/** Vrai tant que le joueur ne sait pas que sa partie n'est pas gardée. */
export const useRefusal = (): boolean => useSyncExternalStore(subscribe, () => refusal === "new");

export function tellRefusal(): void {
  refusal = "told";
  listeners.forEach((listener) => listener());
}

/** Applique une règle de src/game/ à la partie en cours, et sauvegarde. */
export function act(rule: (current: GameState) => GameState): void {
  const { seed, fileId } = state;
  // Un autre onglet vient d'ouvrir un autre fichier : cette action visait celui d'avant, elle ne vaut plus.
  if (catchUp() && (state.seed !== seed || state.fileId !== fileId)) return;
  replace(rule(state));
}

/** Numéro de la partie depuis l'ouverture de la page. Il change quand on recommence : l'ordinateur redémarre. */
export const useRun = (): number => useSyncExternalStore(subscribe, () => run);

export const useDisk = (): GameState["disk"] => useSyncExternalStore(subscribe, () => state.disk);

/** Du bilan au disque suivant : l'ordinateur redémarre un autre jour. */
export function comeBack(): void {
  catchUp();
  state = startNextDisk(state);
  save();
  run++;
  listeners.forEach((listener) => listener());
}

export function startOver(): void {
  state = resetGame();
  // Gardée tout de suite : un autre onglet la reprend, au lieu de continuer l'ancienne.
  save();
  run++;
  listeners.forEach((listener) => listener());
}
