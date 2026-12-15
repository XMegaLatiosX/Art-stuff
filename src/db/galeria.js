import { db, urlPublica, nomeArquivo } from './supabase'
import { GALERIA } from '../menu/config'

// Lista as artes publicadas (ou todas, pro admin). Sem banco, usa a lista do config.js.
export async function listarGaleria({ todas = false } = {}) {
  if (!db) return GALERIA
  let q = db.from('komi_galeria').select('*').order('ordem').order('created_at')
  if (!todas) q = q.eq('publicado', true)
  const { data, error } = await q
  if (error) { console.warn('galeria:', error.message); return todas ? [] : GALERIA }
  return data
}

export async function salvarObra(obra) {
  const { id, ...campos } = obra
  const r = id
    ? await db.from('komi_galeria').update(campos).eq('id', id).select().single()
    : await db.from('komi_galeria').insert(campos).select().single()
  if (r.error) throw r.error
  return r.data
}

export async function apagarObra(obra) {
  const { error } = await db.from('komi_galeria').delete().eq('id', obra.id)
  if (error) throw error
  // apaga a imagem também, se ela estiver no bucket da galeria
  const marca = '/storage/v1/object/public/komi-galeria/'
  if (obra.img?.includes(marca)) await db.storage.from('komi-galeria').remove([obra.img.split(marca)[1]])
}

export async function subirImagemGaleria(file) {
  const caminho = nomeArquivo(file)
  const { error } = await db.storage.from('komi-galeria').upload(caminho, file, { cacheControl: '31536000' })
  if (error) throw error
  return urlPublica('komi-galeria', caminho)
}
