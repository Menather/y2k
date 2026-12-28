import text from "../../data/text.json";
import { fileAt, type GameFile } from "./files";
import type { GameState } from "./game";
import { dateColumn } from "./preview";

/** Ce que l'analyse affiche : le résultat en quelques mots, puis une explication. */
export function analysisMessage(file: GameFile): { result: string; detail: string } {
  const { result, detail } = text.game.analysis[file.problem];
  const sentence = typeof detail === "string" ? detail : (detail as Record<string, string>)[file.extension];
  return {
    result,
    detail: sentence
      .replace("{original}", file.copyOf ?? "")
      .replace("{column}", () => dateColumn(file.subject)),
  };
}

/** Réponse à la dernière décision, ou `null` avant la première. */
export function feedbackMessage(state: GameState): string | null {
  const decision = state.lastDecision;
  if (!decision) return null;
  const { right, wrong } = text.game.feedback;
  return decision.right ? right[decision.action] : wrong[fileAt(state.seed, decision.fileId).problem];
}
