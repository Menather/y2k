import { expect, test } from "vitest";
import { balance } from "../src/game/balance";
import { fileAt, kindAt, type GameFile } from "../src/game/files";
import { analysisMessage } from "../src/game/messages";
import { filePreview } from "../src/game/preview";
import { diskOf, doneOf, filesIn, filesLeft, firstFileOf, folderOf, foldersOf, nothingDoneOn } from "../src/game/folders";
import { PICTURES } from "../src/apps/inspector/Picture";
import text from "../data/text.json";

const folders = foldersOf(0);
const none = nothingDoneOn(0);
const run = (seed: number): GameFile[] =>
  Array.from({ length: balance.demoFiles }, (_, index) => fileAt(seed, index + 1));
const runs = Array.from({ length: 500 }, (_, seed) => run(seed * 7919));

test("la même graine donne les mêmes fichiers, une autre en donne d'autres", () => {
  expect(run(1999)).toEqual(run(1999));
  expect(run(1999)).not.toEqual(run(2000));
});

test("le premier dossier montre une fois chaque réponse de l'analyse", () => {
  for (const files of runs) {
    const opening = files.slice(0, 4);
    expect(opening.map((file) => file.extension)).toEqual(["TXT", "TXT", "TXT", "XLS"]);
    expect(opening.map((file) => file.problem)).toEqual(["none", "damaged", "duplicate", "twoDigitYear"]);
    expect(folders.find(({ path }) => path === opening[0].path)!.files).toEqual([1, 2, 3, 4]);
  }
});

test("environ un tiers de chaque action, jamais plus de trois fois la même de suite", () => {
  for (const files of runs) {
    const actions = files.map((file) => file.correctAction);
    for (const action of ["validate", "correct", "delete"]) {
      const count = actions.filter((candidate) => candidate === action).length;
      expect(count).toBeGreaterThanOrEqual(15);
      expect(count).toBeLessThanOrEqual(18);
    }
    for (let i = 3; i < actions.length; i++) {
      expect(new Set(actions.slice(i - 3, i + 1)).size).toBeGreaterThan(1);
    }
  }
});

test("chaque copie reprend un fichier déjà traité, et un seul", () => {
  for (const files of runs) {
    const copied = new Set<string>();
    files.forEach((file, index) => {
      if (file.problem !== "duplicate") return expect(file.copyOf).toBeNull();
      const source = files.slice(0, index).find((earlier) => earlier.name === file.copyOf);
      expect(source).toMatchObject({ extension: file.extension, sizeKb: file.sizeKb, path: file.path });
      // Un original sain : supprimer la copie d'abord ne fait perdre aucune bonne version.
      expect(source!.problem).toBe("none");
      expect(copied.has(source!.name)).toBe(false);
      copied.add(source!.name);
    });
  }
});

test("problème, action, prix, nom et message vont ensemble", () => {
  const actionFor = { none: "validate", twoDigitYear: "correct", damaged: "correct", duplicate: "delete", formatting: "correct", metadata: "correct", header: "correct", expired: "correct", untrusted: "delete", dependency: "correct", misnamed: "correct", empty: "delete", unknown: "validate" };
  for (const files of runs) {
    expect(new Set(files.map((file) => file.name)).size).toBe(files.length);
    for (const file of files) {
      const family = balance.families[file.extension];
      expect(file.correctAction).toBe(actionFor[file.problem]);
      if (file.correctAction === "correct") expect(family.problems).toContain(file.problem);
      expect(file.reward).toBeGreaterThanOrEqual(family.reward[0]);
      expect(file.reward).toBeLessThanOrEqual(family.reward[1]);
      expect(file.name.endsWith(`.${file.extension.toLowerCase()}`)).toBe(true);
      for (const done of [none, doneOf(diskOf(file.sourceId), [file.sourceId])]) {
        const { result, detail } = analysisMessage(file, done);
        for (const shown of [result, detail]) expect(shown).toMatch(/^[^{}]+\.$/);
      }
    }
  }
});

test("les extensions suivent les proportions de l'équilibrage", () => {
  const files = runs.flatMap((all) => all.slice(4));
  for (const [extension, family] of Object.entries(balance.families)) {
    const share = files.filter((file) => file.extension === extension).length / files.length;
    expect(Math.abs(share * 100 - family.weight)).toBeLessThan(2);
  }
});

test("un fichier lointain se calcule sans produire les précédents", () => {
  expect(fileAt(1999, balance.campaignFiles).id).toBe(balance.campaignFiles);
});

test("l'aperçu montre le problème annoncé, et aucun autre", () => {
  runs.slice(0, 100).forEach((files, index) => {
    for (const file of files) {
      const preview = filePreview(index * 7919, file);
      const shown = JSON.stringify(preview);
      expect(filePreview(index * 7919, file)).toEqual(preview);
      expect(shown).not.toMatch(/undefined|NaN|\{[\w-]+\}/);
      const garbled = [...text.game.unreadable].some((char) => shown.includes(char));
      expect(garbled || (preview.kind === "picture" && preview.damaged), shown).toBe(file.problem === "damaged");
      // Un texte abîmé peut couper une année par hasard : il ne compte pas.
      if (!garbled) expect(/\d\d\/\d\d\/\d\d(?!\d)/.test(shown), shown).toBe(file.problem === "twoDigitYear");
      if (preview.kind !== "picture") {
        const hasProblem = file.problem === "damaged" || file.problem === "twoDigitYear";
        expect(shown.includes('"bad":true'), shown).toBe(hasProblem);
      }
      if (file.problem === "twoDigitYear") expect(shown).toMatch(/\d\d\/00","bad":true/);
    }
  });
});

test("une copie a le contenu de son original, deux originaux jamais le même texte", () => {
  runs.slice(0, 100).forEach((files, index) => {
    // Sans leur problème, pour comparer seulement les contenus.
    const content = (file: GameFile) => JSON.stringify(filePreview(index * 7919, { ...file, problem: "none" }));
    const originals = files.filter((file) => !file.copyOf);
    const texts = originals.filter((file) => file.extension !== "JPG");
    expect(new Set(texts.map(content)).size).toBe(texts.length);
    for (const copy of files.filter((file) => file.copyOf)) {
      expect(content(copy)).toBe(content(originals.find((file) => file.name === copy.copyOf)!));
    }
  });
});

/** Les dates d'un aperçu, en [année, mois, jour], années sur deux chiffres comprises. L'an 2000 est le sujet du jeu : il ne compte pas. */
const datesIn = (seed: number, file: GameFile): number[][] =>
  [...JSON.stringify(filePreview(seed, file)).matchAll(/(\d\d)\/(\d\d)\/(\d{4}|\d\d(?!\d))/g)]
    .map(([, day, month, year]) => [year.length === 2 ? Number(year) + (year === "00" ? 2000 : 1900) : Number(year), Number(month), Number(day)])
    .filter(([year]) => year < 2000);

test("aucun document n'est daté d'après le jour de son disque", () => {
  const check = (seed: number, file: GameFile, lastDay: number) => {
    if (!["TXT", "DOC", "ZIP"].includes(file.extension)) return;
    for (const [year, month, day] of datesIn(seed, file)) expect(year < 1999 || month < 12 || day <= lastDay, file.name).toBe(true);
  };
  runs.slice(0, 200).forEach((files, index) => files.forEach((file) => check(index * 7919, file, 1)));
  for (const file of second(1999)) check(1999, file, 6);
  for (const file of filesOn(1999, 2)) check(1999, file, 9);
});

test("dans un dossier d'archives, toutes les dates sont de son année", () => {
  const seen = new Set<string>();
  const check = (seed: number, file: GameFile) => {
    const year = /\\(19\d\d)$/.exec(file.path)?.[1];
    if (!year || file.extension === "EXE") return;
    for (const date of datesIn(seed, file)) {
      expect(date[0], file.name).toBe(Number(year));
      seen.add(file.path);
    }
  };
  runs.slice(0, 200).forEach((files, index) => files.forEach((file) => check(index * 7919, file)));
  for (const file of filesOn(1999, 2)) check(1999, file);
  expect([...seen].sort()).toEqual(["C:\\ARCHIVE\\1997", "C:\\ARCHIVE\\1998", "E:\\ARCHIVES\\1994", "E:\\ARCHIVES\\1995", "E:\\ARCHIVES\\1996", "E:\\ARCHIVES\\1997"]);
});

test("chaque photo de data/text.json a son dessin", () => {
  // Sans lui, ouvrir la photo viderait l'écran : le dessin s'ajoute dans src/apps/inspector/Picture.tsx.
  const names = Object.keys({ ...text.game.files.JPG, ...text.game.extraPictures });
  expect(names.filter((name) => !PICTURES[name]?.length)).toEqual([]);
});

test("l'arborescence range chaque fichier dans un seul dossier, la copie à côté de son original", () => {
  expect(balance.folderFiles.length).toBe(text.game.folders.length);
  const ids = folders.flatMap((folder) => folder.files);
  expect([...ids].sort((a, b) => a - b)).toEqual(Array.from({ length: balance.demoFiles }, (_, index) => index + 1));
  expect(filesLeft(none, folders[0].path)).toBe(balance.demoFiles);
  for (const folder of folders.slice(1)) expect(folders.some(({ path }) => path === folder.parent)).toBe(true);
  for (const file of runs.flat()) expect(folderOf(file.sourceId)).toBe(file.path);
});

test("une copie ouverte avant son original ne le dit pas déjà traité", () => {
  const copy = runs[0].find((file) => file.copyOf)!;
  expect(analysisMessage(copy, none).detail).not.toBe(analysisMessage(copy, doneOf(0, [copy.sourceId])).detail);
});

const filesOn = (seed: number, disk: number): GameFile[] =>
  Array.from({ length: filesIn(disk) }, (_, index) => fileAt(seed, firstFileOf(disk) + index));
const second = (seed: number): GameFile[] => filesOn(seed, 1);

test("le premier disque a 1 000 fichiers dans 20 dossiers, chaque copie à côté de son original sain", () => {
  expect(balance.disks[0].folders.length).toBe(text.game.disks[0].length);
  expect(foldersOf(1).filter((folder) => folder.files.length > 0)).toHaveLength(20);
  expect(filesLeft(none, "D:")).toBe(1000);
  for (const seed of [1, 1999, 424242]) {
    const files = second(seed);
    expect(new Set([...run(seed), ...files].map((file) => file.name)).size).toBe(1050);
    const copied = new Set<number>();
    for (const file of files) {
      expect(file.path).toBe(folderOf(file.id));
      if (!file.copyOf) continue;
      const source = files.find(({ id }) => id === file.sourceId)!;
      expect(source).toMatchObject({ name: file.copyOf, problem: "none", path: file.path });
      expect(copied.has(source.id)).toBe(false);
      copied.add(source.id);
    }
  }
});

test("sur le premier disque, l'aperçu montre le problème annoncé, et aucun autre", () => {
  for (const file of second(1999)) {
    const preview = filePreview(1999, file);
    const shown = JSON.stringify(preview);
    expect(shown).not.toMatch(/undefined|NaN|\{[\w-]+\}/);
    expect(shown.includes('"fonts":true')).toBe(file.problem === "formatting");
    if (preview.kind === "picture") expect(preview.metadata!.written !== preview.metadata!.real).toBe(file.problem === "metadata");
    const { result, detail } = analysisMessage(file, none);
    for (const line of [result, detail]) expect(line).toMatch(/^[^{}]+\.$/);
  }
});

test("les ZIP arrivent avec le disque E:, 2 500 fichiers dans 30 dossiers, chaque copie à côté de son original sain", () => {
  expect(balance.disks[1].folders.length).toBe(text.game.disks[1].length);
  expect(foldersOf(2).filter((folder) => folder.files.length > 0)).toHaveLength(30);
  expect(filesLeft(none, "E:")).toBe(2500);
  for (const seed of [1, 1999]) {
    const before = [...run(seed), ...second(seed)];
    expect(before.some(({ extension }) => extension === "ZIP")).toBe(false);
    const files = filesOn(seed, 2);
    expect(new Set([...before, ...files].map(({ name }) => name)).size).toBe(3550);
    const byId = new Map(files.map((file) => [file.id, file]));
    const copied = new Set<number>();
    for (const file of files) {
      expect(file.path).toBe(folderOf(file.id));
      if (!file.copyOf) continue;
      expect(byId.get(file.sourceId)).toMatchObject({ name: file.copyOf, problem: "none", path: file.path });
      expect(copied.has(file.sourceId)).toBe(false);
      copied.add(file.sourceId);
    }
    const share = files.filter(({ extension }) => extension === "ZIP").length / files.length;
    expect(share).toBeGreaterThan(0.25);
    expect(share).toBeLessThan(0.4);
  }
});

test("l'aperçu d'un ZIP compte ses fichiers, et l'en-tête ne se trompe que si l'analyse l'annonce", () => {
  const zips = filesOn(1999, 2).filter(({ extension }) => extension === "ZIP");
  expect(new Set(zips.map(({ problem }) => problem))).toEqual(new Set(["none", "header", "duplicate"]));
  for (const file of zips) {
    const preview = filePreview(1999, file);
    if (preview.kind !== "archive") throw new Error(preview.kind);
    const { files, metadata } = preview;
    expect(metadata.real).toBe(String(files.length));
    expect(new Set(files.map(({ name }) => name)).size).toBe(files.length);
    expect(metadata.written !== metadata.real).toBe(file.problem === "header");
    const { result, detail } = analysisMessage(file, none);
    for (const line of [result, detail]) expect(line).toMatch(/^[^{}]+\.$/);
  }
});

test("les EXE arrivent avec le disque F:, 5 000 fichiers dans 40 dossiers, chaque copie à côté de son original sain", () => {
  expect(balance.disks[2].folders.length).toBe(text.game.disks[2].length);
  expect(foldersOf(3).filter((folder) => folder.files.length > 0)).toHaveLength(40);
  expect(filesLeft(none, "F:")).toBe(5000);
  for (const seed of [1, 1999]) {
    const before = [...run(seed), ...second(seed), ...filesOn(seed, 2)];
    expect(before.some(({ extension }) => extension === "EXE")).toBe(false);
    const files = filesOn(seed, 3);
    expect(new Set([...before, ...files].map(({ name }) => name)).size).toBe(8550);
    const byId = new Map(files.map((file) => [file.id, file]));
    const copied = new Set<number>();
    for (const file of files) {
      expect(file.path).toBe(folderOf(file.id));
      if (!file.copyOf) continue;
      expect(byId.get(file.sourceId)).toMatchObject({ name: file.copyOf, problem: "none", path: file.path });
      expect(copied.has(file.sourceId)).toBe(false);
      copied.add(file.sourceId);
    }
    const share = files.filter(({ extension }) => extension === "EXE").length / files.length;
    expect(share).toBeGreaterThan(0.25);
    expect(share).toBeLessThan(0.45);
  }
});

test("l'aperçu d'un EXE montre qui l'a signé et jusqu'à quand, avec le seul problème annoncé", () => {
  const programs = filesOn(1999, 3).filter(({ extension }) => extension === "EXE");
  const actionFor: Record<string, string> = { none: "validate", expired: "correct", untrusted: "delete", duplicate: "delete" };
  expect(new Set(programs.map(({ problem }) => problem))).toEqual(new Set(Object.keys(actionFor)));
  for (const file of programs) {
    expect(file.correctAction).toBe(actionFor[file.problem]);
    const preview = filePreview(1999, file);
    if (preview.kind !== "program") throw new Error(preview.kind);
    const { rows, signer, until } = preview;
    expect(signer.bad).toBe(file.problem === "untrusted");
    expect(signer.text === "Worldwide Company").toBe(!signer.bad);
    expect(until.bad).toBe(file.problem === "expired");
    expect(Number(until.text.slice(-4)) < 1999).toBe(until.bad);
    expect(rows.map(({ letters }) => letters).join("")).not.toMatch(/undefined|NaN|[{}]/);
    for (const { bytes, letters } of rows) expect(bytes.split(" ")).toHaveLength(letters.length);
    const { result, detail } = analysisMessage(file, none);
    for (const line of [result, detail]) expect(line).toMatch(/^[^{}]+\.$/);
  }
});

test("les DLL arrivent avec le disque G:, 10 000 fichiers dans 50 dossiers, chaque copie à côté de son original sain", () => {
  expect(balance.disks[3].folders.length).toBe(text.game.disks[3].length);
  expect(foldersOf(4).filter((folder) => folder.files.length > 0)).toHaveLength(50);
  expect(filesLeft(none, "G:")).toBe(10_000);
  const before = [...run(1999), ...second(1999), ...filesOn(1999, 2), ...filesOn(1999, 3)];
  expect(before.some(({ extension }) => extension === "DLL")).toBe(false);
  const files = filesOn(1999, 4);
  expect(new Set([...before, ...files].map(({ name }) => name)).size).toBe(18_550);
  const byId = new Map(files.map((file) => [file.id, file]));
  const copied = new Set<number>();
  for (const file of files) {
    expect(file.path).toBe(folderOf(file.id));
    if (!file.copyOf) continue;
    expect(byId.get(file.sourceId)).toMatchObject({ name: file.copyOf, problem: "none", path: file.path });
    expect(copied.has(file.sourceId)).toBe(false);
    copied.add(file.sourceId);
  }
  const share = files.filter(({ extension }) => extension === "DLL").length / files.length;
  expect(share).toBeGreaterThan(0.4);
  expect(share).toBeLessThan(0.5);
});

test("l'aperçu d'une DLL montre les fichiers dont elle a besoin, et il n'en manque que si l'analyse le dit", () => {
  const libraries = filesOn(1999, 4).filter(({ extension }) => extension === "DLL");
  expect(new Set(libraries.map(({ problem }) => problem))).toEqual(new Set(["none", "dependency", "duplicate"]));
  for (const file of libraries) {
    const preview = filePreview(1999, file);
    if (preview.kind !== "library") throw new Error(preview.kind);
    const { files, missing } = preview;
    expect(files.length).toBeGreaterThanOrEqual(4);
    expect(new Set(files.map(({ name }) => name)).size).toBe(files.length);
    expect(files.filter(({ found }) => !found)).toHaveLength(missing);
    expect(missing > 0).toBe(file.problem === "dependency");
    for (const { version } of files) expect(version).toMatch(/^\d\.\d\d$/);
    const { result, detail } = analysisMessage(file, none);
    for (const line of [result, detail]) expect(line).toMatch(/^[^{}]+\.$/);
  }
});

test("les DAT arrivent avec le disque H:, 20 000 fichiers dans 60 dossiers, chaque copie à côté de son original", () => {
  expect(balance.disks[4].folders.length).toBe(text.game.disks[4].length);
  expect(foldersOf(5).filter((folder) => folder.files.length > 0)).toHaveLength(60);
  expect(filesLeft(none, "H:")).toBe(20_000);
  const before = [0, 1, 2, 3, 4].flatMap((disk) => filesOn(1999, disk));
  expect(before.some(({ extension }) => extension === "DAT")).toBe(false);
  const files = filesOn(1999, 5);
  expect(new Set([...before, ...files].map(({ name }) => name)).size).toBe(38_550);
  const byId = new Map(files.map((file) => [file.id, file]));
  const copied = new Set<number>();
  for (const file of files) {
    expect(file.path).toBe(folderOf(file.id));
    expect(file.realType !== undefined).toBe(file.extension === "DAT");
    if (!file.copyOf) continue;
    expect(byId.get(file.sourceId)).toMatchObject({ name: file.copyOf, correctAction: "validate", path: file.path });
    expect(copied.has(file.sourceId)).toBe(false);
    copied.add(file.sourceId);
  }
  const share = files.filter(({ extension }) => extension === "DAT").length / files.length;
  expect(share).toBeGreaterThan(0.4);
  expect(share).toBeLessThan(0.55);
});

test("le disque I: a 40 000 fichiers de tous les types dans 80 dossiers, chaque copie à côté de son original", () => {
  expect(balance.disks[5].folders.length).toBe(text.game.disks[5].length);
  expect(foldersOf(6).filter((folder) => folder.files.length > 0)).toHaveLength(80);
  expect(filesLeft(none, "I:")).toBe(40_000);
  const files = filesOn(1999, 6);
  expect(new Set([0, 1, 2, 3, 4, 5].flatMap((disk) => filesOn(1999, disk)).concat(files).map(({ name }) => name)).size).toBe(78_550);
  const byId = new Map(files.map((file) => [file.id, file]));
  for (const file of files) {
    expect(file.path).toBe(folderOf(file.id));
    if (file.copyOf) expect(byId.get(file.sourceId)).toMatchObject({ name: file.copyOf, correctAction: "validate", path: file.path });
  }
  for (const type of Object.keys(balance.families)) {
    const share = files.filter(({ extension }) => extension === type).length / files.length;
    expect(share, type).toBeGreaterThan(0.08);
    expect(share, type).toBeLessThan(0.18);
  }
  // Ce que le joueur seul sait faire : rare, et de deux sortes.
  const count = (problem: string, extension: string) => files.filter((file) => file.problem === problem && file.extension === extension).length;
  expect(count("unknown", "DAT")).toBeGreaterThan(20);
  expect(count("twoDigitYear", "DOC")).toBeGreaterThan(30);
});

test("le disque J: a 75 000 fichiers de tous les types dans 100 dossiers, chaque copie à côté de son original", () => {
  expect(balance.disks[6].folders.length).toBe(text.game.disks[6].length);
  expect(foldersOf(7).filter((folder) => folder.files.length > 0)).toHaveLength(100);
  expect(filesLeft(none, "J:")).toBe(75_000);
  const files = filesOn(1999, 7);
  expect(new Set([0, 1, 2, 3, 4, 5, 6].flatMap((disk) => filesOn(1999, disk)).concat(files).map(({ name }) => name)).size).toBe(153_550);
  const byId = new Map(files.map((file) => [file.id, file]));
  for (const file of files) {
    // Sans passer par expect, trop lent pour autant de fichiers.
    const source = file.copyOf ? byId.get(file.sourceId) : undefined;
    const good = file.path === folderOf(file.id) && (!file.copyOf || (source?.name === file.copyOf && source.correctAction === "validate" && source.path === file.path));
    if (!good) throw new Error(`${file.path}\\${file.name}`);
  }
  for (const type of Object.keys(balance.families)) {
    const share = files.filter(({ extension }) => extension === type).length / files.length;
    expect(share, type).toBeGreaterThan(0.05);
    expect(share, type).toBeLessThan(0.35);
  }
  // Ce que le joueur seul sait faire : rare, et de deux sortes.
  const count = (problem: string, extension: string) => files.filter((file) => file.problem === problem && file.extension === extension).length;
  expect(count("unknown", "DAT")).toBeGreaterThan(20);
  expect(count("twoDigitYear", "DOC")).toBeGreaterThan(30);
}, 20_000);

test("le disque K: a 125 000 fichiers de tous les types dans 125 dossiers, chaque copie à côté de son original", () => {
  expect(balance.disks[7].folders.length).toBe(text.game.disks[7].length);
  expect(foldersOf(8).filter((folder) => folder.files.length > 0)).toHaveLength(125);
  expect(filesLeft(none, "K:")).toBe(125_000);
  const files = filesOn(1999, 8);
  expect(new Set([0, 1, 2, 3, 4, 5, 6, 7].flatMap((disk) => filesOn(1999, disk)).concat(files).map(({ name }) => name)).size).toBe(278_550);
  const byId = new Map(files.map((file) => [file.id, file]));
  for (const file of files) {
    // Sans passer par expect, trop lent pour autant de fichiers.
    const source = file.copyOf ? byId.get(file.sourceId) : undefined;
    const good = file.path === folderOf(file.id) && (!file.copyOf || (source?.name === file.copyOf && source.correctAction === "validate" && source.path === file.path));
    if (!good) throw new Error(`${file.path}\\${file.name}`);
  }
  for (const type of Object.keys(balance.families)) {
    const share = files.filter(({ extension }) => extension === type).length / files.length;
    expect(share, type).toBeGreaterThan(0.04);
    expect(share, type).toBeLessThan(0.5);
  }
  // Ce que le joueur seul sait faire : rare, et de deux sortes.
  const count = (problem: string, extension: string) => files.filter((file) => file.problem === problem && file.extension === extension).length;
  expect(count("unknown", "DAT")).toBeGreaterThan(20);
  expect(count("twoDigitYear", "DOC")).toBeGreaterThan(30);
}, 20_000);

test("le disque L: a 225 000 fichiers de tous les types dans 150 dossiers, chaque copie à côté de son original", () => {
  expect(balance.disks[8].folders.length).toBe(text.game.disks[8].length);
  expect(foldersOf(9).filter((folder) => folder.files.length > 0)).toHaveLength(150);
  expect(filesLeft(none, "L:")).toBe(225_000);
  const files = filesOn(1999, 9);
  expect(new Set([0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((disk) => filesOn(1999, disk)).concat(files).map(({ name }) => name)).size).toBe(503_550);
  const byId = new Map(files.map((file) => [file.id, file]));
  for (const file of files) {
    // Sans passer par expect, trop lent pour autant de fichiers.
    const source = file.copyOf ? byId.get(file.sourceId) : undefined;
    const good = file.path === folderOf(file.id) && (!file.copyOf || (source?.name === file.copyOf && source.correctAction === "validate" && source.path === file.path));
    if (!good) throw new Error(`${file.path}\\${file.name}`);
  }
  for (const type of Object.keys(balance.families)) {
    const share = files.filter(({ extension }) => extension === type).length / files.length;
    expect(share, type).toBeGreaterThan(0.04);
    expect(share, type).toBeLessThan(0.5);
  }
  // Ce que le joueur seul sait faire : rare, et de deux sortes.
  const count = (problem: string, extension: string) => files.filter((file) => file.problem === problem && file.extension === extension).length;
  expect(count("unknown", "DAT")).toBeGreaterThan(8);
  expect(count("twoDigitYear", "DOC")).toBeGreaterThan(30);
}, 30_000);

test("le disque M: a 496 400 fichiers de tous les types dans 330 dossiers, chaque copie à côté de son original", () => {
  expect(balance.disks[9].folders.length).toBe(text.game.disks[9].length);
  expect(foldersOf(10).filter((folder) => folder.files.length > 0)).toHaveLength(330);
  // La mosaïque et les stagiaires prennent un service entier : pas plus de 8 000 fichiers environ.
  expect(Math.max(...foldersOf(10).filter(({ depth }) => depth === 1).map(({ path }) => filesLeft(none, path)))).toBeLessThan(8000);
  expect(filesLeft(none, "M:")).toBe(496_400);
  const first = firstFileOf(10);
  expect(first + 496_400 - 1).toBe(balance.campaignFiles - 50);
  const names = new Set<string>();
  const counts = new Map<string, number>();
  // Un par un, sans garder un demi-million de fichiers.
  for (let id = first; id < first + 496_400; id++) {
    const file = fileAt(1999, id);
    names.add(file.name);
    for (const key of [file.extension, `${file.extension} ${file.problem}`]) counts.set(key, (counts.get(key) ?? 0) + 1);
    const source = file.copyOf ? fileAt(1999, file.sourceId) : undefined;
    const good = file.path === folderOf(id) && (!file.copyOf || (source?.name === file.copyOf && source.correctAction === "validate" && source.path === file.path));
    if (!good) throw new Error(`${file.path}\\${file.name}`);
  }
  expect(names.size).toBe(496_400);
  for (const type of Object.keys(balance.families)) {
    expect(counts.get(type)! / 496_400, type).toBeGreaterThan(0.04);
    expect(counts.get(type)! / 496_400, type).toBeLessThan(0.5);
  }
  // Ce que le joueur seul sait faire, en plus des plantages : quelques DAT, et aucun DOC à deux chiffres.
  expect(counts.get("DAT unknown")).toBeGreaterThan(5);
  expect(counts.get("DAT unknown")).toBeLessThan(60);
  expect(counts.has("DOC twoDigitYear")).toBe(false);
}, 60_000);

test("le type et le problème d'un fichier se lisent sans le garder, et disent la même chose que lui", () => {
  for (const seed of [3, 4, 3]) {
    for (const disk of [0, 4, 9]) {
      for (let id = firstFileOf(disk); id < firstFileOf(disk) + Math.min(1000, filesIn(disk)); id++) {
        const { extension, problem } = fileAt(seed, id);
        expect(kindAt(seed, id)).toEqual({ extension, problem });
      }
    }
  }
});

test("l'aperçu d'un DAT montre ses premiers octets, et le vrai type qu'annonce l'analyse", () => {
  const unlabeled = filesOn(1999, 5).filter(({ extension }) => extension === "DAT");
  expect(new Set(unlabeled.map(({ problem }) => problem))).toEqual(new Set(["none", "misnamed", "empty", "unknown", "duplicate"]));
  for (const file of unlabeled) {
    const preview = filePreview(1999, file);
    if (preview.kind !== "data") throw new Error(preview.kind);
    const { rows, realType, wrong } = preview;
    expect(rows.length === 0).toBe(file.problem === "empty");
    expect(file.sizeKb === 0).toBe(file.problem === "empty");
    expect(wrong).toBe(file.problem === "misnamed");
    if (file.problem === "misnamed") expect(realType).not.toBe("DAT");
    if (file.problem === "none") expect(realType).toBe("DAT");
    if (file.problem === "unknown") expect(realType).toBeNull();
    if (realType) expect(rows[0].letters.startsWith(realType)).toBe(true);
    const { result, detail } = analysisMessage(file, none);
    for (const line of [result, detail]) expect(line).toMatch(/^[^{}]+\.$/);
  }
});
