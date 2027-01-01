// Porte d'entrée des règles : les applications n'importent que ce fichier.
export { balance } from "./balance";
export type { AutoUpgradeId, Disk, Extension, FileAction, InspectorUpgradeId, InternId, InternUpgrade, InternUpgradeId, Problem, ScriptId, Upgrade, UpgradeId } from "./balance";
export {
  blockOrder, buyScript, canBuyScript, canChoose, canEdit, canRun, canSave, countFree, crashedLeft, feeOn, isRepaired, isRunning, maxRuns, nextScript, nextUpgrade, ownRuns, placeBlock, progressOf, runScript, runScripts, saveScript, scriptMs, stopScript, targetsLeft,
} from "./autoexec";
export type { LogEntry, Progress, Run, ScriptState } from "./autoexec";
export type { GameFile } from "./files";
export { isDone } from "./done";
export type { Done } from "./done";
export { extensionsOn, filesIn, filesLeft, filesUnder, findFolder, firstFileOf, foldersOf } from "./folders";
export type { Folder } from "./folders";
export { fileAt } from "./files";
export {
  advance, advanceAway, analysisMs, buy, canBuy, canContinue, currentFile, currentMail, decide, heldByGuide, newGame, nextFile, nextManual, openFile, openFolder, readMail, searchMs, startNextDisk, stopSearch, suggestedAction, summary,
} from "./game";
export type { Decision, GameState, MailId, Phase, Summary } from "./game";
export { canGive, canHire, canOrder, canTrain, giveOrder, giveOrders, hire, internSearchMs, internsOn, isBusy, isSearching, nextTraining, orderProgress, stopOrder, suggestFolder, train, workIn } from "./interns";
export type { ChatLine, InternState, Order } from "./interns";
export { answerGuide, guideStep, skipGuide } from "./guide";
export type { GuideStep } from "./guide";
export { analysisMessage, feedbackMessage } from "./messages";
export { filePreview } from "./preview";
export type { ByteRow, Line, Metadata, NeededFile, PackedFile, Preview } from "./preview";
export { loadGame, loadOther, resetGame, SAVE_KEY, saveGame } from "./save";
