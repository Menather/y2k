// Joueur automatique, pour les tests seulement : rien dans src/ ne doit l'importer.
import {
  advance, analysisMs, balance, buy, buyScript, canBuy, canBuyScript, canChoose, canRun, currentFile, decide, fileAt, foldersOf, isRepaired, newGame,
  nextFile, openFile, placeBlock, runScript, saveScript, skipGuide, startNextDisk, suggestedAction, summary, targetsLeft,
  type FileAction, type GameState, type ScriptId, type Summary, type UpgradeId,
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
  end: GameState;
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
      const left = foldersOf(0).flatMap((folder) => folder.files).find((id) => !state.done.includes(id));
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
  return { ...summary(state), purchases, end: state };
}

/** Choisir un dossier et lancer un script. */
const LAUNCH_MS = 5000;
/** Lire un script et poser un bloc. */
const BLOCK_MS = 5000;
const BLOCK_ACCURACY = 0.8;

export interface FirstDisk extends Summary {
  /** Moment de chaque achat sur ce disque. */
  bought: Partial<Record<ScriptId | UpgradeId, number>>;
  launches: number;
  /** Plus long moment sans rien à faire d'utile, à attendre un script. */
  longestWaitMs: number;
  moneyLeft: number;
}

/** Joue le premier disque : achète dans l'ordre des prix, lance dès que possible, et travaille à la main pendant ce temps. */
export function playDisk1(end: GameState, player: Player, { speedUpgrades = true } = {}): FirstDisk {
  const random = randomFrom(end.seed, 98);
  let state = skipGuide(startNextDisk(end));
  const bought: FirstDisk["bought"] = {};
  let launches = 0;
  let wait = 0;
  let longestWaitMs = 0;
  const { scripts, upgrades } = balance.autoexec;
  const shop = [
    ...scripts.map(({ id, cost }) => ({ id, cost, can: () => canBuyScript(state, id), buy: () => buyScript(state, id) })),
    ...upgrades
      .filter(({ faster }) => speedUpgrades || !faster)
      .map(({ id, cost }) => ({ id, cost, can: () => canBuy(state, id), buy: () => buy(state, id) })),
  ].sort((a, b) => a.cost - b.cost);
  const paths = foldersOf(1).map(({ path }) => path);

  while (state.phase !== "finished") {
    const wanted = shop.find(({ id }) => id !== "txt" && bought[id] === undefined);
    if (wanted?.can()) {
      state = advance(state, SHOP_MS);
      if (state.phase === "finished") break;
      state = wanted.buy();
      bought[wanted.id] = state.playedMs;
    }
    // Le meilleur lancement : le dossier où un script a le plus à faire.
    let best: { id: ScriptId; folder: string; count: number } | null = null;
    for (const { id } of scripts) {
      const script = state.scripts[id];
      if (!script) continue;
      if (!isRepaired(script) && !script.saved && !state.runs.some((run) => run.script === id)) {
        script.blocks.forEach((block, hole) => {
          if (block !== null) return;
          const wrong = [1, 2].filter((choice) => !script.refused[hole].includes(choice));
          state = placeBlock(advance(state, BLOCK_MS), id, hole, wrong.length && random() > BLOCK_ACCURACY ? wrong[0] : 0);
        });
        state = saveScript(state, id);
      }
      for (const folder of paths) {
        const count = canChoose(state, folder) && canRun(state, id, folder) ? targetsLeft(state, id, folder) : 0;
        if (count > (best?.count ?? 0)) best = { id, folder, count };
      }
    }
    if (best) {
      state = runScript(advance(state, LAUNCH_MS), best.id, best.folder);
      launches++;
      wait = 0;
      continue;
    }
    // À la main, de préférence ce qu'aucun script possédé ne sait faire.
    const covered = (id: number) => {
      if (state.crashed.includes(id)) return false;
      const file = fileAt(state.seed, id);
      return scripts.some((s) => state.scripts[s.id] && s.problem === file.problem && (!s.extension || s.extension === file.extension));
    };
    if (state.phase === "waiting") {
      const next = foldersOf(1).flatMap(({ files }) => files).find((id) => !state.done.includes(id) && !covered(id));
      if (next === undefined) {
        state = advance(state, 1000);
        wait += 1000;
        longestWaitMs = Math.max(longestWaitMs, wait);
        continue;
      }
      state = openFile(advance(state, player.openMs), next);
    }
    wait = 0;
    state = advance(state, Math.max(1, state.analysisLeftMs));
    if (state.phase !== "deciding") continue;
    state = advance(state, player.decideMs * HELPED_SPEED);
    const good = currentFile(state)?.correctAction;
    if (good) state = decide(state, random() < HELPED_ACCURACY ? good : good === "delete" ? "validate" : "delete");
  }
  return { ...summary(state), bought, launches, longestWaitMs, moneyLeft: state.money };
}
