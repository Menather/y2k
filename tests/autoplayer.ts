// Joueur automatique, pour les tests seulement : rien dans src/ ne doit l'importer.
import {
  advance, analysisMs, balance, buy, canBuy, currentFile, decide, folders, newGame, nextFile, openFile, suggestedAction, summary,
  type FileAction, type Summary, type UpgradeId,
} from "../src/game";
import { randomFrom } from "../src/game/random";

export interface Player {
  name: string;
  /** Temps pour lire l'analyse et choisir. */
  decideMs: number;
  /** Part de bonnes réponses, sans aide. */
  accuracy: number;
  /** Temps pour ouvrir le fichier suivant. */
  openMs: number;
}

// Hypothèses, à remplacer par de vraies mesures au jalon 4.
export const PLAYERS: Player[] = [
  { name: "rapide", decideMs: 2500, accuracy: 0.97, openMs: 700 },
  { name: "moyen", decideMs: 5000, accuracy: 0.9, openMs: 1200 },
  { name: "lent", decideMs: 8000, accuracy: 0.75, openMs: 2000 },
];
const SHOP_MS = 6000;
/** Revenir à l'explorateur, choisir un dossier, y ouvrir un fichier. */
const FOLDER_MS = 5000;
const HELPED_ACCURACY = 0.99;
const HELPED_SPEED = 0.7;

export interface Purchase {
  /** Nombre de fichiers traités au moment de l'achat. */
  file: number;
  ms: number;
}

export interface Playthrough extends Summary {
  purchases: Partial<Record<UpgradeId, Purchase>>;
}

/** Joue les 50 fichiers et achète chaque amélioration, dans l'ordre, dès qu'elle est abordable. */
export function play(seed: number, player: Player): Playthrough {
  const random = randomFrom(seed, 99);
  const purchases: Playthrough["purchases"] = {};
  let state = newGame(seed);
  while (state.phase !== "finished") {
    const next = balance.upgrades.find(({ id }) => !state.upgrades.includes(id));
    if (next && canBuy(state, next.id)) {
      state = buy(advance(state, SHOP_MS), next.id);
      purchases[next.id] = { file: state.processed, ms: state.playedMs };
    }
    if (state.phase === "waiting") {
      const next = nextFile(state);
      const left = folders.flatMap((folder) => folder.files).find((id) => !state.done.includes(id));
      state = openFile(advance(state, next === null ? FOLDER_MS : player.openMs), next ?? left);
    }
    state = advance(state, analysisMs(state));

    const hint = suggestedAction(state);
    state = advance(state, player.decideMs * (0.6 + 0.8 * random()) * (hint ? HELPED_SPEED : 1));
    const good = currentFile(state)!.correctAction;
    const actions: FileAction[] = ["validate", "correct", "delete"];
    const wrong = actions.filter((action) => action !== good)[random() < 0.5 ? 0 : 1];
    state = decide(state, random() < (hint ? HELPED_ACCURACY : player.accuracy) ? good : wrong);
  }
  return { ...summary(state), purchases };
}
