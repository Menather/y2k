import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import pkg from "../package.json";

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("la licence de chaque dépendance publiée accompagne le jeu", () => {
  const published = read("public/THIRD_PARTY_LICENSES.txt");
  // scheduler arrive avec react-dom, et se retrouve aussi dans le jeu.
  for (const name of [...Object.keys(pkg.dependencies), "scheduler"]) {
    expect(published).toContain(name);
    expect(published).toContain(read(`node_modules/${name}/LICENSE`).trim());
  }
  expect(read("ASSET_CREDITS.md")).toContain("THIRD_PARTY_LICENSES.txt");
});
