import text from "../../data/text.json";
import { balance, type AutoUpgradeId, type Extension, type InternId, type Script, type ScriptId } from "./balance";
import { isDone } from "./done";
import { fileAt, kindAt, type Kind } from "./files";
import { diskOf, filesIn, filesUnder, findFolder, foldersOf } from "./folders";
import type { GameState } from "./game";
import { finish, freeByType, isFor } from "./left";
import { closeOrders, crashedOn, internSpeed, nextOfOrder } from "./interns";
import { randomFrom, shuffle } from "./random";

// AutoExec 2000 : acheter un script, le réparer, le lancer sur un dossier. Comme dans game.ts, chaque fonction rend
// un nouvel état, et une action impossible rend l'état reçu.

/** Un script possédé. Dans data/text.json, le bon bloc de chaque trou est le numéro 0. */
export interface ScriptState {
  /** Bloc posé dans chaque trou. */
  readonly blocks: readonly (number | null)[];
  /** Blocs faux de chaque trou, qu'un lancement a refusés. */
  readonly refused: readonly (readonly number[])[];
  readonly saved: boolean;
  /** Fichiers traités par ce script, tous disques confondus. Dès le premier, il est réparé et ne change plus. */
  readonly files: number;
}

/** Un lancement en cours. Avec un bloc faux, il va jusqu'au bout sans rien traiter. */
export interface Run {
  readonly script: ScriptId;
  /** Le stagiaire qui l'a lancé, ou `null` pour le joueur. */
  readonly intern: InternId | null;
  readonly folder: string;
  /** Fichier en cours. */
  readonly fileId: number;
  /** Temps restant sur ce fichier. */
  readonly leftMs: number;
  /** Fichiers passés, traités ou non. */
  readonly visited: number;
  readonly files: number;
  /** Argent gagné, taxe comprise. */
  readonly earned: number;
}

export type LogEntry =
  | { kind: "ok"; script: ScriptId; fileId: number; reward: number }
  | { kind: "skipped" | "crashed"; script: ScriptId; fileId: number }
  | { kind: "finished" | "stopped"; script: ScriptId; files: number; earned: number; fee: number }
  | { kind: "error" | "nothing"; script: ScriptId };

/** Avancement d'un lancement : fichiers passés sur le total, et temps restant. */
export interface Progress {
  visited: number;
  files: number;
  total: number;
  leftMs: number;
}

export const findScript = (id: ScriptId): Script => balance.autoexec.scripts.find((script) => script.id === id)!;
export const holesOf = (id: ScriptId): number => text.autoexec.scripts[id].blocks.length;
export const newScript = (id: ScriptId): ScriptState => ({
  blocks: Array.from({ length: holesOf(id) }, () => null),
  refused: Array.from({ length: holesOf(id) }, () => []),
  saved: false,
  files: 0,
});

export const isRepaired = (script: ScriptState | undefined): boolean => script !== undefined && script.files > 0;
/** Les lancements du joueur, sans ceux des stagiaires. */
export const ownRuns = ({ runs }: GameState): Run[] => runs.filter(({ intern }) => intern === null);
export const isRunning = (state: GameState, id: ScriptId): boolean => ownRuns(state).some((run) => run.script === id);
export const feeOn = (earned: number): number => Math.round(earned * balance.autoexec.fee);

const ownedUpgrades = (state: GameState) =>
  balance.autoexec.upgrades.filter(({ id }) => (state.upgrades as readonly AutoUpgradeId[]).includes(id));
/** Durée d'un fichier dans un script, selon son type, les améliorations possédées, le disque et qui l'a lancé. */
export const scriptMs = (state: GameState, fileId: number, intern: InternId | null = null): number =>
  typeMs(state, kindAt(state.seed, fileId).extension, intern);
const typeMs = (state: GameState, type: Extension, intern: InternId | null): number => {
  // Le temps restant additionne des milliers de fichiers : chaque type ne se calcule qu'une fois par liste d'achats.
  let times = durations.get(state.upgrades);
  if (!times) durations.set(state.upgrades, (times = {}));
  const ms = (times[type] ??= Math.round(balance.autoexec.fileMs[type] / speedOf(state, type)));
  const slow = ms * (balance.disks[state.disk - 1]?.slowness ?? 1);
  return Math.round(intern === null ? slow : slow / internSpeed(state, intern));
};
const durations = new WeakMap<GameState["upgrades"], Partial<Record<Extension, number>>>();
const speedOf = (state: GameState, type: Extension): number =>
  ownedUpgrades(state)
    .filter(({ extension }) => extension === undefined || extension === type)
    .reduce((total, { faster = 0 }) => total * (1 + faster), 1);
/** Nombre de scripts que le joueur peut faire tourner ensemble. */
export const maxRuns = (state: GameState): number =>
  Math.max(balance.autoexec.runs, ...ownedUpgrades(state).map((upgrade) => upgrade.runs ?? 0));

/** Un dossier du disque, ou tout un service avec l'amélioration. Jamais le disque entier. */
export function canChoose(state: GameState, path: string): boolean {
  const folder = findFolder(path);
  if (state.disk === 0 || !folder || folder.parent === null || !foldersOf(state.disk).includes(folder)) return false;
  return folder.files.length > 0 || ownedUpgrades(state).some((upgrade) => upgrade.subfolders);
}

/** Les blocs proposés pour un trou, dans un ordre propre à la partie. */
export const blockOrder = (seed: number, id: ScriptId, hole: number): number[] =>
  shuffle(
    randomFrom(seed, DRAW_BLOCKS, balance.autoexec.scripts.findIndex((script) => script.id === id), hole),
    text.autoexec.scripts[id].blocks[hole].map((_, index) => index),
  );
const DRAW_BLOCKS = 7;
const DRAW_CRASH = 8;

/** Les scripts et les améliorations se vendent un par un, dans l'ordre de data/balance.json. Certains attendent un autre disque. */
export const nextScript = (state: GameState): ScriptId | undefined =>
  balance.autoexec.scripts.find(({ id, disk = 1 }) => disk <= state.disk && !state.scripts[id])?.id;
export const nextUpgrade = (state: GameState): AutoUpgradeId | undefined =>
  balance.autoexec.upgrades.find(({ id, disk = 1 }) => disk <= state.disk && !state.upgrades.includes(id))?.id;

export const canBuyScript = (state: GameState, id: ScriptId): boolean =>
  state.disk > 0 && state.phase !== "finished" && nextScript(state) === id && state.money >= findScript(id).cost;

export function buyScript(state: GameState, id: ScriptId): GameState {
  if (!canBuyScript(state, id)) return state;
  return { ...state, money: state.money - findScript(id).cost, scripts: { ...state.scripts, [id]: newScript(id) } };
}

/** Un script se modifie tant qu'il n'a rien traité, et jamais pendant qu'il tourne. */
export const canEdit = (state: GameState, id: ScriptId): boolean =>
  state.phase !== "finished" && state.scripts[id] !== undefined && !isRepaired(state.scripts[id]) && !isRunning(state, id);

/** Pose un bloc, à la place de celui du trou. Le reposer le retire. */
export function placeBlock(state: GameState, id: ScriptId, hole: number, block: number): GameState {
  const script = state.scripts[id];
  if (!script || !canEdit(state, id) || !(hole in script.blocks) || script.refused[hole].includes(block)) return state;
  if (text.autoexec.scripts[id].blocks[hole][block] === undefined) return state;
  const blocks = script.blocks.map((old, index) => (index !== hole ? old : old === block ? null : block));
  return withScript(skipFolder(state), id, { ...script, blocks, saved: false });
}

export const canSave = (state: GameState, id: ScriptId): boolean =>
  canEdit(state, id) && !state.scripts[id]!.saved && !state.scripts[id]!.blocks.includes(null);

export const saveScript = (state: GameState, id: ScriptId): GameState =>
  canSave(state, id) ? withScript(showFolder(state, id), id, { ...state.scripts[id]!, saved: true }) : state;

/** Au premier enregistrement, le responsable montre d'abord comment changer de dossier. */
const showFolder = (state: GameState, id: ScriptId): GameState =>
  state.guide === "script" && state.scripts[id]!.refused.every((blocks) => blocks.length === 0) ? { ...state, guide: "folder" } : state;
/** Le joueur n'a pas attendu la suite : le responsable reprend où il en est. */
const skipFolder = (state: GameState): GameState => (state.guide === "folder" ? { ...state, guide: "script" } : state);

export function canRun(state: GameState, id: ScriptId, folder: string): boolean {
  const script = state.scripts[id];
  if (state.phase === "finished" || !script?.saved || ownRuns(state).length >= maxRuns(state) || !canChoose(state, folder)) return false;
  // Deux fois le même script : seulement s'il est réparé, et sur deux dossiers distincts.
  const same = ownRuns(state).filter((run) => run.script === id);
  const inside = (a: string, b: string) => a === b || a.startsWith(`${b}\\`);
  return same.length === 0 || (isRepaired(script) && same.every((run) => !inside(run.folder, folder) && !inside(folder, run.folder)));
}

export function runScript(state: GameState, id: ScriptId, folder: string): GameState {
  if (!canRun(state, id, folder)) return state;
  const fileId = nextTarget(state, id, folder, 0, state.runs);
  if (fileId === null) return log(state, { kind: "nothing", script: id });
  const run: Run = { script: id, intern: null, folder, fileId, leftMs: scriptMs(state, fileId), visited: 0, files: 0, earned: 0 };
  return { ...skipFolder(state), runs: [...state.runs, run] };
}

/** Lance plusieurs scripts sur un dossier, dans l'ordre reçu. Ceux qui n'ont rien à y faire, ou plus de place, restent là. */
export const runScripts = (state: GameState, ids: readonly ScriptId[], folder: string): GameState =>
  ids.reduce((next, id) => (canRun(next, id, folder) && nextTarget(next, id, folder, 0, next.runs) !== null ? runScript(next, id, folder) : next), state);

/** Arrête les lancements d'un script. Ce qui est traité le reste ; un bloc faux n'est pas signalé. */
export function stopScript(state: GameState, id: ScriptId): GameState {
  const stopped = ownRuns(state).filter((run) => run.script === id);
  if (stopped.length === 0) return state;
  const next = { ...state, runs: state.runs.filter((run) => !stopped.includes(run)) };
  return stopped.reduce<GameState>((current, run) => afterTutorial(logTotals(current, run, "stopped"), run), next);
}

/** Fichiers qu'un script peut encore traiter dans un dossier, sans celui que le joueur a ouvert. */
export const targetsLeft = (state: GameState, id: ScriptId, folder: string): number => countFree(state, [id], folder);

/** Combien de fichiers ces scripts, tous ensemble, peuvent encore traiter dans un dossier, et en combien de temps. */
export const countFree = (state: GameState, ids: readonly ScriptId[], folder: string): number =>
  [...freeByType(state, ids, folder).values()].reduce((sum, count) => sum + count, 0);
export const freeMs = (state: GameState, ids: readonly ScriptId[], folder: string, intern: InternId | null): number =>
  [...freeByType(state, ids, folder)].reduce((sum, [type, count]) => sum + count * typeMs(state, type, intern), 0);

/** Les fichiers que ces scripts, tous ensemble, peuvent encore traiter dans un dossier. */
export const freeTargets = (state: GameState, ids: readonly ScriptId[], folder: string): number[] =>
  targets(state.seed, ids, folder).filter(isFree(state));

export function progressOf(state: GameState, run: Run): Progress {
  const free = isFree(state);
  const list = targets(state.seed, [run.script], run.folder);
  const after = list.slice(firstAfter(list, run.fileId)).filter(free);
  const afterMs = after.reduce((sum, id) => sum + scriptMs(state, id, run.intern), 0);
  return { visited: run.visited, files: run.files, total: run.visited + 1 + after.length, leftMs: run.leftMs + afterMs };
}

/** Un fichier qu'un script peut prendre : à traiter, pas ouvert par le joueur, et sur lequel aucun script n'a planté. */
export function isFree({ done, crashed, fileId }: GameState): (id: number) => boolean {
  return (id) => !isDone(done, id) && id !== fileId && !crashed.includes(id);
}

/** Les fichiers plantés qui attendent encore le joueur. */
export const crashedLeft = ({ crashed, done }: GameState): number[] => crashed.filter((id) => !isDone(done, id));

/** Tiré de la graine : la même partie plante aux mêmes endroits. */
const crashesOn = (seed: number, fileId: number): boolean => randomFrom(seed, DRAW_CRASH, fileId)() < balance.disks[diskOf(fileId) - 1].crashShare;

/** Fait avancer chaque lancement de la durée écoulée. */
export function advanceRuns(state: GameState, ms: number): GameState {
  let next = state;
  // À rebours : un lancement fini se retire sans décaler ceux qui restent à faire avancer.
  for (let index = state.runs.length - 1; index >= 0 && next.runs[index]; index--) {
    const count = next.runs.length;
    let left = ms;
    while (next.runs.length === count) {
      const run = next.runs[index]!;
      const others = next.runs.filter((_, other) => other !== index);
      // Le joueur a pris ou traité ce fichier : le script le saute.
      if (isDone(next.done, run.fileId) || next.fileId === run.fileId) {
        next = moveOn(next, index, run, others);
        continue;
      }
      if (left < run.leftMs) {
        next = replaceRun(next, index, { ...run, leftMs: run.leftMs - left });
        break;
      }
      left -= run.leftMs;
      next = processFile(next, index, run, others);
      if (next.phase === "finished") return next;
    }
  }
  return next;
}

function processFile(state: GameState, index: number, run: Run, others: readonly Run[]): GameState {
  const { script: id, fileId } = run;
  const script = state.scripts[id]!;
  const { intern } = run;
  if (!isRight(script)) {
    return moveOn(log(state, { kind: "skipped", script: id, fileId }), index, { ...run, visited: run.visited + 1 }, others);
  }
  // Jamais avant son premier fichier réussi : le joueur doit d'abord savoir que son script est bon.
  if (isRepaired(script) && crashesOn(state.seed, fileId)) {
    const marked = { ...state, crashed: [...state.crashed, fileId] };
    const crashed = intern === null ? log(marked, { kind: "crashed", script: id, fileId }) : crashedOn(marked, intern, fileId);
    return moveOn(crashed, index, { ...run, visited: run.visited + 1 }, others);
  }
  const { reward } = fileAt(state.seed, fileId);
  const earned = run.earned + reward;
  const processed: Run = { ...run, visited: run.visited + 1, files: run.files + 1, earned };
  // La taxe se prend au fil des fichiers : le joueur ne peut pas dépenser ce qu'il devra rendre.
  const fee = feeOn(earned) - feeOn(run.earned);
  const paid: GameState = {
    ...state,
    processed: state.processed + 1,
    done: finish(state, fileId),
    money: state.money + reward - fee,
    earned: state.earned + reward,
    fees: state.fees + fee,
    byScripts: state.byScripts + 1,
    scripts: { ...state.scripts, [id]: { ...script, files: script.files + 1 } },
  };
  // Le journal d'AutoExec 2000 est celui du joueur : un stagiaire raconte son travail dans sa discussion.
  const next = intern === null ? log(paid, { kind: "ok", script: id, fileId, reward }) : paid;
  return endDisk(moveOn(next, index, processed, others));
}

/** Passe au fichier suivant, ou finit le lancement. */
function moveOn(state: GameState, index: number, run: Run, others: readonly Run[]): GameState {
  const fileId = nextTarget(state, run.script, run.folder, run.fileId, others);
  if (fileId !== null) return replaceRun(state, index, { ...run, fileId, leftMs: scriptMs(state, fileId, run.intern) });
  // Le script suivant du stagiaire prend la même place, et le temps qui reste.
  if (run.intern !== null) return nextOfOrder(state, index, run, run.intern);
  return closeRun({ ...state, runs: others }, run);
}

function closeRun(state: GameState, run: Run): GameState {
  if (run.visited === 0) return log(state, { kind: "nothing", script: run.script });
  const script = state.scripts[run.script]!;
  if (isRight(script)) return afterTutorial(logTotals(state, run, "finished"), run);
  const refused = script.refused.map((blocks, hole) => (script.blocks[hole] === 0 ? blocks : [...blocks, script.blocks[hole]!]));
  const blocks = script.blocks.map((block) => (block === 0 ? 0 : null));
  return withScript(log(state, { kind: "error", script: run.script }), run.script, { ...script, blocks, refused, saved: false });
}

/** Tous les fichiers du disque sont traités : la journée est finie, les scripts aussi. */
export function endDisk(state: GameState): GameState {
  if (state.done.count < filesIn(state.disk)) return state;
  const closed = closeOrders(ownRuns(state).reduce(closeRun, { ...state, runs: [] }), state.runs);
  return { ...closed, phase: "finished", fileId: null, analysisLeftMs: 0, searchLeftMs: 0, guide: null };
}

/** Le premier script marche : le responsable peut continuer son discours. */
const afterTutorial = (state: GameState, run: Run): GameState =>
  state.guide === "script" && run.files > 0 ? { ...state, guide: "works" } : state;

const logTotals = (state: GameState, { script, files, earned }: Run, kind: "finished" | "stopped"): GameState =>
  log(state, { kind, script, files, earned, fee: feeOn(earned) });
const isRight = (script: ScriptState): boolean => script.blocks.every((block) => block === 0);
const withScript = (state: GameState, id: ScriptId, script: ScriptState): GameState => ({
  ...state,
  scripts: { ...state.scripts, [id]: script },
});
const replaceRun = (state: GameState, index: number, run: Run): GameState => ({
  ...state,
  runs: state.runs.map((old, other) => (other === index ? run : old)),
});
const log = (state: GameState, entry: LogEntry): GameState => ({
  ...state,
  log: [...state.log, entry].slice(-balance.autoexec.logLines),
});

export function nextTarget(state: GameState, id: ScriptId, folder: string, after: number, others: readonly Run[]): number | null {
  const free = isFree(state);
  const list = targets(state.seed, [id], folder);
  for (let index = after === 0 ? 0 : firstAfter(list, after); index < list.length; index++) {
    const file = list[index];
    if (free(file) && !others.some((run) => run.fileId === file)) return file;
  }
  return null;
}

/** Place du premier numéro plus grand que `after`, dans une liste triée. */
function firstAfter(list: readonly number[], after: number): number {
  let [low, high] = [0, list.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (list[middle] > after) high = middle;
    else low = middle + 1;
  }
  return low;
}

// Les fichiers que des scripts reconnaissent dans un dossier ne changent pas pendant une partie.
const known = new Map<string, number[]>();
let knownSeed = -1;

function targets(seed: number, ids: readonly ScriptId[], folder: string): number[] {
  if (seed !== knownSeed) {
    known.clear();
    knownSeed = seed;
  }
  const key = `${ids.join()} ${folder}`;
  let list = known.get(key);
  if (!list) {
    const wanted = new Map<Kind, boolean>();
    list = filesUnder(folder).filter((file) => {
      const kind = kindAt(seed, file);
      if (!wanted.has(kind)) wanted.set(kind, isFor(ids, kind));
      return wanted.get(kind);
    });
    known.set(key, list);
  }
  return list;
}
