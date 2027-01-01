import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { advance, decide, newGame, openFile, saveGame, skipGuide, type GameState } from "../src/game";

// La partie vue d'un onglet, sans navigateur : son stockage, son horloge et ses évènements sont simulés.
const stored = new Map<string, string>();
let now = 0;
const page = { hidden: false, addEventListener: () => {} };

beforeEach(() => {
  stored.clear();
  now = 0;
  page.hidden = false;
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  });
  vi.stubGlobal("document", page);
  vi.stubGlobal("addEventListener", () => {});
  vi.spyOn(performance, "now").mockImplementation(() => now);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const started = decide(advance(openFile(skipGuide(newGame(1999)), 1), 2400), "validate");

/** Ouvre le jeu dans un nouvel onglet. */
async function openTab() {
  vi.resetModules();
  const session = await import("../src/apps/session");
  const game = (): GameState => {
    let current!: GameState;
    session.act((state) => (current = state));
    return current;
  };
  return { ...session, game };
}

test("après une mise en veille, la pause ne compte pas comme du temps joué, onglet visible ou caché", async () => {
  saveGame(started);
  const tab = await openTab();
  const played = () => tab.game().playedMs - started.playedMs;
  now += 100;
  tab.tick();
  expect(played()).toBe(100);
  now += 3 * 3600 * 1000;
  tab.tick();
  expect(played()).toBe(100 + 90_000);
  page.hidden = true;
  now += 3 * 3600 * 1000;
  tab.tick();
  expect(played()).toBe(100 + 90_000);
});
