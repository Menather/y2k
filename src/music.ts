import { useSyncExternalStore } from "react";
import data from "../data/music.json";
import { canPlay, openSpeaker } from "./sound";
import { duration, record, tracks, type Recording } from "./synth";

// Le lecteur de musique, sans son interface. Il vit hors des fenêtres : fermer MillenniAmp ne coupe pas la musique.

export const MUSIC_KEY = "y2k.music";
const SLICE_MS = 6; // temps de calcul pris au jeu à chaque étape
const FADE_S = 0.04; // évite un claquement quand la musique démarre ou s'arrête

export interface Player {
  /** Numéros des morceaux dans data/music.json, dans l'ordre de la liste. */
  list: number[];
  current: number;
  status: "playing" | "paused" | "stopped";
  /** Le morceau est en cours de calcul. */
  loading: boolean;
  /** De 0 à 100. */
  volume: number;
  shuffle: boolean;
  /** Le morceau choisi tourne en boucle ; sinon, il s'arrête à la fin. Jamais le lecteur ne passe seul au suivant. */
  repeat: boolean;
}

const all = tracks.map((_, index) => index);
export const seconds = tracks.map(duration);

let player = readPlayer();
const listeners = new Set<() => void>();
let output: { volume: GainNode; analyser: AnalyserNode } | null = null;
let tape: { track: number; buffer: AudioBuffer } | null = null;
let source: { node: AudioBufferSourceNode; fade: GainNode; startedAt: number } | null = null;
let offset = 0; // position dans le morceau quand rien ne tourne, ou au départ de `source`
let job = 0;
let loadingTrack: number | null = null;

function readPlayer(): Player {
  const fresh: Player = { list: all, current: 0, status: "playing", loading: false, ...data.player };
  try {
    const saved = JSON.parse(localStorage.getItem(MUSIC_KEY) ?? "null") as Partial<Player> | null;
    const list = saved?.list;
    if (!saved || !Array.isArray(list) || !list.length || new Set(list).size !== list.length || !list.every((track) => all.includes(track))) return fresh;
    return {
      list,
      current: list.includes(saved.current!) ? saved.current! : list[0]!,
      status: saved.status === "playing" ? "playing" : "stopped",
      loading: false,
      volume: typeof saved.volume === "number" && saved.volume >= 0 && saved.volume <= 100 ? saved.volume : fresh.volume,
      shuffle: saved.shuffle === true,
      repeat: saved.repeat !== false,
    };
  } catch {
    return fresh;
  }
}

function change(next: Partial<Player>): void {
  player = { ...player, ...next };
  try {
    localStorage.setItem(MUSIC_KEY, JSON.stringify({ ...player, loading: undefined }));
  } catch {
    // Stockage refusé : les réglages valent jusqu'à la fermeture de la page.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const getPlayer = (): Player => player;
export const usePlayer = (): Player => useSyncExternalStore(subscribe, getPlayer);

/** Position dans le morceau, en secondes. */
export function position(): number {
  if (!source) return offset;
  return (offset + source.node.context.currentTime - source.startedAt) % seconds[player.current]!;
}

/** Hauteur de `count` colonnes, des graves aux aigus, entre 0 et 1. */
export function levels(count: number): number[] {
  if (!output || !source) return Array<number>(count).fill(0);
  const bins = new Uint8Array(output.analyser.frequencyBinCount);
  output.analyser.getByteFrequencyData(bins);
  // Des bandes de plus en plus larges, comme l'oreille. Les musiques n'ont presque rien au-dessus de 6 kHz.
  const top = (6000 / output.analyser.context.sampleRate) * output.analyser.fftSize;
  const edge = (index: number) => Math.round(2 * (top / 2) ** (index / count));
  return Array.from({ length: count }, (_, index) => {
    const band = bins.subarray(edge(index), Math.max(edge(index) + 1, edge(index + 1)));
    return Math.max(...band) / 255;
  });
}

const gainOf = (volume: number): number => (volume / 100) ** 2;

function openOutput(): { context: AudioContext; volume: GainNode; analyser: AnalyserNode } {
  const { context, master } = openSpeaker();
  if (!output) {
    // Les colonnes mesurent la musique avant le volume : elles bougent aussi quand elle est basse.
    const analyser = new AnalyserNode(context, { fftSize: 2048, minDecibels: -75, maxDecibels: -18, smoothingTimeConstant: 0.7 });
    const volume = new GainNode(context, { gain: gainOf(player.volume) });
    analyser.connect(volume).connect(master);
    output = { analyser, volume };
    // Onglet caché : la musique attend le joueur, comme la partie.
    document.addEventListener("visibilitychange", () => void (document.hidden ? context.suspend() : context.resume()).catch(() => {}));
  }
  return { context, ...output };
}

function silence(): void {
  if (!source) return;
  const { node, fade } = source;
  source = null;
  const now = node.context.currentTime;
  fade.gain.setValueAtTime(1, now);
  fade.gain.linearRampToValueAtTime(0, now + FADE_S);
  node.stop(now + FADE_S);
}

/** Fait tourner le morceau en cours depuis `offset`. Le calcule d'abord s'il le faut. */
function spin(): void {
  silence();
  if (!canPlay()) return; // reprendra au premier geste
  try {
    const { context, analyser } = openOutput();
    if (tape?.track !== player.current) return load(context);
    const node = new AudioBufferSourceNode(context, { buffer: tape.buffer, loop: player.repeat });
    const fade = new GainNode(context, { gain: 0 });
    const now = context.currentTime;
    fade.gain.setValueAtTime(0, now);
    fade.gain.linearRampToValueAtTime(1, now + FADE_S);
    node.connect(fade).connect(analyser);
    node.start(0, offset);
    source = { node, fade, startedAt: now };
    node.onended = () => {
      if (source?.node === node) stop();
    };
  } catch {
    // Pas de son sur cet ordinateur : le jeu continue sans.
    change({ status: "stopped", loading: false });
  }
}

function load(context: AudioContext): void {
  const track = player.current;
  if (loadingTrack === track) return;
  loadingTrack = track;
  const mine = ++job;
  tape = null;
  change({ loading: true });
  const steps = record(tracks[track]!);
  const work = () => {
    if (mine !== job) return;
    const until = performance.now() + SLICE_MS;
    let step: IteratorResult<void, Recording>;
    do step = steps.next();
    while (!step.done && performance.now() < until);
    if (!step.done) return void setTimeout(work);
    const { left, right } = step.value;
    const buffer = context.createBuffer(2, left.length, data.sampleRate);
    buffer.copyToChannel(left, 0);
    buffer.copyToChannel(right, 1);
    tape = { track, buffer };
    loadingTrack = null;
    change({ loading: false });
    if (player.status === "playing") spin();
  };
  setTimeout(work);
}

/** Joue un morceau, ou reprend celui en cours. */
export function play(track = player.current): void {
  if (track !== player.current || player.status === "playing") {
    silence();
    offset = 0;
  }
  change({ current: track, status: "playing" });
  spin();
}

export function pause(): void {
  if (player.status === "stopped") return;
  if (player.status === "paused") return play();
  offset = position();
  silence();
  change({ status: "paused" });
}

export function stop(): void {
  silence();
  offset = 0;
  change({ status: "stopped" });
}

export function seek(to: number): void {
  offset = Math.max(0, Math.min(to, seconds[player.current]! - 0.1));
  if (player.status === "playing") spin();
}

/** À la demande du joueur : le morceau suivant (1) ou précédent (-1), un autre au hasard avec Shuffle. */
export function skip(direction: 1 | -1): void {
  const { list, current, shuffle } = player;
  const others = list.filter((track) => track !== current);
  const at = list.indexOf(current) + direction;
  const next = shuffle && others.length ? others[Math.floor(Math.random() * others.length)]! : list[(at + list.length) % list.length]!;
  const { status } = player;
  silence();
  offset = 0;
  if (status === "playing") play(next);
  else change({ current: next, status: "stopped" });
}

export function setVolume(volume: number): void {
  const next = Math.max(0, Math.min(100, volume));
  if (output) output.volume.gain.setTargetAtTime(gainOf(next), output.volume.context.currentTime, 0.02);
  change({ volume: next });
}

export const toggleShuffle = (): void => change({ shuffle: !player.shuffle });

export function toggleRepeat(): void {
  const repeat = !player.repeat;
  if (source) {
    // La boucle a pu tourner plusieurs fois : on repart d'un compte juste.
    offset = position();
    source.startedAt = source.node.context.currentTime;
    source.node.loop = repeat;
  }
  change({ repeat });
}

export const removed = (): number[] => all.filter((track) => !player.list.includes(track));
export const add = (track: number): void => change({ list: [...player.list, track] });

/** Refuse, et renvoie faux, s'il ne reste qu'un morceau. */
export function remove(track: number): boolean {
  if (player.list.length === 1) return false;
  if (track === player.current) {
    // Le joueur n'a pas choisi le suivant : il attend, sans démarrer.
    stop();
    skip(1);
  }
  change({ list: player.list.filter((other) => other !== track) });
  return true;
}

export const sort = (by: "title" | "time"): void =>
  change({ list: [...player.list].sort((a, b) => (by === "title" ? tracks[a]!.title.localeCompare(tracks[b]!.title) : seconds[a]! - seconds[b]!)) });
export const resetList = (): void => change({ list: all });

/** La musique est de fond : elle démarre avec le bureau, dès que le navigateur l'accepte, sauf si le joueur l'avait arrêtée. */
export function startWithComputer(): () => void {
  const begin = () => {
    if (!canPlay()) return;
    forget();
    if (player.status === "playing" && !source) spin();
  };
  const gestures = ["pointerup", "keyup", "click"] as const;
  const forget = () => gestures.forEach((gesture) => document.removeEventListener(gesture, begin));
  gestures.forEach((gesture) => document.addEventListener(gesture, begin));
  begin();
  return forget;
}
