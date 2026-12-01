// Bloomstead — a tiny WebAudio synth. No audio files, no network.
// Every sound is a short oscillator blip; the context is created lazily on
// the first user gesture, and every call is guarded so silence never throws.

let ctx = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch (e) {
    ctx = null;
  }
  return ctx;
}

function blip(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  } catch (e) {
    // Sound is garnish; a failure here must never break the game.
  }
}

export const sfx = {
  unlock() { ensure(); },
  till() { blip(140, 0.09, 'triangle', 0.14, 90); },
  sow() { blip(520, 0.08, 'sine', 0.10, 700); },
  water() { blip(900, 0.16, 'sine', 0.07, 420); },
  harvest() { blip(660, 0.12, 'triangle', 0.13, 990); },
  coin() { blip(1180, 0.10, 'square', 0.06, 1560); blip(1560, 0.14, 'square', 0.05, 2100); },
  pest() { blip(300, 0.12, 'sawtooth', 0.07, 160); },
  season() { blip(392, 0.18, 'triangle', 0.11, 523); blip(523, 0.22, 'triangle', 0.10, 659); },
  level() { blip(523, 0.12, 'triangle', 0.11, 784); blip(784, 0.2, 'triangle', 0.10, 1046); },
  wilt() { blip(220, 0.25, 'sawtooth', 0.06, 110); },
  buy() { blip(880, 0.09, 'sine', 0.10, 1174); },
  refill() { blip(500, 0.2, 'sine', 0.08, 900); },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  get muted() { return muted; },
};
