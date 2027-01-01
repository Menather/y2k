import text from "../../data/text.json";
import { balance, type Disk, type Extension } from "./balance";

export interface Folder {
  path: string;
  name: string;
  parent: string | null;
  /** 0 pour la racine. */
  depth: number;
  /** Numéros des fichiers rangés ici, sans ceux des sous-dossiers. */
  files: readonly number[];
}

const parentOf = (path: string): string | null => (path.includes("\\") ? path.slice(0, path.lastIndexOf("\\")) : null);

/**
 * L'arborescence de chaque disque, dans l'ordre d'affichage. data/text.json donne les dossiers du premier au dernier
 * fichier, data/balance.json leur nombre de fichiers. Les dossiers intermédiaires s'en déduisent.
 */
export const foldersOf = (disk: Disk): readonly Folder[] => trees[disk];
export const filesIn = (disk: Disk): number => (disk === 0 ? balance.demoFiles : balance.disks[disk - 1].files);
/** Numéro du premier fichier d'un disque : les disques se suivent sans trou. */
export const firstFileOf = (disk: Disk): number => (disk === 0 ? 1 : firstFileOf(disk - 1) + filesIn(disk - 1));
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
  const files = new Map<string, number[]>();
  let id = firstId;
  paths.forEach((path, index) => {
    for (let parent = parentOf(path); parent; parent = parentOf(parent)) if (!files.has(parent)) files.set(parent, []);
    files.set(path, Array.from({ length: sizes[index] }, () => id++));
  });
  return [...files.keys()].sort().map((path) => ({
    path,
    name: path.slice(path.lastIndexOf("\\") + 1),
    parent: parentOf(path),
    depth: path.split("\\").length - 1,
    files: files.get(path)!,
  }));
}

const all = trees.flat();
const byPath = new Map(all.map((folder) => [folder.path, folder]));
const byFile = new Map(all.flatMap(({ path, files }) => files.map((id) => [id, path])));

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
  return byFile.get(((id - first) % filesIn(disk)) + first)!;
}

/** Numéros des fichiers d'un dossier et de tout ce qu'il contient, dans l'ordre. */
export const filesUnder = (path: string): readonly number[] => under.get(path) ?? [];

const under = new Map(
  all.map(({ path }) => [
    path,
    all
      .filter((folder) => folder.path === path || folder.path.startsWith(`${path}\\`))
      .flatMap((folder) => folder.files)
      .sort((a, b) => a - b),
  ]),
);

// La liste des fichiers traités est relue à chaque image : son ensemble se calcule une fois par liste.
const sets = new WeakMap<readonly number[], Set<number>>();
export function doneSet(done: readonly number[]): ReadonlySet<number> {
  let set = sets.get(done);
  if (!set) sets.set(done, (set = new Set(done)));
  return set;
}

/**
 * La liste avec un fichier de plus. L'ensemble de l'ancienne passe à la nouvelle : le refaire à chaque fichier
 * coûterait des milliers d'ajouts. L'ancienne liste, si elle est relue, refait le sien.
 */
export function addDone(done: readonly number[], id: number): readonly number[] {
  const next = [...done, id];
  const set = sets.get(done);
  if (set) {
    sets.delete(done);
    sets.set(next, set.add(id));
  }
  // De même pour ce qui reste dans chaque dossier : un fichier de moins, de son dossier à la racine.
  const counts = lefts.get(done);
  if (counts) {
    lefts.delete(done);
    for (let path = byFile.get(id) ?? null; path; path = parentOf(path)) if (counts.has(path)) counts.set(path, counts.get(path)! - 1);
    lefts.set(next, counts);
  }
  return next;
}

const lefts = new WeakMap<readonly number[], Map<string, number>>();

/** Nombre de fichiers à traiter dans un dossier et tout ce qu'il contient. */
export function filesLeft(done: readonly number[], path: string): number {
  let counts = lefts.get(done);
  if (!counts) lefts.set(done, (counts = new Map()));
  let left = counts.get(path);
  if (left === undefined) {
    const set = doneSet(done);
    counts.set(path, (left = filesUnder(path).filter((id) => !set.has(id)).length));
  }
  return left;
}

/** Remonte depuis un dossier fini jusqu'au premier où il reste du travail, ou jusqu'à la racine. */
export function climb(done: readonly number[], path: string): string {
  const parent = parentOf(path);
  return parent === null || filesLeft(done, path) > 0 ? path : climb(done, parent);
}
