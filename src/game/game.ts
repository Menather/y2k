import { balance, type FileAction, type Upgrade, type UpgradeId } from "./balance";
import { fileAt, type GameFile } from "./files";
import { climb, filesLeft, findFolder, folderOf } from "./folders";

/**
 * - `waiting` : aucun fichier ouvert, le joueur en choisit un.
 * - `analyzing` : l'analyse tourne.
 * - `deciding` : le problème est affiché, le joueur choisit.
 * - `finished` : tous les fichiers de la démo sont traités.
 */
export type Phase = "waiting" | "analyzing" | "deciding" | "finished";

/** Les messages de la direction, dans l'ordre où ils arrivent. */
export const MAILS = ["assignment", "budget", "congratulations"] as const;
export type MailId = (typeof MAILS)[number];

/**
 * Où en est le responsable, à côté du joueur : il accueille, guide sur les fichiers du premier dossier,
 * montre les améliorations, dit au revoir. `null` : il est parti.
 */
export const GUIDES = ["welcome", "files", "upgrades", "goodbye"] as const;
export type Guide = (typeof GUIDES)[number] | null;

export interface Decision {
  fileId: number;
  action: FileAction;
  right: boolean;
  reward: number;
}

export interface GameState {
  readonly seed: number;
  readonly phase: Phase;
  readonly processed: number;
  /** Numéros des fichiers traités, dans l'ordre des décisions. Jamais plus que les fichiers de l'arborescence. */
  readonly done: readonly number[];
  /** Fichier ouvert dans File Inspector. */
  readonly fileId: number | null;
  /** Dossier affiché dans l'explorateur. */
  readonly folder: string;
  readonly right: number;
  readonly money: number;
  readonly upgrades: readonly UpgradeId[];
  readonly analysisLeftMs: number;
  readonly playedMs: number;
  /** Dernière décision, pour le message de réponse. */
  readonly lastDecision: Decision | null;
  /** Dernier message de la direction affiché au joueur. */
  readonly readMail: MailId | null;
  readonly guide: Guide;
}

export interface Summary {
  playedMs: number;
  processed: number;
  right: number;
  earned: number;
  remaining: number;
}

// Toutes ces fonctions rendent un nouvel état. Une action impossible rend l'état reçu, inchangé.

export function newGame(seed: number): GameState {
  return {
    seed: seed >>> 0,
    phase: "waiting",
    processed: 0,
    done: [],
    fileId: null,
    folder: folderOf(1),
    right: 0,
    money: 0,
    upgrades: [],
    analysisLeftMs: 0,
    playedMs: 0,
    lastDecision: null,
    readMail: null,
    guide: "welcome",
  };
}

/** Fichier ouvert, ou `null` s'il n'y en a pas. */
export function currentFile(state: GameState): GameFile | null {
  return state.fileId === null ? null : fileAt(state.seed, state.fileId);
}

/**
 * Fichier à traiter après le dernier, sans sortir de son dossier : `null` si ce dossier est fini.
 * Avant le premier, c'est celui du dossier affiché.
 */
export function nextFile(state: GameState): number | null {
  const last = state.done.at(-1);
  const files = findFolder(last === undefined ? state.folder : folderOf(last))?.files ?? [];
  const left = files.filter((id) => !state.done.includes(id));
  return left.find((id) => id > (last ?? 0)) ?? left[0] ?? null;
}

const tutorialLeft = (done: readonly number[]): boolean => filesLeft(done, folderOf(1)) > 0;

/** Pendant le tutoriel, seul son dossier s'ouvre : le responsable veut d'abord le finir. */
export const heldByGuide = (state: GameState, id: number): boolean =>
  state.guide !== null && tutorialLeft(state.done) && folderOf(id) !== folderOf(1);

/** Ouvre le fichier choisi, à la place de celui déjà ouvert. Sans choix, le suivant du dossier. */
export function openFile(state: GameState, chosen?: number): GameState {
  const id = chosen ?? (state.phase === "waiting" ? nextFile(state) : null);
  if (id === null || id === state.fileId || state.done.includes(id) || !(id >= 1 && id <= balance.demoFiles)) return state;
  if (heldByGuide(state, id)) return state;
  // Se mettre au travail vaut une réponse : le responsable n'attend pas son bouton.
  const guide: Guide = state.guide !== null && tutorialLeft(state.done) ? "files" : null;
  return { ...state, phase: "analyzing", fileId: id, guide, folder: folderOf(id), analysisLeftMs: analysisMs(state) };
}

/** Affiche un dossier dans l'explorateur. */
export function openFolder(state: GameState, path: string): GameState {
  return path === state.folder || !findFolder(path) ? state : { ...state, folder: path };
}

/** Fait passer le temps de jeu. L'écran l'appelle avec la durée écoulée depuis le dernier appel. */
export function advance(state: GameState, ms: number): GameState {
  if (state.phase === "finished" || !(ms > 0)) return state;
  const playedMs = state.playedMs + ms;
  if (state.phase !== "analyzing") return { ...state, playedMs };
  const analysisLeftMs = Math.max(0, state.analysisLeftMs - ms);
  return { ...state, playedMs, analysisLeftMs, phase: analysisLeftMs === 0 ? "deciding" : "analyzing" };
}

export function decide(state: GameState, action: FileAction): GameState {
  const file = currentFile(state);
  if (state.phase !== "deciding" || !file) return state;
  const right = action === file.correctAction;
  const reward = right ? file.reward : balance.wrongReward;
  const processed = state.processed + 1;
  const done = [...state.done, file.id];
  const next: GameState = {
    ...state,
    phase: processed >= balance.demoFiles ? "finished" : "waiting",
    processed,
    done,
    fileId: null,
    folder: climb(done, state.folder),
    guide: state.guide !== null && !tutorialLeft(done) ? "upgrades" : state.guide,
    right: state.right + (right ? 1 : 0),
    money: state.money + reward,
    lastDecision: { fileId: file.id, action, right, reward },
  };
  return hasEffect(next, "autoOpenNext") ? openFile(next) : next;
}

export function canBuy(state: GameState, id: UpgradeId): boolean {
  const upgrade = findUpgrade(id);
  return state.phase !== "finished" && !state.upgrades.includes(id) && state.money >= upgrade.cost;
}

/** L'effet est immédiat, même sur l'analyse en cours ou le fichier qui attend. */
export function buy(state: GameState, id: UpgradeId): GameState {
  if (!canBuy(state, id)) return state;
  const next: GameState = {
    ...state,
    money: state.money - findUpgrade(id).cost,
    upgrades: [...state.upgrades, id],
  };
  const faster = { ...next, analysisLeftMs: Math.min(next.analysisLeftMs, analysisMs(next)) };
  return hasEffect(faster, "autoOpenNext") ? openFile(faster) : faster;
}

/** Durée d'une analyse avec les améliorations possédées. */
export function analysisMs(state: GameState): number {
  return Math.min(balance.analysisMs, ...owned(state).map((upgrade) => upgrade.analysisMs ?? Infinity));
}

/** Action à mettre en évidence, une fois l'analyse finie et si l'amélioration est achetée. */
export function suggestedAction(state: GameState): FileAction | null {
  if (state.phase !== "deciding" || !hasEffect(state, "highlightAction")) return null;
  return currentFile(state)?.correctAction ?? null;
}

/** Message de la direction à ce moment de la partie : un seul à la fois, le plus récent. */
export function currentMail(state: GameState): MailId {
  if (state.phase === "finished") return "congratulations";
  return state.processed >= balance.budgetMailAt ? "budget" : "assignment";
}

export function readMail(state: GameState): GameState {
  const mail = currentMail(state);
  return state.readMail === mail ? state : { ...state, readMail: mail };
}

export function summary(state: GameState): Summary {
  return {
    playedMs: state.playedMs,
    processed: state.processed,
    right: state.right,
    earned: state.money + owned(state).reduce((sum, upgrade) => sum + upgrade.cost, 0),
    remaining: balance.campaignFiles - state.processed,
  };
}

const owned = (state: GameState): Upgrade[] => balance.upgrades.filter(({ id }) => state.upgrades.includes(id));

const hasEffect = (state: GameState, effect: "highlightAction" | "autoOpenNext"): boolean =>
  owned(state).some((upgrade) => upgrade[effect]);

function findUpgrade(id: UpgradeId): Upgrade {
  const upgrade = balance.upgrades.find((candidate) => candidate.id === id);
  if (!upgrade) throw new Error(`Amélioration inconnue : ${id}`);
  return upgrade;
}
