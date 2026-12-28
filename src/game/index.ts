// Porte d'entrée des règles : les applications n'importent que ce fichier.
export { balance } from "./balance";
export type { Extension, FileAction, Problem, Upgrade, UpgradeId } from "./balance";
export type { GameFile } from "./files";
export { filesLeft, folders } from "./folders";
export type { Folder } from "./folders";
export { fileAt } from "./files";
export {
  advance, analysisMs, buy, canBuy, currentFile, currentMail, decide, heldByGuide, newGame, nextFile, openFile, openFolder, readMail, suggestedAction, summary,
} from "./game";
export type { Decision, GameState, MailId, Phase, Summary } from "./game";
export { answerGuide, guideStep, skipGuide } from "./guide";
export type { GuideStep } from "./guide";
export { analysisMessage, feedbackMessage } from "./messages";
export { filePreview } from "./preview";
export type { Line, Preview } from "./preview";
export { loadGame, resetGame, saveGame } from "./save";
