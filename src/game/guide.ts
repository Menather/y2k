import type { Problem } from "./balance";
import { currentFile, type GameState } from "./game";

/** Ce que le responsable explique à cet instant. `n` compte les fichiers déjà traités avec lui. */
export type GuideStep =
  | { id: "welcome" | "upgrades" | "goodbye" }
  | { id: "open" | "analysis" | "next" | "wrong"; n: number }
  | { id: "decide"; problem: Problem };

/** L'étape du tutoriel, déduite de la partie, ou `null` quand le joueur se débrouille seul. */
export function guideStep(state: GameState): GuideStep | null {
  const { guide, phase, processed: n } = state;
  if (guide === null) return null;
  if (guide !== "files") return { id: guide };
  if (phase === "analyzing") return { id: "analysis", n };
  if (phase === "deciding") return { id: "decide", problem: currentFile(state)!.problem };
  if (n === 0) return { id: "open", n };
  return { id: state.lastDecision?.right ? "next" : "wrong", n };
}

/** Le joueur répond au responsable, qui passe à la suite. Sans effet tant qu'il attend un geste sur un fichier. */
export function answerGuide(state: GameState): GameState {
  switch (state.guide) {
    case "welcome": return { ...state, guide: "files" };
    case "upgrades": return { ...state, guide: "goodbye" };
    case "goodbye": return { ...state, guide: null };
    default: return state;
  }
}

export const skipGuide = (state: GameState): GameState => (state.guide === null ? state : { ...state, guide: null });
