import { createFlight, updateFlight, multiplier, sectorNames } from './world.js';
import { renderFlight } from './render.js';
import { playSound, toggleSound } from './audio.js';
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
let flight = createFlight(), best = 0, previous = 0, ambient = 0;
try { best = Number(localStorage.getItem('neon-drift-best')) || 0; } catch { /* Session memory remains available. */ }
const keys = new Set();
const input = { x: 0, y: 0, pointer: null };
const pad = n => Math.floor(n).toString().padStart(6, '0');
function startFlight() {
  flight = createFlight(); flight.mode = 'play'; keys.clear(); input.pointer = null;
  $('title-screen').hidden = true; $('end-screen').hidden = true; $('pause-screen').hidden = true;
  $('pause').textContent = 'Ⅱ PAUSE'; canvas.focus(); playSound('wave'); syncHud();
}
function pauseFlight() {
  if (!['play', 'pause'].includes(flight.mode)) return;
  flight.mode = flight.mode === 'play' ? 'pause' : 'play';
  $('pause-screen').hidden = flight.mode !== 'pause'; keys.clear(); input.pointer = null;
  $('pause').textContent = flight.mode === 'pause' ? '▶ RESUME' : 'Ⅱ PAUSE';
  syncHud();
}
function finishFlight() {
  best = Math.max(best, Math.floor(flight.score));
  try { localStorage.setItem('neon-drift-best', String(best)); } catch { /* Best stays in memory. */ }
  $('final-score').textContent = pad(flight.score); $('best-score').textContent = pad(best);
  $('final-wave').textContent = String(flight.wave).padStart(2, '0');
  $('end-message').textContent = `${flight.cores} cores secured · ${flight.nearMisses} close calls · ×${flight.maxCombo} peak chain`;
  $('end-screen').hidden = false; input.pointer = null; keys.clear();
}
function syncHud() {
  $('score').textContent = pad(flight.score); $('combo').textContent = '×'+multiplier(flight);
  $('combo-bar').style.width = (flight.comboTime / 3.8 * 100)+'%';
  $('wave').innerHTML = String(flight.wave).padStart(2, '0')+' <small>/ '+sectorNames[Math.min(4, flight.wave - 1)]+'</small>';
  $('hull').textContent = Array.from({ length: 3 }, (_, i) => i < flight.hull ? '▰' : '▱').join(' ');
  $('best').textContent = 'BEST '+pad(best);
  $('status').textContent = { title: 'AWAITING PILOT', play: 'DRIFT ENGINE ONLINE', pause: 'SIGNAL HELD', over: 'SIGNAL LOST' }[flight.mode];
  $('effect').textContent = flight.slow ? 'TIME DILATION / '+flight.slow.toFixed(1)+'s' : flight.shield ? 'SHIELD ACTIVE / '+flight.shield.toFixed(1)+'s' : 'SKIM DEBRIS. CHAIN CORES.';
}
$('start').onclick = startFlight; $('restart').onclick = startFlight; $('resume').onclick = pauseFlight; $('pause').onclick = pauseFlight;
$('sound').onclick = () => { const on = toggleSound(); $('sound').textContent = 'SOUND '+(on ? 'ON' : 'OFF'); $('sound').setAttribute('aria-pressed', String(on)); };
window.addEventListener('keydown', event => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter'].includes(event.key)) event.preventDefault();
  if (event.repeat) return;
  const key = event.key.toLowerCase(); keys.add(key);
  if (key === 'enter' && ['title', 'over'].includes(flight.mode)) startFlight();
  else if (key === 'p' || key === 'escape') pauseFlight();
});
window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => { keys.clear(); if (flight.mode === 'play') pauseFlight(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && flight.mode === 'play') pauseFlight(); });
function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  input.pointer = { x: (event.clientX - rect.left) * 1120 / rect.width, y: (event.clientY - rect.top) * 580 / rect.height };
}
canvas.addEventListener('pointerdown', event => { if (flight.mode !== 'play') return; canvas.setPointerCapture(event.pointerId); pointerPosition(event); });
canvas.addEventListener('pointermove', event => { if (canvas.hasPointerCapture(event.pointerId)) pointerPosition(event); });
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, () => input.pointer = null);
function frame(now) {
  const dt = Math.min(.035, (now - previous) / 1000 || 0); previous = now; ambient += dt;
  input.x = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
  input.y = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
  const before = flight.mode; updateFlight(flight, dt, input, playSound);
  if (before === 'play' && flight.mode === 'over') finishFlight();
  renderFlight(ctx, flight, ambient); syncHud(); requestAnimationFrame(frame);
}
// Read-only telemetry is useful for verifying a real browser run without changing game state.
Object.defineProperty(window, 'neonTelemetry', { get: () => ({ mode: flight.mode, score: Math.floor(flight.score), wave: flight.wave, hull: flight.hull, combo: multiplier(flight), objects: flight.objects.map(o => ({ kind: o.kind, x: o.x, y: o.y, radius: o.r })), player: { ...flight.player }, shield: flight.shield, slow: flight.slow, time: flight.time, cores: flight.cores, nearMisses: flight.nearMisses }) });
syncHud(); requestAnimationFrame(frame);
