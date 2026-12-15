import { db, urlPublica, nomeArquivo } from './supabase'
import { set, posicoesBase } from '../scene/posicoes'
import { PALETTES } from '../scene/palette'

/*
  "Nomes" da Komi: cada nome guarda uma Komi customizada que qualquer um pode abrir e editar
  (a não ser que esteja travada com código). Tudo é público; quem modera é o admin.
  O que entra num nome: paleta, céu, ciclo, expressão, posições e sprites trocados.
*/

// trocas feitas na tela (sprites por chave de slot → URL, posições por peça → {x,y})
export const meus = { sprites: {}, pos: {} }
export const chaveSlot = (slot) => `${slot.grupo}:${slot.expr ?? ''}:${slot.k}`
const slotDaChave = (c) => { const [grupo, expr, k] = c.split(':'); return { grupo, expr: expr || undefined, k } }
export const chaveNome = (n) => n.trim().toLowerCase()
export const nomeValido = (n) => /^[a-z0-9][a-z0-9 _.-]{1,23}$/.test(chaveNome(n))

export function capturar(api) {
  return { paleta: api.palette, dia: api.day, ciclo: api.cycle, expr: api.expr ?? null, pos: { ...meus.pos }, sprites: { ...meus.sprites } }
}

// põe uma Komi salva na tela (ou volta pro original com dados = {})
export async function aplicar(dados, api) {
  api.restaurarTudo()
  const base = posicoesBase()
  for (const id of Object.keys(meus.pos)) set(id, base[id]?.x ?? 0, base[id]?.y ?? 0)
  meus.sprites = {}; meus.pos = {}
  api.setPalette(dados.paleta && PALETTES[dados.paleta] ? dados.paleta : 'uva')
  if (typeof dados.dia === 'number') api.setDay(dados.dia)
  if (!!dados.ciclo !== !!api.cycle) api.toggleCycle()
  api.forceExpr(dados.expr ?? null)
  for (const [id, p] of Object.entries(dados.pos ?? {})) { set(id, p.x, p.y); meus.pos[id] = p }
  const sprites = Object.entries(dados.sprites ?? {})
  if (sprites.length) {
    while (!api.spritesProntos()) await new Promise((r) => setTimeout(r, 200))
    for (const [chave, url] of sprites) if (await api.trocarSprite(slotDaChave(chave), url)) meus.sprites[chave] = url
  }
}

// ---------- banco ----------
export async function buscarNome(nome) {
  const { data, error } = await db.from('komi_nicks').select('chave, nome, dados, travado').eq('chave', chaveNome(nome)).maybeSingle()
  if (error) throw error
  return data // null = nome livre
}

const ERROS = {
  nome_invalido: 'Names use 2–24 letters, numbers, spaces, - _ .',
  bloqueado: 'This name was blocked.',
  travado: 'This name is locked. Enter its code to edit.',
  grande_demais: 'Too much data to save.',
}
export async function salvarNome(nome, dados, codigo) {
  await sessaoAnonima() // só pra registrar quem salvou (o histórico guarda isso)
  const { data, error } = await db.rpc('komi_salvar_nick', { p_nome: nome.trim(), p_dados: dados, p_codigo: codigo || null })
  if (error) {
    const chave = Object.keys(ERROS).find((k) => error.message.includes(k))
    throw new Error(chave ? ERROS[chave] : error.message)
  }
  return data
}

export async function conferirCodigo(nome, codigo) {
  const { data, error } = await db.rpc('komi_conferir_codigo', { p_nome: nome, p_codigo: codigo })
  if (error) throw error
  return !!data
}

export async function historico(nome) {
  const { data, error } = await db.from('komi_nick_versoes').select('id, dados, criado_em').eq('chave', chaveNome(nome)).order('criado_em', { ascending: false }).limit(15)
  if (error) throw error
  return data
}

// sprites precisam de um usuário (anônimo) pra subir na pasta dele
async function sessaoAnonima() {
  const { data } = await db.auth.getSession()
  if (data.session) return data.session
  const r = await db.auth.signInAnonymously()
  if (r.error) throw new Error('Turn on anonymous sign-ins in Supabase')
  return r.data.session
}
export async function subirSprite(file) {
  const s = await sessaoAnonima()
  const caminho = `${s.user.id}/${nomeArquivo(file)}`
  const { error } = await db.storage.from('komi-sprites').upload(caminho, file)
  if (error) throw error
  return urlPublica('komi-sprites', caminho)
}

// ---------- lembrar no navegador ----------
const LS = { nome: 'komi-nome', rascunho: 'komi-rascunho', codigo: (c) => `komi-codigo:${c}` }
const ler = (k) => { try { return localStorage.getItem(k) } catch { return null } }
const gravar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch { /* sem storage */ } }
export const lembrado = {
  nome: () => ler(LS.nome),
  setNome: (n) => gravar(LS.nome, n),
  codigo: (n) => ler(LS.codigo(chaveNome(n))),
  setCodigo: (n, c) => gravar(LS.codigo(chaveNome(n)), c),
  rascunho: () => { try { return JSON.parse(ler(LS.rascunho)) } catch { return null } },
  setRascunho: (d) => gravar(LS.rascunho, d ? JSON.stringify(d) : null),
}
