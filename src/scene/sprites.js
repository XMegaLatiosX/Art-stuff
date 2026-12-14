import { PALETTES } from './palette'

/*
  Carrega as texturas de public/sprites. Tudo é PNG: é só abrir no Aseprite, desenhar por cima e salvar.
  Arquivo que não existe é ignorado (sem quebrar nada), então dá pra criar um novo quando quiser.

  Personagem: TODOS os PNGs dela têm o mesmo tamanho (QUADRO) e ficam empilhados no mesmo lugar,
  igual layers do Aseprite. A exceção é a íris, que é pequena e o código move até cada olho.
*/
export const QUADRO = { w: 56, h: 83 }

// Resolução da personagem em relação ao cenário. 2 = cada pixel dela tem metade do tamanho de um pixel do cenário,
// ou seja, ela aparece com metade do tamanho. Quando redesenhar com o dobro de pixels (112×166), ela volta ao tamanho
// de antes, só que com mais detalhe. Pode usar 3, 4...
export const RES_PERSONAGEM = 2
export const CABECA = { x: 28, y: 25 } // centro da cabeça dentro do quadro
export const OLHOS = [{ x: 21, y: 29 }, { x: 35, y: 29 }] // centro de cada olho (onde a íris fica quando ela olha pra frente)
export const IRIS_ANDA = { x: 2, y: 1 } // quantos pixels a íris pode andar pra cada lado

export const EXPRESSOES = ['normal', 'feliz', 'surpresa', 'brava', 'sono', 'dormindo', 'piscando']
const PECAS_EXPRESSAO = ['olhos-fundo', 'olhos', 'iris', 'sobrancelhas', 'boca', 'boca-2', 'bochechas', 'extra', 'zzz']
const BASE = ['cabelo-tras', 'corpo', 'rosto', 'franja', 'ahoge', 'iris']
const HORAS = ['noite', 'por-do-sol', 'dia']

function load(src) {
  return new Promise((res) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = () => res(null)
    img.src = src
  })
}

export async function loadSprites() {
  const root = import.meta.env.BASE_URL + 'sprites/'
  const p = (path) => load(root + path + '.png')
  const sp = { base: {}, expr: {}, cenario: {}, cenarioDet: {} }
  await Promise.all([
    ...BASE.map(async (k) => { sp.base[k] = await p('personagem/base/' + k) }),
    ...EXPRESSOES.flatMap((e) => { sp.expr[e] = {}; return PECAS_EXPRESSAO.map(async (k) => { sp.expr[e][k] = await p(`personagem/expressoes/${e}/${k}`) }) }),
    ...['ceu', 'morros-longe', 'morros-perto'].flatMap((k) => { sp.cenario[k] = {}; return HORAS.map(async (h) => { sp.cenario[k][h] = await p(`cenario/${k}/${h}`) }) }),
    // versão "fundo detalhado" (extra da comissão): public/sprites/cenario-detalhado/<camada>/<hora>.png
    ...['ceu', 'morros-longe', 'morros-perto'].flatMap((k) => { sp.cenarioDet[k] = {}; return HORAS.map(async (h) => { sp.cenarioDet[k][h] = await p(`cenario-detalhado/${k}/${h}`) }) }),
    (async () => { sp.cenario.lua = await p('cenario/lua/lua') })(),
    (async () => { sp.cenario.sol = await p('cenario/sol/sol') })(),
    (async () => { sp.cenario.nuvens = (await Promise.all([1, 2, 3, 4, 5, 6].map((i) => p('cenario/nuvens/nuvem-' + i)))).filter(Boolean) })(),
    (async () => { sp.cenario.petalaTras = await p('cenario/petalas/petala-tras'); sp.cenario.petalaFrente = await p('cenario/petalas/petala-frente') })(),
  ])
  return sp
}

// Peça de uma expressão, com reserva: se a expressão não tiver aquela peça, usa a do "normal" (ou a base, no caso da íris).
export function peca(sp, expr, k) {
  return sp.expr[expr]?.[k] ?? (k === 'iris' ? sp.base.iris : sp.expr.normal?.[k] ?? null)
}

/*
  Paletas (teclas 1–4): os PNGs são desenhados com as cores da paleta "uva".
  Pra trocar de paleta, o código troca cada cor da uva pela cor equivalente da outra paleta.
  Cor que você inventar (fora da uva) continua igual em todas.
*/
const cache = new WeakMap()
const hex = (c) => parseInt(c.slice(1), 16)
function colorMap(name) {
  const from = PALETTES.uva, to = PALETTES[name], m = new Map()
  for (const k of Object.keys(from)) {
    const a = [].concat(from[k]), b = [].concat(to[k] ?? from[k])
    a.forEach((c, i) => { if (typeof c === 'string' && c.startsWith('#')) m.set(hex(c), hex(b[i] ?? c)) })
  }
  return m
}
const maps = {}
export function recolor(img, name) {
  if (!img || name === 'uva') return img
  let byPal = cache.get(img)
  if (!byPal) cache.set(img, (byPal = {}))
  if (byPal[name]) return byPal[name]
  const c = document.createElement('canvas')
  c.width = img.width; c.height = img.height
  const ctx = c.getContext('2d')
  ctx.drawImage(img, 0, 0)
  const d = ctx.getImageData(0, 0, c.width, c.height)
  const m = (maps[name] ??= colorMap(name))
  for (let i = 0; i < d.data.length; i += 4) {
    if (!d.data[i + 3]) continue
    const v = m.get((d.data[i] << 16) | (d.data[i + 1] << 8) | d.data[i + 2])
    if (v !== undefined) { d.data[i] = v >> 16; d.data[i + 1] = (v >> 8) & 255; d.data[i + 2] = v & 255 }
  }
  ctx.putImageData(d, 0, 0)
  return (byPal[name] = c)
}
