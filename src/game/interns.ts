import { countFree, feeOn, freeMs, freeTargets, isFree, isRepaired, nextTarget, scriptMs, targetsLeft, type Progress, type Run } from "./autoexec";
import { balance, type Intern, type InternId, type InternUpgrade, type InternUpgradeId, type ScriptId } from "./balance";
import { filesLeft, findFolder, foldersOf, type Folder } from "./folders";
import type { GameState } from "./game";

// Les stagiaires : le joueur confie un dossier, le stagiaire y passe tous les scripts réparés, l'un après l'autre.
// Chacun a ses améliorations, sa commande en cours et sa discussion. Mêmes règles que game.ts : chaque fonction rend
// un nouvel état, et une action impossible rend l'état reçu.

/** Un dossier confié. Le script en cours est parmi les lancements de la partie. */
export interface Order {
  readonly folder: string;
  /** Scripts qui attendent leur tour. */
  readonly waiting: readonly ScriptId[];
  /** Totaux des scripts finis. */
  readonly visited: number;
  readonly files: number;
  readonly earned: number;
  readonly fee: number;
}

/** Une ligne de la discussion. `n` compte les lignes depuis l'embauche : il choisit entre plusieurs phrases. */
export type ChatLine = { readonly n: number } & (
  | { readonly kind: "hello" }
  | { readonly kind: "order" | "accepted" | "found" | "stop"; readonly folder: string }
  | { readonly kind: "wait" | "waiting" }
  | { readonly kind: "crashed"; readonly fileId: number }
  | { readonly kind: "finished" | "stopped"; readonly folder: string; readonly files: number; readonly earned: number; readonly fee: number }
  | { readonly kind: "trained"; readonly upgrade: InternUpgradeId }
);
type NewLine = ChatLine extends infer Line ? (Line extends ChatLine ? Omit<Line, "n"> : never) : never;

export interface InternState {
  readonly upgrades: readonly InternUpgradeId[];
  readonly order: Order | null;
  /** Temps restant avant de trouver lui-même un dossier. 0 : il ne cherche pas. */
  readonly searchLeftMs: number;
  readonly chat: readonly ChatLine[];
}

export const findIntern = (id: InternId): Intern => balance.interns.list.find((intern) => intern.id === id)!;
/** Les stagiaires de ce disque : les embauchés, puis le prochain à embaucher. Ils se présentent un par un, comme les améliorations. */
export function internsOn(state: GameState): InternId[] {
  const here = balance.interns.list.filter(({ disk }) => disk <= state.disk).map(({ id }) => id);
  const next = here.find((id) => !state.interns[id]);
  return here.filter((id) => state.interns[id] || id === next);
}

export const canHire = (state: GameState, id: InternId): boolean =>
  internsOn(state).includes(id) && !state.interns[id] && state.phase !== "finished" && state.money >= findIntern(id).cost;

export function hire(state: GameState, id: InternId): GameState {
  if (!canHire(state, id)) return state;
  // Celui qui sait déjà chercher s'y met aussitôt.
  const hired = withIntern(state, id, { upgrades: [], order: null, searchLeftMs: findIntern(id).searchMs ?? 0, chat: [] });
  return say({ ...hired, money: state.money - findIntern(id).cost }, id, { kind: "hello" });
}

/** Ses améliorations se vendent une par une, comme les autres. */
export const nextTraining = (state: GameState, id: InternId): InternUpgrade | undefined =>
  state.interns[id] && findIntern(id).upgrades.find((upgrade) => (upgrade.disk ?? 0) <= state.disk && !state.interns[id]!.upgrades.includes(upgrade.id));

export function canTrain(state: GameState, id: InternId): boolean {
  const upgrade = nextTraining(state, id);
  return upgrade !== undefined && state.phase !== "finished" && state.money >= upgrade.cost;
}

/** L'effet est immédiat, même sur le fichier en cours. */
export function train(state: GameState, id: InternId): GameState {
  if (!canTrain(state, id)) return state;
  const upgrade = nextTraining(state, id)!;
  const intern = state.interns[id]!;
  const paid = withIntern({ ...state, money: state.money - upgrade.cost }, id, { ...intern, upgrades: [...intern.upgrades, upgrade.id] });
  // La leçon qui lui apprend à chercher, ou à chercher plus vite, vaut tout de suite.
  const next = upgrade.searchMs === undefined || intern.order !== null ? paid : withSearch(paid, id, Math.min(intern.searchLeftMs || Infinity, upgrade.searchMs));
  return say({ ...next, runs: rescaleRuns(state, next) }, id, { kind: "trained", upgrade: upgrade.id });
}

/** Les lancements, avec un temps restant à la mesure des vitesses d'après l'achat. */
export const rescaleRuns = (before: GameState, after: GameState): Run[] =>
  after.runs.map((run) => ({
    ...run,
    leftMs: Math.round((run.leftMs * scriptMs(after, run.fileId, run.intern)) / scriptMs(before, run.fileId, run.intern)),
  }));

const ownedBy = ({ interns }: GameState, id: InternId): InternUpgrade[] =>
  findIntern(id).upgrades.filter((upgrade) => interns[id]?.upgrades.includes(upgrade.id));

/** Sa vitesse, comparée à celle du joueur. */
export function internSpeed(state: GameState, id: InternId): number {
  // Le temps restant d'un service additionne des milliers de fichiers : la vitesse ne se calcule qu'une fois par liste de leçons.
  const lessons = state.interns[id]?.upgrades;
  const known = lessons && speeds.get(lessons);
  if (known?.id === id) return known.speed;
  const speed = ownedBy(state, id).reduce((total, { faster = 0 }) => total * (1 + faster), findIntern(id).speed);
  if (lessons) speeds.set(lessons, { id, speed });
  return speed;
}
const speeds = new WeakMap<InternState["upgrades"], { id: InternId; speed: number }>();

/** Durée de sa recherche d'un dossier, ou 0 s'il attend qu'on lui en confie un. */
export const internSearchMs = (state: GameState, id: InternId): number => ownedBy(state, id).reduce((ms, upgrade) => upgrade.searchMs ?? ms, findIntern(id).searchMs ?? 0);

export const isSearching = (state: GameState, id: InternId): boolean => (state.interns[id]?.searchLeftMs ?? 0) > 0;

const hired = ({ interns }: GameState): InternId[] => Object.keys(interns) as InternId[];
/** Il se passe quelque chose sans le joueur : un script tourne, ou un stagiaire cherche un dossier. */
export const isBusy = (state: GameState): boolean => state.runs.length > 0 || hired(state).some((id) => isSearching(state, id));

/** Sur un disque neuf, ceux qui savent chercher s'y mettent. */
export const startSearches = (state: GameState): GameState =>
  hired(state).reduce((current, id) => withSearch(current, id, internSearchMs(current, id)), state);

/** Fait avancer de `ms` les recherches déjà en cours dans `before`. Un dossier trouvé est commencé aussitôt. */
export const advanceSearches = (before: GameState, state: GameState, ms: number): GameState =>
  hired(before).filter((id) => isSearching(before, id) && isSearching(state, id)).reduce((current, id) => {
    const left = current.interns[id]!.searchLeftMs - ms;
    if (left > 0) return withSearch(current, id, left);
    const folder = suggestFolder(current, id);
    // Plus rien pour les scripts sur ce disque : il attend.
    return folder === null ? withSearch(current, id, 0) : startOrder(say(current, id, { kind: "found", folder }), id, folder);
  }, state);

/** Un dossier de fichiers, ou tout un service avec l'amélioration. Jamais le disque entier. */
export function canGive(state: GameState, id: InternId, path: string): boolean {
  const folder = findFolder(path);
  if (!folder || folder.parent === null || !foldersOf(state.disk).includes(folder)) return false;
  return folder.files.length > 0 || findIntern(id).subfolders || ownedBy(state, id).some((upgrade) => upgrade.subfolders);
}

/** Fichiers que les scripts réparés peuvent encore traiter dans un dossier. */
export const workIn = (state: GameState, folder: string): number => countFree(state, repaired(state), folder);

/**
 * Le premier dossier où il a du travail, sans ceux d'un autre stagiaire. Un service entier, s'il sait le prendre.
 * S'il ne reste que des dossiers pris, il donne un coup de main dans celui où il reste le plus à faire.
 */
export function suggestFolder(state: GameState, id: InternId): string | null {
  const taken = Object.values(state.interns).flatMap(({ order }) => (order ? [order.folder] : []));
  const free = ({ path }: { path: string }) =>
    canGive(state, id, path) && !taken.some((other) => path === other || path.startsWith(`${other}\\`) || other.startsWith(`${path}\\`)) && hasWork(state, path);
  const folders = foldersOf(state.disk);
  return folders.find(free)?.path ?? (taken.length > 0 ? busiest(state, folders.filter(({ files }) => files.length > 0)) : null);
}

/** Un dossier fini se sait tout de suite, sans relire ses fichiers. */
const hasWork = (state: GameState, path: string): boolean => filesLeft(state.done, path) > 0 && workIn(state, path) > 0;

/** Le dossier où il reste le plus à faire, sans les fichiers déjà en cours. */
function busiest(state: GameState, folders: readonly Folder[]): string | null {
  const running = new Set(state.runs.map(({ fileId }) => fileId));
  const counts = folders
    .filter(({ path }) => filesLeft(state.done, path) > 0)
    .map(({ path }) => ({ path, left: freeTargets(state, repaired(state), path).filter((id) => !running.has(id)).length }));
  const best = counts.reduce((most, folder) => (folder.left > most.left ? folder : most), { path: "", left: 0 });
  return best.left > 0 ? best.path : null;
}

export const canOrder = (state: GameState, id: InternId, folder: string): boolean =>
  state.interns[id]?.order === null && state.phase !== "finished" && canGive(state, id, folder) && workIn(state, folder) > 0;

export function giveOrder(state: GameState, id: InternId, folder: string): GameState {
  if (!canOrder(state, id, folder)) return state;
  return startOrder(say(say(state, id, { kind: "order", folder }), id, { kind: "accepted", folder }), id, folder);
}

/** Confie ce dossier à plusieurs stagiaires, ou, sans dossier, un dossier libre à chacun. Ceux qui ont déjà du travail le gardent. */
export const giveOrders = (state: GameState, ids: readonly InternId[], folder: string | null): GameState =>
  ids.reduce((next, id) => {
    if (next.interns[id]?.order !== null) return next;
    const path = folder ?? suggestFolder(next, id);
    return path === null ? next : giveOrder(next, id, path);
  }, state);

function startOrder(state: GameState, id: InternId, folder: string): GameState {
  const waiting = repaired(state).filter((script) => targetsLeft(state, script, folder) > 0);
  const order: Order = { folder, waiting, visited: 0, files: 0, earned: 0, fee: 0 };
  return startWaiting(withOrder(withSearch(state, id, 0), id, order), state.runs.length, id);
}

/** Arrête le stagiaire, qui attend alors qu'on lui confie un dossier. Ce qui est traité le reste. */
export function stopOrder(state: GameState, id: InternId): GameState {
  if (isSearching(state, id)) return say(say(withSearch(state, id, 0), id, { kind: "wait" }), id, { kind: "waiting" });
  const run = runOf(state, id);
  const order = state.interns[id]?.order;
  if (!run || !order) return state;
  const told = say({ ...state, runs: state.runs.filter((other) => other !== run) }, id, { kind: "stop", folder: order.folder });
  return closeOrder(told, id, addRun(order, run), "stopped");
}

export function orderProgress(state: GameState, id: InternId): Progress | null {
  const order = state.interns[id]?.order;
  const run = runOf(state, id);
  if (!order || !run) return null;
  const scripts = repaired(state);
  const { visited, files } = addRun(order, run);
  // Le fichier en cours est déjà commencé.
  const started = isFree(state)(run.fileId) ? scriptMs(state, run.fileId, id) - run.leftMs : 0;
  return { visited, files, total: visited + countFree(state, scripts, order.folder), leftMs: freeMs(state, scripts, order.folder, id) - started };
}

/** Un script du stagiaire a planté : il le dit, et continue. */
export const crashedOn = (state: GameState, id: InternId, fileId: number): GameState => say(state, id, { kind: "crashed", fileId });

/** Un script de la commande a fini : le suivant prend la place `index` des lancements. */
export const nextOfOrder = (state: GameState, index: number, run: Run, id: InternId): GameState =>
  startWaiting(withOrder(state, id, addRun(state.interns[id]!.order!, run)), index, id);

/** Le disque est fini : chaque commande aussi. */
export const closeOrders = (state: GameState, runs: readonly Run[]): GameState =>
  runs.reduce((current, run) => {
    const order = run.intern && current.interns[run.intern]?.order;
    return run.intern && order ? closeOrder(current, run.intern, addRun(order, run), "finished") : current;
  }, state);

/** Lance le script suivant de la commande à la place `index` des lancements, ou finit la commande. */
function startWaiting(state: GameState, index: number, id: InternId): GameState {
  const order = state.interns[id]!.order!;
  const [script, ...waiting] = order.waiting;
  const others = state.runs.filter((_, other) => other !== index);
  if (script === undefined) {
    const closed = closeOrder({ ...state, runs: others }, id, order, "finished");
    return withSearch(closed, id, internSearchMs(closed, id));
  }
  const next = withOrder(state, id, { ...order, waiting });
  const fileId = nextTarget(state, script, order.folder, 0, others);
  // Le joueur a tout pris entre-temps.
  if (fileId === null) return startWaiting(next, index, id);
  const run: Run = { script, intern: id, folder: order.folder, fileId, leftMs: scriptMs(state, fileId, id), visited: 0, files: 0, earned: 0 };
  return { ...next, runs: [...state.runs.slice(0, index), run, ...state.runs.slice(index + 1)] };
}

const closeOrder = (state: GameState, id: InternId, { folder, files, earned, fee }: Order, kind: "finished" | "stopped"): GameState =>
  say(withOrder(state, id, null), id, { kind, folder, files, earned, fee });

const addRun = (order: Order, { visited, files, earned }: Run): Order => ({
  ...order,
  visited: order.visited + visited,
  files: order.files + files,
  earned: order.earned + earned,
  fee: order.fee + feeOn(earned),
});

const repaired = (state: GameState): ScriptId[] =>
  balance.autoexec.scripts.map(({ id }) => id).filter((id) => isRepaired(state.scripts[id]));
const runOf = ({ runs }: GameState, id: InternId): Run | undefined => runs.find(({ intern }) => intern === id);

const withIntern = (state: GameState, id: InternId, intern: InternState): GameState => ({ ...state, interns: { ...state.interns, [id]: intern } });
const withSearch = (state: GameState, id: InternId, searchLeftMs: number): GameState => withIntern(state, id, { ...state.interns[id]!, searchLeftMs });
const withOrder = (state: GameState, id: InternId, order: Order | null): GameState => withIntern(state, id, { ...state.interns[id]!, order });

function say(state: GameState, id: InternId, line: NewLine): GameState {
  const intern = state.interns[id]!;
  const n = (intern.chat.at(-1)?.n ?? -1) + 1;
  return withIntern(state, id, { ...intern, chat: [...intern.chat, { ...line, n } as ChatLine].slice(-balance.interns.chatLines) });
}
