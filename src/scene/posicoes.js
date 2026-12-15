/*
  Ajuste fino de posição de cada peça, feito pelo editor escondido (tecla E).
  Fica salvo em public/sprites/posicoes.json. Os números são deslocamentos em pixels
  a partir de onde a peça fica por padrão (0, 0 = sem mudança).
*/
export const ITENS = [
  { grupo: 'Personagem', id: 'personagem', nome: 'Personagem inteira' },
  { grupo: 'Personagem', id: 'cabelo-tras', nome: 'Cabelo de trás' },
  { grupo: 'Personagem', id: 'corpo', nome: 'Corpo' },
  { grupo: 'Personagem', id: 'rosto', nome: 'Rosto' },
  { grupo: 'Personagem', id: 'franja', nome: 'Franja' },
  { grupo: 'Personagem', id: 'ahoge', nome: 'Ahoge' },
  { grupo: 'Rosto', id: 'olho-esquerdo', nome: 'Olho esquerdo (onde a íris fica)' },
  { grupo: 'Rosto', id: 'olho-direito', nome: 'Olho direito (onde a íris fica)' },
  { grupo: 'Rosto', id: 'olhos-fundo', nome: 'Branco dos olhos' },
  { grupo: 'Rosto', id: 'olhos', nome: 'Olhos (contorno/cílios)' },
  { grupo: 'Rosto', id: 'sobrancelhas', nome: 'Sobrancelhas' },
  { grupo: 'Rosto', id: 'boca', nome: 'Boca' },
  { grupo: 'Rosto', id: 'bochechas', nome: 'Bochechas' },
  { grupo: 'Rosto', id: 'extra', nome: 'Extra (suor, raiva)' },
  { grupo: 'Rosto', id: 'zzz', nome: 'Zzz' },
  { grupo: 'Cenário', id: 'ceu', nome: 'Céu' },
  { grupo: 'Cenário', id: 'lua', nome: 'Lua' },
  { grupo: 'Cenário', id: 'sol', nome: 'Sol' },
  { grupo: 'Cenário', id: 'nuvens', nome: 'Nuvens (altura)' },
  { grupo: 'Cenário', id: 'morros-longe', nome: 'Morros de longe' },
  { grupo: 'Cenário', id: 'morros-perto', nome: 'Morros de perto' },
  { grupo: 'Cenário', id: 'estrelas', nome: 'Estrelas' },
  { grupo: 'Cenário', id: 'petalas', nome: 'Pétalas' },
]

// estado atual (o render lê daqui todo frame)
export const POS = {}
export const editor = { aberto: false, sel: null }

export const get = (id) => POS[id] ?? { x: 0, y: 0 }
export function set(id, x, y) {
  if (!x && !y) delete POS[id]
  else POS[id] = { x, y }
}

// posições do projeto (do posicoes.json), sem as mudanças do visitante
const BASE = {}
export async function carregar() {
  try {
    const r = await fetch(import.meta.env.BASE_URL + 'sprites/posicoes.json', { cache: 'no-store' })
    if (r.ok) { const j = await r.json(); Object.assign(BASE, structuredClone(j)); Object.assign(POS, j) }
  } catch { /* sem arquivo ainda: tudo na posição padrão */ }
}

// Telas que mostram a Komi original (comissões etc.): troca as posições do visitante pelas do projeto e depois devolve
let guardadas = null
export function modoOriginal(on) {
  if (on && !guardadas) {
    guardadas = structuredClone(POS)
    for (const k of Object.keys(POS)) delete POS[k]
    Object.assign(POS, structuredClone(BASE))
  } else if (!on && guardadas) {
    for (const k of Object.keys(POS)) delete POS[k]
    Object.assign(POS, guardadas)
    guardadas = null
  }
}
export const posicoesBase = () => BASE

// Salva no projeto (só funciona com npm run dev). Se não der, baixa o arquivo pra você colocar em public/sprites.
export async function salvar() {
  const json = JSON.stringify(POS, null, 2)
  try {
    const r = await fetch('/__salvar-posicoes', { method: 'POST', body: json })
    if (r.ok) return 'salvo em public/sprites/posicoes.json'
  } catch { /* cai pro download */ }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  a.download = 'posicoes.json'
  a.click()
  return 'baixado: coloca o posicoes.json em public/sprites'
}
