// Les fichiers traités d'un disque, un bit par fichier. Un disque en compte jusqu'à des centaines de milliers : une liste
// de numéros serait recopiée à chaque fichier, et pèserait des mégaoctets dans la sauvegarde.

const WORDS = 32;
const PAGE = WORDS * 32;

export interface Done {
  /** Numéro du premier fichier du disque. */
  readonly first: number;
  readonly count: number;
  /** Des pages de 1 024 fichiers, en mots de 32 bits : ajouter un fichier n'en recopie qu'une. */
  readonly pages: readonly (readonly number[])[];
}

const EMPTY_PAGE: readonly number[] = Array.from({ length: WORDS }, () => 0);

/** Aucun fichier traité, sur un disque de `files` fichiers. */
export const nothingDone = (first: number, files: number): Done => ({
  first,
  count: 0,
  pages: Array.from({ length: Math.ceil(files / PAGE) }, () => EMPTY_PAGE),
});

export function isDone({ first, pages }: Done, id: number): boolean {
  const index = id - first;
  const page = index < 0 ? undefined : pages[Math.floor(index / PAGE)];
  return page !== undefined && ((page[(index % PAGE) >> 5] >>> (index & 31)) & 1) === 1;
}

/** La liste avec un fichier de plus. */
export function withFile(done: Done, id: number): Done {
  if (isDone(done, id)) return done;
  const index = id - done.first;
  const at = Math.floor(index / PAGE);
  const page = [...done.pages[at]];
  const word = (index % PAGE) >> 5;
  page[word] = (page[word] | (1 << (index & 31))) >>> 0;
  const pages = [...done.pages];
  pages[at] = page;
  return { ...done, count: done.count + 1, pages };
}

/** Vrai si une valeur lue dans une sauvegarde est bien une liste pour ce disque. */
export function isDoneList(value: unknown, first: number, files: number): value is Done {
  if (typeof value !== "object" || value === null) return false;
  const { first: start, count, pages } = value as Partial<Record<keyof Done, unknown>>;
  if (start !== first || !Array.isArray(pages) || pages.length !== Math.ceil(files / PAGE)) return false;
  const isWord = (word: unknown) => Number.isInteger(word) && (word as number) >= 0 && (word as number) < 2 ** 32;
  if (!pages.every((page) => Array.isArray(page) && page.length === WORDS && page.every(isWord))) return false;
  let found = 0;
  for (const [index, word] of (pages as number[][]).flat().entries()) {
    for (let bits = word, bit = 0; bits !== 0; bits >>>= 1, bit++) {
      if ((bits & 1) === 0) continue;
      if (index * 32 + bit >= files) return false;
      found++;
    }
  }
  return found === count;
}
