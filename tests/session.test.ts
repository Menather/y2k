import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { advance, currentFile, decide, newGame, openFile, placeBlock, runScript, SAVE_KEY, saveGame, saveScript, skipGuide, startNextDisk, type GameState } from "../src/game";
import { play, PLAYERS } from "./autoplayer";

// La partie vue d'un onglet, sans navigateur : son stockage, son horloge et ses évènements sont simulés.
const stored = new Map<string, string>();
let now = 0;
let arriving: ((event: { key: string }) => void)[] = [];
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
  vi.stubGlobal("addEventListener", (type: string, listener: (event: { key: string }) => void) => type === "storage" && arriving.push(listener));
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
  arriving = [];
  const session = await import("../src/apps/session");
  const game = (): GameState => {
    let current!: GameState;
    session.act((state) => (current = state));
    return current;
  };
  const [hear] = arriving;
  /** Le navigateur prévient les autres onglets un instant après l'écriture, jamais celui qui écrit. */
  return { ...session, game, hear: () => hear({ key: SAVE_KEY }) };
}
const saved = (): GameState => JSON.parse(stored.get(SAVE_KEY)!).state;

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

/** Traite le fichier suivant du dossier, comme le joueur. */
const treatNext = (tab: Awaited<ReturnType<typeof openTab>>) => {
  tab.act((state) => advance(openFile(state), 2400));
  tab.act((state) => decide(state, currentFile(state)!.correctAction));
};

test("deux onglets partagent la partie la plus récente, même quand le navigateur n'a pas encore prévenu", async () => {
  saveGame(started);
  const [a, b] = [await openTab(), await openTab()];
  treatNext(a);
  treatNext(a);
  b.hear();
  expect(b.game()).toEqual(a.game());
  treatNext(b);
  // A n'a pas encore reçu l'évènement : agir suffit à reprendre la partie de B.
  expect(a.game().processed).toBe(4);
  expect(saved().processed).toBe(4);
  // Une action visait un fichier que l'autre onglet a déjà traité : elle ne touche pas le suivant.
  a.act((state) => advance(openFile(state, 5), 2400));
  b.hear();
  b.act((state) => advance(openFile(decide(state, "validate"), 6), 2400));
  a.act((state) => decide(state, "delete"));
  expect(a.game()).toMatchObject({ processed: 5, fileId: 6, phase: "deciding" });
});

test("recommencer ou changer de disque dans un onglet redémarre aussi l'autre", async () => {
  const end = play(1999, PLAYERS[1]).end;
  saveGame(end);
  const [a, b] = [await openTab(), await openTab()];
  a.comeBack();
  b.hear();
  expect(b.game()).toMatchObject({ disk: 1, seed: end.seed });
  b.startOver();
  a.hear();
  expect(a.game()).toEqual(b.game());
  expect(a.game()).toMatchObject({ disk: 0, processed: 0 });
});

test("un script qui tourne dans deux onglets n'avance pas deux fois plus vite", async () => {
  const LOGS = "D:\\IT\\LOGS";
  const monday = skipGuide(startNextDisk(play(1999, PLAYERS[1]).end));
  const running = runScript(saveScript(placeBlock(monday, "txt", 0, 0), "txt"), "txt", LOGS);
  saveGame(running);
  const alone = await openTab();
  const steps = (...tabs: (typeof alone)[]) => {
    for (let step = 0; step < 200; step++) {
      now += 100;
      for (const tab of tabs) {
        const before = stored.get(SAVE_KEY);
        tab.tick();
        if (stored.get(SAVE_KEY) !== before) tabs.forEach((other) => other !== tab && other.hear());
      }
    }
  };
  steps(alone);
  const expected = alone.game().processed;
  expect(expected).toBeGreaterThan(running.processed + 3);
  saveGame(running);
  steps(await openTab(), await openTab());
  expect(Math.abs(saved().processed - expected)).toBeLessThanOrEqual(1);
});
