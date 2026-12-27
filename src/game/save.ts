import { balance } from "./balance";
import { analysisMs, MAILS, newGame, type Decision, type GameState, type Phase } from "./game";

export const SAVE_KEY = "y2k.save";
const SAVE_VERSION = 1;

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
    if (isRecord(saved) && saved.version === SAVE_VERSION && isRecord(saved.state)) {
      // Avant la 0.3.0, les messages n'existaient pas : une partie d'alors n'en a lu aucun.
      const state = { readMail: null, ...saved.state };
      if (isGameState(state)) return state;
    }
  } catch {
    // Rien à réparer : on repart d'une nouvelle partie.
  }
  return newGame(randomSeed());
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
  const { seed, phase, processed, right, money, upgrades, analysisLeftMs, playedMs, lastDecision, readMail } = value;
  return (
    isCount(seed, 2 ** 32 - 1) &&
    PHASES.includes(phase) &&
    isCount(processed, balance.demoFiles) &&
    (phase === "finished") === (processed === balance.demoFiles) &&
    isCount(right, processed) &&
    isCount(money) &&
    Array.isArray(upgrades) &&
    new Set(upgrades).size === upgrades.length &&
    upgrades.every((id) => balance.upgrades.some((upgrade) => upgrade.id === id)) &&
    isDuration(playedMs) &&
    isDuration(analysisLeftMs) &&
    analysisLeftMs <= analysisMs(value as unknown as GameState) &&
    (phase === "analyzing") === (analysisLeftMs > 0) &&
    (processed === 0 ? lastDecision === null : isDecision(lastDecision, processed)) &&
    (readMail === null || MAILS.some((mail) => mail === readMail))
  );
}

function isDecision(value: unknown, processed: number): value is Decision {
  return (
    isRecord(value) &&
    value.fileId === processed &&
    balance.actionBlock.some((action) => action === value.action) &&
    typeof value.right === "boolean" &&
    isCount(value.reward)
  );
}
