// Harbour Lights Cup — synthesized sound, WebAudio only, no audio files.
// Whistle, kick thump, goal cheer and UI clicks are all oscillators +
// filtered noise built at runtime. Created lazily on the first user
// gesture so browsers allow it; silent until then.

export function createAudio() {
  return { ctx: null, enabled: false, cheerNodes: [] };
}

export function unlockAudio(audio) {
  if (audio.ctx) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
    audio.enabled = true;
  } catch {
    audio.enabled = false;
  }
}

function tone(audio, freq, dur, type, gain, when = 0, slideTo = null) {
  if (!audio.enabled || !audio.ctx) return;
  const ctx = audio.ctx;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(audio, dur, gain, filterFreq, when = 0) {
  if (!audio.enabled || !audio.ctx) return;
  const ctx = audio.ctx;
  const t0 = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.8;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + dur);
}

export function playWhistle(audio, blows = 1) {
  for (let i = 0; i < blows; i++) {
    tone(audio, 2350, 0.28, 'square', 0.05, i * 0.32);
    tone(audio, 2480, 0.28, 'square', 0.03, i * 0.32);
  }
}

export function playKick(audio) {
  tone(audio, 160, 0.09, 'sine', 0.22, 0, 55);
  noiseBurst(audio, 0.05, 0.1, 900);
}

export function playGoalCheer(audio) {
  noiseBurst(audio, 1.4, 0.16, 1200);
  noiseBurst(audio, 1.1, 0.1, 2400, 0.1);
  tone(audio, 523, 0.16, 'triangle', 0.08, 0.05);
  tone(audio, 659, 0.16, 'triangle', 0.08, 0.2);
  tone(audio, 784, 0.3, 'triangle', 0.09, 0.35);
}

export function playClick(audio) {
  tone(audio, 880, 0.06, 'triangle', 0.07);
}

export function playBounce(audio) {
  tone(audio, 220, 0.05, 'sine', 0.06, 0, 140);
}
