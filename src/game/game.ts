import { advanceRuns, crashedLeft, endDisk, newScript, nextUpgrade, type LogEntry, type Run, type ScriptState } from "./autoexec";
import { balance, type Disk, type FileAction, type InternId, type ScriptId, type InspectorUpgradeId, type Upgrade, type UpgradeId } from "./balance";
import { isDone, type Done } from "./done";
import { fileAt, type GameFile } from "./files";
import { climb, filesIn, filesLeft, findFolder, firstFileOf, folderOf, foldersOf, hasDisk, nothingDoneOn } from "./folders";
import { finish } from "./left";
import { advanceSearches, internSearchMs, isBusy, rescaleRuns, startSearches, type InternState } from "./interns";

/**
 * - `waiting` : aucun fichier ouvert, le joueur en choisit un.
 * - `analyzing` : l'analyse tourne.
 * - `deciding` : le problème est affiché, le joueur choisit.
 * - `finished` : tous les fichiers du disque sont traités.
 */
export type Phase = "waiting" | "analyzing" | "deciding" | "finished";

/** Les messages de la direction, dans l'ordre où ils arrivent. */
export const MAILS = ["assignment", "budget", "congratulations", "monday", "delighted", "archives", "overjoyed", "programs", "ecstatic", "libraries", "speechless", "mysteries", "astonished", "reinforcements", "flabbergasted", "holidays", "dumbfounded", "recruits", "stupefied", "volunteers", "thunderstruck", "eve", "tearful"] as const;
export type MailId = (typeof MAILS)[number];
/** Pour chaque disque après le tutoriel : le message de son arrivée, puis celui de sa fin. */
const DISK_MAILS: [MailId, MailId][] = [["monday", "delighted"], ["archives", "overjoyed"], ["programs", "ecstatic"], ["libraries", "speechless"], ["mysteries", "astonished"], ["reinforcements", "flabbergasted"], ["holidays", "dumbfounded"], ["recruits", "stupefied"], ["volunteers", "thunderstruck"], ["eve", "tearful"]];

/**
 * Où en est le responsable, à côté du joueur : il accueille, guide sur les fichiers du premier dossier,
 * montre les améliorations, dit au revoir. Sur le premier disque, il montre le disque D: et AutoExec 2000, fait réparer et
 * lancer le premier script (`script`) en montrant le choix du dossier (`folder`), puis parle de sa taxe et s'en va. Sur le deuxième, il présente le disque E: et les ZIP ; sur le troisième, F: et les EXE ; sur le quatrième, G: et les DLL ; sur le cinquième, H: et les DAT ; sur le sixième, I: et le stagiaire ; sur le septième, J: et le stagiaire qui choisit ses dossiers ; sur le huitième, K: et les nouveaux stagiaires ; sur le neuvième, L: et les derniers ; sur le dixième, M: et le fauteuil d'où les regarder. `null` : il est parti.
 */
export const GUIDES = {
  tutorial: ["welcome", "files", "upgrades", "goodbye"],
  autoexec: ["monday", "drive", "autoexec", "script", "folder", "works", "fee", "farewell"],
  archives: ["delivery", "zip"],
  programs: ["shipment", "exe"],
  libraries: ["handover", "dll"],
  mysteries: ["crate", "dat"],
  reinforcements: ["convoy", "intern"],
  holidays: ["gift", "lesson"],
  recruits: ["ferry", "crew"],
  volunteers: ["hike", "lineup"],
  eve: ["moving", "armchair"],
} as const;
/** Ce que le responsable peut dire sur un disque. */
export const guidesOn = (disk: Disk): readonly Guide[] => [GUIDES.tutorial, GUIDES.autoexec, GUIDES.archives, GUIDES.programs, GUIDES.libraries, GUIDES.mysteries, GUIDES.reinforcements, GUIDES.holidays, GUIDES.recruits, GUIDES.volunteers, GUIDES.eve][disk] ?? [];
export type Guide = (typeof GUIDES)[keyof typeof GUIDES][number] | null;

export interface Decision {
  fileId: number;
  action: FileAction;
  right: boolean;
  reward: number;
}

export interface GameState {
  readonly seed: number;
  readonly disk: Disk;
  readonly phase: Phase;
  /** Fichiers traités depuis le début de la partie. */
  readonly processed: number;
  /** Les fichiers du disque déjà traités. */
  readonly done: Done;
  /** Fichier ouvert dans File Inspector. */
  readonly fileId: number | null;
  /** Dossier affiché dans l'explorateur. */
  readonly folder: string;
  /** Bonnes décisions sur ce disque. */
  readonly right: number;
  readonly money: number;
  /** Argent gagné et taxe payée depuis le début du disque. */
  readonly earned: number;
  readonly fees: number;
  /** Fichiers du disque traités par des scripts. */
  readonly byScripts: number;
  /** Fichiers du disque sur lesquels un script a planté : seul le joueur peut les traiter. */
  readonly crashed: readonly number[];
  readonly upgrades: readonly UpgradeId[];
  readonly analysisLeftMs: number;
  /** Temps restant avant d'ouvrir un fichier d'un autre dossier. 0 : aucune recherche. */
  readonly searchLeftMs: number;
  readonly playedMs: number;
  /** Dernière décision, pour le message de réponse. */
  readonly lastDecision: Decision | null;
  /** Dernier message de la direction affiché au joueur. */
  readonly readMail: MailId | null;
  readonly guide: Guide;
  /** Les scripts possédés, les lancements en cours et les dernières lignes du journal d'AutoExec 2000. */
  readonly scripts: { readonly [Id in ScriptId]?: ScriptState };
  readonly runs: readonly Run[];
  readonly log: readonly LogEntry[];
  /** Les stagiaires embauchés. */
  readonly interns: { readonly [Id in InternId]?: InternState };
}

/** Le bilan du disque. */
export interface Summary {
  playedMs: number;
  processed: number;
  byHand: number;
  right: number;
  earned: number;
  fees: number;
  /** Fichiers qui restent dans tout le jeu. */
  remaining: number;
}

// Toutes ces fonctions rendent un nouvel état. Une action impossible rend l'état reçu, inchangé.

export function newGame(seed: number): GameState {
  return {
    seed: seed >>> 0,
    disk: 0,
    phase: "waiting",
    processed: 0,
    done: nothingDoneOn(0),
    fileId: null,
    folder: folderOf(1),
    right: 0,
    money: 0,
    earned: 0,
    fees: 0,
    byScripts: 0,
    crashed: [],
    upgrades: [],
    analysisLeftMs: 0,
    searchLeftMs: 0,
    playedMs: 0,
    lastDecision: null,
    readMail: null,
    guide: "welcome",
    scripts: {},
    runs: [],
    log: [],
    interns: {},
  };
}

export const canContinue = (state: GameState): boolean => state.phase === "finished" && hasDisk(state.disk + 1);

/**
 * Du bilan au disque suivant. Les achats, les scripts et l'argent suivent le joueur. Seule exception, après le
 * tutoriel : l'argent repart de zéro, et le premier script est offert.
 */
export function startNextDisk(state: GameState): GameState {
  if (!canContinue(state)) return state;
  const { seed, processed, upgrades, money, scripts, interns } = state;
  const disk = state.disk + 1;
  const fresh = { ...newGame(seed), disk, processed, done: nothingDoneOn(disk), upgrades, folder: folderOf(firstFileOf(disk)) };
  return state.disk === 0
    ? { ...fresh, guide: "monday", scripts: { txt: newScript("txt") } }
    : startSearches({ ...fresh, guide: guidesOn(disk)[0] ?? null, money, scripts, interns });
}

/** Fichier ouvert, ou `null` s'il n'y en a pas. */
export function currentFile(state: GameState): GameFile | null {
  return state.fileId === null ? null : fileAt(state.seed, state.fileId);
}

/**
 * Fichier à traiter après le dernier, sans sortir de son dossier : `null` si ce dossier est fini.
 * Avant le premier, c'est celui du dossier affiché.
 */
export function nextFile(state: GameState): number | null {
  const last = state.lastDecision?.fileId;
  // Le joueur vide la liste des fichiers plantés : le suivant de la liste, quel que soit son dossier.
  if (last !== undefined && state.crashed.includes(last)) {
    const [crashed] = crashedLeft(state);
    if (crashed !== undefined) return crashed;
  }
  const files = findFolder(last === undefined ? state.folder : folderOf(last))?.files ?? [];
  const left = files.filter((id) => !isDone(state.done, id));
  return left.find((id) => id > (last ?? 0)) ?? left[0] ?? null;
}

/** Le prochain fichier à traiter ailleurs : d'abord ceux qu'un script a plantés, puis les dossiers, qui se suivent comme dans l'explorateur, en boucle. */
function fileElsewhere(state: GameState): number | null {
  const [crashed] = crashedLeft(state);
  if (crashed !== undefined) return crashed;
  const last = state.lastDecision?.fileId;
  const folders = foldersOf(state.disk);
  const here = folders.findIndex(({ path }) => path === (last === undefined ? state.folder : folderOf(last)));
  for (const { files } of [...folders.slice(here + 1), ...folders.slice(0, here + 1)]) {
    const left = files.find((id) => !isDone(state.done, id));
    if (left !== undefined) return left;
  }
  return null;
}

/** Le dossier est fini : la recherche commence, si le joueur l'a achetée. */
const startSearch = (state: GameState): GameState =>
  state.phase === "waiting" && nextFile(state) === null ? { ...state, searchLeftMs: searchMs(state) } : state;

/** Le joueur préfère choisir lui-même. */
export const stopSearch = (state: GameState): GameState => (state.searchLeftMs === 0 ? state : { ...state, searchLeftMs: 0 });

/** Durée d'une recherche avec les améliorations possédées, ou 0 sans la première. */
export const searchMs = (state: GameState): number => owned(state).reduce((ms, upgrade) => upgrade.searchMs ?? ms, 0);

/** Les améliorations du travail à la main. Après le tutoriel, elles se vendent une par une, comme dans AutoExec 2000. */
const forInspector: Upgrade<InspectorUpgradeId>[] = [...balance.upgrades, ...balance.manualUpgrades];
export const nextManual = (state: GameState): InspectorUpgradeId | undefined =>
  forInspector.find(({ id, disk = 0 }) => disk <= state.disk && !state.upgrades.includes(id))?.id;

const tutorialLeft = (done: Done): boolean => filesLeft(done, folderOf(1)) > 0;

/** Pendant le tutoriel, seul son dossier s'ouvre : le responsable veut d'abord le finir. Sur le premier disque, c'est le premier script. */
export function heldByGuide(state: GameState, id: number): boolean {
  if (state.guide === null) return false;
  if (state.disk === 0) return tutorialLeft(state.done) && folderOf(id) !== folderOf(1);
  return ["monday", "drive", "autoexec", "script", "folder"].includes(state.guide);
}

/** Vrai si ce numéro est un fichier du disque. */
export const isFileOf = (disk: Disk, id: number): boolean =>
  Number.isInteger(id) && id >= firstFileOf(disk) && id < firstFileOf(disk) + filesIn(disk);

/** Ouvre le fichier choisi, à la place de celui déjà ouvert. Sans choix, le suivant du dossier. */
export function openFile(state: GameState, chosen?: number): GameState {
  const id = chosen ?? (state.phase === "waiting" ? nextFile(state) : null);
  if (id === null || id === state.fileId || isDone(state.done, id) || !isFileOf(state.disk, id)) return state;
  if (heldByGuide(state, id)) return state;
  // Se mettre au travail vaut une réponse : le responsable n'attend pas son bouton.
  const guide: Guide = state.disk === 0 && state.guide !== null && tutorialLeft(state.done) ? "files" : null;
  return { ...state, phase: "analyzing", fileId: id, guide, folder: folderOf(id), analysisLeftMs: analysisMs(state), searchLeftMs: 0 };
}

/** Affiche un dossier dans l'explorateur. Le joueur cherche lui-même : la recherche s'arrête. */
export function openFolder(state: GameState, path: string): GameState {
  return path === state.folder || !findFolder(path) ? state : { ...state, folder: path, searchLeftMs: 0 };
}

/** Fait passer le temps de jeu. L'écran l'appelle avec la durée écoulée depuis le dernier appel. */
export function advance(state: GameState, ms: number): GameState {
  if (state.phase === "finished" || !(ms > 0)) return state;
  const next = advanceWork({ ...state, playedMs: state.playedMs + ms }, ms);
  if (next.phase === "waiting" && next.searchLeftMs > 0) {
    const searchLeftMs = Math.max(0, next.searchLeftMs - ms);
    const found = searchLeftMs === 0 ? fileElsewhere(next) : null;
    return found === null ? { ...next, searchLeftMs } : openFile(next, found);
  }
  if (next.phase !== "analyzing") return next;
  const analysisLeftMs = Math.max(0, next.analysisLeftMs - ms);
  return { ...next, analysisLeftMs, phase: analysisLeftMs === 0 ? "deciding" : "analyzing" };
}

/** Le joueur regarde un autre onglet : seuls les scripts continuent. */
export const advanceAway = (state: GameState, ms: number): GameState =>
  state.phase === "finished" || !(ms > 0) ? state : advanceWork(state, ms);

// Un long moment se joue par pas : un stagiaire qui finit un dossier y trouve le temps d'en chercher un autre.
const STEP_MS = 1000;

/** Fait avancer les scripts et les stagiaires. */
function advanceWork(state: GameState, ms: number): GameState {
  const step = (Object.keys(state.interns) as InternId[]).some((id) => internSearchMs(state, id) > 0) ? STEP_MS : ms;
  let next = state;
  for (let left = ms; left > 0 && next.phase !== "finished" && isBusy(next); left -= step) {
    const now = Math.min(left, step);
    const moved = advanceRuns(next, now);
    next = moved.phase === "finished" ? moved : advanceSearches(next, moved, now);
  }
  return next;
}

export function decide(state: GameState, action: FileAction): GameState {
  const file = currentFile(state);
  if (state.phase !== "deciding" || !file) return state;
  const right = action === file.correctAction;
  const reward = right ? Math.round(file.reward * owned(state).reduce((pay, { handPay = 0 }) => pay * (1 + handPay), 1)) : balance.wrongReward;
  const done = finish(state, file.id);
  const next = endDisk({
    ...state,
    phase: "waiting",
    processed: state.processed + 1,
    done,
    fileId: null,
    folder: climb(done, state.folder),
    guide: state.disk === 0 && state.guide !== null && !tutorialLeft(done) ? "upgrades" : state.guide,
    right: state.right + (right ? 1 : 0),
    money: state.money + reward,
    earned: state.earned + reward,
    lastDecision: { fileId: file.id, action, right, reward },
  });
  return startSearch(hasEffect(next, "autoOpenNext") ? openFile(next) : next);
}

export function canBuy(state: GameState, id: UpgradeId): boolean {
  const upgrade = findUpgrade(id);
  // Pendant le tutoriel, les trois premières s'achètent dans l'ordre que le joueur veut.
  const onSale = state.disk === 0 ? (balance.upgrades as Upgrade[]).includes(upgrade) : id === nextManual(state) || id === nextUpgrade(state);
  if (!onSale) return false;
  return state.phase !== "finished" && !state.upgrades.includes(id) && state.money >= upgrade.cost;
}

/** L'effet est immédiat, même sur l'analyse en cours ou le fichier qui attend. */
export function buy(state: GameState, id: UpgradeId): GameState {
  if (!canBuy(state, id)) return state;
  const next: GameState = {
    ...state,
    money: state.money - findUpgrade(id).cost,
    upgrades: [...state.upgrades, id],
  };
  const faster = {
    ...next,
    analysisLeftMs: Math.min(next.analysisLeftMs, analysisMs(next)),
    runs: rescaleRuns(state, next),
  };
  const { autoOpenNext, searchMs: search } = findUpgrade(id);
  if (search) return next.searchLeftMs > 0 ? { ...faster, searchLeftMs: Math.min(next.searchLeftMs, search) } : startSearch(faster);
  return autoOpenNext ? openFile(faster) : faster;
}

/** Durée d'une analyse avec les améliorations possédées. */
export function analysisMs(state: GameState): number {
  const base = Math.min(balance.analysisMs, ...owned(state).map((upgrade) => upgrade.analysisMs ?? Infinity));
  return Math.round(base / owned(state).reduce((speed, { analysisFaster = 0 }) => speed * (1 + analysisFaster), 1));
}

/** Action à mettre en évidence, une fois l'analyse finie et si l'amélioration est achetée. */
export function suggestedAction(state: GameState): FileAction | null {
  if (state.phase !== "deciding" || !hasEffect(state, "highlightAction")) return null;
  return currentFile(state)?.correctAction ?? null;
}

/** Message de la direction à ce moment de la partie : un seul à la fois, le plus récent. */
export function currentMail(state: GameState): MailId {
  const finished = state.phase === "finished";
  if (state.disk > 0) {
    const [arrival, end] = DISK_MAILS[state.disk - 1];
    return finished ? end : arrival;
  }
  if (finished) return "congratulations";
  return state.processed >= balance.budgetMailAt ? "budget" : "assignment";
}

export function readMail(state: GameState): GameState {
  const mail = currentMail(state);
  return state.readMail === mail ? state : { ...state, readMail: mail };
}

export function summary(state: GameState): Summary {
  return {
    playedMs: state.playedMs,
    processed: state.done.count,
    byHand: byHand(state),
    right: state.right,
    earned: state.earned,
    fees: state.fees,
    remaining: balance.campaignFiles - state.processed,
  };
}

/** Fichiers du disque traités à la main. */
export const byHand = ({ done, byScripts }: GameState): number => done.count - byScripts;

const owned = (state: GameState): Upgrade[] => forInspector.filter(({ id }) => state.upgrades.includes(id));

const hasEffect = (state: GameState, effect: "highlightAction" | "autoOpenNext"): boolean =>
  owned(state).some((upgrade) => upgrade[effect]);

function findUpgrade(id: UpgradeId): Upgrade {
  const upgrade = [...forInspector, ...balance.autoexec.upgrades].find((candidate) => candidate.id === id);
  if (!upgrade) throw new Error(`Amélioration inconnue : ${id}`);
  return upgrade;
}
