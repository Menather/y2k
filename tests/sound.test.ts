import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render, sounds } from "../src/sound";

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
  for (const [name, notes] of Object.entries(sounds)) {
    const peak = Math.max(...render(notes).map(Math.abs));
    expect(peak, name).toBeGreaterThan(0.05);
    expect(peak, name).toBeLessThan(1); // au-delà, le son sature
  }
  // Entendus à chaque fichier : un clic, pas une mélodie.
  for (const name of ["open", "close", "validate", "correct", "delete"] as const) {
    expect(Math.max(...sounds[name].map(({ at, ms }) => at + ms)), name).toBeLessThan(100);
  }
});

test("à cadence rapide, le son d'un fichier baisse, puis revient après une pause", async () => {
  const volumes: number[] = [];
  const clock = { now: 0 };
  class Node { connect = (next: unknown) => next; start() {} }
  vi.stubGlobal("navigator", { userActivation: { hasBeenActive: true } });
  vi.stubGlobal("AudioBufferSourceNode", Node);
  vi.stubGlobal("GainNode", class extends Node {
    constructor(_: unknown, { gain }: { gain: number }) {
      super();
      volumes.push(gain);
    }
  });
  vi.stubGlobal("AudioContext", class {
    state = "running";
    get currentTime() { return clock.now; }
    createBuffer = () => ({ copyToChannel() {}, duration: 0.1 });
  });
  const { playRepeated } = await import("../src/sound");
  for (const now of [0, 1, 2, 3, 4, 5, 20]) {
    clock.now = now;
    playRepeated("validate");
  }
  const [, first, second, ...rest] = volumes; // le tout premier est le volume général
  expect(first).toBe(1);
  expect(second).toBeLessThan(1);
  expect(rest.at(-2)).toBe(rest.at(-3)); // un plancher : jamais inaudible
  expect(rest.at(-1)).toBe(1);
});
