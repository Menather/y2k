import { holesOf, isRepaired, scriptMs, type LogEntry, type Run, type ScriptState } from "./autoexec";
import { balance, type InternId, type ScriptId } from "./balance";
import { isDone, isDoneList, type Done } from "./done";
import { climb, doneOf, everythingDone, filesIn, findFolder, firstFileOf, folderOf, foldersOf, hasDisk } from "./folders";
import { analysisMs, byHand, guidesOn, isFileOf, MAILS, newGame, searchMs, type Decision, type GameState, type Phase } from "./game";
import { canGive, findIntern, internSearchMs, type ChatLine, type InternState } from "./interns";

export const SAVE_KEY = "y2k.save";
/** La dernière sauvegarde que le jeu n'a pas su lire, telle quelle : une nouvelle partie va l'écraser. */
export const REFUSED_KEY = "y2k.save.refused";
const SAVE_VERSION = 7;

/** La dernière sauvegarde que cet onglet a lue ou écrite. Une autre dans le stockage vient d'un autre onglet. */
let known: string | null = null;

/** Rend `false` si le navigateur refuse : la partie continue, sans être gardée. */
export function saveGame(state: GameState): boolean {
  try {
    const text = JSON.stringify({ version: SAVE_VERSION, state });
    localStorage.setItem(SAVE_KEY, text);
    known = text;
    return true;
  } catch {
    return false;
  }
}

/** Reprend la partie gardée. Absente, illisible ou refusée : nouvelle partie, sans erreur. */
export function loadGame(): GameState {
  known = null;
  return loadOther() ?? newGame(randomSeed());
}

/** La partie qu'un autre onglet a gardée depuis la dernière lecture ou écriture de celui-ci, ou `null`. */
export function loadOther(): GameState | null {
  let text: string | null = null;
  try {
    text = localStorage.getItem(SAVE_KEY);
  } catch {
    // Stockage refusé : il n'y a rien à reprendre.
  }
  if (text === null || text === known) return null;
  known = text;
  return read(text);
}

/** La partie d'une sauvegarde, ou `null` si elle est refusée. Elle est alors mise de côté avant d'être écrasée. */
function read(text: string): GameState | null {
  try {
    const saved: unknown = JSON.parse(text);
    if (isRecord(saved) && isRecord(saved.state)) {
      const old = upgrade(saved.version, saved.state);
      const state = old && adjust(old);
      const game = state && (isGameState(state) ? state : loadLater(state));
      if (game) return game;
    }
  } catch {
    // Illisible : refusée, comme les autres.
  }
  try {
    localStorage.setItem(REFUSED_KEY, text);
  } catch {
    // Stockage refusé ou plein : tant pis pour la copie.
  }
  return null;
}

/**
 * Met une partie à la mesure de l'équilibrage actuel : les achats qui n'existent plus sont oubliés, les durées trop
 * longues ramenées à leur limite. Le reste ne change pas : c'est `isGameState` qui juge.
 */
function adjust(state: Record<string, unknown>): Record<string, unknown> {
  const { disk, upgrades, scripts, runs, log, interns } = state;
  if (!Array.isArray(upgrades) || !isRecord(scripts) || !Array.isArray(runs) || !Array.isArray(log) || !isRecord(interns)) return state;
  const knownScript = (value: unknown) => !isRecord(value) || typeof value.script !== "string" || isScriptId(value.script);
  const knownIntern = (value: unknown) => !isRecord(value) || typeof value.intern !== "string" || isInternId(value.intern);
  const bought = {
    ...state,
    upgrades: upgrades.filter((id) => typeof id !== "string" || UPGRADES.has(id)),
    scripts: Object.fromEntries(Object.entries(scripts).filter(([id]) => isScriptId(id))),
    runs: runs.filter((run) => knownScript(run) && knownIntern(run)),
    log: log.filter(knownScript),
    interns: Object.fromEntries(Object.entries(interns).flatMap(([id, intern]) => (isInternId(id) ? [[id, forget(id, intern)]] : []))),
  };
  // Un disque que cette version n'a pas : ses durées ne se mesurent pas ici.
  if (!isCount(disk) || !hasDisk(disk)) return bought;
  const ordered = withoutLostOrders(bought as unknown as GameState);
  return {
    ...ordered,
    analysisLeftMs: atMost(ordered.analysisLeftMs, analysisMs(ordered)),
    searchLeftMs: atMost(ordered.searchLeftMs, ordered.phase === "waiting" ? searchMs(ordered) : 0),
    runs: ordered.runs.map((run) => (isRecord(run) && isFileOf(disk, run.fileId) ? { ...run, leftMs: atMost(run.leftMs, scriptMs(ordered, run.fileId, run.intern)) } : run)),
    interns: Object.fromEntries(Object.entries(ordered.interns).map(([id, intern]) =>
      [id, isRecord(intern) ? { ...intern, searchLeftMs: atMost(intern.searchLeftMs, intern.order === null ? internSearchMs(ordered, id as InternId) : 0) } : intern])),
  };
}

const atMost = (ms: number, limit: number): number => (typeof ms === "number" ? Math.min(ms, limit) : ms);

/** Un stagiaire sans les leçons ni les scripts qui n'existent plus, même dans sa discussion. */
function forget(id: InternId, intern: unknown): unknown {
  if (!isRecord(intern) || !Array.isArray(intern.upgrades) || !Array.isArray(intern.chat)) return intern;
  const { order } = intern;
  return {
    ...intern,
    upgrades: intern.upgrades.filter((lesson) => typeof lesson !== "string" || isTraining(id, lesson)),
    chat: intern.chat.filter((line) => !isRecord(line) || line.kind !== "trained" || typeof line.upgrade !== "string" || isTraining(id, line.upgrade)),
    order: isRecord(order) && Array.isArray(order.waiting) ? { ...order, waiting: order.waiting.filter((script) => typeof script !== "string" || isScriptId(script)) } : order,
  };
}

/** Un achat oublié peut ôter à un stagiaire son script en cours, ou le droit à ce service : il cherche alors un autre dossier. */
function withoutLostOrders(state: GameState): GameState {
  return Object.entries(state.interns).reduce<GameState>((current, [id, intern]) => {
    if (!isInternId(id) || !isRecord(intern) || !isRecord(intern.order) || typeof intern.order.folder !== "string") return current;
    if (current.runs.some((run) => run.intern === id) && canGive(current, id, intern.order.folder)) return current;
    return {
      ...current,
      runs: current.runs.filter((run) => run.intern !== id),
      interns: { ...current.interns, [id]: { ...intern, order: null, searchLeftMs: internSearchMs(current, id) } },
    };
  }, state);
}

/**
 * Une partie commencée sur un disque que cette version n'a pas : la mise en ligne est revenue en arrière. Elle reprend au
 * bilan du dernier disque connu, avec son argent et tout ce qui existe déjà ici.
 */
function loadLater(state: Record<string, unknown>): GameState | null {
  const last = balance.disks.length;
  const { disk, upgrades, interns, seed, money, scripts } = state;
  const files = filesIn(last);
  if (isCount(disk) && disk > last && Array.isArray(upgrades) && isRecord(interns)) {
    const back = {
      ...newGame(0), seed, money, scripts, disk: last, phase: "finished", guide: null, folder: foldersOf(last)[0].path,
      processed: firstFileOf(last) - 1 + files, done: everythingDone(last), byScripts: files,
      upgrades,
      interns: Object.fromEntries(balance.interns.list.flatMap(({ id, upgrades: lessons }) => {
        const intern = interns[id];
        if (!isRecord(intern) || !Array.isArray(intern.upgrades)) return [];
        const learned = lessons.map((lesson) => lesson.id).filter((lesson) => (intern.upgrades as unknown[]).includes(lesson));
        return [[id, { upgrades: learned, order: null, searchLeftMs: 0, chat: [{ kind: "hello", n: 0 }] }]];
      })),
    };
    if (isGameState(back)) return back;
  }
  return null;
}

/** Fait passer une sauvegarde par chaque version qui la sépare de celle-ci. */
function upgrade(version: unknown, state: Record<string, unknown>): Record<string, unknown> | null {
  if (!isCount(version, SAVE_VERSION) || version === 0) return null;
  const steps = [fromVersion1, withGuide, withDisk, withSearch, withInterns, withPages];
  return steps.slice(version - 1).reduce<Record<string, unknown> | null>((current, step) => current && step(current), state);
}

/** Jusqu'à la 0.16.0, les fichiers traités étaient une liste de numéros, et un stagiaire ne cherchait pas de dossier. */
function withPages(state: Record<string, unknown>) {
  const { disk, done, interns } = state;
  if (!isCount(disk) || !hasDisk(disk) || !Array.isArray(done) || !isRecord(interns)) return null;
  if (!done.every((id) => isFileOf(disk, id)) || new Set(done).size !== done.length) return null;
  return {
    ...state,
    done: doneOf(disk, done),
    interns: Object.fromEntries(Object.entries(interns).map(([id, intern]) => [id, isRecord(intern) ? { ...intern, searchLeftMs: 0 } : intern])),
  };
}

/** Jusqu'à la 0.15.0, le joueur travaillait seul. */
const withInterns = (state: Record<string, unknown>) =>
  ({ ...state, interns: {}, runs: Array.isArray(state.runs) ? state.runs.map((run) => (isRecord(run) ? { ...run, intern: null } : run)) : state.runs });

/** Jusqu'à la 0.10.0, File Inspector ne cherchait pas d'autre dossier. */
const withSearch = (state: Record<string, unknown>) => ({ ...state, searchLeftMs: 0 });

/** Jusqu'à la 0.8.0, les 50 fichiers étaient tout le jeu : une démo finie peut continuer sur le premier disque. */
function withDisk(state: Record<string, unknown>) {
  if (!Array.isArray(state.upgrades)) return null;
  const { upgrades, money } = state;
  const spent = balance.upgrades.reduce((sum, { id, cost }) => sum + (upgrades.includes(id) ? cost : 0), 0);
  return { ...state, disk: 0, earned: (money as number) + spent, fees: 0, byScripts: 0, crashed: [], scripts: {}, runs: [], log: [] };
}

/** Jusqu'à la 0.6.0, pas de tutoriel : une partie déjà commencée s'en passe. */
const withGuide = (state: Record<string, unknown>) =>
  ({ ...state, guide: state.processed === 0 && state.phase === "waiting" ? "welcome" : null });

/** Jusqu'à la 0.5.0, les fichiers se suivaient par numéro, sans dossiers. L'arborescence range les numéros dans cet ordre. */
function fromVersion1(old: Record<string, unknown>): Record<string, unknown> | null {
  const { processed, phase } = old;
  if (!isCount(processed, balance.demoFiles)) return null;
  const done = Array.from({ length: processed }, (_, index) => index + 1);
  const next = Math.min(processed + 1, balance.demoFiles);
  return {
    // Avant la 0.3.0, les messages n'existaient pas : une partie d'alors n'en a lu aucun.
    readMail: null,
    ...old,
    done,
    fileId: phase === "analyzing" || phase === "deciding" ? next : null,
    folder: climb(doneOf(0, done), folderOf(next)),
  };
}

/** Efface la partie gardée, et elle seule, puis en rend une nouvelle. */
export function resetGame(): GameState {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Stockage refusé : il n'y avait rien à effacer.
  }
  return newGame(randomSeed());
}

const randomSeed = (): number => Math.floor(Math.random() * 2 ** 32);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isCount = (value: unknown, max = Number.MAX_SAFE_INTEGER): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

const isDuration = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

const PHASES: readonly unknown[] = ["waiting", "analyzing", "deciding", "finished"] satisfies Phase[];

function isGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  const { seed, disk, phase, processed, done, fileId, folder, right, money, earned, fees, byScripts, crashed, upgrades, analysisLeftMs, searchLeftMs, playedMs, lastDecision, readMail, guide, scripts, runs, log, interns } = value;
  if (!isCount(disk) || !hasDisk(disk)) return false;
  const isFileId = (id: unknown): id is number => typeof id === "number" && isFileOf(disk, id);
  return (
    isCount(seed, 2 ** 32 - 1) &&
    PHASES.includes(phase) &&
    isDoneList(done, firstFileOf(disk), filesIn(disk)) &&
    processed === firstFileOf(disk) - 1 + done.count &&
    (phase === "finished") === (done.count === filesIn(disk)) &&
    (phase === "analyzing" || phase === "deciding" ? isFileId(fileId) && !isDone(done, fileId) : fileId === null) &&
    typeof folder === "string" &&
    foldersOf(disk).includes(findFolder(folder)!) &&
    isCount(money) &&
    isCount(earned) &&
    isCount(fees) &&
    Array.isArray(upgrades) &&
    new Set(upgrades).size === upgrades.length &&
    upgrades.every((id) => [...balance.upgrades, ...(disk > 0 ? [...balance.manualUpgrades, ...balance.autoexec.upgrades] : [])].some((upgrade) => upgrade.id === id)) &&
    isRecord(scripts) &&
    Object.entries(scripts).every(([id, script]) => disk > 0 && isScriptId(id) && isScript(id, script)) &&
    isCount(byScripts, done.count) &&
    Array.isArray(crashed) &&
    crashed.every(isFileId) &&
    isCount(right, byHand(value as unknown as GameState)) &&
    Array.isArray(runs) &&
    runs.every((run) => isRecord(run) && isFileId(run.fileId) && isRun(run, value as unknown as GameState)) &&
    isRecord(interns) &&
    Object.entries(interns).every(([id, intern]) => balance.interns.list.some((known) => known.id === id && known.disk <= disk) && isIntern(id as InternId, intern, value as unknown as GameState)) &&
    Array.isArray(log) &&
    log.every((entry) => isLogEntry(entry) && (!("fileId" in entry) || isFileId(entry.fileId))) &&
    isDuration(playedMs) &&
    isDuration(analysisLeftMs) &&
    analysisLeftMs <= analysisMs(value as unknown as GameState) &&
    (phase === "analyzing") === (analysisLeftMs > 0) &&
    isDuration(searchLeftMs) &&
    searchLeftMs <= (phase === "waiting" ? searchMs(value as unknown as GameState) : 0) &&
    (byHand(value as unknown as GameState) === 0 ? lastDecision === null : isDecision(lastDecision, done)) &&
    (readMail === null || MAILS.some((mail) => mail === readMail)) &&
    (guide === null || (guidesOn(disk) as readonly unknown[]).includes(guide))
  );
}

const UPGRADES: ReadonlySet<string> = new Set([...balance.upgrades, ...balance.manualUpgrades, ...balance.autoexec.upgrades].map(({ id }) => id));
const isInternId = (value: string): value is InternId => balance.interns.list.some(({ id }) => id === value);
const isScriptId = (value: unknown): value is ScriptId => balance.autoexec.scripts.some(({ id }) => id === value);

function isScript(id: ScriptId, value: unknown): value is ScriptState {
  if (!isRecord(value)) return false;
  const { blocks, refused, saved, files } = value;
  const isBlock = (block: unknown) => isCount(block, 2);
  return (
    Array.isArray(blocks) &&
    blocks.length === holesOf(id) &&
    blocks.every((block) => block === null || isBlock(block)) &&
    Array.isArray(refused) &&
    refused.length === holesOf(id) &&
    // Le bon bloc n'est jamais refusé : le script reste toujours réparable.
    refused.every((list) => Array.isArray(list) && list.every((block) => isBlock(block) && block !== 0)) &&
    typeof saved === "boolean" &&
    (!saved || !blocks.includes(null)) &&
    isCount(files) &&
    (files === 0 || (saved && blocks.every((block) => block === 0)))
  );
}

function isRun(value: unknown, state: GameState): value is Run {
  if (!isRecord(value)) return false;
  const { script, intern, folder, leftMs, visited, files, earned } = value;
  return (
    isScriptId(script) &&
    (intern === null || (typeof intern === "string" && intern in state.interns)) &&
    state.scripts[script]?.saved === true &&
    typeof folder === "string" &&
    findFolder(folder) !== undefined &&
    isDuration(leftMs) &&
    leftMs <= scriptMs(state, value.fileId as number, intern as InternId | null) &&
    isCount(visited, filesIn(state.disk)) &&
    isCount(files, visited) &&
    isCount(earned)
  );
}

/** Un stagiaire a une commande et un seul script en cours, ou ni l'un ni l'autre. */
function isIntern(id: InternId, value: unknown, state: GameState): value is InternState {
  if (!isRecord(value)) return false;
  const { upgrades, order, chat, searchLeftMs } = value;
  if (!Array.isArray(upgrades) || new Set(upgrades).size !== upgrades.length || !upgrades.every((upgrade) => isTraining(id, upgrade))) return false;
  if (!Array.isArray(chat) || !chat.every((line) => isChatLine(id, line))) return false;
  if (!isDuration(searchLeftMs) || searchLeftMs > (order === null ? internSearchMs(state, id) : 0)) return false;
  const runs = state.runs.filter(({ intern }) => intern === id);
  if (order === null) return runs.length === 0;
  return (
    isRecord(order) &&
    runs.length === 1 &&
    typeof order.folder === "string" &&
    order.folder === runs[0].folder &&
    canGive(state, id, order.folder) &&
    Array.isArray(order.waiting) &&
    order.waiting.every((script) => isScriptId(script) && isRepaired(state.scripts[script])) &&
    isCount(order.visited, filesIn(state.disk)) &&
    isCount(order.files, order.visited) &&
    isCount(order.earned) &&
    isCount(order.fee)
  );
}

const isTraining = (intern: InternId, id: unknown): boolean => findIntern(intern).upgrades.some((upgrade) => upgrade.id === id);

function isChatLine(intern: InternId, value: unknown): value is ChatLine {
  if (!isRecord(value) || !isCount(value.n)) return false;
  switch (value.kind) {
    case "hello": return true;
    case "wait":
    case "waiting": return true;
    case "order":
    case "accepted":
    case "found":
    case "stop": return typeof value.folder === "string";
    case "crashed": return isCount(value.fileId) && value.fileId > 0;
    case "finished":
    case "stopped": return typeof value.folder === "string" && isCount(value.files) && isCount(value.earned) && isCount(value.fee);
    case "trained": return isTraining(intern, value.upgrade);
    default: return false;
  }
}

function isLogEntry(value: unknown): value is LogEntry {
  if (!isRecord(value) || !isScriptId(value.script)) return false;
  switch (value.kind) {
    case "ok": return isCount(value.fileId) && isCount(value.reward);
    case "crashed":
    case "skipped": return isCount(value.fileId);
    case "finished":
    case "stopped": return isCount(value.files) && isCount(value.earned) && isCount(value.fee);
    case "error":
    case "nothing": return true;
    default: return false;
  }
}

function isDecision(value: unknown, done: Done): value is Decision {
  return (
    isRecord(value) &&
    isCount(value.fileId) &&
    isDone(done, value.fileId) &&
    balance.actionBlock.some((action) => action === value.action) &&
    typeof value.right === "boolean" &&
    isCount(value.reward)
  );
}
