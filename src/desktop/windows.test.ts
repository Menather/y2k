import { expect, test } from "vitest";
import { type DesktopAction, initialState, reduce } from "./windows";

const area = { width: 1280, height: 690 };
const run = (...actions: DesktopAction[]) => actions.reduce(reduce, initialState(area));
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

test("remettre les fenêtres en place les ramène à leur départ, sans changer la fenêtre active", () => {
  const start = run(open("a"), open("b"));
  const messy = [open("a"), open("b"), { type: "move", id: "a", x: 900, y: 600 }, { type: "toggleMaximize", id: "b" }] as DesktopAction[];
  const state = run(...messy, { type: "arrange" });
  expect(state.activeId).toBe("b");
  expect(state.windows.map(({ x, y, maximized }) => ({ x, y, maximized }))).toEqual(
    start.windows.map(({ x, y, maximized }) => ({ x, y, maximized })),
  );
});
