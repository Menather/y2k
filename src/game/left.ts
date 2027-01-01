import type { Extension, ScriptId } from "./balance";
import { balance } from "./balance";
import { isDone, type Done } from "./done";
import { kindAt, type Kind } from "./files";
import { addDone, filesUnder, folderOf } from "./folders";
import type { GameState } from "./game";

// Ce qui reste à faire dans un dossier, compté par type et par problème. Une équipe de sept stagiaires le demande à chaque
// image, pour des services de milliers de fichiers : le compte se tient à jour d'un fichier à l'autre, sans tout relire.

type Counts = Map<string, Map<Kind, number>>;
const counted = new WeakMap<Done, { seed: number; counts: Counts }>();

/** Un fichier de plus est traité. Les comptes passent de l'ancienne liste à la nouvelle. */
export function finish({ seed, done }: GameState, id: number): Done {
  const next = addDone(done, id);
  const known = counted.get(done);
  if (known && next !== done) {
    counted.delete(done);
    if (known.seed === seed) {
      const kind = kindAt(seed, id);
      for (let path = folderOf(id); path; path = path.slice(0, Math.max(0, path.lastIndexOf("\\")))) {
        const counts = known.counts.get(path);
        if (counts) counts.set(kind, counts.get(kind)! - 1);
      }
      counted.set(next, known);
    }
  }
  return next;
}

function countsIn({ seed, done }: GameState, folder: string): Map<Kind, number> {
  let known = counted.get(done);
  if (known?.seed !== seed) counted.set(done, (known = { seed, counts: new Map() }));
  let counts = known.counts.get(folder);
  if (!counts) {
    known.counts.set(folder, (counts = new Map()));
    for (const id of filesUnder(folder)) {
      if (isDone(done, id)) continue;
      const kind = kindAt(seed, id);
      counts.set(kind, (counts.get(kind) ?? 0) + 1);
    }
  }
  return counts;
}

/** Vrai si l'un de ces scripts sait traiter ce fichier. */
export const isFor = (ids: readonly ScriptId[], { extension, problem }: Kind): boolean =>
  ids.some((id) => {
    const script = balance.autoexec.scripts.find((candidate) => candidate.id === id)!;
    return script.problems.includes(problem) && (script.extension === undefined || script.extension === extension);
  });

/** Les fichiers que ces scripts peuvent encore prendre dans un dossier, par type : ni plantés, ni ouverts par le joueur. */
export function freeByType(state: GameState, ids: readonly ScriptId[], folder: string): Map<Extension, number> {
  const free = new Map<Extension, number>();
  const add = (kind: Kind, count: number) => {
    if (isFor(ids, kind)) free.set(kind.extension, (free.get(kind.extension) ?? 0) + count);
  };
  countsIn(state, folder).forEach((count, kind) => add(kind, count));
  const held = state.fileId === null || state.crashed.includes(state.fileId) ? state.crashed : [...state.crashed, state.fileId];
  for (const id of held) {
    if (!isDone(state.done, id) && `${folderOf(id)}\\`.startsWith(`${folder}\\`)) add(kindAt(state.seed, id), -1);
  }
  return free;
}
