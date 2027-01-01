import { expect, test } from "vitest";
import { type Area, type DesktopAction, initialState, reduce } from "./windows";

const area = { width: 1280, height: 690 };
// Comme à l'écran, chaque fenêtre se place dès qu'elle est mesurée. Ici, toutes font 300 de haut.
const runIn = (space: Area, ...actions: DesktopAction[]) =>
  actions.reduce((state, action) => {
    const next = reduce(state, action);
    return reduce(next, { type: "place", heights: Object.fromEntries(next.windows.map((w) => [w.id, 300])) });
  }, initialState(space));
const run = (...actions: DesktopAction[]) => runIn(area, ...actions);
const open = (id: string): DesktopAction => ({ type: "open", id, width: 400 });

test("ouvrir deux fois la même application ne crée qu'une fenêtre", () => {
  const state = run(open("a"), open("b"), open("a"));
  expect(state.windows.map((w) => w.id)).toEqual(["a", "b"]);
  expect(state.activeId).toBe("a");
});

test("deux fenêtres ouvertes à la suite ne se recouvrent pas exactement", () => {
  const [a, b] = run(open("a"), open("b")).windows;
  expect([a!.x, a!.y]).not.toEqual([b!.x, b!.y]);
});

test("fermer ou réduire donne la main à la fenêtre visible du dessus", () => {
  expect(run(open("a"), open("b"), open("c"), { type: "close", id: "c" }).activeId).toBe("b");
  const state = run(open("a"), open("b"), { type: "minimize", id: "a" }, { type: "minimize", id: "b" });
  expect(state.activeId).toBeNull();
  expect(state.left).toEqual({ id: "b", how: "minimized" });
});

test("une fenêtre réduite revient agrandie si elle l'était", () => {
  const state = run(open("a"), { type: "toggleMaximize", id: "a" }, { type: "minimize", id: "a" }, { type: "focus", id: "a" });
  expect(state.windows[0]).toMatchObject({ minimized: false, maximized: true });
});

test("la barre de titre reste toujours à portée", () => {
  for (const [x, y] of [[-9999, -9999], [9999, 9999]] as const) {
    const w = run(open("a"), { type: "move", id: "a", x, y }).windows[0]!;
    expect(w.x + w.width).toBeGreaterThanOrEqual(96);
    expect(w.x).toBeLessThanOrEqual(area.width - 96);
    expect(w.y).toBeGreaterThanOrEqual(0);
    expect(w.y).toBeLessThan(area.height);
  }
  const small = run(open("a"), { type: "move", id: "a", x: 1100, y: 650 }, { type: "resize", area: { width: 800, height: 500 } });
  expect(small.windows[0]!.x).toBeLessThanOrEqual(704);
  expect(small.windows[0]!.y).toBeLessThan(500);
});

test("une fenêtre qui grandit remonte juste assez pour tenir, sauf si le joueur l'a poussée plus bas", () => {
  const grow = (y: number, height: number) => reduce(run(open("a"), { type: "move", id: "a", x: 200, y }), { type: "measure", id: "a", height }).windows[0]!;
  expect(grow(390, 320)).toMatchObject({ y: 370, height: 320 });
  expect(grow(100, 320).y).toBe(100);
  expect(grow(390, 280).y).toBe(390);
  expect(grow(500, 320).y).toBe(500);
  // Plus haute que l'écran, elle part d'en haut et défile.
  expect(grow(390, 900)).toMatchObject({ y: 0, height: 900 });
});

test("une fenêtre plus haute que l'écran se place en haut, et y remonte si le navigateur rétrécit", () => {
  const low = { width: 1366, height: 250 };
  expect(runIn(low, open("a")).windows[0]).toMatchObject({ y: 0, height: 300 });
  expect(run(open("a"), { type: "move", id: "a", x: 200, y: 200 }, { type: "resize", area: low }).windows[0]!.y).toBe(0);
});

test("remettre les fenêtres en place les ramène à leur départ, sans changer la fenêtre active", () => {
  const start = run(open("a"), open("b"));
  const messy = [open("a"), open("b"), { type: "move", id: "a", x: 900, y: 600 }, { type: "toggleMaximize", id: "b" }] as DesktopAction[];
  const state = run(...messy, { type: "arrange" });
  expect(state.activeId).toBe("b");
  expect(state.windows.map(({ x, y, maximized }) => ({ x, y, maximized }))).toEqual(
    start.windows.map(({ x, y, maximized }) => ({ x, y, maximized })),
  );
});

test("un programme s'ouvre à côté des autres, légèrement décalé, sans les cacher", () => {
  const windows = runIn({ width: 2200, height: 1000 }, open("a"), open("b"), open("c"), open("d")).windows;
  for (const [index, a] of windows.entries()) {
    expect(a.x + a.width).toBeLessThanOrEqual(2200);
    expect(a.y + a.height).toBeLessThanOrEqual(1000);
    for (const b of windows.slice(index + 1)) {
      const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
      expect(apart, `${a.id} et ${b.id}`).toBe(true);
      expect(a.x === b.x || a.y === b.y, `${a.id} et ${b.id} alignées`).toBe(false);
    }
  }
});

test("sur un petit écran, une fenêtre reste entière à l'écran, et une boîte de message au centre", () => {
  const wide = (id: string): DesktopAction => ({ type: "open", id, width: 900 });
  for (const w of run(wide("a"), wide("b"), wide("c")).windows) {
    expect(w.x).toBeGreaterThanOrEqual(0);
    expect(w.x + w.width).toBeLessThanOrEqual(area.width);
    expect(w.y + w.height).toBeLessThanOrEqual(area.height);
  }
  const box = run(wide("a"), { ...open("box"), dialog: true } as DesktopAction).windows[1]!;
  expect(Math.abs(box.x + box.width / 2 - area.width / 2)).toBeLessThan(60);
});
