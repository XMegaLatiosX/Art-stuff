import { mix, mix3, clamp } from './pixel'
import { DUSK } from './palette'
import { QUADRO, CABECA, OLHOS, IRIS_ANDA, RES_PERSONAGEM as R, peca, recolor } from './sprites'
import { get, editor } from './posicoes'

/*
  Cada camada é desenhada num canvas separado e depois todas são juntadas na tela.
  Na hora de juntar entram o parallax (cada camada anda um tanto com o mouse) e o FOV
  (cada camada cresce um tanto, como se a lente abrisse: a personagem cresce muito,
  os morros pouco e o céu nada, e as camadas parecem mais longe umas das outras).

  k = quanto anda com o mouse      f = quanto cresce com o FOV (0 = nada, 1 = o mesmo que a personagem)
*/
export const CAMADAS = [
  { id: 'ceu', k: 0, f: 0 },
  { id: 'estrelas', k: 2, f: 0.04 },
  { id: 'astros', k: 4, f: 0.08 },
  { id: 'nuvens-longe', k: 3, f: 0.12 },
  { id: 'morros-longe', k: 5, f: 0.2 },
  { id: 'nuvens-perto', k: 6, f: 0.3 },
  { id: 'morros-perto', k: 9, f: 0.42 },
  { id: 'petalas-tras', k: 6, f: 0.6 },
  { id: 'personagem', k: 2, f: 1 },
  { id: 'petalas-frente', k: 14, f: 1.5 },
]

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646 }
const r = rng(7)
const STARS = Array.from({ length: 140 }, () => ({ x: r(), y: r() * 0.6, tw: r() * 6, big: r() > 0.85 }))
const PETALS = Array.from({ length: 70 }, () => ({ x: r(), y: r(), sp: 8 + r() * 14, sway: r() * 6, front: r() > 0.55 }))
const CLOUDS = Array.from({ length: 9 }, () => ({ x: r(), y: 0.08 + r() * 0.35, sp: 1.5 + r() * 3, far: r() > 0.5, i: Math.floor(r() * 99) }))

// margem em volta de cada camada: quando ela anda com o parallax, a borda não aparece
const M = 40

export function createLayers() {
  const layers = {}
  CAMADAS.forEach((c) => { const cv = document.createElement('canvas'); layers[c.id] = { cv, ctx: cv.getContext('2d') } })
  return layers
}

// no editor (tecla E), a peça selecionada pisca pra você ver qual é
const piscaSel = (ctx, id, t) => { ctx.globalAlpha = editor.aberto && editor.sel === id && Math.floor(t * 5) % 2 ? 0.25 : 1 }
const off = (id) => get(id)

// pesos de noite / pôr do sol / dia pra misturar as versões de cada textura
const weights = (d) => { const n = Math.max(0, 1 - d * 2), dy = Math.max(0, d * 2 - 1); return { noite: n, 'por-do-sol': 1 - n - dy, dia: dy } }

function tiled(ctx, img, W) {
  if (!img) return
  for (let x = -M - img.width; x < W + M; x += img.width) {
    ctx.drawImage(img, x, 0)
    // repete a última linha pra baixo e a primeira pra cima, cobrindo a margem
    ctx.drawImage(img, 0, img.height - 1, img.width, 1, x, img.height, img.width, M)
    ctx.drawImage(img, 0, 0, img.width, 1, x, -M, img.width, M)
  }
}
function crossfade(ctx, set, w, W, palName, mult = 1) {
  for (const [h, a] of Object.entries(w)) {
    if (a <= 0 || !set?.[h]) continue
    ctx.globalAlpha = a * mult
    tiled(ctx, h === 'noite' ? recolor(set[h], palName) : set[h], W)
  }
  ctx.globalAlpha = 1
}

let tmp
function tinted(img, color) {
  // multiplica a cor (nuvem branca de dia, roxa de noite), mantendo o sombreado do desenho
  tmp ??= document.createElement('canvas')
  tmp.width = img.width; tmp.height = img.height
  const c = tmp.getContext('2d')
  c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, tmp.width, tmp.height); c.drawImage(img, 0, 0)
  c.globalCompositeOperation = 'multiply'; c.fillStyle = color; c.fillRect(0, 0, tmp.width, tmp.height)
  c.globalCompositeOperation = 'destination-in'; c.drawImage(img, 0, 0)
  c.globalCompositeOperation = 'source-over'
  return tmp
}

/** Desenha todas as camadas da cena no tamanho lógico W×H. */
export function drawScene(L, sp, s) {
  const { W, H, t, day, beat, palName, pal } = s
  for (const [id, { cv, ctx }] of Object.entries(L)) {
    const r = id === 'personagem' ? R : 1 // a camada da personagem tem mais pixels
    if (cv.width !== (W + M * 2) * r || cv.height !== (H + M * 2) * r) { cv.width = (W + M * 2) * r; cv.height = (H + M * 2) * r }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, cv.width, cv.height)
    ctx.imageSmoothingEnabled = false
    ctx.setTransform(1, 0, 0, 1, M * r, M * r) // desenha nas mesmas coordenadas de antes, com sobra em volta
  }
  const w = weights(day)

  // céu e morros: mistura das versões noite / pôr do sol / dia
  for (const [layer, id] of [['ceu', 'ceu'], ['morros-longe', 'morros-longe'], ['morros-perto', 'morros-perto']]) {
    const c = L[layer].ctx, o = off(id)
    c.translate(o.x, o.y)
    const det = s.detalhado && sp.cenarioDet?.[id]
    crossfade(c, det && Object.values(det).some(Boolean) ? det : sp.cenario[id], w, W, palName, editor.aberto && editor.sel === id && Math.floor(t * 5) % 2 ? 0.25 : 1)
    c.translate(-o.x, -o.y)
  }

  // estrelas (em código: piscam e somem de dia)
  const sc = L.estrelas.ctx
  sc.fillStyle = pal.star
  const so = off('estrelas'); sc.translate(so.x, so.y); piscaSel(sc, 'estrelas', t)
  const n = Math.round(STARS.length * Math.min(1, (W * H) / (300 * 112)) * Math.max(0, 1 - day * 1.6))
  STARS.slice(0, n).forEach((st) => {
    if (!(Math.sin(t * 2 + st.tw) > -0.6 || beat > 0.6)) return
    const x = Math.round(st.x * (W + 16) - 8), y = Math.round(st.y * H)
    sc.fillRect(x, y, 1, 1)
    if (st.big || beat > 0.8) { sc.fillRect(x - 1, y, 3, 1); sc.fillRect(x, y - 1, 1, 3) }
  })
  sc.globalAlpha = 1

  // lua desce enquanto o sol sobe
  const ac = L.astros.ctx, cx = Math.round(W * 0.8)
  const moonY = H * 0.2 + day * H * 0.9, sunY = H * 0.2 + (1 - day) * H * 0.9
  const lua = recolor(sp.cenario.lua, palName), sol = sp.cenario.sol
  const lo = off('lua'), so2 = off('sol')
  piscaSel(ac, 'lua', t)
  if (lua && moonY < H * 0.75) ac.drawImage(lua, Math.round(cx - lua.width / 2) + lo.x, Math.round(moonY - lua.height / 2) + lo.y)
  piscaSel(ac, 'sol', t)
  if (sol && sunY < H * 0.75) ac.drawImage(sol, Math.round(cx - sol.width / 2) + so2.x, Math.round(sunY - sol.height / 2) + so2.y)
  ac.globalAlpha = 1

  // nuvens andando sozinhas
  const nuvens = sp.cenario.nuvens
  if (nuvens.length) {
    const tint = mix3(mix(pal.sky[2], pal.star, 0.18), DUSK.cloud, '#ffffff', day)
    const no = off('nuvens')
    piscaSel(L['nuvens-longe'].ctx, 'nuvens', t); piscaSel(L['nuvens-perto'].ctx, 'nuvens', t)
    CLOUDS.forEach((c) => {
      const img = tinted(nuvens[c.i % nuvens.length], tint)
      const span = W + img.width + 20
      const x = Math.round(((c.x * span + t * c.sp) % span) - img.width - 10)
      L[c.far ? 'nuvens-longe' : 'nuvens-perto'].ctx.drawImage(img, x + no.x, Math.round(c.y * H) + no.y)
    })
    L['nuvens-longe'].ctx.globalAlpha = 1; L['nuvens-perto'].ctx.globalAlpha = 1
  }

  // pétalas
  const pt = recolor(sp.cenario.petalaTras, palName), pf = recolor(sp.cenario.petalaFrente, palName)
  const np = Math.max(26, Math.round(PETALS.length * Math.min(1, W / 300)))
  const po = off('petalas')
  piscaSel(L['petalas-tras'].ctx, 'petalas', t); piscaSel(L['petalas-frente'].ctx, 'petalas', t)
  PETALS.slice(0, np).forEach((q) => {
    const img = q.front ? pf : pt
    if (!img) return
    const y = Math.round(((q.y * H + t * q.sp) % (H + 10)) - 5)
    const x = Math.round((((q.x * (W + 40) - t * q.sp * 0.6 + Math.sin(t + q.sway) * 4) % (W + 40)) + W + 40) % (W + 40) - 20)
    L[q.front ? 'petalas-frente' : 'petalas-tras'].ctx.drawImage(img, x + po.x, y + po.y)
  })
  L['petalas-tras'].ctx.globalAlpha = 1; L['petalas-frente'].ctx.globalAlpha = 1

  drawCharacter(L.personagem.ctx, sp, s)
}

let eyeTmp
function drawCharacter(ctx, sp, s) {
  const { expr, blink, look, bob, t, palName } = s
  const g = (img) => recolor(img, palName)
  // tudo aqui é em pixels da personagem (s.hx/s.hy vêm em pixels do cenário, por isso o * R)
  // canto de cima/esquerda do quadro: a cabeça segue o mouse, o corpo fica
  const hairLag = s.hairLag * R
  const hx = Math.round(s.hx * R - CABECA.x + look.x * R), hy = Math.round(s.hy * R - CABECA.y + (bob + look.y) * R)
  const bx = Math.round(s.hx * R - CABECA.x)
  // desenha uma peça com o ajuste do editor (e piscando se estiver selecionada)
  const at = (img, id, x = hx, y = hy) => {
    if (!img) return
    const o = off(id)
    piscaSel(ctx, id, t)
    ctx.drawImage(g(img), x + o.x, y + o.y)
    ctx.globalAlpha = 1
  }

  const e = blink && expr !== 'brava' && expr !== 'dormindo' ? 'piscando' : expr

  at(sp.base['cabelo-tras'], 'cabelo-tras', hx, hy + hairLag)
  at(sp.base.corpo, 'corpo', bx, hy)
  at(sp.base.rosto, 'rosto')
  at(peca(sp, expr, 'bochechas'), 'bochechas')

  // olhos: fundo branco -> íris (só aparece em cima do fundo) -> contorno/cílios/pálpebra por cima
  const fundo = e === 'piscando' ? null : sp.expr[e]?.['olhos-fundo']
  if (fundo) {
    eyeTmp ??= document.createElement('canvas')
    eyeTmp.width = QUADRO.w; eyeTmp.height = QUADRO.h
    const ec = eyeTmp.getContext('2d')
    ec.clearRect(0, 0, QUADRO.w, QUADRO.h)
    const fo = off('olhos-fundo')
    ec.drawImage(g(fundo), fo.x, fo.y)
    const iris = peca(sp, e, 'iris')
    if (iris) {
      ec.globalCompositeOperation = 'source-atop'
      const dx = clamp(Math.round(look.x * IRIS_ANDA.x), -IRIS_ANDA.x, IRIS_ANDA.x)
      const dy = clamp(Math.round(look.y * (IRIS_ANDA.y + 0.4)), -IRIS_ANDA.y, IRIS_ANDA.y)
      OLHOS.forEach((o, i) => {
        const a = off(i ? 'olho-direito' : 'olho-esquerdo')
        ec.drawImage(g(iris), o.x + a.x + dx - Math.floor(iris.width / 2), o.y + a.y + dy - Math.floor(iris.height / 2))
      })
      ec.globalCompositeOperation = 'source-over'
    }
    piscaSel(ctx, editor.sel === 'olho-esquerdo' || editor.sel === 'olho-direito' ? editor.sel : 'olhos-fundo', t)
    ctx.drawImage(eyeTmp, hx, hy)
    ctx.globalAlpha = 1
  }
  at(sp.expr[e]?.olhos ?? (e === 'piscando' ? null : sp.expr.normal?.olhos), 'olhos')

  // boca (dormindo alterna boca e boca-2 = ronquinho)
  const b2 = sp.expr[expr]?.['boca-2']
  at(b2 && Math.sin(t * 2) > 0 ? b2 : peca(sp, expr, 'boca'), 'boca')

  at(sp.base.franja, 'franja')
  at(sp.base.ahoge, 'ahoge', hx, hy + hairLag)
  at(peca(sp, expr, 'sobrancelhas'), 'sobrancelhas')
  at(sp.expr[expr]?.extra, 'extra')

  // Zzz subindo
  const z = sp.expr[expr]?.zzz
  if (z) for (let k = 0; k < 3; k++) {
    const ph = (t * 0.6 + k / 3) % 1
    at(z, 'zzz', Math.round(hx + CABECA.x + 18 + k * 4 + Math.sin(ph * 6)), Math.round(hy + CABECA.y - 14 - ph * 14))
  }
}

/*
  Junta as camadas na tela (canvas no tamanho real da tela).
  Cada camada é aumentada por um número INTEIRO de pixels de tela por pixel da camada, então nada vira "mixel":
  quando o FOV/zoom muda, ela pula de 4 pra 5 pra 6 pixels de tela, como pixel art de verdade.
  scale = pixels de tela por pixel do cenário. focal = ponto que fica parado (o rosto).
  Devolve o tamanho do pixel da personagem e onde o rosto ficou na tela.
*/
export function composite(out, L, { scale, par, fov, zoom, focal, hide = 0, frame = 0 }) {
  out.imageSmoothingEnabled = false
  out.setTransform(1, 0, 0, 1, 0, 0)
  out.clearRect(0, 0, out.canvas.width, out.canvas.height)
  const spread = 1 + fov * 1.5 // com FOV aberto, o parallax também separa mais as camadas
  const F = { x: focal.x * scale, y: focal.y * scale }
  let info = { px: 1, x: F.x, y: F.y }
  for (const c of CAMADAS) {
    const r = c.id === 'personagem' ? R : 1
    const P = Math.max(1, Math.round((scale * (1 + fov * c.f * 0.9) * zoom) / r))
    const ox = Math.round(-par.x * c.k * spread) * scale, oy = Math.round(-par.y * c.k * spread * 0.5) * scale
    let dx = Math.round(F.x + ox - (focal.x * r + M * r) * P)
    let dy = Math.round(F.y + oy - (focal.y * r + M * r) * P)
    if (c.id === 'personagem') {
      info = { px: P, x: F.x + ox, y: F.y + oy }
      if (hide > 0.999) continue
      dy += Math.round(hide * hide * out.canvas.height) // ela se esconde descendo
    }
    out.drawImage(L[c.id].cv, dx, dy, L[c.id].cv.width * P, L[c.id].cv.height * P)
  }
  if (frame > 0.01) drawFrame(out, info, frame)
  return info
}

// Moldura de quadro em volta do rosto (prévia do "ícone"): escurece o resto e desenha a moldura em pixels
function drawFrame(out, { px, x, y }, a) {
  const cw = out.canvas.width, ch = out.canvas.height
  const half = Math.round(17 * px), b = px // tamanho em pixels da personagem
  const x0 = Math.round(x - half), y0 = Math.round(y - half - px), s = half * 2
  out.globalAlpha = a * 0.88
  out.fillStyle = '#0d0a1a'
  out.fillRect(0, 0, cw, y0 - 4 * b); out.fillRect(0, y0 + s + 4 * b, cw, ch)
  out.fillRect(0, y0 - 4 * b, x0 - 4 * b, s + 8 * b); out.fillRect(x0 + s + 4 * b, y0 - 4 * b, cw, s + 8 * b)
  out.globalAlpha = a
  const aneis = ['#2a1733', '#8a5a1c', '#ffd36b', '#c9922e']
  aneis.forEach((cor, i) => {
    const k = 4 - i
    out.fillStyle = cor
    out.fillRect(x0 - k * b, y0 - k * b, s + 2 * k * b, b)
    out.fillRect(x0 - k * b, y0 + s + (k - 1) * b, s + 2 * k * b, b)
    out.fillRect(x0 - k * b, y0 - k * b, b, s + 2 * k * b)
    out.fillRect(x0 + s + (k - 1) * b, y0 - k * b, b, s + 2 * k * b)
  })
  out.globalAlpha = 1
}
