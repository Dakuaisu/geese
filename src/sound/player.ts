import { getSave } from '../save';
import { VARY, recipes, type Noise, type Recipe, type SoundId, type Tone } from './recipes';

let audio: { readonly context: AudioContext; readonly noise: AudioBuffer } | null = null;

function makeNoise(context: AudioContext) {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Browsers only allow sound after a tap or a key, so nothing exists until then. */
function wakeUp() {
  if (!audio) {
    const context = new AudioContext();
    audio = { context, noise: makeNoise(context) };
  }
  if (audio.context.state === 'suspended') void audio.context.resume();
}
export function listenForFirstTap() {
  addEventListener('pointerdown', wakeUp, { capture: true });
  addEventListener('keydown', wakeUp, { capture: true });
}

const isNoise = (layer: Tone | Noise): layer is Noise => 'noise' in layer;

function sweep(param: AudioParam, { from, via, to }: { from: number; via?: number; to?: number }, start: number, length: number) {
  param.setValueAtTime(from, start);
  if (via !== undefined) param.linearRampToValueAtTime(via, start + length / 2);
  if (to !== undefined) param.linearRampToValueAtTime(to, start + length);
}

export function playSound(id: SoundId) {
  const { sound, volume } = getSave().settings;
  if (!audio || !sound || volume === 0 || document.hidden) return;
  const { context, noise } = audio;
  const recipe: Recipe = recipes[id];
  const drift = recipe.vary ?? VARY;
  const pitch = 1 + (Math.random() * 2 - 1) * drift;
  const master = context.createGain();
  master.gain.value = volume;
  master.connect(context.destination);

  for (const layer of recipe.layers) {
    const start = context.currentTime + (layer.at ?? 0);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.linearRampToValueAtTime(layer.gain, start + (layer.attack ?? 0.002));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + layer.length);
    envelope.connect(master);

    let into: AudioNode = envelope;
    if (layer.filter) {
      const filter = context.createBiquadFilter();
      filter.type = layer.filter.type;
      filter.Q.value = layer.filter.q ?? 1;
      sweep(filter.frequency, layer.filter, start, layer.length);
      filter.connect(envelope);
      into = filter;
    }
    if (isNoise(layer)) {
      const source = context.createBufferSource();
      source.buffer = noise;
      source.playbackRate.value = pitch;
      source.connect(into);
      source.start(start, Math.random() * 0.4);
      source.stop(start + layer.length);
      continue;
    }
    const source = context.createOscillator();
    source.type = layer.wave;
    sweep(source.frequency, { from: layer.from * pitch, ...(layer.via && { via: layer.via * pitch }), ...(layer.to && { to: layer.to * pitch }) }, start, layer.length);
    if (layer.wobble) {
      const wobble = context.createOscillator();
      const depth = context.createGain();
      wobble.frequency.value = 14;
      depth.gain.value = layer.wobble;
      wobble.connect(depth).connect(source.frequency);
      wobble.start(start);
      wobble.stop(start + layer.length);
    }
    source.connect(into);
    source.start(start);
    source.stop(start + layer.length);
  }
}
