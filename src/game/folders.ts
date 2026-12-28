import text from "../../data/text.json";
import { balance } from "./balance";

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
 * L'arborescence, dans l'ordre d'affichage. data/text.json donne les dossiers du premier au dernier fichier,
 * data/balance.json leur nombre de fichiers. Les dossiers intermédiaires s'en déduisent.
 */
export const folders: readonly Folder[] = buildFolders();

function buildFolders(): Folder[] {
  const files = new Map<string, number[]>();
  let id = 1;
  text.game.folders.forEach((path, index) => {
    for (let parent = parentOf(path); parent; parent = parentOf(parent)) if (!files.has(parent)) files.set(parent, []);
    files.set(path, Array.from({ length: balance.folderFiles[index] }, () => id++));
  });
  return [...files.keys()].sort().map((path) => ({
    path,
    name: path.slice(path.lastIndexOf("\\") + 1),
    parent: parentOf(path),
    depth: path.split("\\").length - 1,
    files: files.get(path)!,
  }));
}

export const findFolder = (path: string): Folder | undefined => folders.find((folder) => folder.path === path);

/** Dossier d'un fichier. Au-delà de la démo, la même arborescence se répète. */
export function folderOf(id: number): string {
  const place = ((id - 1) % balance.demoFiles) + 1;
  return folders.find((folder) => folder.files.includes(place))!.path;
}

/** Nombre de fichiers à traiter dans un dossier et tout ce qu'il contient. */
export function filesLeft(done: readonly number[], path: string): number {
  return folders
    .filter((folder) => folder.path === path || folder.path.startsWith(`${path}\\`))
    .reduce((sum, folder) => sum + folder.files.filter((id) => !done.includes(id)).length, 0);
}

/** Remonte depuis un dossier fini jusqu'au premier où il reste du travail, ou jusqu'à la racine. */
export function climb(done: readonly number[], path: string): string {
  const parent = parentOf(path);
  return parent === null || filesLeft(done, path) > 0 ? path : climb(done, parent);
}
