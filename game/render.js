import { WIDTH, HEIGHT, sectorNames } from './world.js';
const colors = { rock: '#ff6b7c', core: '#a1ffda', shield: '#74b8ff', slow: '#ffd381' };
const stars = Array.from({ length: 100 }, (_, i) => ({ x: (i * 349.71) % WIDTH, y: (i * 173.37) % HEIGHT, z: .3 + (i % 7) / 7 }));
function polygon(ctx, x, y, r, n, rotation = 0) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const a = rotation + Math.PI * 2 * i / n; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (!i) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.closePath();
}
function ship(ctx, x, y, time, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  const flame = 25 + Math.sin(time * 37) * 8;
  ctx.fillStyle = '#a1ffda25'; ctx.beginPath(); ctx.moveTo(-9, 12); ctx.lineTo(0, flame + 12); ctx.lineTo(9, 12); ctx.fill();
  ctx.strokeStyle = '#a1ffda'; ctx.lineWidth = 2; ctx.shadowColor = '#a1ffda'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(16, 17); ctx.lineTo(0, 9); ctx.lineTo(-16, 17); ctx.closePath(); ctx.fillStyle = '#183e40'; ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0; ctx.fillStyle = '#effff8'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(4, 4); ctx.lineTo(-4, 4); ctx.fill();
  ctx.restore();
}
function drawObject(ctx, o, time) {
  const color = colors[o.kind]; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.shadowColor = color; ctx.shadowBlur = 12;
  if (o.kind === 'rock') {
    polygon(ctx, o.x, o.y, o.r, 6, o.rotation); ctx.fillStyle = '#301d30'; ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    polygon(ctx, o.x, o.y, o.r * .67, 3, -o.rotation); ctx.strokeStyle = '#ff6b7c60'; ctx.stroke();
    ctx.fillStyle = color; ctx.fillRect(o.x - 2, o.y - 2, 4, 4);
    ctx.strokeStyle = '#ff6b7c22'; ctx.beginPath(); ctx.moveTo(o.x, o.y - o.r - 8); ctx.lineTo(o.x, o.y - o.r - 35); ctx.stroke();
  } else if (o.kind === 'core') {
    polygon(ctx, o.x, o.y, 11 + Math.sin(time * 5) * 1.5, 4, Math.PI / 2); ctx.fillStyle = '#a1ffda22'; ctx.fill(); ctx.stroke();
    polygon(ctx, o.x, o.y, 4, 4, Math.PI / 2); ctx.fillStyle = '#e0fff2'; ctx.fill();
  } else {
    polygon(ctx, o.x, o.y, 19, 6, time * .5); ctx.fillStyle = o.kind === 'slow' ? '#3a3024' : '#162d49'; ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.font = 'bold 20px monospace'; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(o.kind === 'shield' ? 'S' : '◷', o.x, o.y + 7);
    ctx.font = '8px monospace'; ctx.fillText(o.kind.toUpperCase(), o.x, o.y - 28);
  }
  ctx.restore();
}
export function renderFlight(ctx, s, ambient) {
  const time = s.mode === 'title' ? ambient : s.time;
  ctx.clearRect(0, 0, WIDTH, HEIGHT); ctx.fillStyle = '#070e19'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const gradient = ctx.createRadialGradient(560, 150, 10, 560, 260, 600); gradient.addColorStop(0, '#102d38'); gradient.addColorStop(1, '#070e19'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  if (s.shake && s.mode === 'play') ctx.translate(Math.sin(ambient * 121) * 4, Math.cos(ambient * 97) * 3);
  ctx.strokeStyle = '#25414c30'; ctx.lineWidth = 1;
  for (let x = 80; x <= 1040; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke(); }
  for (let y = (time * 35) % 60; y < HEIGHT; y += 60) { ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(1040, y); ctx.stroke(); }
  for (const star of stars) {
    const y = (star.y + time * (25 + star.z * 45)) % HEIGHT;
    ctx.fillStyle = `rgba(159,204,217,${.15 + star.z * .35})`; ctx.fillRect(star.x, y, 1, 2 + star.z * 3);
  }
  ctx.fillStyle = '#050b13aa'; ctx.fillRect(0, 0, 78, HEIGHT); ctx.fillRect(1042, 0, 78, HEIGHT);
  ctx.strokeStyle = '#426b6a55'; ctx.setLineDash([4, 14]);
  for (const x of [80, 1040]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke(); }
  ctx.setLineDash([]); ctx.font = '9px monospace'; ctx.fillStyle = '#38515d'; ctx.textAlign = 'center';
  for (let i = 0; i < 6; i++) { ctx.fillText(String(i * 100).padStart(3, '0'), 39, 70 + i * 90); ctx.fillText('+', 1080, 70 + i * 90); }
  if (s.mode === 'title') {
    for (let i = 0; i < 11; i++) drawObject(ctx, { kind: i % 3 ? 'rock' : 'core', x: 150 + i * 83, y: (i * 93 + time * 40) % 620 - 20, r: 24, rotation: time * .3 + i }, time);
    ship(ctx, 690, 440, time);
    ctx.strokeStyle = '#a1ffda18'; ctx.lineWidth = 1;
    for (let r = 60; r < 300; r += 65) { ctx.beginPath(); ctx.arc(690, 440, r, 0, Math.PI * 2); ctx.stroke(); }
  } else {
    for (const t of s.trail) { ctx.globalAlpha = t.life / .28 * .22; ctx.fillStyle = '#a1ffda'; polygon(ctx, t.x, t.y, 8 * t.life / .28, 4); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (const o of s.objects) {
      drawObject(ctx, o, time);
      if (o.y < 35 && o.kind === 'rock') { ctx.fillStyle = '#ff6b7c88'; polygon(ctx, o.x, 43, 4, 3, Math.PI / 2); ctx.fill(); }
    }
    if (s.mode !== 'over') {
      if (s.shield) { ctx.strokeStyle = '#74b8ff'; ctx.lineWidth = 1.4; ctx.shadowColor = '#74b8ff'; ctx.shadowBlur = 14; polygon(ctx, s.player.x, s.player.y, 35 + Math.sin(time * 4) * 2, 6, time * .3); ctx.stroke(); ctx.shadowBlur = 0; }
      ship(ctx, s.player.x, s.player.y, time, s.invulnerable ? .3 + .7 * Math.abs(Math.sin(time * 18)) : 1);
      ctx.strokeStyle = '#a1ffda30'; ctx.beginPath(); ctx.arc(s.player.x, s.player.y, 44, -.8, .8); ctx.stroke();
    }
    if (s.banner && s.mode === 'play') {
      ctx.save(); ctx.globalAlpha = Math.min(1, s.banner); ctx.textAlign = 'center'; ctx.fillStyle = '#a1ffda'; ctx.font = '10px monospace'; ctx.fillText('S E C T O R   '+String(s.wave).padStart(2, '0'), 560, 100); ctx.font = 'bold 24px Arial'; ctx.fillText(sectorNames[Math.min(4, s.wave - 1)], 560, 134); ctx.restore();
    }
  }
  for (const p of s.particles) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3); }
  for (const t of s.texts) { ctx.globalAlpha = Math.min(1, t.life * 2); ctx.font = 'bold 11px monospace'; ctx.fillStyle = t.color; ctx.textAlign = 'center'; ctx.fillText(t.text, t.x, t.y); }
  ctx.globalAlpha = 1;
  if (s.slow) { ctx.strokeStyle = '#ffd38180'; ctx.lineWidth = 3; ctx.strokeRect(84, 4, 952, HEIGHT - 8); }
  if (s.flash && s.mode === 'play') { ctx.fillStyle = '#ff6b7c25'; ctx.fillRect(0, 0, WIDTH, HEIGHT); }
  ctx.restore();
}
