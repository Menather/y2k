import text from "../../data/text.json";
import { balance, type Extension, type FileAction, type Problem } from "./balance";
import { diskOf, firstFileOf, folderOf } from "./folders";
import { intBetween, pick, randomFrom, shuffle, type Random } from "./random";

export interface GameFile {
  /** Numéro du fichier, à partir de 1. */
  id: number;
  name: string;
  /** Nom de base, sans numéro ni extension : il désigne le contenu. */
  subject: string;
  /** Combien de fois ce nom de base a servi, celle-ci comprise. */
  uses: number;
  /** Numéro du fichier d'où vient le contenu : le sien, ou celui de l'original pour une copie. */
  sourceId: number;
  extension: Extension;
  sizeKb: number;
  path: string;
  problem: Problem;
  /** Nom de l'original, rangé dans le même dossier, si ce fichier en est la copie. */
  copyOf: string | null;
  correctAction: FileAction;
  reward: number;
  /** Pour un DAT, le vrai type que disent ses premiers octets. `null` : ils ne disent rien. */
  realType?: Extension | null;
}

// Clés qui séparent les tirages : changer l'un ne décale pas les autres.
const DRAW_ACTIONS = 1;
const DRAW_FILE = 2;
const DRAW_NAMES = 3;
const DRAW_EXTENSION = 4;

const extensions = Object.keys(balance.families) as Extension[];

// Les écrans relisent les mêmes fichiers à chaque image : les derniers lus sont gardés. Un disque entier pèserait des centaines de mégaoctets.
const MAX_KEPT = 4096;
const kept = new Map<number, GameFile>();
let keptSeed = -1;
// Un nom compte tous ses usages précédents : le type de chaque fichier, un octet, est gardé aussi. 0 : pas encore tiré.
const keptTypes = new Uint8Array(balance.demoFiles + balance.disks.reduce((sum, { files }) => sum + files, 0) + 1);
// Le rang de chaque fichier parmi ceux qui portent le même nom, compté une fois pour toutes, du premier fichier à `countedTo`.
const keptUses = new Uint16Array(keptTypes.length);
let countedTo = 0;
/** Le type et le problème de chaque fichier déjà tiré, copies comprises, en un octet : les scripts n'ont besoin de rien d'autre pour choisir. 0 : pas encore tiré. */
const keptKinds = new Uint8Array(keptTypes.length);
/** Pour chaque type, ses noms mélangés, et combien de fois chacun a servi jusqu'à `countedTo`. */
const keptNames = new Map<Extension, { names: string[]; used: number[] }>();

function forgetOther(seed: number): void {
  if (seed === keptSeed) return;
  kept.clear();
  keptTypes.fill(0);
  keptKinds.fill(0);
  countedTo = 0;
  keptNames.clear();
  keptSeed = seed;
}

export function fileAt(seed: number, id: number): GameFile {
  forgetOther(seed);
  let file = kept.get(id);
  if (!file) {
    if (kept.size >= MAX_KEPT) kept.clear();
    kept.set(id, (file = drawFile(seed, id)));
  }
  return file;
}

const problems = [...new Set(Object.values(balance.families).flatMap((family) => ["none", "duplicate", ...family.problems, family.unwanted, family.puzzling]).concat(balance.disks.flatMap((disk) => Object.values(disk.problems).flat())))].filter((problem) => problem !== undefined) as Problem[];

/** Toujours le même objet pour le même type et le même problème. */
export interface Kind { readonly extension: Extension; readonly problem: Problem }

/** Le type et le problème d'un fichier, sans le garder en entier : de quoi passer en revue tout un disque. */
export function kindAt(seed: number, id: number): Kind {
  forgetOther(seed);
  const kind = keptKinds[id];
  if (kind) return kinds[kind];
  const { extension, problem } = drawFile(seed, id);
  const drawn = 1 + extensions.indexOf(extension) * problems.length + problems.indexOf(problem);
  if (id < keptKinds.length) keptKinds[id] = drawn;
  return kinds[drawn];
}
const kinds: readonly Kind[] = [{ extension: extensions[0], problem: problems[0] }, ...extensions.flatMap((extension) => problems.map((problem) => ({ extension, problem })))];

/**
 * Fichier numéro `id` de la partie. Il se calcule seul, sans garder la liste des précédents.
 *
 * Les actions sont tirées par blocs, après les premiers fichiers fixes. Un bloc ne commence jamais par
 * deux actions identiques, donc pas plus de trois de suite, et chaque copie y suit son original. Seul un
 * fichier sain est copié : le joueur peut ouvrir la copie avant l'original sans supprimer la bonne version.
 */
function drawFile(seed: number, id: number): GameFile {
  const disk = diskOf(id);
  const openingSize = balance.opening.length;
  const inOpening = id <= openingSize;
  const blockSize = inOpening ? openingSize : balance.actionBlock.length;
  const firstBlockId = disk === 0 ? openingSize + 1 : firstFileOf(disk);
  const block = inOpening ? 0 : Math.floor((id - firstBlockId) / blockSize);
  const firstId = inOpening ? 1 : firstBlockId + block * blockSize;
  const actions = inOpening
    ? balance.opening.map(({ action }) => action)
    : blockActions(seed, disk, block);
  const position = id - firstId;

  if (actions[position] !== "delete") {
    return originalFile(seed, id, actions[position]);
  }
  // Certains types ont leurs propres fichiers à supprimer. Les autres places sont pour des copies.
  if (balance.families[extensionAt(seed, id)].unwanted) return originalFile(seed, id, "delete");
  // La énième copie du bloc reprend le énième fichier sain : deux copies n'ont jamais le même modèle.
  const rank = actions.slice(0, position).filter((action) => action === "delete").length;
  const healthy = actions.flatMap((action, index) => (action === "validate" ? [index] : []));
  const sourceIndex = healthy[rank];
  const source = originalFile(seed, firstId + sourceIndex, actions[sourceIndex]);
  const { extension, sizeKb, path, realType } = source;
  return {
    id,
    get name() { return text.game.copyName.replace("{original}", source.name); },
    get subject() { return source.subject; },
    get uses() { return source.uses; },
    sourceId: source.id,
    extension,
    sizeKb,
    path,
    problem: "duplicate",
    get copyOf() { return source.name; },
    correctAction: "delete",
    reward: intBetween(randomFrom(seed, DRAW_FILE, id), balance.families[extension].reward),
    ...(extension === "DAT" ? { realType } : {}),
  };
}

function blockActions(seed: number, disk: number, block: number): FileAction[] {
  const random = randomFrom(seed, DRAW_ACTIONS, block, ...(disk > 0 ? [disk] : []));
  for (;;) {
    const actions = shuffle(random, balance.actionBlock);
    if (actions[0] !== actions[1] && copiesFollowOriginals(actions)) return actions;
  }
}

function copiesFollowOriginals(actions: FileAction[]): boolean {
  let available = 0;
  return actions.every((action) => {
    if (action === "validate") available++;
    if (action === "delete") available--;
    return available >= 0;
  });
}

function originalFile(seed: number, id: number, action: FileAction): GameFile {
  const random = randomFrom(seed, DRAW_FILE, id);
  const extension = extensionAt(seed, id);
  const family = balance.families[extension];
  const problems = balance.disks[diskOf(id) - 1]?.problems[extension] ?? family.problems;
  const sizeKb = intBetween(random, family.sizeKb);
  const problem = action === "validate" ? healthyOr(random, id, family.puzzling) : action === "delete" ? family.unwanted! : pick(random, problems);
  // Compter les usages d'un nom est long, et un script n'en a pas besoin : le nom ne se cherche qu'à sa première lecture.
  let found: ReturnType<typeof fileName> | undefined;
  const named = () => {
    forgetOther(seed);
    return (found ??= fileName(seed, id, extension));
  };
  return {
    id,
    get name() { return named().name; },
    get subject() { return named().subject; },
    get uses() { return named().uses; },
    sourceId: id,
    extension,
    sizeKb: problem === "empty" ? 0 : sizeKb,
    path: folderOf(id),
    problem,
    copyOf: null,
    correctAction: action,
    reward: intBetween(random, family.reward),
    ...(extension === "DAT" ? { realType: realTypeOf(random, problem) } : {}),
  };
}

/** Un fichier à valider est sain, sauf la petite part qu'aucun script ne reconnaît. */
const healthyOr = (random: Random, id: number, puzzling: Problem | undefined): Problem =>
  puzzling && random() < (balance.disks[diskOf(id) - 1]?.puzzlingShare ?? 0) ? puzzling : "none";

const realTypeOf = (random: Random, problem: Problem): Extension | null =>
  problem === "misnamed" ? pick(random, extensions.filter((extension) => extension !== "DAT")) : problem === "none" ? "DAT" : null;

const mostlyIn = new Map(balance.disks.flatMap(({ folders }, disk) => folders.map(({ mostly }, index) => [text.game.disks[disk][index], mostly])));

function extensionAt(seed: number, id: number): Extension {
  if (!keptTypes[id]) {
    const extension = drawExtension(seed, id);
    // Un numéro au-delà du dernier disque n'a pas de place : il se tire à chaque fois.
    if (id >= keptTypes.length) return extension;
    keptTypes[id] = extensions.indexOf(extension) + 1;
  }
  return extensions[keptTypes[id] - 1];
}

function drawExtension(seed: number, id: number): Extension {
  if (id <= balance.opening.length) return balance.opening[id - 1].extension;
  const random = randomFrom(seed, DRAW_EXTENSION, id);
  const disk = balance.disks[diskOf(id) - 1];
  if (disk && random() < disk.mostlyShare) return mostlyIn.get(folderOf(id))!;
  const weightOf = (extension: Extension) => (disk ? disk.weights[extension] ?? 0 : balance.families[extension].weight);
  let left = random() * extensions.reduce((sum, extension) => sum + weightOf(extension), 0);
  return extensions.find((extension) => (left -= weightOf(extension)) < 0) ?? extensions[0];
}

// Chaque numéro a sa place dans la liste de noms mélangée. Un nom qui revient prend un numéro.
function fileName(seed: number, id: number, extension: Extension): Pick<GameFile, "name" | "subject" | "uses"> {
  const { names } = namesOf(seed, extension);
  const uses = usesAt(seed, id, extension, names.length);
  const suffix = uses === 1 ? "" : `_${uses}`;
  const subject = names[(id - 1) % names.length];
  return { name: `${subject}${suffix}.${extension.toLowerCase()}`, subject, uses };
}

function namesOf(seed: number, extension: Extension): { names: string[]; used: number[] } {
  let list = keptNames.get(extension);
  if (!list) {
    const names = shuffle(randomFrom(seed, DRAW_NAMES, extensions.indexOf(extension)), Object.keys(text.game.files[extension]));
    keptNames.set(extension, (list = { names, used: names.map(() => 0) }));
  }
  return list;
}

/** Combien de fois le nom de ce fichier a servi, celle-ci comprise. */
function usesAt(seed: number, id: number, extension: Extension, places: number): number {
  if (id >= keptUses.length) {
    // Au-delà du dernier disque, rien n'est gardé : on recompte.
    let uses = 1;
    for (let earlier = id - places; earlier > 0; earlier -= places) if (extensionAt(seed, earlier) === extension) uses++;
    return uses;
  }
  while (countedTo < id) {
    const next = ++countedTo;
    const { used } = namesOf(seed, extensionAt(seed, next));
    keptUses[next] = ++used[(next - 1) % used.length];
  }
  return keptUses[id];
}
