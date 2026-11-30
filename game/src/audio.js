// Synthesised sound, no audio files: a tiny WebAudio kit (chop, pickup, craft, bite, growl,
// hurt, eat) built from oscillators and filtered noise. It starts on the first user gesture,
// so a silent screenshot run never touches it.

let context = null;
let master = null;

export function ensureAudio() {
  if (context) {
    if (context.state === 'suspended') void context.resume();
    return;
  }
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.16;
    master.connect(context.destination);
  } catch {
    context = null;
  }
}

function tone(freq, seconds, type, slideTo) {
  if (!context || !master) return;
  const now = context.currentTime;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  gain.gain.setValueAtTime(0.9, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

function noise(seconds, filterFreq) {
  if (!context || !master) return;
  const now = context.currentTime;
  const length = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.7, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(now);
}

export const sfx = {
  chop() {
    noise(0.09, 900);
    tone(140, 0.08, 'square', 70);
  },
  pickup() {
    tone(660, 0.09, 'sine', 990);
  },
  craft() {
    tone(330, 0.1, 'triangle');
    setTimeout(() => tone(495, 0.12, 'triangle'), 90);
  },
  hurt() {
    tone(220, 0.22, 'sawtooth', 90);
    noise(0.15, 500);
  },
  eat() {
    tone(520, 0.07, 'sine', 700);
    setTimeout(() => tone(620, 0.08, 'sine', 760), 80);
  },
  growl() {
    tone(85, 0.5, 'sawtooth', 55);
    noise(0.4, 300);
  },
  wolfDie() {
    tone(300, 0.3, 'sawtooth', 60);
  },
  click() {
    tone(880, 0.05, 'sine');
  },
};
