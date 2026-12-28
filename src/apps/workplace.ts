import { nextFile, type GameState } from "../game";

/** L'application où la partie continue : le bilan, le dossier en cours, ou l'explorateur pour en choisir un autre. */
export function workplace(game: GameState): string {
  if (game.phase === "finished") return "report";
  // À la fin du tutoriel, le responsable montre encore File Inspector.
  if (game.guide === "upgrades" || game.guide === "goodbye") return "inspector";
  const betweenFolders = game.phase === "waiting" && (game.processed === 0 || nextFile(game) === null);
  return betweenFolders ? "explorer" : "inspector";
}
