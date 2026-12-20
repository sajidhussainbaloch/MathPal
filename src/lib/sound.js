/**
 * Tiny positive-reinforcement sound effects (section 13's "sound on/off"
 * setting, section 12's dashboard toggle). Synthesized with the Web
 * Audio API rather than bundled audio files, so there's nothing to
 * fetch or ship. Browser-only and side-effecting -- not unit tested,
 * the same as every other real-audio/real-DOM concern in this project
 * (there's no browser available in this environment to verify sound
 * actually plays; the gating logic that decides *whether* to call
 * these lives in Practice.jsx, which is what's tested).
 */

let sharedContext;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  sharedContext ??= new Ctx();
  return sharedContext;
}

function playTone(frequency, durationMs, startDelayMs = 0) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;
  gain.gain.value = 0.15;
  oscillator.connect(gain);
  gain.connect(ctx.destination);

  const startTime = ctx.currentTime + startDelayMs / 1000;
  oscillator.start(startTime);
  oscillator.stop(startTime + durationMs / 1000);
}

/** A short, cheerful chime for a correct answer. */
export function playCorrectChime() {
  playTone(880, 150);
}

/** A two-note rising chime for leveling up a skill. */
export function playLevelUpChime() {
  playTone(880, 120);
  playTone(1175, 150, 130);
}
