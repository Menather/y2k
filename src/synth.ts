import data from "../data/music.json";

// Les musiques, calculées à partir des partitions de data/music.json : aucun fichier audio.
// Synthèse FM, cordes pincées et petite réverbération : la carte son de bureau de 1999.
//
// Une partie de partition (« part ») est une suite de mesures séparées par « | ». Une mesure est une suite de
// cases de même durée, séparées par des espaces, autant qu'on veut :
//   A4      une note                     A4+C5   plusieurs notes ensemble
//   -       la note précédente continue  .       silence
//   r q     basse et quinte de l'accord en cours
//   x       tout l'accord                1 2 3 4 une seule note de l'accord
// Après une note : « ' » monte d'une octave, « , » descend, « ? » joue doucement, « ! » appuie.
// Une partie plus courte que sa section se répète jusqu'au bout.

export interface Instrument {
  /** « fm » : carte son. « pluck » : corde pincée. « noise » : percussion soufflée. */
  wave: "fm" | "pluck" | "noise";
  volume: number;
  /** De -1, à gauche, à 1, à droite. */
  pan?: number;
  /** Part envoyée dans la réverbération. */
  room?: number;
  attack?: number;
  /** Secondes pour perdre environ deux tiers du son. */
  decay: number;
  /** Niveau gardé tant que la note est tenue. */
  sustain?: number;
  release: number;
  /** Pour « fm » : le timbre, son mordant, et la vitesse à laquelle ce mordant s'éteint. */
  ratio?: number;
  depth?: number;
  depthDecay?: number;
  /** Deux voix légèrement désaccordées, en centièmes de demi-ton. */
  detune?: number;
  vibrato?: number;
  /** Chute de hauteur au début de la note, pour une grosse caisse. */
  drop?: number;
  /** Pour « pluck » et « noise » : de 0, sourd, à 1, brillant. */
  bright?: number;
}

export interface Section {
  bars: number;
  chords?: string;
  parts: Record<string, string>;
}

export interface Track {
  title: string;
  bpm: number;
  beats: number;
  form: string[];
  chords: Record<string, { bass: string; notes: string }>;
  sections: Record<string, Section>;
}

export interface Note {
  instrument: string;
  /** Numéro MIDI. */
  pitch: number;
  /** En secondes. */
  at: number;
  length: number;
  force: number;
}

export const instruments = data.instruments as Record<string, Instrument>;
export const tracks = data.tracks as unknown as Track[];

const RATE = data.sampleRate;
const STEP = 20000; // échantillons calculés avant de rendre la main au jeu
const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const FORCE: Record<string, number> = { "?": 0.55, "!": 1.3 };

const barSeconds = (track: Track): number => (track.beats * 60) / track.bpm;

/** Durée d'un morceau, en secondes. */
export const duration = (track: Track): number =>
  barSeconds(track) * track.form.reduce((bars, name) => bars + track.sections[name]!.bars, 0);

function pitchOf(name: string): number {
  const match = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!match) throw new Error(`Note inconnue : ${name}`);
  return 12 * (Number(match[3]) + 1) + NAMES[match[1]!]! + (match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0);
}

const barsOf = (line: string): string[][] => line.split("|").map((bar) => bar.trim().split(/\s+/));

/** Les hauteurs d'une case, selon l'accord en cours. */
function pitches(track: Track, cell: string, chordName: string | undefined): number[] {
  if (!/^(r|q|x|[1-9])$/.test(cell)) return cell.split("+").map(pitchOf);
  const chord = track.chords[chordName ?? ""];
  if (!chord) throw new Error(`${track.title} : accord inconnu, ${chordName}`);
  const [root, fifth] = chord.bass.split(" ").map(pitchOf);
  const notes = chord.notes.split(" ").map(pitchOf);
  if (cell === "x") return notes;
  const pitch = cell === "r" ? root : cell === "q" ? fifth : notes[Number(cell) - 1];
  if (pitch === undefined) throw new Error(`${track.title} : ${cell} absent de l'accord ${chordName}`);
  return [pitch];
}

/** Toutes les notes d'un morceau. */
export function readScore(track: Track): Note[] {
  const notes: Note[] = [];
  const bar = barSeconds(track);
  let start = 0;
  for (const name of track.form) {
    const section = track.sections[name]!;
    const chords = barsOf(section.chords ?? "");
    for (const [instrument, line] of Object.entries(section.parts)) {
      const bars = barsOf(line);
      let held: Note[] = [];
      for (let index = 0; index < section.bars; index++) {
        const cells = bars[index % bars.length]!;
        const names = chords[index % chords.length]!;
        const length = bar / cells.length;
        cells.forEach((cell, step) => {
          if (cell === "-") {
            for (const note of held) note.length += length;
            return;
          }
          held = [];
          if (cell === ".") return;
          const [, body, marks] = /^(.*?)([',?!]*)$/.exec(cell)!;
          const octave = 12 * ([...marks!].filter((mark) => mark === "'").length - [...marks!].filter((mark) => mark === ",").length);
          const force = FORCE[marks!.at(-1) ?? ""] ?? 1;
          const chord = names[Math.floor((step / cells.length) * names.length)];
          held = pitches(track, body!, chord).map((pitch) => ({ instrument, pitch: pitch + octave, at: start + index * bar + step * length, length, force }));
          notes.push(...held);
        });
      }
    }
    start += section.bars * bar;
  }
  return notes.sort((a, b) => a.at - b.at);
}

/** Hasard à graine fixe : un morceau est toujours le même. */
function dice(seed: number): () => number {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/** Calcule une note seule. */
function renderNote(instrument: Instrument, pitch: number, length: number): Float32Array {
  const { wave, attack = 0.002, decay, sustain = 0, release, ratio = 1, depth = 0, depthDecay = decay, detune = 0, vibrato = 0, drop = 0, bright = 0.5 } = instrument;
  const samples = new Float32Array(Math.ceil((length + release) * RATE));
  const pitchHz = 440 * 2 ** ((pitch - 69) / 12);
  const random = dice(pitch * 7919 + 1);
  if (wave === "fm") {
    const voices = detune ? [2 ** (detune / 1200), 2 ** (-detune / 1200)] : [1];
    for (const voice of voices) {
      let turns = 0;
      for (let i = 0; i < samples.length; i++) {
        const time = i / RATE;
        const wobble = vibrato ? 1 + vibrato * Math.min(1, time / 0.5) * Math.sin(2 * Math.PI * 5 * time) : 1;
        turns += (pitchHz * voice * wobble * (1 + drop * Math.exp(-time / 0.03))) / RATE;
        const bite = depth * Math.exp(-time / depthDecay);
        samples[i]! += Math.sin(2 * Math.PI * turns + bite * Math.sin(2 * Math.PI * turns * ratio)) / voices.length;
      }
    }
  } else if (wave === "pluck") {
    // Une corde : un souffle qui tourne en rond et s'adoucit à chaque tour.
    const period = RATE / pitchHz;
    const string = new Float32Array(Math.ceil(period) + 2);
    let last = 0;
    for (let i = 0; i < string.length; i++) string[i] = last += (random() * 2 - 1 - last) * bright;
    const mean = string.reduce((sum, value) => sum + value, 0) / string.length;
    const line = new Float32Array(samples.length + string.length);
    const whole = Math.floor(period - 0.5);
    const part = period - 0.5 - whole;
    for (let i = 0; i < samples.length; i++) {
      if (i <= whole + 2) line[i] = string[i % string.length]! - mean;
      else {
        const before = line[i - whole]! * (1 - part) + line[i - whole - 1]! * part;
        const older = line[i - whole - 1]! * (1 - part) + line[i - whole - 2]! * part;
        line[i] = (before + older) / 2;
      }
      samples[i] = line[i]! * 1.6;
    }
  } else {
    // Un souffle dont on garde le grave ou l'aigu, selon la brillance.
    let low = 0;
    for (let i = 0; i < samples.length; i++) {
      const hiss = random() * 2 - 1;
      low += (hiss - low) * 0.35;
      samples[i] = hiss * bright - low * (2 * bright - 1);
    }
  }
  for (let i = 0; i < samples.length; i++) {
    const time = i / RATE;
    const level = Math.min(1, time / attack) * (sustain + (1 - sustain) * Math.exp(-time / decay));
    const left = time > length ? Math.max(0, 1 - (time - length) / release) : 1;
    samples[i]! *= level * left * left;
  }
  return samples;
}

/** Réverbération d'une petite salle de réunion : quatre échos courts, puis deux étages qui les brouillent. */
function* addRoom(send: Float32Array, out: Float32Array, spread: number): Generator<void> {
  const combs = [1116, 1277, 1422, 1617].map((size) => ({ line: new Float32Array(Math.round((size + spread) / 2)), at: 0, low: 0 }));
  const passes = [556, 225].map((size) => ({ line: new Float32Array(Math.round((size + spread) / 2)), at: 0 }));
  for (let i = 0; i < send.length; i++) {
    let sum = 0;
    for (const comb of combs) {
      const echo = comb.line[comb.at]!;
      comb.low += (echo - comb.low) * 0.6;
      comb.line[comb.at] = send[i]! + comb.low * 0.8;
      comb.at = (comb.at + 1) % comb.line.length;
      sum += echo;
    }
    for (const pass of passes) {
      const echo = pass.line[pass.at]!;
      pass.line[pass.at] = sum + echo * 0.5;
      sum = echo - sum * 0.5;
      pass.at = (pass.at + 1) % pass.line.length;
    }
    out[i]! += sum * 0.3;
    if (i % STEP === 0) yield;
  }
}

export interface Recording { left: Float32Array<ArrayBuffer>; right: Float32Array<ArrayBuffer> }

/** Calcule un morceau entier, par petites étapes pour ne jamais figer le jeu. Ce qui dépasse de la fin revient au début : la boucle est sans couture. */
export function* record(track: Track): Generator<void, Recording> {
  const size = Math.round(duration(track) * RATE);
  const left = new Float32Array(size);
  const right = new Float32Array(size);
  const send = new Float32Array(size);
  const known = new Map<string, Float32Array>();
  const random = dice(1999);
  for (const { instrument: name, pitch, at, length, force } of readScore(track)) {
    const instrument = instruments[name];
    if (!instrument) throw new Error(`${track.title} : instrument inconnu, ${name}`);
    const key = `${name} ${pitch} ${length.toFixed(4)}`;
    let samples = known.get(key);
    if (!samples) known.set(key, (samples = renderNote(instrument, pitch, length)));
    const { volume, pan = 0, room = 0 } = instrument;
    // Un musicien n'est jamais tout à fait régulier.
    const level = volume * force * (0.92 + random() * 0.16);
    const first = Math.round((at + random() * 0.006) * RATE);
    const toLeft = level * Math.cos(((pan + 1) * Math.PI) / 4);
    const toRight = level * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < samples.length; i++) {
      const place = (first + i) % size;
      left[place]! += samples[i]! * toLeft;
      right[place]! += samples[i]! * toRight;
      send[place]! += samples[i]! * level * room;
    }
    yield;
  }
  yield* addRoom(send, left, 0);
  yield* addRoom(send, right, 23);
  // Même volume pour tous les morceaux, avec les pointes arrondies.
  let power = 0;
  for (let i = 0; i < size; i++) {
    power += (left[i]! ** 2 + right[i]! ** 2) / 2;
    if (i % STEP === 0) yield;
  }
  const gain = data.loudness / Math.sqrt(power / size || 1);
  for (const channel of [left, right]) {
    for (let i = 0; i < size; i++) {
      channel[i] = Math.tanh(channel[i]! * gain);
      if (i % STEP === 0) yield;
    }
  }
  return { left, right };
}
