import data from "../data/sounds.json";

// Les sons, fabriqués par le navigateur à partir de data/sounds.json : aucun fichier audio.

export type SoundName = keyof typeof data.sounds;

export interface Note {
  /** « noise » est un souffle ; ses fréquences sont celles de son filtre. */
  wave: "sine" | "triangle" | "noise";
  from: number;
  /** Fréquence d'arrivée, si la note glisse. */
  to?: number;
  at: number;
  ms: number;
  volume: number;
  attackMs?: number;
}

export const sounds = data.sounds as Record<SoundName, Note[]>;

export const MUTED_KEY = "y2k.muted";
const ATTACK_MS = 4;
const SILENCE = 0.0001; // une descente exponentielle ne peut pas atteindre zéro

let muted = readMuted();
let speaker: { context: AudioContext; master: GainNode } | null = null;
let busyUntil = 0;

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
  // Avant le premier clic ou la première touche, le navigateur refuse tout son : celui-ci est perdu, pas retardé.
  if (muted || !navigator.userActivation?.hasBeenActive) return;
  try {
    speaker ??= turnOn();
    const { context, master } = speaker;
    if (context.state !== "running") context.resume().catch(() => {});
    busyUntil = Math.max(busyUntil, schedule(context, master, name, context.currentTime));
  } catch {
    // Pas de son sur cet ordinateur : le jeu continue sans.
  }
}

/** Pour les petits bruits : se tait si un autre son est en cours. */
export function playIfQuiet(name: SoundName): void {
  if (!speaker || speaker.context.currentTime >= busyUntil) play(name);
}

function turnOn(): { context: AudioContext; master: GainNode } {
  const context = new AudioContext();
  const master = new GainNode(context, { gain: data.volume });
  master.connect(context.destination);
  return { context, master };
}

/** Programme un son et rend l'heure de sa fin, en secondes. */
function schedule(context: AudioContext, output: AudioNode, name: SoundName, now: number): number {
  const ends = sounds[name].map(({ wave, from, to = from, at, ms, volume, attackMs = ATTACK_MS }) => {
    const start = now + at / 1000;
    const end = start + ms / 1000;
    const envelope = new GainNode(context, { gain: 0 });
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + attackMs / 1000);
    envelope.gain.exponentialRampToValueAtTime(SILENCE, end);
    envelope.connect(output);

    let source: AudioScheduledSourceNode;
    let frequency: AudioParam;
    if (wave === "noise") {
      const filter = new BiquadFilterNode(context, { type: "bandpass" });
      source = new AudioBufferSourceNode(context, { buffer: noise(context, ms) });
      source.connect(filter).connect(envelope);
      frequency = filter.frequency;
    } else {
      const oscillator = new OscillatorNode(context, { type: wave });
      oscillator.connect(envelope);
      source = oscillator;
      frequency = oscillator.frequency;
    }
    frequency.setValueAtTime(from, start);
    frequency.exponentialRampToValueAtTime(to, end);
    source.start(start);
    source.stop(end);
    return end;
  });
  return Math.max(...ends);
}

function noise(context: AudioContext, ms: number): AudioBuffer {
  const buffer = context.createBuffer(1, Math.ceil((context.sampleRate * ms) / 1000), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}
