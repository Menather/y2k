import data from "../data/sounds.json";

// Les sons, calculés à partir de data/sounds.json : aucun fichier audio.
// Comme sur une carte son des années 90 : bips carrés, synthèse FM, et la qualité des petits fichiers
// son d'alors, 11 kHz et 8 bits. C'est ce grain qui fait l'époque.

export type SoundName = keyof typeof data.sounds;

export interface Note {
  /** « square » : le bip du PC. « fm » : une note de carte son. « noise » : un souffle, d'autant plus grave que `from` est bas. */
  wave: "square" | "fm" | "noise";
  from: number;
  /** Fréquence d'arrivée, si la note glisse. */
  to?: number;
  /** Pour « fm » : le timbre. Un rapport entier sonne juste, un autre sonne métallique ; la profondeur donne le mordant. */
  ratio?: number;
  depth?: number;
  at: number;
  ms: number;
  volume: number;
  attackMs?: number;
}

export const sounds = data.sounds as Record<SoundName, Note[]>;

export const MUTED_KEY = "y2k.muted";
const ATTACK_MS = 1;
const FALL = 5; // vitesse à laquelle une note s'éteint

let muted = readMuted();
let speaker: { context: AudioContext; master: GainNode } | null = null;
let busyUntil = 0;
let lastRepeat = -Infinity;
let repeatVolume = 1;
const buffers = new Map<SoundName, AudioBuffer>();

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === "true";
  } catch {
    return false;
  }
}

export const isMuted = (): boolean => muted;

/** Gardé à part de la partie : recommencer ne remet pas le son. */
export function setMuted(next: boolean): void {
  muted = next;
  if (speaker) speaker.master.gain.value = next ? 0 : data.volume;
  try {
    localStorage.setItem(MUTED_KEY, String(next));
  } catch {
    // Stockage refusé : le choix vaut jusqu'à la fermeture de la page.
  }
}

export function play(name: SoundName): void {
  start(name, () => ({ volume: 1, speed: 1 }));
}

/**
 * Pour un geste refait des dizaines de fois : à cadence rapide, chaque son est plus discret que le précédent.
 * Une pause lui rend son volume. La hauteur varie un peu, pour ne jamais entendre deux fois le même.
 */
export function playRepeated(name: SoundName): void {
  const { withinMs, softer, softest, drift } = data.repeat;
  start(name, (now) => {
    const rapid = (now - lastRepeat) * 1000 < withinMs;
    repeatVolume = rapid ? Math.max(softest, repeatVolume * softer) : 1;
    lastRepeat = now;
    return { volume: repeatVolume, speed: 1 + (Math.random() * 2 - 1) * drift };
  });
}

function start(name: SoundName, adjust: (now: number) => { volume: number; speed: number }): void {
  // Avant le premier clic ou la première touche, le navigateur refuse tout son : celui-ci est perdu, pas retardé.
  if (muted || !canPlay()) return;
  try {
    const { context, master } = openSpeaker();
    const buffer = buffers.get(name) ?? record(context, name);
    const { volume, speed } = adjust(context.currentTime);
    const source = new AudioBufferSourceNode(context, { buffer, playbackRate: speed });
    source.connect(new GainNode(context, { gain: volume })).connect(master);
    source.start();
    busyUntil = Math.max(busyUntil, context.currentTime + buffer.duration);
  } catch {
    // Pas de son sur cet ordinateur : le jeu continue sans.
  }
}

/** Pour les petits bruits : se tait si un autre son est en cours. */
export function playIfQuiet(name: SoundName): void {
  if (!speaker || speaker.context.currentTime >= busyUntil) play(name);
}

/** Vrai dès que le joueur a cliqué ou appuyé sur une touche. */
export const canPlay = (): boolean => navigator.userActivation?.hasBeenActive === true;

/** La sortie commune aux sons et à la musique : le bouton muet coupe tout. Lève une erreur si l'ordinateur n'a pas de son. */
export function openSpeaker(): { context: AudioContext; master: GainNode } {
  speaker ??= turnOn();
  if (speaker.context.state !== "running") speaker.context.resume().catch(() => {});
  return speaker;
}

function turnOn(): { context: AudioContext; master: GainNode } {
  const context = new AudioContext();
  const master = new GainNode(context, { gain: muted ? 0 : data.volume });
  master.connect(context.destination);
  return { context, master };
}

function record(context: AudioContext, name: SoundName): AudioBuffer {
  const samples = render(sounds[name]);
  const buffer = context.createBuffer(1, samples.length, data.sampleRate);
  buffer.copyToChannel(samples, 0);
  buffers.set(name, buffer);
  return buffer;
}

/** Calcule un son entier, entre -1 et 1. */
export function render(notes: Note[]): Float32Array<ArrayBuffer> {
  const rate = data.sampleRate;
  const total = Math.max(...notes.map(({ at, ms }) => at + ms));
  const samples = new Float32Array(Math.ceil((total * rate) / 1000));
  for (const { wave, from, to = from, ratio = 1, depth = 0, at, ms, volume, attackMs = ATTACK_MS } of notes) {
    const first = Math.round((at * rate) / 1000);
    const length = Math.floor((ms * rate) / 1000);
    let turns = 0; // nombre de périodes écoulées
    let hiss = 0;
    for (let i = 0; i < length && first + i < samples.length; i++) {
      const progress = i / length;
      const before = Math.floor(turns);
      turns += (from * (to / from) ** progress) / rate;
      const fade = Math.exp(-FALL * progress) * (1 - progress);
      if (i === 0 || Math.floor(turns) > before) hiss = Math.random() * 2 - 1;
      const level =
        wave === "noise" ? hiss
        : wave === "square" ? (turns % 1 < 0.5 ? 1 : -1)
        : Math.sin(2 * Math.PI * turns + depth * fade * Math.sin(2 * Math.PI * turns * ratio));
      samples[first + i]! += level * volume * fade * Math.min(1, (i * 1000) / rate / attackMs);
    }
  }
  const steps = 2 ** (data.bits - 1) - 1;
  return samples.map((sample) => Math.round(Math.max(-1, Math.min(1, sample)) * steps) / steps);
}
