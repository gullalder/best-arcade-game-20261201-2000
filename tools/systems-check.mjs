import assert from 'node:assert/strict';
import { createFlight, updateFlight, multiplier } from '../game/world.js';
const quiet = () => {}, still = { x: 0, y: 0, pointer: null };
function run() { const s = createFlight(); s.mode = 'play'; s.spawn = s.coreSpawn = s.powerSpawn = 100; return s; }
function item(s, kind, x = s.player.x, y = s.player.y, r = 12) { s.objects.push({ kind, x, y, r, speed: 0, vx: 0, rotation: 0, spin: 0 }); }
const chain = run();
for (let i = 0; i < 9; i++) { item(chain, 'core'); updateFlight(chain, .01, still, quiet); }
assert.equal(chain.cores, 9); assert.equal(multiplier(chain), 4); assert.ok(chain.score > 1500);
updateFlight(chain, 3.9, still, quiet); assert.equal(multiplier(chain), 1);
const defense = run(); item(defense, 'shield'); updateFlight(defense, .01, still, quiet); assert.ok(defense.shield > 0);
item(defense, 'rock'); updateFlight(defense, .01, still, quiet); assert.equal(defense.hull, 3); assert.equal(defense.shield, 0);
item(defense, 'rock'); updateFlight(defense, .01, still, quiet); assert.equal(defense.hull, 3);
defense.invulnerable = 0; updateFlight(defense, .01, still, quiet); assert.equal(defense.hull, 2);
for (let i = 0; i < 2; i++) { defense.invulnerable = 0; item(defense, 'rock'); updateFlight(defense, .01, still, quiet); }
assert.equal(defense.mode, 'over');
const slow = run(), normal = run(); item(slow, 'slow'); updateFlight(slow, .01, still, quiet);
for (const s of [slow, normal]) { item(s, 'rock', 200, 100); s.objects[0].speed = 1; updateFlight(s, 1, { x: 1, y: 0 }, quiet); }
assert.ok(slow.objects[0].y < normal.objects[0].y); assert.equal(slow.player.x, normal.player.x);
const near = run(); item(near, 'rock', near.player.x + 45, near.player.y, 20); updateFlight(near, .01, still, quiet); updateFlight(near, .01, still, quiet); assert.equal(near.nearMisses, 1);
const progression = run(); progression.time = 17.99; updateFlight(progression, .02, still, quiet); assert.equal(progression.wave, 2);
progression.mode = 'pause'; const before = JSON.stringify(progression); updateFlight(progression, 1, still, quiet); assert.equal(JSON.stringify(progression), before);
console.log('PASS: core chains, combo decay, shield absorption, invulnerability, hull/game over, slow motion, equal steering speed, one-time near misses, waves, pause.');
