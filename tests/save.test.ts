import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { advance, balance, decide, loadGame, newGame, openFile, readMail, resetGame, saveGame } from "../src/game";
import { SAVE_KEY } from "../src/game/save";

const stored = new Map<string, string>();

beforeEach(() => {
  stored.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  });
});
afterEach(() => vi.unstubAllGlobals());

const fresh = { phase: "waiting", processed: 0, money: 0 };
const decided = decide(advance(openFile(newGame(1999)), balance.analysisMs), "validate");

test("la partie reprend exactement où elle était", () => {
  for (const state of [newGame(1999), advance(openFile(decided), 500), decided, readMail(decided)]) {
    expect(saveGame(state)).toBe(true);
    expect(loadGame()).toEqual(state);
  }
});

test("une sauvegarde absente ou invalide donne une nouvelle partie", () => {
  expect(loadGame()).toMatchObject(fresh);
  const good = { version: 1, state: decided };
  const broken: unknown[] = [
    null, 12, [], {}, { ...good, version: 99 }, { version: 1 },
    ...[
      { seed: -1 }, { phase: "lunch" }, { phase: "finished" }, { processed: 51 }, { processed: 1.5 }, { right: 2 },
      { money: -5 }, { money: "12" }, { upgrades: ["laser"] }, { upgrades: ["ram", "ram"] }, { upgrades: null },
      { playedMs: null }, { phase: "analyzing" }, { analysisLeftMs: 99999, phase: "analyzing" }, { lastDecision: null }, { readMail: "spam" },
      { lastDecision: { fileId: 1, action: "explode", right: true, reward: 1 } },
    ].map((change) => ({ ...good, state: { ...decided, ...change } })),
  ];
  for (const value of ["", "{oops", ...broken.map((item) => JSON.stringify(item))]) {
    stored.set(SAVE_KEY, value);
    expect(loadGame(), value).toMatchObject(fresh);
  }
});

test("une partie de la 0.2.0, sans messages, reprend où elle était", () => {
  const { readMail: _, ...old } = decided;
  stored.set(SAVE_KEY, JSON.stringify({ version: 1, state: old }));
  expect(loadGame()).toEqual(decided);
});

test("un navigateur qui refuse le stockage ne bloque pas la partie", () => {
  const refuse = () => {
    throw new Error("refusé");
  };
  vi.stubGlobal("localStorage", { getItem: refuse, setItem: refuse, removeItem: refuse });
  expect(saveGame(decided)).toBe(false);
  expect(loadGame()).toMatchObject(fresh);
  expect(resetGame()).toMatchObject(fresh);
});

test("la remise à zéro ne touche pas aux autres jeux", () => {
  stored.set("autre-jeu", "précieux");
  saveGame(decided);
  expect(resetGame()).toMatchObject(fresh);
  expect([...stored]).toEqual([["autre-jeu", "précieux"]]);
});
