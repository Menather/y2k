import text from "../../data/text.json";
import type { GameFile } from "./files";
import type { Extension } from "./balance";
import { diskOf } from "./folders";
import { intBetween, pick, randomFrom, shuffle, type Random } from "./random";

/** Un morceau de texte. `bad` : c'est lui, le problème que l'analyse annonce. */
export interface Piece {
  text: string;
  bad: boolean;
  /** Écrit dans un mélange de polices. */
  fonts?: boolean;
}
export type Line = Piece[];

/** Ce que contient un fichier, prêt à dessiner. L'écran choisit seulement la mise en page. */
export type Preview =
  | { kind: "text"; lines: Line[] }
  | { kind: "document"; title: string; paragraphs: Line[] }
  | { kind: "sheet"; sheet: string; header: string[]; rows: Line[][] }
  | { kind: "picture"; picture: string; label: string; damaged: boolean; metadata: Metadata | null }
  | { kind: "archive"; files: PackedFile[]; metadata: Metadata }
  | { kind: "program"; rows: ByteRow[]; signer: Piece; until: Piece }
  | { kind: "library"; files: NeededFile[]; missing: number }
  /** Sans lignes : le fichier est vide. `realType` : ce que disent ses premiers octets. */
  | { kind: "data"; rows: ByteRow[]; realType: Extension | null; wrong: boolean };

/** Ce qui est écrit dans une photo (sa taille) ou une archive (son nombre de fichiers), et la vraie valeur. */
export interface Metadata { written: string; real: string }

/** Une ligne du contenu d'une archive. */
export interface PackedFile { name: string; sizeKb: number; date: string }

/** Un fichier dont une bibliothèque a besoin, présent ou non sur le disque. */
export interface NeededFile { name: string; version: string; found: boolean }

/** Une ligne d'un programme : ses octets, et les mêmes en lettres quand ils en sont. */
export interface ByteRow { bytes: string; letters: string }

const DRAW_CONTENT = 5;
const DRAW_DAMAGE = 6;
// Mise en scène, sans effet sur la partie. Le problème tombe toujours dans ce qui se voit sans défiler.
const UNREADABLE_SHARE = 0.6;
const UNREADABLE_LINES = 2;
const SHEET_ROWS = 9;
const FIRST_ID = 1001;
const PACKED_FILES: [number, number] = [4, 7];
const PACKED_KB: [number, number] = [2, 900];
const MISSING_FILES: [number, number] = [1, 2];
const ROW_BYTES = 12;
const CODE_BYTES: [number, number] = [3, 9];
const EXPIRED_YEARS: [number, number] = [1994, 1998];
const VALID_YEARS: [number, number] = [2001, 2009];

const { files, extraPictures, pictureSize, wrongPictureSizes, wrongFileCounts, unknownSigners, firstLines, people, departments, unreadable } = text.game;

/**
 * Aperçu d'un fichier, tiré d'un modèle de data/text.json dont les {trous} sont remplis au hasard : deux
 * fichiers du même nom de base diffèrent. Il montre le problème qu'annonce l'analyse, et aucun autre.
 * Une copie est propre, comme son original une fois traité.
 */
export function filePreview(seed: number, file: GameFile): Preview {
  const { subject, extension, problem } = file;
  const random = randomFrom(seed, DRAW_CONTENT, file.sourceId);
  const damage = ["damaged", "formatting", "metadata", "header", "dependency"].includes(problem) ? randomFrom(seed, DRAW_DAMAGE, file.id) : null;
  // Un document ne raconte rien d'après le jour du disque. Une feuille de calcul, elle, a des échéances à venir.
  const lastDay = extension === "XLS" ? null : dayOf(diskOf(file.sourceId));
  // Les archives d'une année sont de cette année.
  const archived = Number(/\\(19\d\d)$/.exec(file.path)?.[1]) || null;
  const write = writer(random, problem === "twoDigitYear", lastDay, archived);

  switch (extension) {
    case "TXT": {
      // Une seule date par fichier texte : un journal ne saute pas d'une année à l'autre.
      const date = write("{date}")[0].text;
      const lines = modelOf(files.TXT, subject).map((line) => write(line, { date }));
      return { kind: "text", lines: damage ? garbleSome(damage, lines, 2, 8, UNREADABLE_LINES) : lines };
    }
    case "DOC": {
      const [title, ...body] = modelOf(files.DOC, subject);
      const paragraphs = body.map((line) => write(line));
      return {
        kind: "document",
        title: write(title).map((piece) => piece.text).join(""),
        paragraphs: !damage ? paragraphs : problem === "formatting" ? mixFonts(damage, paragraphs) : garbleSome(damage, paragraphs, 0, 2, 1),
      };
    }
    case "XLS": {
      const { sheet, columns, items = [] } = modelOf<SheetModel>(files.XLS, subject);
      const names = shuffle(random, people);
      const things = shuffle(random, items);
      const riskyRow = intBetween(random, [1, 3]);
      const rows = Array.from({ length: SHEET_ROWS }, (_, row) =>
        columns.map(([, cell]) =>
          write(row === riskyRow ? cell.replace("{date}", "{risk}") : cell, {
            row: String(FIRST_ID + row), person: names[row], item: things[row],
          }),
        ),
      );
      return { kind: "sheet", sheet, header: columns.map(([name]) => name), rows };
    }
    case "JPG": {
      // Un nom qui revient est une autre photo, moins réussie.
      const extras = Object.keys(extraPictures);
      // Après le tutoriel, les noms reviennent bien plus souvent que ces quatre photos.
      const extra = diskOf(file.sourceId) === 0 ? file.uses > 1 : file.uses % 3 === 0;
      const picture = extra ? extras[(subject.length + file.uses) % extras.length] : subject;
      const label = modelOf({ ...files.JPG, ...extraPictures }, picture);
      const metadata = diskOf(file.id) === 0 ? null : {
        written: damage && problem === "metadata" ? pick(damage, wrongPictureSizes) : pictureSize,
        real: pictureSize,
      };
      return { kind: "picture", picture, label, damaged: problem === "damaged", metadata };
    }
    case "ZIP": {
      const names = shuffle(random, modelOf(files.ZIP, subject)).slice(0, intBetween(random, PACKED_FILES));
      const packed = names.map((name) => ({ name, sizeKb: intBetween(random, PACKED_KB), date: write("{date}")[0].text }));
      const real = String(packed.length);
      return { kind: "archive", files: packed, metadata: { written: damage ? pick(damage, wrongFileCounts) : real, real } };
    }
    case "EXE": {
      // Le programme se lit octet par octet : un en-tête, puis ses phrases, séparées par du code illisible.
      const phrases = modelOf(files.EXE, subject).map((phrase) => write(phrase).map((piece) => piece.text).join(""));
      const bytes = withCode(random, [extension, ...phrases]);
      const years = problem === "expired" ? EXPIRED_YEARS : VALID_YEARS;
      return {
        kind: "program",
        rows: byteRows(bytes),
        signer: problem === "untrusted" ? { text: pick(random, unknownSigners), bad: true } : { text: text.messages.company, bad: false },
        until: { text: dateIn(random, years), bad: problem === "expired" },
      };
    }
    case "DLL": {
      const names = shuffle(random, modelOf(files.DLL, subject)).slice(0, intBetween(random, PACKED_FILES));
      const missing = damage ? shuffle(damage, names).slice(0, intBetween(damage, MISSING_FILES)) : [];
      const needed = names.map((name) => ({ name, version: write("{1-9}.{10-99}").map((piece) => piece.text).join(""), found: !missing.includes(name) }));
      return { kind: "library", files: needed, missing: missing.length };
    }
    case "DAT": {
      const { realType = null } = file;
      const wrong = problem === "misnamed";
      if (problem === "empty") return { kind: "data", rows: [], realType, wrong };
      const phrases = modelOf(files.DAT, subject).map((phrase) => write(phrase).map((piece) => piece.text).join(""));
      // Les premiers octets donnent le vrai type. Un inconnu commence par du code, que rien n'explique.
      const bytes = realType ? withCode(random, [realType, firstLines[realType], ...phrases]) : [...machineCode(random), ...machineCode(random), ...withCode(random, phrases)];
      return { kind: "data", rows: byteRows(bytes), realType, wrong };
    }
  }
}

/** Nom de la colonne de dates d'une feuille, pour l'analyse. */
export function dateColumn(subject: string): string {
  return modelOf<SheetModel>(files.XLS, subject).columns.find(([, cell]) => cell === "{date}")![0];
}

interface SheetModel {
  sheet: string;
  items?: string[];
  columns: string[][];
}

const modelOf = <T>(models: Record<string, T>, subject: string): T => models[subject];

/** Remplit les trous : {date}, {risk} (une date de 2000), {person}, {department}, {10-99}, ou une valeur donnée. */
function writer(random: Random, twoDigitYears: boolean, lastDay: number | null, archived: number | null) {
  const date = (years: [number, number]) => dateIn(random, years, twoDigitYears, lastDay);
  return (model: string, values: Record<string, string> = {}): Line =>
    model.split(/(\{[\w-]+\})/).filter(Boolean).map((part) => {
      const hole = /^\{([\w-]+)\}$/.exec(part)?.[1];
      if (hole === undefined) return { text: part, bad: false };
      if (hole === "risk") return { text: date([2000, 2000]), bad: twoDigitYears };
      return { text: values[hole] ?? fillHole(hole), bad: false };
    });

  function fillHole(hole: string): string {
    if (hole === "date") return date(archived ? [archived, archived] : [1997, 1999]);
    // « Clark, Linda » dans une feuille, « Linda Clark » dans une phrase.
    if (hole === "person") return pick(random, people).split(", ").reverse().join(" ");
    if (hole === "department") return pick(random, departments);
    const [min, max] = hole.split("-").map(Number);
    return String(intBetween(random, [min, max]));
  }
}

/** Le jour de décembre 1999 où arrive un disque. */
const dayOf = (disk: number): number => Number(/(\d+), 1999$/.exec(text.desktop.dates[disk])![1]);

/** `lastDay` : une date d'après ce jour de décembre 1999 recule d'un an. */
function dateIn(random: Random, years: [number, number], twoDigitYears = false, lastDay: number | null = null): string {
  const twoDigits = (value: number) => String(value).padStart(2, "0");
  const day = intBetween(random, [1, 28]);
  const month = intBetween(random, [1, 12]);
  const drawn = intBetween(random, years);
  const late = lastDay !== null && drawn === 1999 && month === 12 && day > lastDay;
  const year = String(late ? drawn - 1 : drawn);
  return `${twoDigits(day)}/${twoDigits(month)}/${twoDigitYears ? year.slice(2) : year}`;
}

const codesOf = (phrase: string): number[] => [...phrase].map((char) => char.charCodeAt(0));
/** Quelques octets qui ne sont jamais des lettres. */
const machineCode = (random: Random): number[] =>
  Array.from({ length: intBetween(random, CODE_BYTES) }, () => intBetween(random, random() < 0.5 ? [0, 31] : [128, 255]));

/** Des phrases séparées par du code. */
const withCode = (random: Random, phrases: string[]): number[] =>
  phrases.flatMap((phrase) => [...codesOf(phrase), ...machineCode(random)]);

const byteRows = (bytes: number[]): ByteRow[] =>
  Array.from({ length: Math.ceil(bytes.length / ROW_BYTES) }, (_, row) => {
    const line = bytes.slice(row * ROW_BYTES, (row + 1) * ROW_BYTES);
    return {
      bytes: line.map((byte) => byte.toString(16).toUpperCase().padStart(2, "0")).join(" "),
      letters: line.map((byte) => (byte >= 32 && byte < 127 ? String.fromCharCode(byte) : ".")).join(""),
    };
  });

/** Met un des premiers paragraphes dans plusieurs polices à la fois. */
function mixFonts(random: Random, lines: Line[]): Line[] {
  const chosen = intBetween(random, [0, 1]);
  return lines.map((line, index) =>
    index === chosen ? [{ text: line.map((piece) => piece.text).join(""), bad: true, fonts: true }] : line,
  );
}

/** Rend illisibles quelques lignes, choisies entre `from` et `to` parmi celles qui ont du texte. */
function garbleSome(random: Random, lines: Line[], from: number, to: number, count: number): Line[] {
  const candidates = lines.flatMap((line, index) => (index >= from && index < to && line.length > 0 ? [index] : []));
  const chosen = shuffle(random, candidates).slice(0, count);
  return lines.map((line, index) => (chosen.includes(index) ? [{ text: garble(random, line), bad: true }] : line));
}

const garble = (random: Random, line: Line): string =>
  line
    .map((piece) => piece.text)
    .join("")
    .replace(/\S/g, (char) => (random() < UNREADABLE_SHARE ? pick(random, [...unreadable]) : char));
