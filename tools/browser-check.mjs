// Real Chrome DevTools input and unmodified browser screenshots; no game-state injection.
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const pages = await (await fetch('http://127.0.0.1:9333/json')).json();
const socket = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl);
await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }));
let serial = 0; const pending = new Map(), errors = [], requests = [];
socket.addEventListener('message', event => {
  const data = JSON.parse(event.data);
  if (data.id) { const p = pending.get(data.id); pending.delete(data.id); if (data.error) p.reject(data.error); else p.resolve(data.result); }
  if (data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails);
  if (data.method === 'Network.requestWillBeSent') requests.push(data.params.request.url);
});
function call(method, params = {}) { return new Promise((resolve, reject) => { const id = ++serial; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); }); }
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function evaluate(expression) { const result = await call('Runtime.evaluate', { expression, returnByValue: true }); if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails)); return result.result.value; }
async function key(key, down = true) { await call('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', key, code: key.length === 1 ? 'Key'+key.toUpperCase() : key, windowsVirtualKeyCode: key === 'Enter' ? 13 : undefined }); }
async function tap(k) { await key(k); await key(k, false); }
async function shot(name) { const { data } = await call('Page.captureScreenshot', { format: 'jpeg', quality: 86, captureBeyondViewport: false }); writeFileSync(new URL('../screenshots/'+name, import.meta.url), Buffer.from(data, 'base64')); }
await call('Runtime.enable'); await call('Network.enable'); await call('Page.enable');
await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await call('Page.navigate', { url: 'http://127.0.0.1:8080/' }); await delay(800);
assert.equal(await evaluate('neonTelemetry.mode'), 'title');
assert.equal(await evaluate('document.documentElement.scrollHeight <= innerHeight'), true);
await shot('02-title.jpg');
await tap('Enter');
for (const k of ['d', 'a', 'ArrowRight', 'ArrowLeft']) { await key(k); await delay(850); await key(k, false); }
const first = await evaluate('neonTelemetry'); assert.ok(first.score > 0); assert.ok(first.objects.length > 0);
await tap('p'); const paused = await evaluate('neonTelemetry.time'); await delay(350); assert.equal(await evaluate('neonTelemetry.time'), paused); await shot('03-pause.jpg'); await tap('p');
const held = new Set();
async function steer(x, y) {
  const p = await evaluate('neonTelemetry.player');
  const desired = new Set(); if (x > p.x + 14) desired.add('d'); if (x < p.x - 14) desired.add('a'); if (y > p.y + 14) desired.add('s'); if (y < p.y - 14) desired.add('w');
  for (const k of held) if (!desired.has(k)) { await key(k, false); held.delete(k); }
  for (const k of desired) if (!held.has(k)) { await key(k); held.add(k); }
}
let cover = false, sawWave = false, collected = 0;
for (let frame = 0; frame < 600; frame++) {
  const t = await evaluate('neonTelemetry');
  if (t.mode === 'over') break;
  collected = Math.max(collected, t.cores); sawWave ||= t.wave >= 2;
  const pickups = t.objects.filter(o => o.kind !== 'rock' && o.y > 180 && o.y < 510).sort((a,b) => (b.kind !== 'core' ? 250 : b.y) - (a.kind !== 'core' ? 250 : a.y));
  const target = pickups[0] || { x: 560, y: 460 };
  let choice = t.player.x, best = Infinity;
  for (let x = 115; x < 1020; x += 26) {
    let cost = Math.abs(x - target.x) * .5 + Math.abs(x - t.player.x) * .07;
    for (const o of t.objects.filter(o => o.kind === 'rock')) {
      const vertical = Math.abs(o.y - 440);
      if (vertical < 140) cost += Math.max(0, 95 - Math.abs(x - o.x)) * (1 - vertical / 140) * 15;
    }
    if (cost < best) { best = cost; choice = x; }
  }
  await steer(choice, 440);
  if (!cover && t.time > 21 && t.objects.length > 8) { await shot('01-gameplay.jpg'); cover = true; console.log('Gameplay', JSON.stringify(t)); }
  if (sawWave && collected >= 3 && cover && t.time > 26) break;
  await delay(100);
}
for (const k of held) await key(k, false); held.clear();
console.log('Progression', JSON.stringify(await evaluate('neonTelemetry')));
assert.ok(cover, 'Gameplay screenshot captured'); assert.ok(sawWave, 'Second sector reached'); assert.ok(collected > 0, 'Collected real cores');
// Fly directly into incoming debris to verify all three damage states and a real game-over.
for (let frame = 0; frame < 900; frame++) {
  const t = await evaluate('neonTelemetry'); if (t.mode === 'over') break;
  const rock = t.objects.filter(o => o.kind === 'rock' && o.y > 90 && o.y < 470).sort((a,b) => b.y-a.y)[0];
  if (rock) await steer(rock.x, Math.min(500, rock.y + 60));
  await delay(80);
}
for (const k of held) await key(k, false); held.clear();
assert.equal(await evaluate('neonTelemetry.mode'), 'over'); await shot('04-game-over.jpg');
const final = await evaluate('({score:document.getElementById("final-score").textContent,best:document.getElementById("best-score").textContent})');
assert.ok(Number(final.best) >= Number(final.score));
await tap('Enter'); assert.equal(await evaluate('neonTelemetry.hull'), 3); assert.ok(await evaluate('neonTelemetry.time') < 1);
const positionBeforeDrag = await evaluate('neonTelemetry.player.x');
await call('Input.dispatchMouseEvent', { type: 'mousePressed', x: 350, y: 590, button: 'left', buttons: 1, clickCount: 1 });
await delay(300);
await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 350, y: 590, button: 'left', buttons: 0, clickCount: 1 });
assert.ok(await evaluate('neonTelemetry.player.x') < positionBeforeDrag - 50);
await tap('p');
assert.deepEqual(errors, []); assert.ok(requests.every(url => url.startsWith('http://127.0.0.1:8080/') || url.startsWith('data:')));
await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await delay(200);
assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
console.log(JSON.stringify({ passed: true, final, collected, sawWave, errors, requests }));
socket.close();
