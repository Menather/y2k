import text from "../../data/text.json";
import type { GameFile } from "./files";
import { pick, randomFrom, type Random } from "./random";

/** Ce que contient un fichier, prêt à dessiner. L'écran choisit seulement la mise en page. */
export type Preview =
  | { kind: "text"; body: string }
  | { kind: "document"; title: string; date: string; body: string }
  | { kind: "sheet"; rows: string[][] }
  | { kind: "picture"; picture: string; caption: string; damaged: boolean };

const DRAW_SEQUEL = 5;
const DRAW_DAMAGE = 6;
// Part des caractères illisibles dans un fichier abîmé : assez pour se voir, assez peu pour deviner le reste.
const UNREADABLE_SHARE = 0.35;

/**
 * Aperçu d'un fichier. Il montre le problème qu'annonce l'analyse, et aucun autre :
 * années sur deux chiffres ou caractères illisibles. Une copie est propre, comme son original une fois traité.
 */
export function filePreview(seed: number, file: GameFile): Preview {
  const { files, sequels } = text.game;
  const { subject, extension, problem } = file;
  // Un nom qui revient (« budget_2.xls ») a son propre contenu : sinon il passerait pour une copie.
  const sequel = file.uses > 1 ? randomFrom(seed, DRAW_SEQUEL, file.sourceId) : null;
  const damage = problem === "damaged" ? randomFrom(seed, DRAW_DAMAGE, file.id) : null;
  const write = (template: string) =>
    template
      .replace("{original}", `${subject}.${extension.toLowerCase()}`)
      .replace(/\{(\d\d)(\d\d)\}/g, problem === "twoDigitYear" ? "$2" : "$1$2");
  const body = (template: string) => (damage ? garble(damage, write(template)) : write(template));

  switch (extension) {
    case "TXT":
      return { kind: "text", body: body(sequel ? pick(sequel, sequels.TXT) : contentOf(files.TXT, subject)) };
    case "DOC": {
      const [title, date, content] = sequel ? pick(sequel, sequels.DOC) : contentOf(files.DOC, subject);
      return { kind: "document", title: write(title), date: write(date), body: body(content) };
    }
    case "XLS": {
      const rows = sequel ? pick(sequel, sequels.XLS) : contentOf(files.XLS, subject);
      return { kind: "sheet", rows: rows.map((row) => row.map(write)) };
    }
    case "JPG": {
      const [picture, caption] = sequel
        ? pick(sequel, Object.entries(sequels.JPG))
        : [subject, contentOf(files.JPG, subject)];
      return { kind: "picture", picture, caption: write(caption), damaged: damage !== null };
    }
  }
}

const contentOf = <T>(contents: Record<string, T>, subject: string): T => contents[subject];

function garble(random: Random, body: string): string {
  return body.replace(/\S/g, (char) => (random() < UNREADABLE_SHARE ? pick(random, [...text.game.unreadable]) : char));
}
