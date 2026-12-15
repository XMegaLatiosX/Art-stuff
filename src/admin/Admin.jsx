import { useEffect, useRef, useState } from 'react'
import { db } from '../db/supabase'
import { listarGaleria, salvarObra, apagarObra, subirImagemGaleria } from '../db/galeria'
import '../menu/fonts.css'
import './admin.css'

/*
  Painel de admin: site.com/#admin
  Entra com o e-mail/senha do usuário que você criou no Supabase (Authentication > Users).
  Só esse e-mail consegue mexer (a regra fica no supabase/setup.sql).
*/
export default function Admin() {
  const [sessao, setSessao] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (!db) { setCarregando(false); return }
    db.auth.getSession().then(({ data }) => { setSessao(data.session); setCarregando(false) })
    const { data } = db.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!db) return <Casca><p>O Supabase ainda não está configurado. Cria o <code>.env.local</code> (veja o README) e reinicia o <code>npm run dev</code>.</p></Casca>
  if (carregando) return <Casca><p>Carregando...</p></Casca>
  if (!sessao || sessao.user.is_anonymous) return <Casca><Login /></Casca>
  return <Casca email={sessao.user.email}><Abas /></Casca>
}

function Abas() {
  const [aba, setAba] = useState('galeria')
  return (
    <>
      <nav className="adm-abas">
        <button className={aba === 'galeria' ? 'is-on' : ''} onClick={() => setAba('galeria')}>Galeria</button>
        <button className={aba === 'nomes' ? 'is-on' : ''} onClick={() => setAba('nomes')}>Nomes</button>
      </nav>
      {aba === 'galeria' ? <Galeria /> : <Nomes />}
    </>
  )
}

function Casca({ children, email }) {
  return (
    <div className="adm">
      <header className="adm-top">
        <h1>Komi · admin</h1>
        <a href="#">ver o site</a>
        {email && <span className="adm-email">{email}</span>}
        {email && <button onClick={() => db.auth.signOut()}>Sair</button>}
      </header>
      <main className="adm-main">{children}</main>
    </div>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const entrar = async (e) => {
    e.preventDefault()
    setErro('')
    const { error } = await db.auth.signInWithPassword({ email, password: senha })
    if (error) setErro(error.message === 'Invalid login credentials' ? 'E-mail ou senha errados.' : error.message)
  }
  return (
    <form className="adm-login" onSubmit={entrar}>
      <label>E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
      <label>Senha<input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" required /></label>
      <button type="submit">Entrar</button>
      {erro && <p className="adm-erro">{erro}</p>}
    </form>
  )
}

function Galeria() {
  const [obras, setObras] = useState([])
  const [aviso, setAviso] = useState('')
  const [arrastando, setArrastando] = useState(false)
  const input = useRef(null)

  const recarregar = () => listarGaleria({ todas: true }).then(setObras)
  useEffect(() => { recarregar() }, [])

  const avisar = (t) => { setAviso(t); clearTimeout(avisar.t); avisar.t = setTimeout(() => setAviso(''), 3500) }
  const falhou = (e) => avisar(/row-level|permission|403|Unauthorized/i.test(e.message) ? 'Sem permissão: confere se o e-mail no setup.sql é o mesmo do login.' : e.message)

  const adicionar = async (files) => {
    for (const f of [...files].filter((f) => f.type.startsWith('image/'))) {
      try {
        avisar(`Subindo ${f.name}...`)
        const img = await subirImagemGaleria(f)
        const titulo = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
        await salvarObra({ titulo, img, preco: '', status: 'for sale', ordem: obras.length, publicado: false })
        avisar('Adicionada como rascunho. Preenche e marca "No site".')
      } catch (e) { falhou(e) }
    }
    recarregar()
  }

  const mudar = (id, campo, valor) => setObras((os) => os.map((o) => (o.id === id ? { ...o, [campo]: valor, _sujo: true } : o)))
  const salvar = async (o) => {
    const { _sujo, created_at, ...campos } = o // eslint-disable-line no-unused-vars
    try { await salvarObra(campos); mudar(o.id, '_sujo', false); avisar('Salvo.') } catch (e) { falhou(e) }
  }
  const trocarImagem = async (o, f) => {
    try { const img = await subirImagemGaleria(f); await salvarObra({ id: o.id, img }); recarregar(); avisar('Imagem trocada.') } catch (e) { falhou(e) }
  }
  const apagar = async (o) => {
    if (!window.confirm(`Apagar "${o.titulo}"? Não dá pra desfazer.`)) return
    try { await apagarObra(o); recarregar(); avisar('Apagada.') } catch (e) { falhou(e) }
  }
  const mover = async (i, d) => {
    const j = i + d
    if (j < 0 || j >= obras.length) return
    const nova = [...obras];[nova[i], nova[j]] = [nova[j], nova[i]]
    setObras(nova)
    try { await Promise.all(nova.map((o, k) => (o.ordem !== k ? salvarObra({ id: o.id, ordem: k }) : null))); recarregar() } catch (e) { falhou(e) }
  }

  return (
    <div
      className={`adm-galeria ${arrastando ? 'is-drop' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setArrastando(true) }}
      onDragLeave={() => setArrastando(false)}
      onDrop={(e) => { e.preventDefault(); setArrastando(false); adicionar(e.dataTransfer.files) }}
    >
      <div className="adm-barra">
        <h2>Galeria <small>{obras.length} {obras.length === 1 ? 'arte' : 'artes'}</small></h2>
        <button onClick={() => input.current.click()}>+ Nova arte</button>
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { adicionar(e.target.files); e.target.value = '' }} />
      </div>
      <p className="adm-dica">Arrasta imagens pra cá pra adicionar várias de uma vez. Novas entram como rascunho (fora do site).</p>
      {aviso && <p className="adm-aviso">{aviso}</p>}

      {obras.length === 0 && <p className="adm-vazio">Nenhuma arte ainda. Clica em "+ Nova arte".</p>}
      <ul className="adm-lista">
        {obras.map((o, i) => (
          <li key={o.id} className={`adm-obra ${o.publicado ? '' : 'is-rascunho'}`}>
            <label className="adm-thumb" title="Trocar imagem">
              {o.img ? <img src={o.img} alt="" /> : <span>sem imagem</span>}
              <input type="file" accept="image/*" hidden onChange={(e) => e.target.files[0] && trocarImagem(o, e.target.files[0])} />
            </label>
            <div className="adm-campos">
              <input className="adm-titulo" value={o.titulo ?? ''} onChange={(e) => mudar(o.id, 'titulo', e.target.value)} placeholder="Título" />
              <div className="adm-linha">
                <input value={o.preco ?? ''} onChange={(e) => mudar(o.id, 'preco', e.target.value)} placeholder="Preço ($25)" />
                <select value={o.status} onChange={(e) => mudar(o.id, 'status', e.target.value)}>
                  <option value="for sale">for sale</option>
                  <option value="sold">sold</option>
                </select>
                <label className="adm-check"><input type="checkbox" checked={o.publicado} onChange={(e) => mudar(o.id, 'publicado', e.target.checked)} /> No site</label>
              </div>
              <input value={o.link ?? ''} onChange={(e) => mudar(o.id, 'link', e.target.value)} placeholder="Link de compra (Ko-fi, INPRNT...)" />
            </div>
            <div className="adm-acoes">
              <button onClick={() => mover(i, -1)} disabled={i === 0} title="Subir">▲</button>
              <button onClick={() => mover(i, 1)} disabled={i === obras.length - 1} title="Descer">▼</button>
              <button className="adm-salvar" onClick={() => salvar(o)} disabled={!o._sujo}>{o._sujo ? 'Salvar' : 'Salvo'}</button>
              <button className="adm-apagar" onClick={() => apagar(o)}>Apagar</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------- Moderação dos nomes ----------
function Nomes() {
  const [lista, setLista] = useState([])
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState(null) // chave com o histórico aberto
  const [versoes, setVersoes] = useState([])
  const [aviso, setAviso] = useState('')

  const avisar = (t) => { setAviso(t); clearTimeout(avisar.t); avisar.t = setTimeout(() => setAviso(''), 3500) }
  const recarregar = async () => {
    let q = db.from('komi_nicks').select('chave, nome, dados, travado, bloqueado, atualizado_em').order('atualizado_em', { ascending: false }).limit(100)
    if (busca.trim()) q = q.ilike('chave', `%${busca.trim().toLowerCase()}%`)
    const { data, error } = await q
    if (error) avisar(error.message); else setLista(data)
  }
  useEffect(() => { recarregar() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const abrirHistorico = async (n) => {
    if (aberto === n.chave) { setAberto(null); return }
    const { data, error } = await db.from('komi_nick_versoes').select('id, dados, criado_em, autor').eq('chave', n.chave).order('criado_em', { ascending: false }).limit(50)
    if (error) return avisar(error.message)
    setVersoes(data); setAberto(n.chave)
  }
  const tentar = async (fn, ok) => { try { const r = await fn(); if (r?.error) throw r.error; avisar(ok); recarregar() } catch (e) { avisar(e.message) } }

  const travar = (n) => {
    const codigo = window.prompt(`Código pra travar "${n.nome}" (mínimo 4 caracteres). Manda esse código pra quem pagou.`)
    if (codigo) tentar(() => db.rpc('komi_travar_nick', { p_nome: n.chave, p_codigo: codigo }), 'Travado.')
  }
  const destravar = (n) => tentar(() => db.rpc('komi_destravar_nick', { p_nome: n.chave }), 'Destravado.')
  const bloquear = (n, sim) => tentar(() => db.from('komi_nicks').update({ bloqueado: sim }).eq('chave', n.chave), sim ? 'Bloqueado.' : 'Desbloqueado.')
  const apagar = (n) => { if (window.confirm(`Apagar "${n.nome}" e todo o histórico?`)) tentar(() => db.from('komi_nicks').delete().eq('chave', n.chave), 'Apagado.') }
  const voltarPara = (n, v) => tentar(() => db.rpc('komi_salvar_nick', { p_nome: n.nome, p_dados: v.dados }), 'Voltou pra essa versão.')

  return (
    <div className="adm-galeria">
      <div className="adm-barra">
        <h2>Nomes <small>{lista.length}</small></h2>
        <form onSubmit={(e) => { e.preventDefault(); recarregar() }} className="adm-busca">
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="buscar nome" />
          <button>Buscar</button>
        </form>
      </div>
      <p className="adm-dica">Os mais recentes primeiro. As miniaturas são os sprites que subiram naquele nome.</p>
      {aviso && <p className="adm-aviso">{aviso}</p>}
      {lista.length === 0 && <p className="adm-vazio">Nenhum nome ainda.</p>}
      <ul className="adm-lista">
        {lista.map((n) => (
          <li key={n.chave} className={`adm-nome ${n.bloqueado ? 'is-rascunho' : ''}`}>
            <div className="adm-nome-top">
              <strong>{n.travado ? '🔒 ' : ''}{n.nome}</strong>
              <span className="adm-meta">{new Date(n.atualizado_em).toLocaleString('pt-BR')}{n.bloqueado ? ' · bloqueado' : ''}</span>
            </div>
            <Miniaturas dados={n.dados} />
            <div className="adm-nome-acoes">
              <button onClick={() => abrirHistorico(n)}>{aberto === n.chave ? 'Fechar histórico' : 'Histórico'}</button>
              {n.travado ? <button onClick={() => destravar(n)}>Destravar</button> : <button onClick={() => travar(n)}>Travar com código</button>}
              <button onClick={() => bloquear(n, !n.bloqueado)}>{n.bloqueado ? 'Desbloquear' : 'Bloquear'}</button>
              <button className="adm-apagar" onClick={() => apagar(n)}>Apagar</button>
            </div>
            {aberto === n.chave && (
              <ul className="adm-versoes">
                {versoes.map((v, i) => (
                  <li key={v.id}>
                    <span className="adm-meta">{i === 0 ? 'atual · ' : ''}{new Date(v.criado_em).toLocaleString('pt-BR')}</span>
                    <Miniaturas dados={v.dados} />
                    {i > 0 && <button onClick={() => voltarPara(n, v)}>Voltar pra esta</button>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Miniaturas({ dados }) {
  const urls = Object.values(dados?.sprites ?? {})
  return (
    <div className="adm-minis">
      <span className="adm-meta">{dados?.paleta ?? 'uva'}{urls.length ? ` · ${urls.length} sprite(s)` : ' · sem sprites'}</span>
      {urls.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" /></a>)}
    </div>
  )
}
