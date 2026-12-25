import { NORMAL_VOLUME, changeSettings, getSave, isMuted } from '../save';
import { toast } from '../ui/Toast';
import { VARY, recipes, type Noise, type Recipe, type SoundId, type Tone } from './recipes';

type Speaker = { readonly context: BaseAudioContext; readonly noise: AudioBuffer; readonly out: AudioNode };
let audio: (Speaker & { readonly context: AudioContext }) | null = null;

function makeNoise(context: BaseAudioContext) {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Anything quieter than this goes out exactly as it is. */
const UNTOUCHED = 0.75;
/** Louder than this never happens, even with everything at once. */
const LOUDEST = 4;

/** Everything goes out through here. When sounds land on top of each other, the peaks are rounded off, so they never crackle. */
function makeOutput(context: BaseAudioContext): AudioNode {
  const room = 1 - UNTOUCHED;
  const shaper = context.createWaveShaper();
  shaper.curve = Float32Array.from({ length: 4001 }, (_, i) => {
    const level = (i / 2000 - 1) * LOUDEST;
    const over = Math.abs(level) - UNTOUCHED;
    return over <= 0 ? level : Math.sign(level) * (UNTOUCHED + room * Math.tanh(over / room));
  });
  // A curve only goes from -1 to 1, so what goes in is made smaller first.
  const input = context.createGain();
  input.gain.value = 1 / LOUDEST;
  input.connect(shaper).connect(context.destination);
  return input;
}

/** The page was closed or reloaded before sound could start, so there's nobody left to tell. */
function pageHasGone(error: unknown) {
  if (!(error instanceof DOMException)) throw error;
}

/** Browsers only allow sound after a tap or a key, so nothing exists until then. Phones also put it to sleep now and then. */
function wakeUp() {
  if (!audio) {
    const context = new AudioContext();
    audio = { context, noise: makeNoise(context), out: makeOutput(context) };
  }
  // A phone can leave this unanswered for good, so it's asked again on every tap until there's sound.
  if (audio.context.state !== 'running') void audio.context.resume().catch(pageHasGone);
}
export function listenForFirstTap() {
  // On a touch screen, a finger going down may not count as a tap yet. The click after it does.
  for (const kind of ['pointerdown', 'keydown', 'click'] as const) addEventListener(kind, wakeUp, { capture: true });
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

/** Fast enough to be over, slow enough not to click. */
const HUSH = 0.012;

/** Puts one recipe together. Returns a way to stop it before it's done. */
function make({ context, noise, out }: Speaker, recipe: Recipe, volume: number): () => void {
  const drift = recipe.vary ?? VARY;
  const pitch = 1 + (Math.random() * 2 - 1) * drift;
  const master = context.createGain();
  master.gain.value = volume;
  master.connect(out);
  for (const layer of recipe.layers) addLayer(context, noise, layer, pitch, master);
  return () => { master.gain.setTargetAtTime(0, context.currentTime, HUSH); };
}

/** Its clock stops while it's asleep, so everything asked for then would come out at once, very loudly. Only one sound can wait. */
let waitingSince = -1;

const nothingToStop = () => {};

/** Returns a way to stop it, for sounds that belong to something that can be put away. */
export function playSound(id: SoundId, share = 1): () => void {
  const { settings } = getSave();
  if (!audio || isMuted(settings) || document.hidden) return nothingToStop;
  const { context } = audio;
  if (context.state !== 'running') {
    if (context.currentTime === waitingSince) return nothingToStop;
    waitingSince = context.currentTime;
  }
  return make(audio, recipes[id], settings.volume * share);
}

export function switchSound() {
  const { settings } = getSave();
  const on = isMuted(settings);
  changeSettings(on ? { sound: true, volume: settings.volume || NORMAL_VOLUME } : { sound: false });
  toast(on ? 'Sound on' : 'Sound off');
  if (on) playSound('duck');
}
