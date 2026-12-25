// Every sound in the game, made from scratch. Frequencies are in Hz, times in seconds, gain from 0 to 1.
// Open #/sounds to hear them all.

type Sweep = { readonly from: number; readonly via?: number; readonly to?: number };
/** `hold` is how much of the length stays at full volume before it fades, from 0 to 1. */
type When = { readonly at?: number; readonly length: number; readonly attack?: number; readonly hold?: number; readonly gain: number };
type Filter = Sweep & { readonly type: BiquadFilterType; readonly q?: number };

export type Tone = When & Sweep & { readonly wave: OscillatorType; readonly wobble?: number; readonly filter?: Filter };
export type Noise = When & { readonly noise: true; readonly filter: Filter };
export type Recipe = {
  readonly name: string;
  /** How far the pitch can drift each time, so repeats don't grate. */
  readonly vary?: number;
  readonly layers: readonly (Tone | Noise)[];
};

export const VARY = 0.08;

const repeat = <T>(count: number, make: (i: number) => T): readonly T[] => Array.from({ length: count }, (_, i) => make(i));
const honkFilter: Filter = { type: 'bandpass', from: 900, q: 4 };
const blip = (name: string, from: number): Recipe => ({ name, layers: [{ wave: 'square', from, length: 0.03, hold: 0.7, gain: 0.05 }] });

export const recipes = {
  honk: { name: 'Honk', vary: 0.15, layers: [
    { wave: 'sawtooth', from: 330, to: 250, length: 0.22, attack: 0.01, hold: 0.7, gain: 0.9, filter: honkFilter },
    { wave: 'sawtooth', from: 338, to: 250, length: 0.22, attack: 0.01, hold: 0.7, gain: 0.9, filter: honkFilter }] },
  stamp: { name: 'Stamp', layers: [
    { noise: true, length: 0.06, gain: 0.8, filter: { type: 'lowpass', from: 400 } },
    { wave: 'sine', from: 90, to: 50, length: 0.12, hold: 0.3, gain: 0.65 }] },
  slip: { name: 'Slip printing', layers: repeat(8, (i) => ({ noise: true as const, at: i * 0.04, length: 0.012, gain: 0.3, filter: { type: 'highpass' as const, from: 3000 } })) },
  chair: { name: 'Chair', layers: [{ noise: true, length: 0.5, attack: 0.08, hold: 0.6, gain: 0.8, filter: { type: 'bandpass', from: 300, to: 700, q: 2 } }] },
  door: { name: 'Door', layers: [
    { wave: 'sine', from: 200, to: 320, wobble: 18, length: 0.25, attack: 0.04, hold: 0.7, gain: 0.16 },
    { noise: true, at: 0.27, length: 0.1, gain: 0.5, filter: { type: 'lowpass', from: 220 } },
    { wave: 'sine', at: 0.27, from: 80, to: 50, length: 0.12, gain: 0.5 }] },
  splash: { name: 'Splash', layers: [{ noise: true, length: 0.25, attack: 0.01, hold: 0.2, gain: 0.45, filter: { type: 'lowpass', from: 2000, to: 500 } }] },
  duck: { name: 'Rubber duck', layers: [{ wave: 'sine', from: 900, via: 1500, to: 1100, length: 0.14, attack: 0.01, hold: 0.6, gain: 0.22 }] },
  phone: { name: 'Phone', layers: [
    ...repeat(2, (i) => ({ wave: 'sine' as const, from: 440, at: i * 0.39, length: 0.28, attack: 0.01, hold: 0.95, gain: 0.13 })),
    ...repeat(2, (i) => ({ wave: 'sine' as const, from: 480, at: i * 0.39, length: 0.28, attack: 0.01, hold: 0.95, gain: 0.13 })),
    { noise: true, at: 0.76, length: 0.015, gain: 0.5, filter: { type: 'highpass', from: 1500 } }] },
  scale: { name: 'Scale', layers: [{ wave: 'triangle', from: 1200, length: 0.3, gain: 0.3 }] },
  test: { name: 'Test button', layers: [
    { noise: true, length: 0.04, gain: 0.7, filter: { type: 'lowpass', from: 600 } },
    { wave: 'sine', from: 140, to: 70, length: 0.09, gain: 0.7 },
    ...repeat(6, (i) => ({ wave: 'square' as const, from: 440 + i * 110, at: 0.17 + i * 0.17, length: 0.05, gain: 0.07 }))] },
  camera: { name: 'Security camera', layers: [
    { noise: true, length: 1.1, attack: 0.05, hold: 0.95, gain: 0.07, filter: { type: 'bandpass', from: 1800, to: 2600, q: 0.8 } },
    { noise: true, at: 1.14, length: 0.03, gain: 0.5, filter: { type: 'highpass', from: 1500 } }] },
  flick: { name: 'Paper', layers: [{ noise: true, length: 0.05, attack: 0.01, gain: 0.25, filter: { type: 'highpass', from: 1800 } }] },
  bell: { name: 'Closing bell', layers: [
    { wave: 'sine', from: 660, length: 1.2, attack: 0.005, gain: 0.35 },
    { wave: 'sine', from: 880, length: 1.2, attack: 0.005, gain: 0.25 }] },
  gosling: { name: 'Gosling', layers: [{ wave: 'sine', from: 2000, to: 2300, length: 0.06, attack: 0.005, hold: 0.5, gain: 0.2 }] },
  'speech-susan': blip('Speech: Susan', 220),
  'speech-susan2': blip('Speech: Susan 2.0', 220),
  'speech-todd': blip('Speech: Todd', 700),
  'speech-brenda': blip('Speech: Brenda', 520),
  'speech-kevin': blip('Speech: Kevin', 130),
  'speech-gary': blip('Speech: Gary', 380),
  'speech-nigel': blip('Speech: Nigel', 170),
  'speech-chip': blip('Speech: Chip', 440),
  'speech-caller': blip('Speech: someone on the phone', 300),
} as const satisfies Record<string, Recipe>;

export type SoundId = keyof typeof recipes;
export const soundIds = Object.keys(recipes) as readonly SoundId[];
