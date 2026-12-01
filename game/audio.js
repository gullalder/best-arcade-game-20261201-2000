// Small synthesized instrument: no samples, downloads, or sound until the pilot opts in.
let context, enabled = false;
export function toggleSound() {
  enabled = !enabled;
  if (enabled) { context ??= new (window.AudioContext || window.webkitAudioContext)(); context.resume(); }
  return enabled;
}
export function playSound(kind, combo = 1) {
  if (!enabled || !context) return;
  const notes = { core: [480 + combo * 65, .1, 'sine'], hit: [75, .22, 'sawtooth'], near: [850, .06, 'triangle'], shield: [320, .25, 'sine'], slow: [190, .4, 'triangle'], wave: [540, .3, 'sine'], over: [110, .5, 'triangle'] };
  const [frequency, duration, type] = notes[kind] || notes.core;
  const oscillator = context.createOscillator(), gain = context.createGain();
  oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, context.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(frequency * (kind === 'hit' || kind === 'over' ? .25 : 1.4), context.currentTime + duration);
  gain.gain.setValueAtTime(.0001, context.currentTime); gain.gain.exponentialRampToValueAtTime(.045, context.currentTime + .008);
  gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + duration);
  oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + duration);
}
