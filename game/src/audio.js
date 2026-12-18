// Tidefire Duels — WebAudio sound effects, synthesised live (no audio files).
//
// A tiny oscillator/noise kit: card plays thock, spells shimmer, hits crunch, heroes boom.
// The context is created lazily on the first user gesture (browser autoplay rules), and the
// mute toggle persists for the session. Screenshot scenes never initialise audio.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slide = 0, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.12, delay = 0, lowpass = 1200 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, { type: 'triangle', gain: 0.08 }); },
  play() { tone(220, 0.14, { type: 'triangle', gain: 0.18, slide: 160 }); noise(0.08, { gain: 0.05 }); },
  spell() { tone(880, 0.28, { type: 'sine', gain: 0.12, slide: 660 }); tone(1320, 0.34, { gain: 0.07, delay: 0.06 }); },
  hit() { noise(0.12, { gain: 0.16, lowpass: 900 }); tone(120, 0.12, { type: 'square', gain: 0.08, slide: -50 }); },
  heroHit() { noise(0.3, { gain: 0.22, lowpass: 500 }); tone(70, 0.35, { type: 'sine', gain: 0.24, slide: -30 }); },
  shield() { tone(1180, 0.16, { type: 'triangle', gain: 0.12 }); },
  death() { tone(320, 0.3, { type: 'sawtooth', gain: 0.07, slide: -220 }); },
  heal() { tone(523, 0.2, { gain: 0.1 }); tone(784, 0.26, { gain: 0.1, delay: 0.1 }); },
  turn() { tone(440, 0.12, { type: 'triangle', gain: 0.1 }); tone(587, 0.16, { type: 'triangle', gain: 0.1, delay: 0.09 }); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.14, delay: i * 0.14 })); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.12, delay: i * 0.17 })); },
  clash() { noise(0.45, { gain: 0.26, lowpass: 700 }); tone(55, 0.5, { type: 'sine', gain: 0.3, slide: -18 }); tone(880, 0.2, { type: 'square', gain: 0.05, slide: -500, delay: 0.03 }); },
  draft() { tone(587, 0.14, { type: 'triangle', gain: 0.12 }); tone(880, 0.2, { type: 'triangle', gain: 0.12, delay: 0.09 }); },
  error() { tone(160, 0.16, { type: 'square', gain: 0.07 }); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }
