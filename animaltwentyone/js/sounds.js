// All sounds are made with the Web Audio API, so there are no audio files.
let context;
let enabled = true;

export const setSoundEnabled = (value) => { enabled = value; };

/** Browsers only allow sound after a click, so call this from click handlers. */
export function unlockSound() {
  context ??= new AudioContext();
  if (context.state === "suspended") context.resume();
}

const ready = () => enabled && context;

function note(frequency, start, length, { type = "triangle", volume = 0.2, slideTo, wobble = 0 } = {}) {
  const at = context.currentTime + start;
  const oscillator = context.createOscillator();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, at);
  if (slideTo) oscillator.frequency.linearRampToValueAtTime(slideTo, at + length);

  filter.type = "lowpass";
  filter.frequency.value = type === "sawtooth" ? 900 : 6000;

  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);

  if (wobble) {
    const lfo = context.createOscillator();
    const depth = context.createGain();
    lfo.frequency.value = 6;
    depth.gain.value = wobble;
    lfo.connect(depth).connect(oscillator.frequency);
    lfo.start(at);
    lfo.stop(at + length);
  }

  oscillator.connect(filter).connect(gain).connect(context.destination);
  oscillator.start(at);
  oscillator.stop(at + length);
}

/** Short swish: a burst of noise swept through a band-pass filter. */
export function playSwish() {
  if (!ready()) return;
  const length = 0.2;
  const at = context.currentTime;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const source = context.createBufferSource();
  source.buffer = buffer;

  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(900, at);
  filter.frequency.exponentialRampToValueAtTime(5000, at + length);

  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.9, at + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);

  source.connect(filter).connect(gain).connect(context.destination);
  source.start(at);
}

/** Happy fanfare that climbs and ends on a chord. */
export function playWin() {
  if (!ready()) return;
  [523, 659, 784].forEach((f, i) => note(f, i * 0.12, 0.2));
  [1047, 1319, 1568].forEach((f) => note(f, 0.38, 0.8, { volume: 0.13 }));
  [2093, 2637, 3136].forEach((f, i) => note(f, 0.55 + i * 0.09, 0.25, { type: "sine", volume: 0.07 }));
}

/** Sad "wah, wah, wah, waaah". */
export function playLose() {
  if (!ready()) return;
  [294, 277, 262].forEach((f, i) =>
    note(f, i * 0.32, 0.3, { type: "sawtooth", slideTo: f * 0.96, volume: 0.22 }));
  note(247, 0.96, 1.0, { type: "sawtooth", slideTo: 220, volume: 0.22, wobble: 7 });
}

/** Neutral double "ding" for a tie. */
export function playTie() {
  if (!ready()) return;
  note(587, 0, 0.25, { type: "sine" });
  note(587, 0.22, 0.4, { type: "sine" });
}
