import { expect, test } from "vitest";
import { balance } from "../src/game/balance";
import { fileAt, type GameFile } from "../src/game/files";
import { analysisMessage } from "../src/game/messages";
import { filePreview } from "../src/game/preview";
import text from "../data/text.json";

const run = (seed: number): GameFile[] =>
  Array.from({ length: balance.demoFiles }, (_, index) => fileAt(seed, index + 1));
const runs = Array.from({ length: 500 }, (_, seed) => run(seed * 7919));

test("la même graine donne les mêmes fichiers, une autre en donne d'autres", () => {
  expect(run(1999)).toEqual(run(1999));
  expect(run(1999)).not.toEqual(run(2000));
});

test("les trois premiers fichiers sont des TXT, un par action", () => {
  for (const files of runs) {
    const opening = files.slice(0, 3);
    expect(opening.map((file) => file.extension)).toEqual(["TXT", "TXT", "TXT"]);
    expect(new Set(opening.map((file) => file.correctAction)).size).toBe(3);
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
      expect(source!.problem).not.toBe("duplicate");
      expect(copied.has(source!.name)).toBe(false);
      copied.add(source!.name);
    });
  }
});

test("problème, action, prix, nom et message vont ensemble", () => {
  const actionFor = { none: "validate", twoDigitYear: "correct", damaged: "correct", duplicate: "delete" };
  for (const files of runs) {
    expect(new Set(files.map((file) => file.name)).size).toBe(files.length);
    for (const file of files) {
      const family = balance.families[file.extension];
      expect(file.correctAction).toBe(actionFor[file.problem]);
      if (file.correctAction === "correct") expect(family.problems).toContain(file.problem);
      expect(file.reward).toBeGreaterThanOrEqual(family.reward[0]);
      expect(file.reward).toBeLessThanOrEqual(family.reward[1]);
      expect(file.name.endsWith(`.${file.extension.toLowerCase()}`)).toBe(true);
      expect(analysisMessage(file)).toMatch(/^[^{}]+\.$/);
    }
  }
});

test("les extensions suivent les proportions de l'équilibrage", () => {
  const files = runs.flatMap((all) => all.slice(3));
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
    const seed = index * 7919;
    for (const file of files) {
      const preview = filePreview(seed, file);
      const shown = JSON.stringify(preview);
      expect(filePreview(seed, file)).toEqual(preview);
      expect(shown).not.toMatch(/undefined|[{]\w+[}]/);
      if (file.extension === "DOC" || file.extension === "XLS") {
        expect(/\b(19|20)\d\d\b/.test(shown), shown).toBe(file.problem !== "twoDigitYear");
      }
      const garbled = [...text.game.unreadable].some((char) => shown.includes(char));
      const broken = garbled || (preview.kind === "picture" && preview.damaged);
      expect(broken, shown).toBe(file.problem === "damaged");
    }
  });
});

test("une copie a le contenu de son original, deux originaux jamais le même", () => {
  runs.slice(0, 100).forEach((files, index) => {
    const seed = index * 7919;
    // Sans leur problème, pour comparer seulement les contenus.
    const content = (file: GameFile) => JSON.stringify(filePreview(seed, { ...file, problem: "none" }));
    const originals = files.filter((file) => !file.copyOf);
    expect(new Set(originals.map(content)).size).toBe(originals.length);
    for (const copy of files.filter((file) => file.copyOf)) {
      expect(content(copy)).toBe(content(originals.find((file) => file.name === copy.copyOf)!));
    }
  });
});
