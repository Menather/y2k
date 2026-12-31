import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { advance, balance, decide, fileAt, loadGame, newGame, openFile, readMail, resetGame, saveGame, skipGuide, type GameState } from "../src/game";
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
// Une partie telle que l'enregistrait la 0.5.0.
const old = ({ done: _, fileId: __, folder: ___, guide: ____, disk: _5, earned: _6, fees: _7, byScripts: _11, crashed: _12, scripts: _8, runs: _9, log: _10, searchLeftMs: _13, ...state }: GameState) => ({ version: 1, state });
const decided = decide(advance(openFile(newGame(1999)), balance.analysisMs), "validate");

test("la partie reprend exactement où elle était", () => {
  for (const state of [newGame(1999), advance(openFile(decided), 500), decided, readMail(decided)]) {
    expect(saveGame(state)).toBe(true);
    expect(loadGame()).toEqual(state);
  }
});

test("une sauvegarde absente ou invalide donne une nouvelle partie", () => {
  expect(loadGame()).toMatchObject(fresh);
  const good = { version: 5, state: decided };
  const broken: unknown[] = [
    null, 12, [], {}, { ...good, version: 99 }, { version: 5 },
    ...[
      { seed: -1 }, { phase: "lunch" }, { phase: "finished" }, { processed: 51 }, { processed: 1.5 }, { right: 2 },
      { money: -5 }, { money: "12" }, { upgrades: ["laser"] }, { upgrades: ["ram", "ram"] }, { upgrades: null },
      { playedMs: null }, { phase: "analyzing" }, { searchLeftMs: 5 }, { searchLeftMs: null }, { analysisLeftMs: 99999, phase: "analyzing" }, { lastDecision: null }, { readMail: "spam" }, { guide: "lunch" },
      { done: [] }, { done: [51] }, { done: ["1"] }, { done: null }, { fileId: 2 }, { fileId: 1, phase: "deciding" }, { phase: "deciding" },
      { folder: "C:\\NOWHERE" }, { folder: null },
      { disk: 9 }, { disk: 1 }, { earned: -1 }, { scripts: null }, { scripts: { txt: {} } }, { runs: [{}] }, { log: [{ kind: "ok" }] },
      { lastDecision: { fileId: 1, action: "explode", right: true, reward: 1 } },
    ].map((change) => ({ ...good, state: { ...decided, ...change } })),
  ];
  for (const value of ["", "{oops", ...broken.map((item) => JSON.stringify(item))]) {
    stored.set(SAVE_KEY, value);
    expect(loadGame(), value).toMatchObject(fresh);
  }
});

test("une partie de la 0.2.0, sans messages, reprend où elle était", () => {
  const { readMail: _, ...state } = old(decided).state;
  stored.set(SAVE_KEY, JSON.stringify({ version: 1, state }));
  expect(loadGame()).toEqual(skipGuide(decided));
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

test("une partie de la 0.5.0 garde sa progression et retrouve son dossier", () => {
  let state = skipGuide(newGame(1999));
  for (let id = 1; id <= balance.demoFiles; id++) {
    const waiting = { ...state, folder: state.phase === "finished" ? "C:" : fileAt(1999, id).path };
    const open = openFile(state, id);
    const deciding = advance(open, balance.analysisMs);
    for (const before of [waiting, open, deciding]) {
      stored.set(SAVE_KEY, JSON.stringify(old(before)));
      const untouched = before.phase === "waiting" && before.processed === 0;
      expect(loadGame()).toEqual(untouched ? { ...before, guide: "welcome" } : before);
    }
    state = decide(deciding, "validate");
  }
  stored.set(SAVE_KEY, JSON.stringify(old(state)));
  expect(loadGame()).toEqual(state);
  for (const processed of [-1, 1.5, 51, 1e9, null]) {
    stored.set(SAVE_KEY, JSON.stringify({ version: 1, state: { ...old(decided).state, processed } }));
    expect(loadGame()).toMatchObject(fresh);
  }
});

test("une partie de la 0.6.0 reprend sans tutoriel, sauf si elle n'était pas commencée", () => {
  const v2 = ({ guide: _, disk: _5, earned: _6, fees: _7, byScripts: _11, crashed: _12, scripts: _8, runs: _9, log: _10, searchLeftMs: _13, ...state }: GameState) => JSON.stringify({ version: 2, state });
  stored.set(SAVE_KEY, v2(decided));
  expect(loadGame()).toEqual(skipGuide(decided));
  stored.set(SAVE_KEY, v2(newGame(1999)));
  expect(loadGame()).toEqual(newGame(1999));
});
