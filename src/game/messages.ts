import text from "../../data/text.json";
import { isDone, type Done } from "./done";
import { fileAt, type GameFile } from "./files";
import type { GameState } from "./game";
import { dateColumn } from "./preview";

/** Ce que l'analyse affiche : le résultat en quelques mots, puis une explication. `done` : les fichiers déjà traités. */
export function analysisMessage(file: GameFile, done: Done): { result: string; detail: string } {
  // Le joueur choisit l'ordre : il peut tomber sur la copie avant l'original.
  const early = file.problem === "duplicate" && !isDone(done, file.sourceId);
  const { result, detail } = text.game.analysis[early ? "duplicateFirst" : file.problem];
  const sentence = typeof detail === "string" ? detail : (detail as Record<string, string>)[file.extension];
  return {
    result,
    detail: sentence
      .replace("{original}", file.copyOf ?? "")
      .replace("{realType}", file.realType ?? "")
      .replace("{column}", () => dateColumn(file.subject)),
  };
}

/** Réponse à la dernière décision, ou `null` avant la première. */
export function feedbackMessage(state: GameState): string | null {
  const decision = state.lastDecision;
  if (!decision) return null;
  const { right, wrong } = text.game.feedback;
  const { problem } = fileAt(state.seed, decision.fileId);
  return decision.right ? (right as Record<string, string>)[problem] ?? right[decision.action] : wrong[problem];
}
