export const WIDTH = 1120, HEIGHT = 580;
export const sectorNames = ['THE BREACH', 'CROSSCURRENT', 'GLASS STORM', 'REDLINE', 'EVENT HORIZON'];
export function createFlight() {
  return { mode: 'title', time: 0, score: 0, hull: 3, wave: 1, chain: 0, comboTime: 0,
    player: { x: 560, y: 450 }, objects: [], particles: [], texts: [], trail: [],
    spawn: .4, coreSpawn: .2, powerSpawn: 6, shield: 0, slow: 0, invulnerable: 0,
    shake: 0, flash: 0, nearMisses: 0, cores: 0, maxCombo: 1, banner: 2.5, sequence: 0 };
}
export const multiplier = s => Math.min(8, 1 + Math.floor(s.chain / 3));
const random = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function burst(s, x, y, color, count = 16) {
  for (let i = 0; i < count; i++) {
    const angle = random(0, Math.PI * 2), speed = random(35, 200);
    s.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: random(.25, .7), color });
  }
}
function announce(s, x, y, text, color) { s.texts.push({ x, y, text, color, life: 1.2 }); }
function makeRock(s, x, y, radius, vx = 0) {
  s.objects.push({ kind: 'rock', x, y, r: radius, vx, speed: random(.9, 1.15), rotation: random(0, 6), spin: random(-1, 1), grazed: false });
}
function spawnPattern(s) {
  const sequence = s.sequence++ % 4;
  if (sequence === 2) {
    const gap = random(260, 860);
    for (let x = 140; x < 1030; x += 82) {
      if (Math.abs(x - gap) > 130) makeRock(s, x, -50, 28);
    }
    s.objects.push({ kind: 'core', x: gap, y: -70, r: 10, speed: 1, vx: 0 });
  } else {
    const count = Math.min(6, 2 + Math.floor(s.wave / 2));
    for (let i = 0; i < count; i++) {
      const x = 140 + (i + .5) * 840 / count + random(-70, 70);
      makeRock(s, clamp(x, 120, 1000), -40 - i * 55, random(18, 32), sequence === 3 ? random(-36, 36) : 0);
    }
  }
}
export function updateFlight(s, dt, input, sound) {
  if (s.mode !== 'play') return;
  s.time += dt;
  s.score += dt * (12 + s.wave * 2);
  const nextWave = 1 + Math.floor(s.time / 18);
  if (nextWave > s.wave) { s.wave = nextWave; s.banner = 3; sound('wave'); }
  for (const key of ['comboTime', 'shield', 'slow', 'invulnerable', 'shake', 'flash', 'banner']) s[key] = Math.max(0, s[key] - dt);
  if (!s.comboTime) s.chain = 0;
  const p = s.player;
  let dx = input.x, dy = input.y;
  const length = Math.hypot(dx, dy);
  if (length > 1) { dx /= length; dy /= length; }
  if (input.pointer && !length) {
    const deltaX = input.pointer.x - p.x, deltaY = input.pointer.y - p.y;
    const distance = Math.hypot(deltaX, deltaY), step = Math.min(distance, 470 * dt);
    if (distance > 1) { p.x += deltaX / distance * step; p.y += deltaY / distance * step; }
  } else { p.x += dx * 420 * dt; p.y += dy * 420 * dt; }
  p.x = clamp(p.x, 105, 1015); p.y = clamp(p.y, 65, 530);
  s.trail.push({ x: p.x, y: p.y + 15, life: .28 });
  const factor = s.slow ? .43 : 1;
  const speed = Math.min(430, 150 + s.wave * 22);
  s.spawn -= dt * factor; s.coreSpawn -= dt * factor; s.powerSpawn -= dt;
  if (s.spawn <= 0) { spawnPattern(s); s.spawn = Math.max(.55, 1.65 - s.wave * .09); }
  if (s.coreSpawn <= 0) {
    const x = 560 + Math.sin(s.time * .52) * 330;
    s.objects.push({ kind: 'core', x, y: -20, r: 10, vx: 0, speed: 1 });
    s.coreSpawn = .47;
  }
  if (s.powerSpawn <= 0) {
    const kind = Math.floor(s.time / 9) % 2 ? 'slow' : 'shield';
    s.objects.push({ kind, x: random(220, 900), y: -25, r: 16, vx: 0, speed: .8 });
    s.powerSpawn = 9;
  }
  for (const o of s.objects) {
    o.y += speed * o.speed * factor * dt; o.x += o.vx * factor * dt;
    o.rotation = (o.rotation || 0) + (o.spin || 0) * dt;
    if (o.x < 110 || o.x > 1010) o.vx *= -1;
    const distance = Math.hypot(o.x - p.x, o.y - p.y);
    if (o.kind === 'rock') {
      if (distance < o.r + 10 && !s.invulnerable) {
        o.dead = true; s.invulnerable = 1.6; s.shake = .22;
        if (s.shield) { s.shield = 0; burst(s, p.x, p.y, '#74b8ff', 32); announce(s, p.x, p.y - 30, 'SHIELD SAVED YOU', '#74b8ff'); sound('shield'); }
        else {
          s.hull--; s.chain = 0; s.comboTime = 0; s.flash = .16;
          burst(s, p.x, p.y, '#ff6b7c', 30); sound('hit');
          announce(s, p.x, p.y - 30, 'HULL −1', '#ff6b7c');
          if (s.hull <= 0) { s.mode = 'over'; burst(s, p.x, p.y, '#a1ffda', 50); sound('over'); }
        }
      } else if (!o.grazed && !s.invulnerable && distance < o.r + 37 && distance > o.r + 15) {
        o.grazed = true; s.nearMisses++; s.score += 75 * multiplier(s);
        announce(s, p.x, p.y - 35, 'CLOSE CALL +'+75 * multiplier(s), '#ffd381'); sound('near');
      }
    } else if (distance < o.r + 18) {
      o.dead = true;
      if (o.kind === 'core') {
        s.chain++; s.cores++; s.comboTime = 3.8; s.score += 100 * multiplier(s);
        s.maxCombo = Math.max(s.maxCombo, multiplier(s));
        burst(s, o.x, o.y, '#a1ffda', 10); sound('core', multiplier(s));
        announce(s, o.x, o.y - 15, '+'+100 * multiplier(s), '#a1ffda');
      } else if (o.kind === 'shield') { s.shield = 12; burst(s, o.x, o.y, '#74b8ff', 25); announce(s, o.x, o.y, 'SHIELD ONLINE', '#74b8ff'); sound('shield'); }
      else { s.slow = 6; burst(s, o.x, o.y, '#ffd381', 25); announce(s, o.x, o.y, 'TIME DILATED', '#ffd381'); sound('slow'); }
    }
  }
  s.objects = s.objects.filter(o => !o.dead && o.y < 650);
  updateEffects(s, dt);
}
export function updateEffects(s, dt) {
  for (const p of s.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2; p.life -= dt; }
  for (const t of s.texts) { t.y -= dt * 35; t.life -= dt; }
  for (const t of s.trail) t.life -= dt;
  s.particles = s.particles.filter(p => p.life > 0);
  s.texts = s.texts.filter(t => t.life > 0);
  s.trail = s.trail.filter(t => t.life > 0);
}
