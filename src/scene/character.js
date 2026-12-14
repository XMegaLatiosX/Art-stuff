import { painter, clamp } from './pixel'

/**
 * Desenha a personagem pixel a pixel, em camadas (cabelo de trás, corpo, rosto, olhos, boca, franja...).
 * Quando você desenhar a sua no Aseprite, cada bloco daqui vira uma layer PNG com o mesmo papel.
 *
 * s = {
 *   hx, hy        centro da cabeça
 *   look {x, y}   pra onde olhar, de -1 a 1
 *   expr          'neutral' | 'happy' | 'surprised' | 'annoyed' | 'sleepy' | 'asleep'
 *   blink         olho fechado agora (piscada)
 *   bob, hairLag  deslocamento vertical da batida (cabeça e cabelo atrasado)
 *   t             tempo em segundos (pra animações pequenas)
 * }
 */
export function drawCharacter(ctx, pal, s) {
  const p = painter(ctx)
  const hx = Math.round(s.hx + s.look.x * 1)
  const hy = Math.round(s.hy + s.bob + s.look.y * 1)
  const hairY = hy + s.hairLag

  // ── cabelo de trás (comprido, atrasa um pouco na batida)
  p.shape(hx, hairY - 22, hairY + 34, (y) => {
    const r = y - hairY
    if (r < -2) { const t = (r + 2) / 21; return Math.abs(t) > 1 ? -1 : Math.round(22 * Math.sqrt(1 - t * t)) }
    if (r > 26) return Math.max(-1, 22 - (r - 26) * 3)
    return 22
  }, pal.hairDark, pal.outline)

  // ── corpo e pescoço
  p.shape(s.hx, hy + 21, hy + 80, (y) => {
    const t = (y - (hy + 38)) / 17
    return t < -1 ? -1 : t > 0 ? 25 : Math.round(25 * Math.sqrt(1 - t * t))
  }, pal.shirt, pal.outline)
  p.shape(s.hx, hy + 25, hy + 80, (y) => { const r = y - hy - 25; return r < 4 ? 11 - r * 2 : -1 }, pal.shirtLight)
  p.rect(hx - 4, hy + 13, 9, 10, pal.outline)
  p.rect(hx - 3, hy + 13, 7, 10, pal.skinShade)
  // gola em V
  for (let i = 0; i < 5; i++) p.hline(hx - 4 + i, hx + 4 - i, hy + 22 + i, i === 4 ? pal.outline : pal.skinShade)

  // ── rosto (largo em cima, queixo fino)
  const faceHW = (y) => {
    const r = y - hy
    if (r < -15 || r > 17) return -1
    if (r <= 5) { const t = (r - 1) / 17; return Math.round(16 * Math.sqrt(Math.max(0, 1 - t * t))) }
    return Math.max(0, Math.round(16 - (r - 5) * 1.25))
  }
  p.shape(hx, hy - 15, hy + 17, faceHW, pal.skin, pal.outline)

  // ── olhos
  const ex = clamp(Math.round(s.look.x * 2), -2, 2)
  const ey = clamp(Math.round(s.look.y * 1.4), -1, 1)
  const closed = s.blink || s.expr === 'asleep'
  ;[-1, 1].forEach((side) => {
    const cx = hx + side * 7
    const cy = hy + 3
    if (s.expr === 'annoyed') return drawChevron(p, pal, cx, cy, side)
    if (closed) return drawClosedEye(p, pal, cx, cy, s.expr === 'asleep')
    drawEye(p, pal, cx, cy, side, ex, ey, s.expr)
  })

  // ── bochechas
  if (s.expr === 'happy' || s.expr === 'annoyed' || s.expr === 'surprised') {
    ;[-1, 1].forEach((side) => {
      const bx = hx + side * 11
      for (let i = -2; i <= 2; i++) p.px(bx + i, hy + 9, pal.blush)
      for (let i = -1; i <= 1; i += 2) p.px(bx + i, hy + 10, pal.blush)
    })
  } else {
    ;[-1, 1].forEach((side) => { p.px(hx + side * 11 - 1, hy + 9, pal.blush); p.px(hx + side * 11 + 1, hy + 9, pal.blush) })
  }

  // ── boca
  drawMouth(p, pal, hx, hy + 12, s)

  // ── franja + topo do cabelo (por coluna: do topo até a ponta da mecha)
  const top = (x) => { const t = x / 20; return Math.abs(t) > 1 ? null : Math.round(hy - 7 - 14 * Math.sqrt(1 - t * t)) }
  const edge = (x) => {
    const ax = Math.abs(x)
    if (ax >= 15) return hy + 14 - (ax - 15) * 2 // mechas laterais na frente do rosto
    const s6 = Math.abs((((x + 30) % 6) + 6) % 6 - 3) // dente de serra: pontas da franja
    return Math.round(hy - 9 + (3 - s6) * 1.4 + (ax > 11 ? (ax - 11) * 2 : 0))
  }
  for (let x = -20; x <= 20; x++) {
    const t0 = top(x)
    if (t0 === null) continue
    const e = edge(x)
    p.rect(hx + x, t0 - 1, 1, 1, pal.outline)
    p.rect(hx + x, t0, 1, e - t0 + 1, pal.hair)
    p.rect(hx + x, e + 1, 1, 1, pal.outline)
    // sombra da franja na testa
    if (Math.abs(x) < 15 && faceHW(e + 2) >= Math.abs(x)) p.px(hx + x, e + 2, pal.skinShade)
  }
  // contorno vertical nas laterais das mechas
  for (let y = hy - 6; y <= hy + 14; y++) { p.px(hx - 21, y, pal.outline); p.px(hx + 21, y, pal.outline) }
  // fios mais escuros dentro da franja
  ;[-9, -3, 4, 10].forEach((x) => { for (let y = 0; y < 5; y++) p.px(hx + x + (y > 2 ? 1 : 0), hy - 14 + y, pal.hairDark) })
  // brilho do cabelo
  for (let x = -11; x <= -5; x++) p.px(hx + x, hy - 17 + (x < -8 ? 1 : 0), pal.hairLight)
  for (let x = 3; x <= 7; x++) p.px(hx + x, hy - 17 + (x > 5 ? 1 : 0), pal.hairLight)

  // ── ahoge (o fiozinho rebelde), balança com a batida
  const sway = s.hairLag
  const ah = [[0, -21], [1, -22], [2, -23], [3, -23], [4, -22 + sway], [5, -21 + sway]]
  ah.forEach(([x, y]) => { p.px(hx + x, hy + y - 1, pal.outline); p.px(hx + x, hy + y, pal.hair) })

  // ── sobrancelhas (por cima da franja, como em anime)
  ;[-1, 1].forEach((side) => drawBrow(p, pal, hx + side * 7, hy - 5, side, s.expr))

  // ── extras
  if (s.expr === 'annoyed') drawAnger(p, hx + 15, hy - 16)
  if (s.expr === 'asleep') drawZzz(p, pal, hx + 18, hy - 14, s.t)
  if (s.expr === 'surprised') drawSweat(p, hx - 17, hy - 6)
}

function drawEye(p, pal, cx, cy, side, ex, ey, expr) {
  const big = expr === 'surprised'
  const top = cy - (big ? 5 : 4)
  const bot = cy + 4
  const sleepy = expr === 'sleepy'
  // branco do olho
  for (let y = top; y <= bot; y++) {
    const hw = y === top || y === bot ? 3 : 4
    p.hline(cx - hw, cx + hw, y, pal.white)
  }
  // íris + pupila + brilho (presos dentro do branco)
  const icx = cx + ex
  const icy = cy + 1 + ey
  const rx = big ? 1 : 2
  const ry = big ? 2 : 3
  for (let y = icy - ry; y <= icy + ry; y++) {
    if (y < top || y > bot) continue
    const t = (y - icy) / (ry + 0.5)
    const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)) + 0.3)
    const lim = y === top || y === bot ? 3 : 4
    const x0 = Math.max(icx - hw, cx - lim)
    const x1 = Math.min(icx + hw, cx + lim)
    if (x0 <= x1) p.hline(x0, x1, y, y < icy ? pal.irisDark : pal.iris)
  }
  p.rect(icx - (big ? 0 : 1), icy - 1, big ? 1 : 2, 2, pal.pupil)
  p.rect(icx - (big ? 1 : 2), icy - 2, big ? 1 : 2, big ? 1 : 2, pal.white)
  if (!big) p.px(icx + 1, icy + 2, pal.white)
  // cílios de cima (grossos) e canto externo
  p.hline(cx - 4, cx + 4, top - 1, pal.outline)
  p.hline(cx - 3, cx + 3, top - 2, pal.outline)
  p.px(cx + side * 5, top - 1, pal.outline)
  p.px(cx + side * 6, top - 2, pal.outline)
  // cantinho de baixo
  p.px(cx - side * 3, bot + 1, pal.outline)
  p.px(cx + side * 4, bot, pal.outline)
  // pálpebra caída (sono)
  if (sleepy) {
    for (let y = top - 2; y <= cy; y++) p.hline(cx - 5, cx + 5, y, pal.skin)
    p.hline(cx - 4, cx + 4, cy, pal.outline)
    p.px(cx + side * 5, cy - 1, pal.outline)
  }
}

function drawClosedEye(p, pal, cx, cy, sleeping) {
  // arco fechado: pontas em cima, meio embaixo
  p.hline(cx - 2, cx + 2, cy + 2, pal.outline)
  p.px(cx - 3, cy + 1, pal.outline); p.px(cx + 3, cy + 1, pal.outline)
  p.px(cx - 4, cy, pal.outline); p.px(cx + 4, cy, pal.outline)
  if (sleeping) { p.px(cx - 5, cy - 1, pal.outline); p.px(cx + 5, cy - 1, pal.outline) }
}

function drawChevron(p, pal, cx, cy, side) {
  // > < (bravinha)
  const d = side === -1 ? 1 : -1
  for (let i = 0; i < 4; i++) {
    p.px(cx - d * 2 + d * i, cy - 2 + i, pal.outline)
    p.px(cx - d * 2 + d * i, cy + 4 - i, pal.outline)
    p.px(cx - d * 1 + d * i, cy - 2 + i, pal.outline)
    p.px(cx - d * 1 + d * i, cy + 4 - i, pal.outline)
  }
}

function drawBrow(p, pal, cx, y, side, expr) {
  if (expr === 'surprised') { p.hline(cx - 2, cx + 2, y - 3, pal.outline); return }
  if (expr === 'annoyed') {
    // ponta de dentro mais baixa
    for (let i = 0; i < 5; i++) p.px(cx - side * 2 + side * i, y - 2 + (side === -1 ? i : 4 - i) * 0.5, pal.outline)
    return
  }
  if (expr === 'happy') { p.hline(cx - 2, cx + 2, y - 2, pal.outline); p.px(cx + side * 3, y - 1, pal.outline); return }
  p.hline(cx - 2, cx + 2, y - 1, pal.outline)
}

function drawMouth(p, pal, x, y, s) {
  switch (s.expr) {
    case 'happy':
      p.hline(x - 3, x + 3, y, pal.outline)
      p.hline(x - 2, x + 2, y + 1, pal.mouth)
      p.px(x - 3, y + 1, pal.outline); p.px(x + 3, y + 1, pal.outline)
      p.hline(x - 1, x + 1, y + 2, pal.outline)
      p.px(x + 1, y + 1, pal.blush)
      break
    case 'surprised':
      p.hline(x - 1, x + 1, y - 1, pal.outline)
      p.px(x - 2, y, pal.outline); p.px(x + 2, y, pal.outline)
      p.hline(x - 1, x + 1, y, pal.mouth)
      p.px(x - 2, y + 1, pal.outline); p.px(x + 2, y + 1, pal.outline)
      p.hline(x - 1, x + 1, y + 1, pal.mouth)
      p.hline(x - 1, x + 1, y + 2, pal.outline)
      break
    case 'annoyed':
      // biquinho ondulado
      p.px(x - 2, y + 1, pal.outline); p.px(x - 1, y, pal.outline); p.px(x, y + 1, pal.outline); p.px(x + 1, y, pal.outline); p.px(x + 2, y + 1, pal.outline)
      break
    case 'asleep': {
      const o = Math.sin(s.t * 2) > 0 ? 1 : 0 // ronquinho
      p.hline(x - o, x + o, y, pal.outline)
      if (o) p.px(x, y + 1, pal.outline)
      break
    }
    case 'sleepy':
      p.hline(x - 1, x + 1, y + 1, pal.outline)
      break
    default:
      p.px(x - 2, y, pal.outline); p.hline(x - 1, x + 1, y + 1, pal.outline); p.px(x + 2, y, pal.outline)
  }
}

function drawAnger(p, x, y) {
  const c = '#ff3355'
  ;[[0, 1], [1, 0], [3, 0], [4, 1], [0, 3], [1, 4], [3, 4], [4, 3]].forEach(([a, b]) => p.px(x + a, y + b, c))
}

function drawSweat(p, x, y) {
  const c = '#8fd3ff'
  p.px(x, y, c); p.rect(x - 1, y + 1, 3, 2, c); p.px(x, y + 3, c); p.px(x - 1, y + 1, '#ffffff')
}

function drawZzz(p, pal, x, y, t) {
  for (let k = 0; k < 3; k++) {
    const ph = (t * 0.6 + k / 3) % 1
    const zx = Math.round(x + k * 4 + Math.sin(ph * 6) * 1)
    const zy = Math.round(y - ph * 14)
    const size = k === 0 ? 2 : 3
    p.hline(zx, zx + size, zy, pal.white)
    for (let i = 1; i < size; i++) p.px(zx + size - i, zy + i, pal.white)
    p.hline(zx, zx + size, zy + size, pal.white)
  }
}
