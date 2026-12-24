import { getSave } from '../save';
import { VARY, recipes, type Noise, type Recipe, type SoundId, type Tone } from './recipes';

let audio: { readonly context: AudioContext; readonly noise: AudioBuffer } | null = null;

export function makeNoise(context: BaseAudioContext) {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

/** The page was closed or reloaded before sound could start, so there's nobody left to tell. */
function pageHasGone(error: unknown) {
  if (!(error instanceof DOMException)) throw error;
}

let waking = false;
/** Browsers only allow sound after a tap or a key, so nothing exists until then. Phones also put it to sleep now and then. */
function wakeUp() {
  if (!audio) {
    const context = new AudioContext();
    audio = { context, noise: makeNoise(context) };
  }
  if (waking || audio.context.state === 'running') return;
  waking = true;
  void audio.context.resume().catch(pageHasGone).finally(() => { waking = false; });
}
export function listenForFirstTap() {
  addEventListener('pointerdown', wakeUp, { capture: true });
  addEventListener('keydown', wakeUp, { capture: true });
}

/** Where a fade ends, compared to where it started. The last few milliseconds go to nothing, so it doesn't click. */
const QUIET = 0.02;
const CLICK = 0.003;

const isNoise = (layer: Tone | Noise): layer is Noise => 'noise' in layer;

function sweep(param: AudioParam, { from, via, to }: { from: number; via?: number; to?: number }, start: number, length: number) {
  param.setValueAtTime(from, start);
  if (via !== undefined) param.linearRampToValueAtTime(via, start + length / 2);
  if (to !== undefined) param.linearRampToValueAtTime(to, start + length);
}

function addLayer(context: BaseAudioContext, noise: AudioBuffer, layer: Tone | Noise, pitch: number, out: AudioNode) {
  const start = context.currentTime + (layer.at ?? 0);
  const end = start + layer.length;
  const envelope = context.createGain();
  const risen = start + (layer.attack ?? 0.002);
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(layer.gain, risen);
  envelope.gain.setValueAtTime(layer.gain, Math.max(risen, start + layer.length * (layer.hold ?? 0)));
  envelope.gain.exponentialRampToValueAtTime(layer.gain * QUIET, end - CLICK);
  envelope.gain.linearRampToValueAtTime(0, end);
  envelope.connect(out);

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
    source.loop = true;
    source.playbackRate.value = pitch;
    source.connect(into);
    source.start(start, Math.random() * 0.4);
    source.stop(end);
    return;
  }
  const source = context.createOscillator();
  source.type = layer.wave;
  const tuned = (hertz: number) => hertz * pitch;
  sweep(source.frequency, { from: tuned(layer.from), ...(layer.via && { via: tuned(layer.via) }), ...(layer.to && { to: tuned(layer.to) }) }, start, layer.length);
  if (layer.wobble) {
    const wobble = context.createOscillator();
    const depth = context.createGain();
    wobble.frequency.value = 14;
    depth.gain.value = layer.wobble;
    wobble.connect(depth).connect(source.frequency);
    wobble.start(start);
    wobble.stop(end);
  }
  source.connect(into);
  source.start(start);
  source.stop(end);
}

/** Puts one recipe together. Works on a real speaker and on an offline recording. */
export function make(context: BaseAudioContext, noise: AudioBuffer, recipe: Recipe, volume: number) {
  const drift = recipe.vary ?? VARY;
  const pitch = 1 + (Math.random() * 2 - 1) * drift;
  const master = context.createGain();
  master.gain.value = volume;
  master.connect(context.destination);
  for (const layer of recipe.layers) addLayer(context, noise, layer, pitch, master);
}

export function playSound(id: SoundId, share = 1) {
  const { sound, volume } = getSave().settings;
  if (!audio || !sound || volume === 0 || document.hidden) return;
  make(audio.context, audio.noise, recipes[id], volume * share);
}
