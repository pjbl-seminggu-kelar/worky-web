let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedCtx ??= new Ctor();
    return sharedCtx;
  } catch {
    return null;
  }
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    /* Ignore autoplay restrictions */
  }
}

function playTone(frequency: number, durationMs: number, delayMs = 0, gainValue = 0.14) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    const start = ctx.currentTime + delayMs / 1000;
    const stop = start + durationMs / 1000;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(stop + 0.02);
  } catch {
    /* Audio playback is optional enhancement */
  }
}

export function playCountdownTick(finalTick = false) {
  playTone(finalTick ? 660 : 520, 90, 0, 0.12);
}

export function playReadyStart() {
  playTone(660, 110, 0, 0.15);
  playTone(880, 170, 115, 0.16);
}

export function playRepValid() {
  playTone(784, 90, 0, 0.14);
  playTone(1046.5, 130, 95, 0.15);
}

export function playRepInvalid() {
  playTone(330, 110, 0, 0.13);
  playTone(262, 150, 115, 0.13);
}
