import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { sounds } from "../src/sound";

const stored = new Map<string, string>();

beforeEach(() => {
  stored.clear();
  vi.resetModules();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

test("le bouton muet est retenu, à part de la partie", async () => {
  const first = await import("../src/sound");
  expect(first.isMuted()).toBe(false);
  first.setMuted(true);
  expect([...stored]).toEqual([["y2k.muted", "true"]]);
  vi.resetModules();
  expect((await import("../src/sound")).isMuted()).toBe(true);
});

test("un navigateur qui refuse le stockage garde le son et le bouton muet", async () => {
  const refuse = () => {
    throw new Error("refusé");
  };
  vi.stubGlobal("localStorage", { getItem: refuse, setItem: refuse });
  const { isMuted, setMuted } = await import("../src/sound");
  expect(isMuted()).toBe(false);
  setMuted(true);
  expect(isMuted()).toBe(true);
});

test("un navigateur sans audio ne bloque pas le jeu", async () => {
  vi.stubGlobal("navigator", { userActivation: { hasBeenActive: true } });
  const { play } = await import("../src/sound");
  expect(() => play("validate")).not.toThrow();
});

test("chaque note est jouable, et les sons répétés restent brefs", () => {
  for (const [name, notes] of Object.entries(sounds)) {
    for (const { from, to = from, at, ms, volume, attackMs = 0 } of notes) {
      expect(Math.min(from, to, volume), name).toBeGreaterThan(0);
      expect(at, name).toBeGreaterThanOrEqual(0);
      expect(ms, name).toBeGreaterThan(attackMs);
    }
  }
  for (const name of ["open", "close", "validate", "correct", "delete", "wrong"] as const) {
    expect(Math.max(...sounds[name].map(({ at, ms }) => at + ms)), name).toBeLessThan(400);
  }
});
