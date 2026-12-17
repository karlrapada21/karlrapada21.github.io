/* ============================================================
   Audio — hourly island radio from the Soundtrack folder (the
   Animal Crossing: New Leaf clock) + tiny Web Audio UI blips.
   ============================================================ */

function hourLabel(h) {
  const ampm = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${ampm}`;
}

/** Maps an hour (0-23) to the matching Soundtrack file. */
export function trackForHour(hour) {
  const idx = String(14 + hour).padStart(3, '0');
  const label = hourLabel(hour);
  return { label, file: `Soundtrack/${idx} - Animal Crossing New Leaf (3DS) - ${label}.ogg` };
}

let audioEl = null;
let musicWanted = false;
let muted = false;
let currentHour = -1;
let fadeIv = null;
let audioCtx = null;
let master = null;

export const Audio = {
  get muted() {
    return muted;
  },
  get label() {
    return hourLabel(currentHour < 0 ? new Date().getHours() : currentHour);
  },
  get playing() {
    return !!audioEl && !audioEl.paused && !muted;
  },

  _setTrack(hour, autoplay) {
    const { file } = trackForHour(hour);
    currentHour = hour;
    if (!audioEl) {
      audioEl = new window.Audio();
      audioEl.loop = true;
      audioEl.preload = 'auto';
    }
    if (fadeIv) clearInterval(fadeIv);
    audioEl.pause();
    audioEl.src = encodeURI(file);
    audioEl.volume = 0;
    audioEl.load();
    if (autoplay) {
      audioEl
        .play()
        .then(() => fadeAudio(0.5, 1600))
        .catch(() => {
          /* autoplay blocked — Audio.kick() retries on first gesture */
        });
    }
  },

  /** call once from the Start button (inside a user gesture) */
  startMusic() {
    musicWanted = true;
    ensureCtx();
    const hour = new Date().getHours();
    if (currentHour !== hour || !audioEl) this._setTrack(hour, false);
    if (audioEl) {
      audioEl.volume = 0;
      audioEl
        .play()
        .then(() => fadeAudio(0.5, 1800))
        .catch(() => {});
    }
  },

  /** retry playback after any later user gesture */
  kick() {
    if (musicWanted && !muted && audioEl && audioEl.paused) {
      audioEl
        .play()
        .then(() => fadeAudio(0.5, 900))
        .catch(() => {});
    }
  },

  /** refresh the hourly track; returns true when it changed */
  tickHour() {
    const h = new Date().getHours();
    if (h === currentHour) return false;
    const autoplay = musicWanted && !muted;
    this._setTrack(h, autoplay);
    return true;
  },

  toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.32;
    if (audioEl) {
      if (muted) audioEl.pause();
      else if (musicWanted) {
        audioEl.volume = 0.5;
        audioEl.play().catch(() => {});
      }
    }
    return muted;
  },

  sfx(kind) {
    if (muted) return;
    ensureCtx();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime + 0.012;
    switch (kind) {
      case 'open':
        tone(659.25, now, 0.22, 0.12, 'triangle');
        tone(987.77, now + 0.07, 0.3, 0.1, 'sine');
        tone(1318.5, now + 0.14, 0.36, 0.05, 'sine');
        break;
      case 'close':
        tone(783.99, now, 0.16, 0.09, 'sine');
        tone(523.25, now + 0.07, 0.24, 0.09, 'sine');
        break;
      case 'pop':
        tone(880, now, 0.2, 0.1, 'triangle');
        tone(1318.5, now + 0.05, 0.22, 0.06, 'sine');
        break;
      case 'tick':
        tone(1567.98, now, 0.06, 0.045, 'sine');
        break;
      case 'step':
        tone(130 + Math.random() * 50, now, 0.07, 0.045, 'triangle');
        break;
      case 'chime':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, now + i * 0.09, 0.9, 0.11, 'sine'));
        break;
      case 'fanfare':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          tone(f, now + i * 0.11, 0.75, 0.11, 'triangle');
          tone(f * 2, now + i * 0.11, 0.45, 0.035, 'sine');
        });
        break;
      default:
        tone(660, now, 0.15, 0.06, 'sine');
    }
  },
};

function ensureCtx() {
  if (audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    audioCtx = new AC();
    master = audioCtx.createGain();
    master.gain.value = muted ? 0 : 0.32;
    master.connect(audioCtx.destination);
  } catch {
    audioCtx = null;
  }
}

function tone(freq, when, dur, gain, type = 'sine') {
  if (!audioCtx || !master) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, when);
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(gain, when + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.connect(g).connect(master);
  o.start(when);
  o.stop(when + dur + 0.04);
}

function fadeAudio(to, ms) {
  if (!audioEl) return;
  if (fadeIv) clearInterval(fadeIv);
  const from = audioEl.volume;
  const t0 = performance.now();
  fadeIv = setInterval(() => {
    if (!audioEl) return clearInterval(fadeIv);
    const k = Math.min(1, (performance.now() - t0) / Math.max(50, ms));
    if (!muted) audioEl.volume = Math.min(1, Math.max(0, from + (to - from) * k));
    if (k >= 1) clearInterval(fadeIv);
  }, 45);
}
