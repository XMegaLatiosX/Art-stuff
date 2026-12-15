import { useCallback, useEffect, useRef, useState } from 'react'
import { db } from '../db/supabase'
import { aplicar, buscarNome, capturar, chaveNome, conferirCodigo, historico, lembrado, nomeValido, salvarNome } from '../db/nicks'
import { TRAVA } from './config'

/*
  Estado da "Komi com nome": qual nome está aberto, se tem mudança sem salvar, se está travado.
  Sem nome aberto, a customização fica só neste navegador (rascunho).
*/
export function useMinhaKomi(api) {
  const [nome, setNome] = useState(null)       // nome aberto (como a pessoa escreveu)
  const [travado, setTravado] = useState(false)
  const [codigo, setCodigo] = useState(null)   // código válido digitado (libera editar nome travado)
  const [sujo, setSujo] = useState(false)
  const [status, setStatus] = useState('')
  const salvo = useRef(null)                   // JSON da última versão salva/aberta
  const pronto = useRef(false)

  const mudou = useCallback(() => {
    if (!pronto.current) return
    const atual = JSON.stringify(capturar(api))
    if (!nome) lembrado.setRascunho(JSON.parse(atual))
    setSujo(nome ? atual !== salvo.current : false)
  }, [api, nome])

  // ao abrir o site: nome lembrado ou rascunho
  useEffect(() => {
    ;(async () => {
      const n = db && lembrado.nome()
      if (n) await abrir(n, true)
      else { const r = lembrado.rascunho(); if (r) await aplicar(r, api) }
      pronto.current = true
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // paleta, céu, ciclo e expressão mudam pelo App: confere se ficou diferente do salvo
  useEffect(() => { mudou() }, [api.palette, api.day, api.cycle, api.expr]) // eslint-disable-line react-hooks/exhaustive-deps

  async function abrir(n, silencioso = false) {
    if (!db) return
    if (!nomeValido(n)) { setStatus('Names use 2–24 letters, numbers, spaces, - _ .'); return }
    setStatus(silencioso ? '' : 'Opening...')
    try {
      const achado = await buscarNome(n)
      pronto.current = false
      if (achado) {
        await aplicar(achado.dados, api)
        setNome(achado.nome); setTravado(achado.travado)
        salvo.current = JSON.stringify(capturar(api))
        setStatus(silencioso ? '' : `Opened ${achado.nome}`)
      } else {
        setNome(n.trim()); setTravado(false)
        salvo.current = null
        setStatus('New name! Save to claim it.')
      }
      const c = lembrado.codigo(n)
      setCodigo(c && (await conferirCodigo(n, c)) ? c : null)
      lembrado.setNome(n.trim())
    } catch (e) { setStatus(e.message) }
    pronto.current = true
    setSujo(salvo.current === null)
  }

  async function salvar() {
    if (!nome) return
    setStatus('Saving...')
    try {
      const r = await salvarNome(nome, capturar(api), codigo)
      salvo.current = JSON.stringify(capturar(api))
      setNome(r.nome); setTravado(r.travado); setSujo(false)
      setStatus(`Saved as ${r.nome}`)
    } catch (e) { setStatus(e.message) }
  }

  function fechar() {
    setNome(null); setTravado(false); setCodigo(null); setSujo(false); setStatus('')
    lembrado.setNome(null)
    lembrado.setRascunho(capturar(api))
  }

  async function usarCodigo(c) {
    if (!(await conferirCodigo(nome, c))) { setStatus('Wrong code'); return }
    lembrado.setCodigo(nome, c); setCodigo(c); setStatus('Unlocked on this browser')
  }

  async function restaurar(dados) {
    pronto.current = false
    await aplicar(dados, api)
    pronto.current = true
    mudou()
    setSujo(true)
    setStatus('Restored here. Save to make it the current version.')
  }

  return { nome, travado, podeEditar: !travado || !!codigo, sujo, status, setStatus, abrir, salvar, fechar, usarCodigo, restaurar, mudou }
}

// faixa do nome no topo da customização
export function NomeKomi({ mk, hv }) {
  const [texto, setTexto] = useState('')
  const [hist, setHist] = useState(null)
  const [cod, setCod] = useState('')
  if (!db) return null

  const verHistorico = async () => {
    if (hist) { setHist(null); return }
    try { setHist(await historico(mk.nome)) } catch (e) { mk.setStatus(e.message) }
  }

  if (!mk.nome) {
    return (
      <form className="mnome" onSubmit={(e) => { e.preventDefault(); if (texto.trim()) mk.abrir(texto) }}>
        <p className="msub">Give your Komi a name to save it and open it anywhere. Anyone with the name can see and edit it.</p>
        <div className="mnome-row">
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="name (e.g. pikachu)" maxLength={24} spellCheck={false} />
          <button className="mchip" {...hv}>Open</button>
        </div>
        {mk.status && <p className="mhint">{mk.status}</p>}
      </form>
    )
  }

  return (
    <div className="mnome">
      <div className="mnome-row">
        <span className="mnome-nome">{mk.travado ? '🔒 ' : ''}{mk.nome}</span>
        <button className={`mchip ${mk.sujo && mk.podeEditar ? 'is-on' : ''}`} {...hv} disabled={!mk.sujo || !mk.podeEditar} onClick={mk.salvar}>
          {mk.sujo ? 'Save' : 'Saved'}
        </button>
        <button className="mchip" {...hv} onClick={verHistorico}>History</button>
        <button className="mchip" {...hv} onClick={() => { setHist(null); mk.fechar() }} title="close this name">✕</button>
      </div>
      {mk.travado && !mk.podeEditar && (
        <form className="mnome-row" onSubmit={(e) => { e.preventDefault(); mk.usarCodigo(cod) }}>
          <input value={cod} onChange={(e) => setCod(e.target.value)} placeholder="code to edit" type="password" />
          <button className="mchip" {...hv}>Unlock</button>
        </form>
      )}
      {!mk.travado && TRAVA.url && (
        <a className="mhint mtrava" href={TRAVA.url} target="_blank" rel="noreferrer">Lock this name so only you can edit it: {TRAVA.preco}</a>
      )}
      {mk.status && <p className="mhint">{mk.status}</p>}
      {hist && (
        <ul className="mhist">
          {hist.length === 0 && <li className="msub">No versions yet.</li>}
          {hist.map((v, i) => (
            <li key={v.id}>
              <span>{i === 0 ? 'current' : new Date(v.criado_em).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
              {i > 0 && <button className="mchip" {...hv} onClick={() => mk.restaurar(v.dados)}>Restore</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
