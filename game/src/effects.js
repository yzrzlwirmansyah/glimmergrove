// Glimmergrove — lightweight particles: water droplets, harvest sparkles, puffs.
// Positions are explicit; nothing here uses Math.random() at draw time.

export function createEffects() {
  return { list: [] };
}

export function emitWater(effects, x, y, count = 10) {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (i / Math.max(1, count - 1) - 0.5) * 1.1;
    const speed = 60 + (i % 4) * 22;
    effects.list.push({
      kind: 'drop',
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0, life: 0.55 + (i % 3) * 0.08,
      size: 2.5 + (i % 3),
    });
  }
}

export function emitHarvest(effects, x, y, color) {
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    effects.list.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(angle) * 55,
      vy: Math.sin(angle) * 55 - 30,
      age: 0, life: 0.7,
      size: 2.5 + (i % 2),
      color,
    });
  }
}

export function emitPuff(effects, x, y) {
  for (let i = 0; i < 6; i += 1) {
    effects.list.push({
      kind: 'puff',
      x: x + (i - 2.5) * 6, y: y - 4,
      vx: 0, vy: -18 - (i % 3) * 6,
      age: 0, life: 0.5,
      size: 4 + (i % 3) * 2,
    });
  }
}

export function updateEffects(effects, dt) {
  for (const p of effects.list) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'drop') p.vy += 320 * dt;
    if (p.kind === 'spark') p.vy += 90 * dt;
  }
  effects.list = effects.list.filter((p) => p.age < p.life);
}

export function drawEffects(ctx, effects) {
  for (const p of effects.list) {
    const t = 1 - p.age / p.life;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(128, 216, 208, ${0.9 * t})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color ?? '#F1CF69';
      ctx.globalAlpha = t;
      drawStar(ctx, p.x, p.y, p.size * 2.2, p.size);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = `rgba(245, 233, 201, ${0.45 * t})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 + p.age * 1.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawStar(ctx, x, y, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}
