import { balance } from "./balance";
import { climb, findFolder, folderOf } from "./folders";
import { analysisMs, GUIDES, MAILS, newGame, type Decision, type GameState, type Phase } from "./game";

export const SAVE_KEY = "y2k.save";
const SAVE_VERSION = 3;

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
    case 2: return withGuide(state);
    case 1: return withGuide(fromVersion1(state));
    default: return null;
  }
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
  const { seed, phase, processed, done, fileId, folder, right, money, upgrades, analysisLeftMs, playedMs, lastDecision, readMail, guide } = value;
  return (
    isCount(seed, 2 ** 32 - 1) &&
    PHASES.includes(phase) &&
    isCount(processed, balance.demoFiles) &&
    (phase === "finished") === (processed === balance.demoFiles) &&
    Array.isArray(done) &&
    done.length === processed &&
    new Set(done).size === processed &&
    done.every(isFileId) &&
    (phase === "analyzing" || phase === "deciding" ? isFileId(fileId) && !done.includes(fileId) : fileId === null) &&
    typeof folder === "string" &&
    findFolder(folder) !== undefined &&
    isCount(right, processed) &&
    isCount(money) &&
    Array.isArray(upgrades) &&
    new Set(upgrades).size === upgrades.length &&
    upgrades.every((id) => balance.upgrades.some((upgrade) => upgrade.id === id)) &&
    isDuration(playedMs) &&
    isDuration(analysisLeftMs) &&
    analysisLeftMs <= analysisMs(value as unknown as GameState) &&
    (phase === "analyzing") === (analysisLeftMs > 0) &&
    (processed === 0 ? lastDecision === null : isDecision(lastDecision, done.at(-1))) &&
    (readMail === null || MAILS.some((mail) => mail === readMail)) &&
    (guide === null || GUIDES.some((candidate) => candidate === guide))
  );
}

const isFileId = (value: unknown): value is number => isCount(value, balance.demoFiles) && value > 0;

function isDecision(value: unknown, lastId: number | undefined): value is Decision {
  return (
    isRecord(value) &&
    value.fileId === lastId &&
    balance.actionBlock.some((action) => action === value.action) &&
    typeof value.right === "boolean" &&
    isCount(value.reward)
  );
}
