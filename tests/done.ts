import { isDone, type Done } from "../src/game";
import { diskOf, foldersOf } from "../src/game/folders";

/** Les numéros des fichiers traités, dans l'ordre des numéros. */
export const idsOf = (done: Done): number[] =>
  foldersOf(diskOf(done.first)).flatMap(({ files }) => files).filter((id) => isDone(done, id)).sort((a, b) => a - b);
