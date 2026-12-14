import { painter, mix3 } from '../src/scene/pixel'
import { PALETTES, DUSK, DAY } from '../src/scene/palette'

const pal = PALETTES.uva
const W = 56, H = 83, hx = 28, hy = 25 // quadro da personagem e centro da cabeça
const out = {}

function make(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const ctx = c.getContext('2d'); draw(painter(ctx), ctx)
  return c
}
const save = (name, c) => { out[name] = c.toDataURL('image/png') }
const char = (name, draw) => save('personagem/' + name, make(W, H, draw))

// ── base
char('base/cabelo-tras.png', (p) => p.shape(hx, hy - 22, hy + 34, (y) => {
  const r = y - hy
  if (r < -2) { const t = (r + 2) / 21; return Math.abs(t) > 1 ? -1 : Math.round(22 * Math.sqrt(1 - t * t)) }
  if (r > 26) return Math.max(-1, 22 - (r - 26) * 3)
  return 22
}, pal.hairDark, pal.outline))

char('base/corpo.png', (p) => {
  p.shape(hx, hy + 21, H - 1, (y) => { const t = (y - (hy + 38)) / 17; return t < -1 ? -1 : t > 0 ? 25 : Math.round(25 * Math.sqrt(1 - t * t)) }, pal.shirt, pal.outline)
  p.shape(hx, hy + 25, H - 1, (y) => { const r = y - hy - 25; return r < 4 ? 11 - r * 2 : -1 }, pal.shirtLight)
  p.rect(hx - 4, hy + 13, 9, 10, pal.outline)
  p.rect(hx - 3, hy + 13, 7, 10, pal.skinShade)
  for (let i = 0; i < 5; i++) p.hline(hx - 4 + i, hx + 4 - i, hy + 22 + i, i === 4 ? pal.outline : pal.skinShade)
})

const faceHW = (y) => {
  const r = y - hy
  if (r < -15 || r > 17) return -1
  if (r <= 5) { const t = (r - 1) / 17; return Math.round(16 * Math.sqrt(Math.max(0, 1 - t * t))) }
  return Math.max(0, Math.round(16 - (r - 5) * 1.25))
}
const top = (x) => { const t = x / 20; return Math.abs(t) > 1 ? null : Math.round(hy - 7 - 14 * Math.sqrt(1 - t * t)) }
const edge = (x) => {
  const ax = Math.abs(x)
  if (ax >= 15) return hy + 14 - (ax - 15) * 2
  const s6 = Math.abs((((x + 30) % 6) + 6) % 6 - 3)
  return Math.round(hy - 9 + (3 - s6) * 1.4 + (ax > 11 ? (ax - 11) * 2 : 0))
}

char('base/rosto.png', (p) => {
  p.shape(hx, hy - 15, hy + 17, faceHW, pal.skin, pal.outline)
  for (let x = -14; x <= 14; x++) { const e = edge(x); if (faceHW(e + 2) >= Math.abs(x)) p.px(hx + x, e + 2, pal.skinShade) } // sombra da franja
})

char('base/franja.png', (p) => {
  for (let x = -20; x <= 20; x++) {
    const t0 = top(x); if (t0 === null) continue
    const e = edge(x)
    p.rect(hx + x, t0 - 1, 1, 1, pal.outline)
    p.rect(hx + x, t0, 1, e - t0 + 1, pal.hair)
    p.rect(hx + x, e + 1, 1, 1, pal.outline)
  }
  for (let y = hy - 6; y <= hy + 14; y++) { p.px(hx - 21, y, pal.outline); p.px(hx + 21, y, pal.outline) }
  ;[-9, -3, 4, 10].forEach((x) => { for (let y = 0; y < 5; y++) p.px(hx + x + (y > 2 ? 1 : 0), hy - 14 + y, pal.hairDark) })
  for (let x = -11; x <= -5; x++) p.px(hx + x, hy - 17 + (x < -8 ? 1 : 0), pal.hairLight)
  for (let x = 3; x <= 7; x++) p.px(hx + x, hy - 17 + (x > 5 ? 1 : 0), pal.hairLight)
})

char('base/ahoge.png', (p) => {
  ;[[0, -21], [1, -22], [2, -23], [3, -23], [4, -22], [5, -21]].forEach(([x, y]) => { p.px(hx + x, hy + y - 1, pal.outline); p.px(hx + x, hy + y, pal.hair) })
})

// íris (pequena, separada: o código move ela pra onde o mouse está)
function iris(rx, ry, big) {
  const w = rx * 2 + 1, h = ry * 2 + 1
  return make(w, h, (p) => {
    const icx = rx, icy = ry
    for (let y = 0; y < h; y++) {
      const t = (y - icy) / (ry + 0.5)
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)) + 0.3)
      p.hline(icx - hw, icx + hw, y, y < icy ? pal.irisDark : pal.iris)
    }
    p.rect(icx - (big ? 0 : 1), icy - 1, big ? 1 : 2, 2, pal.pupil)
    p.rect(icx - (big ? 1 : 2), icy - 2, big ? 1 : 2, big ? 1 : 2, pal.white)
    if (!big) p.px(icx + 1, icy + 2, pal.white)
  })
}
save('personagem/base/iris.png', iris(2, 3, false))
save('personagem/expressoes/surpresa/iris.png', iris(1, 2, true))

// ── olhos por expressão
const eyes = (fn) => (p) => [-1, 1].forEach((side) => fn(p, hx + side * 7, hy + 3, side))
const white = (big) => eyes((p, cx, cy) => {
  const t = cy - (big ? 5 : 4), b = cy + 4
  for (let y = t; y <= b; y++) { const hw = y === t || y === b ? 3 : 4; p.hline(cx - hw, cx + hw, y, pal.white) }
})
const lashes = (big) => eyes((p, cx, cy, side) => {
  const t = cy - (big ? 5 : 4), b = cy + 4
  p.hline(cx - 4, cx + 4, t - 1, pal.outline); p.hline(cx - 3, cx + 3, t - 2, pal.outline)
  p.px(cx + side * 5, t - 1, pal.outline); p.px(cx + side * 6, t - 2, pal.outline)
  p.px(cx - side * 3, b + 1, pal.outline); p.px(cx + side * 4, b, pal.outline)
})
const sleepyLid = eyes((p, cx, cy, side) => {
  for (let y = cy - 6; y <= cy; y++) p.hline(cx - 5, cx + 5, y, pal.skin)
  p.hline(cx - 4, cx + 4, cy, pal.outline); p.px(cx + side * 5, cy - 1, pal.outline)
  p.px(cx - side * 3, cy + 5, pal.outline); p.px(cx + side * 4, cy + 4, pal.outline)
})
const closed = (sleeping) => eyes((p, cx, cy) => {
  p.hline(cx - 2, cx + 2, cy + 2, pal.outline)
  p.px(cx - 3, cy + 1, pal.outline); p.px(cx + 3, cy + 1, pal.outline)
  p.px(cx - 4, cy, pal.outline); p.px(cx + 4, cy, pal.outline)
  if (sleeping) { p.px(cx - 5, cy - 1, pal.outline); p.px(cx + 5, cy - 1, pal.outline) }
})
const chevron = eyes((p, cx, cy, side) => {
  const d = side === -1 ? 1 : -1
  for (let i = 0; i < 4; i++) {
    p.px(cx - d * 2 + d * i, cy - 2 + i, pal.outline); p.px(cx - d * 2 + d * i, cy + 4 - i, pal.outline)
    p.px(cx - d * 1 + d * i, cy - 2 + i, pal.outline); p.px(cx - d * 1 + d * i, cy + 4 - i, pal.outline)
  }
})

// ── sobrancelhas
const brow = (kind) => (p) => [-1, 1].forEach((side) => {
  const cx = hx + side * 7, y = hy - 5
  if (kind === 'surprised') return p.hline(cx - 2, cx + 2, y - 3, pal.outline)
  if (kind === 'annoyed') { for (let i = 0; i < 5; i++) p.px(cx - side * 2 + side * i, y - 2 + (side === -1 ? i : 4 - i) * 0.5, pal.outline); return }
  if (kind === 'happy') { p.hline(cx - 2, cx + 2, y - 2, pal.outline); p.px(cx + side * 3, y - 1, pal.outline); return }
  p.hline(cx - 2, cx + 2, y - 1, pal.outline)
})

// ── bocas
const mouth = (kind, o = 0) => (p) => {
  const x = hx, y = hy + 12
  if (kind === 'happy') { p.hline(x - 3, x + 3, y, pal.outline); p.hline(x - 2, x + 2, y + 1, pal.mouth); p.px(x - 3, y + 1, pal.outline); p.px(x + 3, y + 1, pal.outline); p.hline(x - 1, x + 1, y + 2, pal.outline); p.px(x + 1, y + 1, pal.blush); return }
  if (kind === 'surprised') { p.hline(x - 1, x + 1, y - 1, pal.outline); p.px(x - 2, y, pal.outline); p.px(x + 2, y, pal.outline); p.hline(x - 1, x + 1, y, pal.mouth); p.px(x - 2, y + 1, pal.outline); p.px(x + 2, y + 1, pal.outline); p.hline(x - 1, x + 1, y + 1, pal.mouth); p.hline(x - 1, x + 1, y + 2, pal.outline); return }
  if (kind === 'annoyed') { [[-2, 1], [-1, 0], [0, 1], [1, 0], [2, 1]].forEach(([a, b]) => p.px(x + a, y + b, pal.outline)); return }
  if (kind === 'asleep') { p.hline(x - o, x + o, y, pal.outline); if (o) p.px(x, y + 1, pal.outline); return }
  if (kind === 'sleepy') { p.hline(x - 1, x + 1, y + 1, pal.outline); return }
  p.px(x - 2, y, pal.outline); p.hline(x - 1, x + 1, y + 1, pal.outline); p.px(x + 2, y, pal.outline)
}

// ── bochechas
const cheeks = (strong) => (p) => [-1, 1].forEach((side) => {
  const bx = hx + side * 11
  if (strong) { for (let i = -2; i <= 2; i++) p.px(bx + i, hy + 9, pal.blush); p.px(bx - 1, hy + 10, pal.blush); p.px(bx + 1, hy + 10, pal.blush) }
  else { p.px(bx - 1, hy + 9, pal.blush); p.px(bx + 1, hy + 9, pal.blush) }
})

const E = 'expressoes/'
const set = {
  normal: { 'olhos-fundo': white(false), olhos: lashes(false), sobrancelhas: brow(), boca: mouth(), bochechas: cheeks(false) },
  feliz: { 'olhos-fundo': white(false), olhos: lashes(false), sobrancelhas: brow('happy'), boca: mouth('happy'), bochechas: cheeks(true) },
  surpresa: { 'olhos-fundo': white(true), olhos: lashes(true), sobrancelhas: brow('surprised'), boca: mouth('surprised'), bochechas: cheeks(true),
    extra: (p) => { const x = hx - 17, y = hy - 6, c = '#8fd3ff'; p.px(x, y, c); p.rect(x - 1, y + 1, 3, 2, c); p.px(x, y + 3, c); p.px(x - 1, y + 1, '#ffffff') } },
  brava: { olhos: chevron, sobrancelhas: brow('annoyed'), boca: mouth('annoyed'), bochechas: cheeks(true),
    extra: (p) => { [[0, 1], [1, 0], [3, 0], [4, 1], [0, 3], [1, 4], [3, 4], [4, 3]].forEach(([a, b]) => p.px(hx + 15 + a, hy - 16 + b, '#ff3355')) } },
  sono: { 'olhos-fundo': white(false), olhos: sleepyLid, sobrancelhas: brow(), boca: mouth('sleepy'), bochechas: cheeks(false) },
  dormindo: { olhos: closed(true), sobrancelhas: brow(), boca: mouth('asleep', 0), 'boca-2': mouth('asleep', 1), bochechas: cheeks(false) },
  piscando: { olhos: closed(false) },
}
for (const [ex, parts] of Object.entries(set)) for (const [k, fn] of Object.entries(parts)) char(E + ex + '/' + k + '.png', fn)
save('personagem/expressoes/dormindo/zzz.png', make(4, 4, (p) => { p.hline(0, 3, 0, pal.white); p.px(2, 1, pal.white); p.px(1, 2, pal.white); p.hline(0, 3, 3, pal.white) }))

// ── cenário (256 de largura, emenda sem costura na horizontal)
const TW = 256, TH = 112
const times = { noite: 0, 'por-do-sol': 0.5, dia: 1 }
for (const [nm, d] of Object.entries(times)) {
  const sky = pal.sky.map((c, i) => mix3(c, DUSK.sky[i], DAY.sky[i], d))
  save(`cenario/ceu/${nm}.png`, make(TW, TH, (p) => {
    const band = TH / sky.length
    sky.forEach((c, i) => p.rect(0, Math.round(i * band), TW, Math.ceil(band) + 1, c))
    for (let i = 1; i < sky.length; i++) { const y = Math.round(i * band); for (let x = 0; x < TW; x += 2) { p.px(x + (y % 2), y - 1, sky[i]); p.px(x + ((y + 1) % 2), y, sky[i - 1]) } }
  }))
  const hills = (base, n1, n2, amp, c) => make(TW, TH, (p) => {
    const f1 = (Math.PI * 2 * n1) / TW, f2 = (Math.PI * 2 * n2) / TW
    for (let x = 0; x < TW; x++) { const h = Math.round(base + Math.sin(x * f1) * amp + Math.sin(x * f2) * amp * 0.4); p.rect(x, h, 1, TH - h, c) }
  })
  save(`cenario/morros-longe/${nm}.png`, hills(TH * 0.66, 3, 7, 5, mix3(pal.far, DUSK.far, DAY.far, d)))
  save(`cenario/morros-perto/${nm}.png`, hills(TH * 0.78, 6, 14, 4, mix3(pal.near, DUSK.near, DAY.near, d)))
}
save('cenario/lua/lua.png', make(17, 17, (p, ctx) => { p.ellipse(8, 8, 8, 8, pal.star); ctx.globalCompositeOperation = 'destination-out'; p.ellipse(11, 6, 7, 7, '#000000') }))
save('cenario/sol/sol.png', make(23, 23, (p) => { p.ellipse(11, 11, 11, 11, '#ffe49e'); p.ellipse(11, 11, 8, 8, DAY.sun) }))
;[14, 20, 26].forEach((w, i) => save(`cenario/nuvens/nuvem-${i + 1}.png`, make(w + 2, 8, (p) => {
  const x = w / 2 + 1, y = 5
  p.ellipse(x, y, w / 2, 2, '#ffffff'); p.ellipse(x - w / 5, y - 2, w / 4, 2, '#ffffff'); p.ellipse(x + w / 6, y - 3, w / 5, 2, '#ffffff')
})))
save('cenario/petalas/petala-tras.png', make(2, 1, (p) => p.hline(0, 1, 0, pal.petal)))
save('cenario/petalas/petala-frente.png', make(2, 2, (p) => { p.hline(0, 1, 0, pal.petal); p.px(1, 1, pal.petal) }))

window.__PNGS = out
