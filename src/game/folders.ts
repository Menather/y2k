import text from "../../data/text.json";
import { balance, type Disk, type Extension } from "./balance";
import { isDone, nothingDone, withFile, type Done } from "./done";

export interface Folder {
  path: string;
  name: string;
  parent: string | null;
  /** 0 pour la racine. */
  depth: number;
  /** Numéros des fichiers rangés ici, sans ceux des sous-dossiers. */
  readonly files: readonly number[];
  /** Combien, et à partir de quel numéro : ils se suivent sans trou. */
  size: number;
  first: number;
}

const parentOf = (path: string): string | null => (path.includes("\\") ? path.slice(0, path.lastIndexOf("\\")) : null);

/**
 * L'arborescence de chaque disque, dans l'ordre d'affichage. data/text.json donne les dossiers du premier au dernier
 * fichier, data/balance.json leur nombre de fichiers. Les dossiers intermédiaires s'en déduisent.
 */
export const foldersOf = (disk: Disk): readonly Folder[] => trees[disk];
export const filesIn = (disk: Disk): number => (disk === 0 ? balance.demoFiles : balance.disks[disk - 1].files);
/** Numéro du premier fichier d'un disque : les disques se suivent sans trou. */
export const firstFileOf = (disk: Disk): number => firsts[disk];
const firsts: readonly number[] = balance.disks.reduce((all, _, index) => [...all, all[index] + filesIn(index)], [1]);
/** Les types de fichiers d'un disque. */
export const extensionsOn = (disk: Disk): Extension[] => Object.keys(disk === 0 ? balance.families : balance.disks[disk - 1].weights) as Extension[];
export const hasDisk = (disk: Disk): boolean => disk <= balance.disks.length;

const trees: readonly (readonly Folder[])[] = [
  buildFolders(text.game.folders, balance.folderFiles, 1),
  ...balance.disks.map(({ folders }, index) =>
    buildFolders(text.game.disks[index], folders.map(({ files }) => files), firstFileOf(index + 1)),
  ),
];

function buildFolders(paths: string[], sizes: number[], firstId: number): Folder[] {
  const places = new Map<string, { first: number; size: number }>();
  let first = firstId;
  paths.forEach((path, index) => {
    for (let parent = parentOf(path); parent; parent = parentOf(parent)) if (!places.has(parent)) places.set(parent, { first: 0, size: 0 });
    places.set(path, { first, size: sizes[index] });
    first += sizes[index];
  });
  return [...places.keys()].sort().map((path) => {
    const place = places.get(path)!;
    // La liste ne se fait qu'à la première lecture : au démarrage, ce serait un million de numéros, surtout pour d'autres disques.
    let files: readonly number[] | undefined;
    return {
      path,
      name: path.slice(path.lastIndexOf("\\") + 1),
      parent: parentOf(path),
      depth: path.split("\\").length - 1,
      ...place,
      get files() { return (files ??= Array.from({ length: place.size }, (_, index) => place.first + index)); },
    };
  });
}

const all = trees.flat();
const byPath = new Map(all.map((folder) => [folder.path, folder]));
/** Les dossiers qui contiennent des fichiers, dans l'ordre des numéros : chacun en a une suite sans trou. */
const filled = all.filter(({ size }) => size > 0).sort((a, b) => a.first - b.first);

export function diskOf(id: number): Disk {
  let disk = balance.disks.length;
  while (id < firstFileOf(disk)) disk--;
  return disk;
}

export const findFolder = (path: string): Folder | undefined => byPath.get(path);

/** Dossier d'un fichier. Au-delà du dernier disque, son arborescence se répète. */
export function folderOf(id: number): string {
  const disk = diskOf(id);
  const first = firstFileOf(disk);
  return holderOf(((id - first) % filesIn(disk)) + first);
}

/** Le dernier dossier qui commence avant ce fichier, ou par lui. */
function holderOf(id: number): string {
  let [low, high] = [0, filled.length - 1];
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (filled[middle].first <= id) low = middle;
    else high = middle - 1;
  }
  return filled[low].path;
}

/** Numéros des fichiers d'un dossier et de tout ce qu'il contient, dans l'ordre. */
export function filesUnder(path: string): readonly number[] {
  let files = under.get(path);
  if (!files) {
    files = all
      .filter((folder) => folder.path === path || folder.path.startsWith(`${path}\\`))
      .flatMap((folder) => folder.files)
      .sort((a, b) => a - b);
    under.set(path, files);
  }
  return files;
}

// Calculés à la demande : au démarrage, ce serait un demi-million de numéros pour des disques déjà finis.
const under = new Map<string, readonly number[]>();

/** Aucun fichier traité sur ce disque. */
export const nothingDoneOn = (disk: Disk): Done => nothingDone(firstFileOf(disk), filesIn(disk));

/** Ces fichiers-là sont traités. */
export const doneOf = (disk: Disk, ids: readonly number[]): Done => ids.reduce(withFile, nothingDoneOn(disk));

export const everythingDone = (disk: Disk): Done => doneOf(disk, filesUnder(foldersOf(disk)[0].path));

/** La liste avec un fichier de plus. Ce qui reste dans chaque dossier passe de l'ancienne à la nouvelle : un de moins, de son dossier à la racine. */
export function addDone(done: Done, id: number): Done {
  const next = withFile(done, id);
  const counts = lefts.get(done);
  if (counts && next !== done) {
    lefts.delete(done);
    for (let path: string | null = holderOf(id); path; path = parentOf(path)) if (counts.has(path)) counts.set(path, counts.get(path)! - 1);
    lefts.set(next, counts);
  }
  return next;
}

const lefts = new WeakMap<Done, Map<string, number>>();

/** Nombre de fichiers à traiter dans un dossier et tout ce qu'il contient. */
export function filesLeft(done: Done, path: string): number {
  let counts = lefts.get(done);
  if (!counts) lefts.set(done, (counts = new Map()));
  let left = counts.get(path);
  if (left === undefined) {
    counts.set(path, (left = filesUnder(path).filter((id) => !isDone(done, id)).length));
  }
  return left;
}

/** Remonte depuis un dossier fini jusqu'au premier où il reste du travail, ou jusqu'à la racine. */
export function climb(done: Done, path: string): string {
  const parent = parentOf(path);
  return parent === null || filesLeft(done, path) > 0 ? path : climb(done, parent);
}
