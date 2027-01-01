// Joueur automatique, pour les tests seulement : rien dans src/ ne doit l'importer.
import {
  advance, analysisMs, balance, buy, buyScript, canBuy, canBuyScript, canChoose, canHire, canOrder, canRun, canTrain, currentFile, decide, foldersOf, giveOrder, hire, internsOn, isDone, isRepaired, newGame, nextScript, nextManual, nextUpgrade,
  nextFile, nextTraining, openFile, placeBlock, runScript, saveScript, skipGuide, startNextDisk, suggestedAction, suggestFolder, summary, targetsLeft, train,
  type FileAction, type GameState, type InternId, type InternUpgradeId, type ScriptId, type Summary, type UpgradeId,
} from "../src/game";
import { kindAt } from "../src/game/files";
import { maxRuns, ownRuns } from "../src/game/autoexec";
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
      const left = foldersOf(0).flatMap((folder) => folder.files).find((id) => !isDone(state.done, id));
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
/** Au-delà de ce temps de recherche, le joueur choisit lui-même le dossier du stagiaire. */
const PATIENCE_MS = 25_000;
/** Confier au stagiaire le dossier que propose la messagerie. */
const ORDER_MS = 5000;
/** Lire un script et poser un bloc. */
const BLOCK_MS = 5000;
const BLOCK_ACCURACY = 0.8;

const isScriptId = (id: string): boolean => balance.autoexec.scripts.some((script) => script.id === id);

export interface DiskPlay extends Summary {
  end: GameState;
  /** Moment de chaque achat sur ce disque. */
  bought: Partial<Record<ScriptId | UpgradeId | InternId | InternUpgradeId, number>>;
  launches: number;
  /** Dossiers confiés aux stagiaires. */
  orders: number;
  /** Plus long moment sans rien à faire d'utile, à attendre un script. */
  longestWaitMs: number;
  moneyLeft: number;
}

/** Joue le disque suivant (`scriptsFirst` : économise pour le script avant toute amélioration) : achète dans l'ordre des prix, lance dès que possible, et travaille à la main pendant ce temps. */
export function playDisk(end: GameState, player: Player, { withUpgrades = true, scriptsFirst = false } = {}): DiskPlay {
  const random = randomFrom(end.seed, 98);
  let state = skipGuide(startNextDisk(end));
  const bought: DiskPlay["bought"] = {};
  let launches = 0;
  let orders = 0;
  let wait = 0;
  let nothingIn = "";
  /** Ce qu'aucun script possédé ne sait faire : la liste ne change qu'avec un script de plus. */
  let byHand: { owned: number; files: number[] } | undefined;
  let longestWaitMs = 0;
  const { scripts, upgrades } = balance.autoexec;
  const interns = withUpgrades ? balance.interns.list : [];
  const shop: { id: keyof DiskPlay["bought"]; cost: number; can: () => boolean; buy: () => GameState }[] = [
    ...interns.map(({ id, cost }) => ({ id, cost, can: () => canHire(state, id), buy: () => hire(state, id) })),
    ...interns.flatMap((intern) => intern.upgrades.map(({ id, cost }) => ({ id, cost, can: () => nextTraining(state, intern.id)?.id === id && canTrain(state, intern.id), buy: () => train(state, intern.id) }))),
    ...scripts.map(({ id, cost }) => ({ id, cost, can: () => canBuyScript(state, id), buy: () => buyScript(state, id) })),
    ...(withUpgrades ? [...balance.manualUpgrades, ...upgrades] : []).map(({ id, cost }) => ({ id, cost, can: () => canBuy(state, id), buy: () => buy(state, id) })),
  ].filter(({ id }) => !state.scripts[id as ScriptId] && !state.upgrades.includes(id as UpgradeId)).sort((a, b) => (scriptsFirst ? Number(isScriptId(b.id)) - Number(isScriptId(a.id)) : 0) || a.cost - b.cost);
  const paths = foldersOf(state.disk).map(({ path }) => path);
  const files = foldersOf(state.disk).flatMap((folder) => folder.files);

  while (state.phase !== "finished") {
    // Ce qui attend un autre disque ne bloque pas la suite.
    const offered = new Set<string | undefined>([nextScript(state), nextUpgrade(state), nextManual(state), ...internsOn(state).map((intern) => (state.interns[intern] ? nextTraining(state, intern)?.id : intern))]);
    const wanted = shop.find(({ id }) => bought[id] === undefined && offered.has(id));
    if (wanted?.can()) {
      state = advance(state, SHOP_MS);
      if (state.phase === "finished") break;
      state = wanted.buy();
      bought[wanted.id] = state.playedMs;
    }
    // Un stagiaire libre reçoit le dossier proposé.
    for (const id of internsOn(state)) {
      if (state.interns[id] && state.interns[id].searchLeftMs > 0 && state.interns[id].searchLeftMs <= PATIENCE_MS) continue;
      if (state.interns[id]?.order !== null) continue;
      const folder = suggestFolder(state, id);
      if (!folder || !canOrder(state, id, folder)) continue;
      const before = state.interns[id]!.chat.at(-1)!.n;
      state = giveOrder(advance(state, ORDER_MS), id, folder);
      if (state.interns[id]!.chat.at(-1)!.n > before) orders++;
    }
    // Le meilleur lancement : le dossier où un script a le plus à faire.
    let best: { id: ScriptId; folder: string; count: number } | null = null;
    for (const { id } of scripts) {
      const script = state.scripts[id];
      if (!script) continue;
      if (!isRepaired(script) && !script.saved && !ownRuns(state).some((run) => run.script === id)) {
        script.blocks.forEach((block, hole) => {
          if (block !== null) return;
          const wrong = [1, 2].filter((choice) => !script.refused[hole].includes(choice));
          state = placeBlock(advance(state, BLOCK_MS), id, hole, wrong.length && random() > BLOCK_ACCURACY ? wrong[0] : 0);
        });
        state = saveScript(state, id);
      }
      if (ownRuns(state).length >= maxRuns(state) || targetsLeft(state, id, paths[0]) <= (best?.count ?? 0)) continue;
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
      const file = kindAt(state.seed, id);
      return scripts.some((s) => state.scripts[s.id] && s.problems.includes(file.problem) && (!s.extension || s.extension === file.extension));
    };
    if (state.phase === "waiting") {
      // Rien trouvé la dernière fois : seul un plantage ou un script de plus changerait la réponse.
      const owned = Object.keys(state.scripts).length;
      const situation = `${state.crashed.length} ${owned}`;
      if (byHand?.owned !== owned) byHand = { owned, files: files.filter((id) => !covered(id)) };
      const todo = (id: number) => !isDone(state.done, id);
      const next = situation === nothingIn ? undefined : state.crashed.find(todo) ?? byHand.files.find(todo);
      nothingIn = next === undefined ? situation : "";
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
  return { ...summary(state), end: state, bought, launches, orders, longestWaitMs, moneyLeft: state.money };
}

// Pour les résumés de parties simulées.
const quantile = (values: number[], q: number): number =>
  [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(q * values.length))];
export const minutes = (ms: number): string => (ms / 60_000).toFixed(1);
/** Médiane, puis l'étendue qui couvre 8 parties sur 10. */
export const spread = (values: number[], show: (value: number) => string = String): string =>
  `${show(quantile(values, 0.5))} (${show(quantile(values, 0.1))} à ${show(quantile(values, 0.9))})`;
