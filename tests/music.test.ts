import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { duration, instruments, readScore, record, tracks, type Recording } from "../src/synth";

const stored = new Map<string, string>();

beforeEach(() => {
  stored.clear();
  vi.resetModules();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  });
  // Avant le premier clic : rien ne joue, mais les réglages marchent.
  vi.stubGlobal("navigator", {});
});
afterEach(() => vi.unstubAllGlobals());

test("trois thèmes de deux à trois minutes, aux partitions lisibles", () => {
  expect(tracks).toHaveLength(3);
  for (const track of tracks) {
    const length = duration(track);
    expect(length, track.title).toBeGreaterThanOrEqual(120);
    expect(length, track.title).toBeLessThanOrEqual(180);
    for (const { instrument, at, pitch } of readScore(track)) {
      expect(instruments[instrument], `${track.title} : ${instrument}`).toBeDefined();
      expect(at).toBeLessThan(length);
      expect(pitch, `${track.title} : ${instrument}`).toBeGreaterThan(20);
      expect(pitch, `${track.title} : ${instrument}`).toBeLessThan(110);
    }
  }
});

test("une partition se lit case par case", () => {
  const track = {
    title: "Essai", bpm: 60, beats: 4, form: ["a"],
    chords: { Am: { bass: "A2 E2", notes: "A3 C4 E4" } },
    sections: { a: { bars: 2, chords: "Am", parts: { bass: "r - q? .", vibes: "x . 1' C4+E4!" } } },
  };
  const notes = readScore(track);
  expect(duration(track)).toBe(8);
  expect(notes.filter((note) => note.instrument === "bass").map(({ pitch, at, length, force }) => [pitch, at, length, force])).toEqual([
    [45, 0, 2, 1], [40, 2, 1, 0.55], [45, 4, 2, 1], [40, 6, 1, 0.55],
  ]);
  expect(notes.filter((note) => note.instrument === "vibes" && note.at < 4).map(({ pitch }) => pitch)).toEqual([57, 60, 64, 69, 60, 64]);
});

test("chaque morceau se calcule sans saturer, et sa boucle est sans claquement", { timeout: 30_000 }, () => {
  for (const track of tracks) {
    const steps = record(track);
    let step: IteratorResult<void, Recording>;
    do step = steps.next();
    while (!step.done);
    for (const channel of [step.value.left, step.value.right]) {
      let peak = 0;
      for (const sample of channel) peak = Math.max(peak, Math.abs(sample));
      expect(peak, track.title).toBeGreaterThan(0.3);
      expect(peak, track.title).toBeLessThan(1);
      expect(Math.abs(channel[0]! - channel.at(-1)!), track.title).toBeLessThan(0.05);
    }
  }
});

test("la liste, le volume et l'arrêt sont retenus, à part de la partie", async () => {
  const music = await import("../src/music");
  expect(music.getPlayer()).toMatchObject({ list: [0, 1, 2], current: 0, status: "playing", repeat: true });
  music.play(2);
  music.stop();
  music.setVolume(130);
  music.toggleShuffle();
  expect(music.remove(1)).toBe(true);
  expect([...stored.keys()]).toEqual([music.MUSIC_KEY]);
  vi.resetModules();
  const again = await import("../src/music");
  expect(again.getPlayer()).toMatchObject({ list: [0, 2], current: 2, status: "stopped", volume: 100, shuffle: true });
});

test("seul Stop vaut pour la prochaine fois : après une pause, la musique repart", async () => {
  for (const [press, next] of [["pause", "playing"], ["stop", "stopped"]] as const) {
    stored.clear();
    vi.resetModules();
    const music = await import("../src/music");
    music[press]();
    vi.resetModules();
    expect((await import("../src/music")).getPlayer().status, press).toBe(next);
  }
  // Une pause enregistrée par une version plus ancienne.
  stored.set("y2k.music", '{"list":[0,1,2],"current":1,"status":"paused"}');
  vi.resetModules();
  expect((await import("../src/music")).getPlayer()).toMatchObject({ current: 1, status: "playing" });
});

test("retirer le morceau en cours arrête la musique, et le dernier reste", async () => {
  const music = await import("../src/music");
  music.remove(0);
  expect(music.getPlayer()).toMatchObject({ list: [1, 2], current: 1, status: "stopped" });
  music.remove(1);
  expect(music.remove(2)).toBe(false);
  expect(music.getPlayer()).toMatchObject({ list: [2], current: 2 });
  expect(music.removed()).toEqual([0, 1]);
  music.add(0);
  expect(music.getPlayer().list).toEqual([2, 0]);
});

test("suivant et précédent font le tour de la liste", async () => {
  const music = await import("../src/music");
  music.skip(-1);
  expect(music.getPlayer().current).toBe(2);
  music.skip(1);
  expect(music.getPlayer().current).toBe(0);
});

test("un réglage illisible donne le lecteur de départ", async () => {
  for (const broken of ["{", "7", '{"list":[]}', '{"list":[0,0]}', '{"list":[9]}']) {
    stored.set("y2k.music", broken);
    vi.resetModules();
    expect((await import("../src/music")).getPlayer(), broken).toMatchObject({ list: [0, 1, 2], current: 0, status: "playing" });
  }
});
