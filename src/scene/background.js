import { painter, mix, mix3 } from './pixel'
import { DUSK, DAY } from './palette'

// Números pseudo-aleatórios fixos: estrelas, nuvens e pétalas ficam sempre no mesmo lugar.
function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}
const r = rng(7)
// posições em fração da tela (0..1): servem pra qualquer tamanho de tela
const STARS = Array.from({ length: 140 }, () => ({ x: r(), y: r() * 0.6, tw: r() * 6, big: r() > 0.85 }))
const PETALS = Array.from({ length: 70 }, () => ({ x: r(), y: r(), sp: 8 + r() * 14, sway: r() * 6, front: r() > 0.55 }))
const CLOUDS = Array.from({ length: 9 }, () => ({ x: r(), y: 0.08 + r() * 0.35, w: 10 + r() * 16, sp: 1.5 + r() * 3, far: r() > 0.5 }))

/**
 * Céu, estrelas, sol/lua, nuvens e morros. Cada camada anda num ritmo diferente (parallax).
 * day: 0 = noite, 0.5 = pôr do sol, 1 = dia.
 */
export function drawBackground(ctx, pal, { W, H, par, t, beat, day = 0 }) {
  const p = painter(ctx)
  const sky = pal.sky.map((c, i) => mix3(c, DUSK.sky[i], DAY.sky[i], day))

  // céu em faixas, com pontilhado na transição (cara de pixel art)
  const band = H / sky.length
  sky.forEach((c, i) => p.rect(0, Math.round(i * band), W, Math.ceil(band) + 1, c))
  for (let i = 1; i < sky.length; i++) {
    const y = Math.round(i * band)
    for (let x = 0; x < W; x += 2) { p.px(x + (y % 2), y - 1, sky[i]); p.px(x + ((y + 1) % 2), y, sky[i - 1]) }
  }

  // estrelas: somem com o dia
  const vis = Math.max(0, 1 - day * 1.6)
  const nStars = Math.round(STARS.length * Math.min(1, (W * H) / (300 * 112)) * vis)
  const sx = par.x * 2, sy = par.y * 2
  STARS.slice(0, nStars).forEach((s) => {
    const on = Math.sin(t * 2 + s.tw) > -0.6 || beat > 0.6
    if (!on) return
    const x = s.x * (W + 16) - 8 - sx, y = s.y * H - sy
    p.px(x, y, pal.star)
    if (s.big || beat > 0.8) { p.px(x - 1, y, pal.star); p.px(x + 1, y, pal.star); p.px(x, y - 1, pal.star); p.px(x, y + 1, pal.star) }
  })

  // lua desce enquanto o sol sobe
  const cx = W * 0.8 - par.x * 4
  const moonY = H * 0.2 + day * H * 0.9 - par.y * 3
  const sunY = H * 0.2 + (1 - day) * H * 0.9 - par.y * 3
  if (moonY < H * 0.75) {
    p.ellipse(cx, moonY, 8, 8, pal.star)
    p.ellipse(cx + 3, moonY - 2, 7, 7, sky[Math.min(sky.length - 1, Math.floor(moonY / band))])
  }
  if (sunY < H * 0.75) {
    const ray = Math.round(t * 2) % 2
    p.ellipse(cx, sunY, 10 + ray, 10 + ray, mix(DAY.sun, '#ffffff', 0.4))
    p.ellipse(cx, sunY, 8, 8, DAY.sun)
  }

  // nuvens andando sozinhas (as de trás mais devagar)
  const cloud = mix3(mix(pal.sky[2], pal.star, 0.18), DUSK.cloud, DAY.cloud, day)
  CLOUDS.forEach((c) => {
    const k = c.far ? 3 : 6
    const span = W + c.w * 2 + 20
    const x = ((c.x * span + t * c.sp) % span) - c.w - 10 - par.x * k
    const y = c.y * H - par.y * k
    p.ellipse(x, y, c.w / 2, 2, cloud)
    p.ellipse(x - c.w / 5, y - 2, c.w / 4, 2, cloud)
    p.ellipse(x + c.w / 6, y - 3, c.w / 5, 2, cloud)
  })

  // morros longe e perto
  hills(p, W, H, H * 0.66 - par.y * 4, -par.x * 5, 0.08, 5, mix3(pal.far, DUSK.far, DAY.far, day))
  hills(p, W, H, H * 0.78 - par.y * 7, -par.x * 9, 0.14, 4, mix3(pal.near, DUSK.near, DAY.near, day))
}

function hills(p, W, H, base, off, freq, amp, c) {
  for (let x = 0; x < W; x++) {
    const h = Math.round(base + Math.sin((x - off) * freq) * amp + Math.sin((x - off) * freq * 2.3) * amp * 0.4)
    p.rect(x, h, 1, H - h, c)
  }
}

/** Pétalas caindo. front=false vai atrás da personagem, front=true na frente (mexe mais com o mouse). */
export function drawPetals(ctx, pal, { W, H, par, t, front }) {
  const p = painter(ctx)
  const k = front ? 14 : 6
  const nPetals = Math.round(PETALS.length * Math.min(1, W / 300))
  PETALS.slice(0, Math.max(26, nPetals)).filter((q) => q.front === front).forEach((q) => {
    const y = ((q.y * H + t * q.sp) % (H + 10)) - 5 - par.y * k
    const x = ((q.x * (W + 40) - t * q.sp * 0.6 + Math.sin(t + q.sway) * 4) % (W + 40) + W + 40) % (W + 40) - 20 - par.x * k
    p.px(x, y, pal.petal)
    p.px(x + 1, y, pal.petal)
    if (front) p.px(x + 1, y + 1, pal.petal)
  })
}
