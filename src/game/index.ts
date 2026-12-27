// Porte d'entrée des règles : les applications n'importent que ce fichier.
export { balance } from "./balance";
export type { Extension, FileAction, Problem, Upgrade, UpgradeId } from "./balance";
export type { GameFile } from "./files";
export {
  advance, analysisMs, buy, canBuy, currentFile, decide, newGame, openFile, suggestedAction, summary,
} from "./game";
export type { Decision, GameState, Phase, Summary } from "./game";
export { analysisMessage, feedbackMessage } from "./messages";
export { loadGame, resetGame, saveGame } from "./save";
