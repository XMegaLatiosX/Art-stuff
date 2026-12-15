import { createClient } from '@supabase/supabase-js'

/*
  Conexão com o Supabase. Os dados vêm do .env.local (veja .env.example).
  Sem eles, `db` fica null e o site funciona igual a antes: galeria do config.js
  e customização que some quando fecha a aba.
*/
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

export const db = url && key ? createClient(url, key) : null

// URL pública de um arquivo num bucket público
export const urlPublica = (bucket, caminho) => db.storage.from(bucket).getPublicUrl(caminho).data.publicUrl

// nome de arquivo seguro + único
export const nomeArquivo = (file) => {
  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '')
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
}
