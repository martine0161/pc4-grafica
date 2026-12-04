/**
 * Lightweight procedural sound effects using Web Audio API (no external MP3s).
 */
export function createSoundEffects() {
  let ctx = null;

  function getContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration = 0.14, type = 'sine', gainPeak = 0.08, delay = 0) {
    const audio = getContext();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    playDiscover() {
      playTone(587.33, 0.16, 'triangle', 0.09, 0);
      playTone(880.0, 0.24, 'triangle', 0.09, 0.09);
    },
    playClick() {
      playTone(440, 0.08, 'sine', 0.05, 0);
    },
    playSuccess() {
      playTone(523.25, 0.14, 'triangle', 0.09, 0);
      playTone(659.25, 0.14, 'triangle', 0.09, 0.1);
      playTone(783.99, 0.28, 'triangle', 0.1, 0.2);
    },
    playError() {
      playTone(220, 0.18, 'sawtooth', 0.05, 0);
      playTone(185, 0.22, 'sawtooth', 0.05, 0.12);
    },
  };
}
