import text from "../../data/text.json";
import { fileAt, type GameFile } from "./files";
import type { GameState } from "./game";

/** Ce que l'analyse affiche, en une phrase. */
export function analysisMessage(file: GameFile): string {
  const { analysis } = text.game;
  if (file.problem === "damaged") return (analysis.damaged as Record<string, string>)[file.extension];
  return analysis[file.problem].replace("{original}", file.copyOf ?? "");
}

/** Réponse à la dernière décision, ou `null` avant la première. */
export function feedbackMessage(state: GameState): string | null {
  const decision = state.lastDecision;
  if (!decision) return null;
  const { right, wrong } = text.game.feedback;
  return decision.right ? right[decision.action] : wrong[fileAt(state.seed, decision.fileId).problem];
}
