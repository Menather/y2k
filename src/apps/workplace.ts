import { nextFile, type GameState } from "../game";

/** L'application où la partie continue : le bilan, le dossier en cours, ou l'explorateur pour en choisir un autre. */
export function workplace(game: GameState): string {
  if (game.phase === "finished") return "report";
  if (game.guide !== null && ["monday", "drive", "delivery", "zip", "shipment", "exe", "handover", "dll", "crate", "dat", "convoy", "intern", "gift", "lesson", "ferry", "crew", "hike", "lineup", "moving", "armchair"].includes(game.guide)) return "explorer";
  if (game.disk > 0 && game.guide !== null) return "autoexec";
  // À la fin du tutoriel, le responsable montre encore File Inspector.
  if (game.guide === "upgrades" || game.guide === "goodbye") return "inspector";
  const betweenFolders = game.phase === "waiting" && (game.done.count === 0 || nextFile(game) === null);
  return betweenFolders ? "explorer" : "inspector";
}
