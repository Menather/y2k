import { holesOf, isRepaired, scriptMs, type LogEntry, type Run, type ScriptState } from "./autoexec";
import { balance, type InternId, type ScriptId } from "./balance";
import { climb, filesIn, findFolder, firstFileOf, folderOf, foldersOf, hasDisk } from "./folders";
import { analysisMs, byHand, guidesOn, isFileOf, MAILS, newGame, searchMs, type Decision, type GameState, type Phase } from "./game";
import { canGive, type ChatLine, type InternState } from "./interns";

export const SAVE_KEY = "y2k.save";
const SAVE_VERSION = 6;

/** Rend `false` si le navigateur refuse : la partie continue, sans être gardée. */
export function saveGame(state: GameState): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state }));
    return true;
  } catch {
    return false;
  }
}

/** Reprend la partie gardée. Absente, illisible ou refusée : nouvelle partie, sans erreur. */
export function loadGame(): GameState {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
    if (isRecord(saved) && isRecord(saved.state)) {
      const state = upgrade(saved.version, saved.state);
      if (isGameState(state)) return state;
    }
  } catch {
    // Rien à réparer : on repart d'une nouvelle partie.
  }
  return newGame(randomSeed());
}

function upgrade(version: unknown, state: Record<string, unknown>): unknown {
  switch (version) {
    case SAVE_VERSION: return state;
    case 5: return withInterns(state);
    case 4: return withInterns(withSearch(state));
    case 3: return withInterns(withSearch(withDisk(state)));
    case 2: return withInterns(withSearch(withDisk(withGuide(state))));
    case 1: return withInterns(withSearch(withDisk(withGuide(fromVersion1(state)))));
    default: return null;
  }
}

/** Jusqu'à la 0.15.0, le joueur travaillait seul. */
const withInterns = (state: Record<string, unknown> | null) =>
  state && { ...state, interns: {}, runs: Array.isArray(state.runs) ? state.runs.map((run) => (isRecord(run) ? { ...run, intern: null } : run)) : state.runs };

/** Jusqu'à la 0.10.0, File Inspector ne cherchait pas d'autre dossier. */
const withSearch = (state: Record<string, unknown> | null) => state && { ...state, searchLeftMs: 0 };

/** Jusqu'à la 0.8.0, les 50 fichiers étaient tout le jeu : une démo finie peut continuer sur le premier disque. */
function withDisk(state: Record<string, unknown> | null) {
  if (!state || !Array.isArray(state.upgrades)) return null;
  const { upgrades, money } = state;
  const spent = balance.upgrades.reduce((sum, { id, cost }) => sum + (upgrades.includes(id) ? cost : 0), 0);
  return { ...state, disk: 0, earned: (money as number) + spent, fees: 0, byScripts: 0, crashed: [], scripts: {}, runs: [], log: [] };
}

/** Jusqu'à la 0.6.0, pas de tutoriel : une partie déjà commencée s'en passe. */
const withGuide = (state: Record<string, unknown> | null) =>
  state && { ...state, guide: state.processed === 0 && state.phase === "waiting" ? "welcome" : null };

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
    folder: climb(done, folderOf(next)),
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
    Array.isArray(done) &&
    processed === firstFileOf(disk) - 1 + done.length &&
    (phase === "finished") === (done.length === filesIn(disk)) &&
    new Set(done).size === done.length &&
    done.every(isFileId) &&
    (phase === "analyzing" || phase === "deciding" ? isFileId(fileId) && !done.includes(fileId) : fileId === null) &&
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
    isCount(byScripts, done.length) &&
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
  const { upgrades, order, chat } = value;
  if (!Array.isArray(upgrades) || new Set(upgrades).size !== upgrades.length || !upgrades.every((upgrade) => isTraining(upgrade))) return false;
  if (!Array.isArray(chat) || !chat.every(isChatLine)) return false;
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

const isTraining = (id: unknown): boolean => balance.interns.upgrades.some((upgrade) => upgrade.id === id);

function isChatLine(value: unknown): value is ChatLine {
  if (!isRecord(value) || !isCount(value.n)) return false;
  switch (value.kind) {
    case "hello": return true;
    case "order":
    case "accepted":
    case "stop": return typeof value.folder === "string";
    case "crashed": return isCount(value.fileId) && value.fileId > 0;
    case "finished":
    case "stopped": return typeof value.folder === "string" && isCount(value.files) && isCount(value.earned) && isCount(value.fee);
    case "trained": return isTraining(value.upgrade);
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

function isDecision(value: unknown, done: readonly number[]): value is Decision {
  return (
    isRecord(value) &&
    done.includes(value.fileId as number) &&
    balance.actionBlock.some((action) => action === value.action) &&
    typeof value.right === "boolean" &&
    isCount(value.reward)
  );
}
