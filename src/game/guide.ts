import { isRunning } from "./autoexec";
import type { Problem } from "./balance";
import { currentFile, type GameState } from "./game";

/** Ce que le responsable explique à cet instant. `n` compte les fichiers déjà traités avec lui. */
export type GuideStep =
  | { id: "welcome" | "upgrades" | "goodbye" }
  | { id: "open" | "analysis" | "next" | "wrong"; n: number }
  | { id: "decide"; problem: TutorialProblem }
  | { id: "monday" | "drive" | "autoexec" | "folder" | "works" | "fee" | "farewell" | "delivery" | "zip" | "shipment" | "exe" | "handover" | "dll" | "crate" | "dat" | "convoy" | "intern" | "gift" | "lesson" | "ferry" | "crew" | "hike" | "lineup" | "moving" | "armchair" }
  // Le premier script : poser le bloc, en essayer un autre, enregistrer, lancer, attendre.
  | { id: "hole" | "wrongBlock" | "save" | "run" | "running" };

/** Les problèmes des quatre premiers fichiers. */
export type TutorialProblem = Extract<Problem, "none" | "twoDigitYear" | "damaged" | "duplicate">;

/** L'étape du tutoriel, déduite de la partie, ou `null` quand le joueur se débrouille seul. */
export function guideStep(state: GameState): GuideStep | null {
  const { guide, phase, processed: n } = state;
  if (guide === null) return null;
  if (guide === "script") return { id: scriptStep(state) };
  if (guide !== "files") return { id: guide } as GuideStep;
  if (phase === "analyzing") return { id: "analysis", n };
  if (phase === "deciding") return { id: "decide", problem: currentFile(state)!.problem as TutorialProblem };
  if (n === 0) return { id: "open", n };
  return { id: state.lastDecision?.right ? "next" : "wrong", n };
}

function scriptStep(state: GameState): "hole" | "wrongBlock" | "save" | "run" | "running" {
  const script = state.scripts.txt!;
  if (isRunning(state, "txt")) return "running";
  if (script.saved) return "run";
  if (!script.blocks.includes(null)) return "save";
  return script.refused.some((blocks) => blocks.length > 0) ? "wrongBlock" : "hole";
}

/** Le joueur répond au responsable, qui passe à la suite. Sans effet tant qu'il attend un geste sur un fichier. */
export function answerGuide(state: GameState): GameState {
  switch (state.guide) {
    case "welcome": return { ...state, guide: "files" };
    case "upgrades": return { ...state, guide: "goodbye" };
    case "goodbye": return { ...state, guide: null };
    case "monday": return { ...state, guide: "drive" };
    case "drive": return { ...state, guide: "autoexec" };
    case "autoexec": return { ...state, guide: "script" };
    case "folder": return { ...state, guide: "script" };
    case "works": return { ...state, guide: "fee" };
    case "fee": return { ...state, guide: "farewell" };
    case "farewell": return { ...state, guide: null };
    case "delivery": return { ...state, guide: "zip" };
    case "zip": return { ...state, guide: null };
    case "shipment": return { ...state, guide: "exe" };
    case "exe": return { ...state, guide: null };
    case "handover": return { ...state, guide: "dll" };
    case "dll": return { ...state, guide: null };
    case "crate": return { ...state, guide: "dat" };
    case "dat": return { ...state, guide: null };
    case "convoy": return { ...state, guide: "intern" };
    case "intern": return { ...state, guide: null };
    case "gift": return { ...state, guide: "lesson" };
    case "lesson": return { ...state, guide: null };
    case "ferry": return { ...state, guide: "crew" };
    case "crew": return { ...state, guide: null };
    case "hike": return { ...state, guide: "lineup" };
    case "lineup": return { ...state, guide: null };
    case "moving": return { ...state, guide: "armchair" };
    case "armchair": return { ...state, guide: null };
    default: return state;
  }
}

export const skipGuide = (state: GameState): GameState => (state.guide === null ? state : { ...state, guide: null });
