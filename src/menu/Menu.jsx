import { useCallback, useEffect, useRef, useState } from 'react'
import Icone from './Icone'
import { BOTOES, FOCO_MENU, ABAS_CUSTOM, GALERIA, COMISSOES, DIALOGO, PLATAFORMA, REDES, APOIO, TELAS_KOMI_ORIGINAL } from './config'
import Vitrine, { Extras } from './Vitrine'
import { useMinhaKomi, NomeKomi } from './NomeKomi'
import { listarGaleria } from '../db/galeria'
import AbaSprites from './AbaSprites'
import { PALETTES } from '../scene/palette'
import './menu.css'

const DROP_MS = 230 // conteúdo caindo
const PLAT_MS = 550 // plataforma deslizando/mudando de formato (igual ao CSS)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

// Riscos em pixel subindo e descendo dentro da faixa (sorteados uma vez)
const RISCOS = Array.from({ length: 14 }, (_, i) => ({
  x: 6 + ((i * 37) % 88),
  h: 10 + ((i * 53) % 34),
  dur: 2.2 + ((i * 7) % 10) / 3,
  delay: -((i * 13) % 40) / 10,
  sobe: i % 3 === 0,
  forte: i % 4 === 0,
}))

/*
  api (vem do App):
    hover(on)        -> Komi reage ao passar o mouse
    press()          -> Komi reage ao clique
    foco({x,fov,px,py}) -> leva câmera/Komi/parallax pro foco
    palette, setPalette, day, setDay, toggleCycle, cycle
    forceExpr(nome|null), talk(on)
*/
export default function Menu({ api, visible, onEsconder }) {
  const [view, setView] = useState('menu')
  const [phase, setPhase] = useState('idle') // idle | drop | top
  const [forma, setForma] = useState('menu') // chave de PLATAFORMA ou '_fio'
  const [vw, setVw] = useState(() => window.innerWidth)
  const [dialog, setDialog] = useState(false)
  const [sel, setSel] = useState(0)
  const [tab, setTab] = useState(ABAS_CUSTOM[0].id)
  const [tipo, setTipo] = useState(0) // tipo de comissão aberto
  const [peca, setPeca] = useState('rosto') // peça escolhida na aba Sprites
  const [extras, setExtras] = useState({ personagem: 0, fundo: false, pet: false })
  const mk = useMinhaKomi(api) // Komi com nome (salva no banco)
  const [obras, setObras] = useState(GALERIA) // vem do banco quando tiver Supabase
  useEffect(() => { listarGaleria().then(setObras) }, [])

  // fundo detalhado só vale enquanto a tela de comissões está aberta
  useEffect(() => { api.detalhado(view === 'comissao' && extras.fundo) }, [view, extras.fundo, api])
  // comissões (e o que estiver em TELAS_KOMI_ORIGINAL) mostram a Komi original, sem as trocas do visitante
  useEffect(() => { api.modoOriginal(TELAS_KOMI_ORIGINAL.includes(view)) }, [view, api])
  const busy = useRef(false)
  const pal = PALETTES[api.palette]
  const cores = { a: pal.iris, b: pal.hairLight }

  const animOf = (id) => BOTOES.find((b) => b.id === id)?.anim

  useEffect(() => {
    const onResize = () => setVw(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // geometria da plataforma em px (left, width, inclinação)
  const ladoAtual = useRef('dir')
  const geo = (() => {
    const f = forma === '_fio'
      ? { lado: ladoAtual.current, w: 0, min: 14, max: 14, inclina: 0 }
      : PLATAFORMA[forma] ?? PLATAFORMA.menu
    if (forma !== '_fio') ladoAtual.current = f.lado
    // celular: menu colado na lateral, mais estreito e menos inclinado (senão o topo sai da tela)
    const cel = vw < 700
    const w = cel ? (forma === '_fio' || forma === 'sobre' ? 10 : Math.round(vw * (forma === 'menu' ? 0.5 : 0.64))) : Math.min(Math.max(f.min, f.w * vw), f.max, vw * 0.88)
    const m = cel ? 4 : PLATAFORMA.margem * vw
    return { left: f.lado === 'dir' ? vw - m - w : m, width: w, sk: cel ? Math.sign(f.inclina) * 3 : f.inclina }
  })()

  const go = useCallback(async (alvo) => {
    if (busy.current || alvo === view) return
    busy.current = true
    api.hover(false) // o botão vai sumir, então ela para de reagir ao hover
    const voltando = alvo === 'menu'
    const anim = voltando ? animOf(view) : animOf(alvo)
    const btn = BOTOES.find((b) => b.id === alvo)

    // câmera/Komi/parallax já começam a ir pro foco novo
    if (voltando) { api.foco(FOCO_MENU); api.forceExpr(null) }
    else if (alvo === 'custom') api.foco(ABAS_CUSTOM.find((a) => a.id === tab)?.foco ?? btn.foco)
    else if (alvo === 'comissao') { const c = COMISSOES.tipos[tipo]; api.foco(c.foco); api.preview(c.preview) }
    else api.foco(btn.foco)
    if (voltando) api.preview(null)

    const formaAlvo = voltando ? 'menu' : alvo

    if (anim === 'vira') {
      // afina até virar um fio e abre de novo com a inclinação invertida
      setPhase('drop'); setForma('_fio')
      await sleep(PLAT_MS * 0.6)
      setView(alvo); setForma(formaAlvo); setPhase('top')
      await nextFrame(); setPhase('idle')
    } else if (anim === 'dialogo') {
      if (voltando) {
        setDialog(false); api.talk(false)
        await sleep(260)
        setForma('menu'); setView('menu'); setPhase('top')
        await sleep(PLAT_MS * 0.35); setPhase('idle')
      } else {
        setPhase('drop'); setForma('sobre')
        await sleep(DROP_MS + 150)
        setView(alvo); setDialog(true)
      }
    } else {
      // desce / cruza: o conteúdo cai enquanto a plataforma desliza/estica, o novo vem de cima
      setPhase('drop'); setForma(formaAlvo)
      await sleep(PLAT_MS * 0.65)
      setView(alvo); setPhase('top')
      await nextFrame(); setPhase('idle')
    }
    busy.current = false
  }, [view, tab, tipo, api])

  // teclado estilo jogo: ↑ ↓ escolhe, Enter abre, Esc volta
  useEffect(() => {
    if (!visible) return
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return
      if (view === 'menu') {
        if (e.key === 'ArrowDown') { setSel((s) => (s + 1) % BOTOES.length); e.preventDefault() }
        if (e.key === 'ArrowUp') { setSel((s) => (s + BOTOES.length - 1) % BOTOES.length); e.preventDefault() }
        if (e.key === 'Enter') { api.press(); go(BOTOES[sel].id) }
      } else if (e.key === 'Escape' || e.key === 'Backspace') go('menu')
      else if (view === 'comissao' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault()
        escolheTipo((tipo + (e.key === 'ArrowDown' ? 1 : COMISSOES.tipos.length - 1)) % COMISSOES.tipos.length)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, sel, go, api, visible, tipo]) // eslint-disable-line react-hooks/exhaustive-deps

  const escolheTipo = (k) => {
    if (k === tipo) return
    setTipo(k)
    const c = COMISSOES.tipos[k]
    api.foco(c.foco); api.preview(c.preview)
  }

  const trocaAba = (id) => {
    setTab(id)
    api.foco(ABAS_CUSTOM.find((a) => a.id === id).foco)
    api.press()
  }

  // hover genérico: qualquer coisa clicável dentro do menu faz a Komi reagir
  const hv = { onPointerEnter: () => api.hover(true), onPointerLeave: () => api.hover(false) }

  // cada item recebe um índice pra cair/entrar em cascata
  let i = 0
  // .mi cai/sobe; .mup desfaz a inclinação pra o item ficar em pé
  const item = (key, node, cls = '') => <div key={key} className={`mi ${cls}`} style={{ '--i': i++ }}><div className="mup">{node}</div></div>

  const voltar = item('voltar', (
    <button className="mback" {...hv} onClick={() => { api.press(); go('menu') }}>
      <Icone nome="voltar" size={18} {...cores} /> Back <span className="mkey">Esc</span>
    </button>
  ))

  let conteudo
  if (view === 'menu') {
    conteudo = [
      item('esconder', (
        <button className="mesconder" {...hv} onClick={() => { api.press(); api.hover(false); onEsconder() }}>
          <Icone nome="olho" size={18} {...cores} /> Hide menu
        </button>
      )),
      ...BOTOES.map((b, k) => item(b.id, (
        <button
          className={`mbtn ${b.img ? 'mbtn-img' : ''} ${sel === k ? 'is-sel' : ''}`}
          onPointerEnter={() => { setSel(k); api.hover(true) }}
          onPointerLeave={() => api.hover(false)}
          onClick={() => { api.press(); go(b.id) }}
        >
          {b.img && <span className="mbg" style={{ backgroundImage: `url(${b.img})` }} aria-hidden="true" />}
          <span className="marrow">▶</span>
          {!b.img && <span className="micon"><Icone nome={b.icone} size={40} {...cores} /></span>}
          <span className="mtext"><span className="mname">{b.nome}</span><span className="msub">{b.sub}</span></span>
        </button>
      ), k === 0 ? 'mi-push' : '')),
      item('dica', <p className="mhint">↑ ↓ to choose, Enter to open</p>),
      item('apoio', (
        <a className="msupport" href={APOIO.url} target="_blank" rel="noreferrer" {...hv} onClick={() => api.press()}>
          <Icone nome="cafe" size={22} {...cores} /> {APOIO.texto}
        </a>
      ), 'mi-push'),
      item('redes', (
        <div className="msocial">
          {REDES.map((r) => (
            <a key={r.nome} href={r.url} target="_blank" rel="noreferrer" title={r.url} {...hv} onClick={() => api.press()}>
              <Icone nome={r.icone} size={30} {...cores} />
              <span>{r.nome}</span>
            </a>
          ))}
        </div>
      )),
    ]
  } else if (view === 'galeria') {
    conteudo = [
      voltar,
      item('t', <p className="mtitle">Gallery</p>),
      ...(obras.length ? [] : [item('vazio', <p className="mhint">New pieces coming soon.</p>)]),
      ...obras.map((g, k) => item(g.id ?? g.titulo, (
        <a className="mcard" href={g.link ?? '#'} target={g.link ? '_blank' : undefined} rel="noreferrer" onClick={(e) => { if (!g.link) e.preventDefault(); api.press() }} {...hv}>
          <span className="mart" style={{ '--c1': g.cor?.[0] ?? pal.hair, '--c2': g.cor?.[1] ?? (k % 2 ? pal.iris : pal.near) }}>
            {g.img && <img src={g.img} alt={g.titulo} />}
          </span>
          <span className="mtext">
            <span className="mname">{g.titulo}</span>
            <span className="msub">{g.preco && `${g.preco} · `}<span className={g.status === 'sold' ? 'msold' : 'mok'}>{g.status}</span></span>
          </span>
        </a>
      ))),
    ]
  } else if (view === 'custom') {
    conteudo = [
      voltar,
      item('t', <p className="mtitle">Customize</p>),
      item('nome', <NomeKomi mk={mk} hv={hv} />),
      item('abas', (
        <div className="mtabs">
          {ABAS_CUSTOM.map((a) => (
            <button key={a.id} className={`mtab ${tab === a.id ? 'is-on' : ''}`} {...hv} onClick={() => trocaAba(a.id)}>{a.nome}</button>
          ))}
        </div>
      )),
      ...(tab === 'rosto' ? [
        item('exprs', (
          <div className="mgrid">
            {[['Auto', null], ['Neutral', 'neutral'], ['Happy', 'happy'], ['Surprised', 'surprised'], ['Angry', 'annoyed'], ['Sleepy', 'sleepy']].map(([n, e]) => (
              <button key={n} className={`mchip ${api.expr === e ? 'is-on' : ''}`} {...hv} onClick={() => { api.forceExpr(e); api.press() }}>{n}</button>
            ))}
          </div>
        )),
      ] : tab === 'cabelo' ? [
        item('pals', (
          <div className="mgrid">
            {Object.entries(PALETTES).map(([k, p]) => (
              <button key={k} className={`mswatch ${api.palette === k ? 'is-on' : ''}`} {...hv} onClick={() => { api.setPalette(k); api.press() }}>
                <span style={{ background: `linear-gradient(135deg, ${p.hair} 50%, ${p.iris} 50%)` }} />{k}
              </button>
            ))}
          </div>
        )),
      ] : tab === 'sprites' ? [
        item('sprites', <AbaSprites api={api} peca={peca} setPeca={setPeca} hv={hv} cores={cores} mk={mk} />),
      ] : [
        item('ceus', (
          <div className="mgrid mgrid-3">
            {[['Night', 0, 'noite'], ['Sunset', 0.5, 'por-do-sol'], ['Day', 1, 'dia']].map(([n, v, arq]) => (
              <button key={n} className={`msky ${!api.cycle && Math.abs(api.day - v) < 0.05 ? 'is-on' : ''}`} {...hv} onClick={() => { api.setDay(v); api.press() }}>
                <img src={`/sprites/cenario/ceu/${arq}.png`} alt="" />{n}
              </button>
            ))}
          </div>
        )),
        item('ciclo', <button className={`mchip mwide ${api.cycle ? 'is-on' : ''}`} {...hv} onClick={() => { api.toggleCycle(); api.press() }}>{api.cycle ? 'Day/night cycle on' : 'Turn on day/night cycle'}</button>),
      ]),
    ]
  } else if (view === 'comissao') {
    conteudo = [
      voltar,
      item('t', <p className="mtitle">Commissions</p>),
      item('vagas', (
        <div className="mslots">
          <span>Slots</span>
          <span className="mbar">{Array.from({ length: COMISSOES.total }, (_, k) => <i key={k} className={k < COMISSOES.vagas ? 'on' : ''} />)}</span>
          <span>{COMISSOES.vagas}/{COMISSOES.total}</span>
        </div>
      )),
      ...COMISSOES.tipos.map((c, k) => item(c.id, (
        <div className={`mtipo ${tipo === k ? 'is-open' : ''}`}>
          <button className="mtipo-head" onPointerEnter={() => { escolheTipo(k); api.hover(true) }} onPointerLeave={() => api.hover(false)} onClick={() => { escolheTipo(k); api.press() }}>
            <span className="marrow">▶</span>
            <span className="mname">{c.nome}</span>
            <span className="mvalue">{c.preco}</span>
          </button>
          {tipo === k && (
            <div className="mtipo-body">
              <p className="msub">{c.desc}</p>
              <div className="mexemplos">
                {(c.exemplos ?? []).map((ex, j) => (
                  <span key={j} className="mart" style={{ '--c1': pal.hair, '--c2': j % 2 ? pal.iris : pal.near }}>{ex && <img src={ex} alt={`${c.nome} example ${j + 1}`} />}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      ))),
      item('extras', (
        <div className="mextras">
          <p className="mtitle">Extras</p>
          {COMISSOES.extras.map((x) => x.max ? (
            <div key={x.id} className="mextra">
              <span>{x.nome}</span>
              <span className="mcount">
                <button {...hv} disabled={!extras[x.id]} onClick={() => { api.press(); setExtras((e) => ({ ...e, [x.id]: e[x.id] - 1 })) }}>−</button>
                <b>{extras[x.id]}</b>
                <button {...hv} disabled={extras[x.id] >= x.max} onClick={() => { api.press(); setExtras((e) => ({ ...e, [x.id]: e[x.id] + 1 })) }}>+</button>
              </span>
              <span className="mvalue">+${x.preco}</span>
            </div>
          ) : (
            <button key={x.id} className={`mextra mtoggle ${extras[x.id] ? 'is-on' : ''}`} {...hv} onClick={() => { api.press(); setExtras((e) => ({ ...e, [x.id]: !e[x.id] })) }}>
              <span>{x.nome}</span>
              <i className="mswitch" />
              <span className="mvalue">+${x.preco}</span>
            </button>
          ))}
          <p className="mtotal"><span>Estimate</span><span className="mvalue">{estimativa(COMISSOES.tipos[tipo], extras)}</span></p>
        </div>
      )),
      item('aviso', <p className="maviso">{COMISSOES.aviso}</p>),
      item('pedir', <a className="mbtn mcta" href={COMISSOES.link} target="_blank" rel="noreferrer" {...hv} onClick={() => api.press()}><span className="mtext"><span className="mname">Request a commission</span></span></a>),
    ]
  }

  return (
    <>
      <nav
        className={`mstrip view-${view} ${visible ? '' : 'is-hidden'}`}
        style={{ left: geo.left, width: geo.width, '--sk': `${geo.sk}deg`, '--ac': pal.iris, '--ac2': pal.hairLight, '--bg': pal.near }}
        aria-label="Menu"
      >
        <div className="mplat">
          <div className="mrail mrail-l" />
          <div className="mrail mrail-r" />
          <div className="mriscos" aria-hidden="true">
            {RISCOS.map((r, k) => (
              <span key={k} className={`${r.sobe ? 'up' : 'down'} ${r.forte ? 'strong' : ''}`}
                style={{ left: `${r.x}%`, height: r.h, animationDuration: `${r.dur}s`, animationDelay: `${r.delay}s` }} />
            ))}
          </div>
        </div>
        <div className="mslant">
          <div className={`mbody phase-${phase}`}>{conteudo}</div>
        </div>
      </nav>

      {dialog && <Dialogo api={api} onSair={() => go('menu')} hv={hv} cores={cores} />}
      {visible && view === 'comissao' && phase === 'idle' && <Vitrine key={COMISSOES.tipos[tipo].id} api={api} tipo={COMISSOES.tipos[tipo]} pal={pal} />}
      {visible && view === 'comissao' && <Extras api={api} tipo={COMISSOES.tipos[tipo]} extras={extras} />}
    </>
  )
}

// preço base do tipo + extras escolhidos
function estimativa(tipo, extras) {
  const base = parseFloat(String(tipo.preco).replace(/[^0-9.]/g, '')) || 0
  const soma = COMISSOES.extras.reduce((t, x) => t + (x.max ? extras[x.id] * x.preco : extras[x.id] ? x.preco : 0), base)
  return `${/from/i.test(tipo.preco) ? 'from ' : ''}$${soma}`
}

// Caixa de diálogo estilo RPG com texto digitando
function Dialogo({ api, onSair, hv, cores }) {
  const [fala, setFala] = useState('inicio')
  const [n, setN] = useState(0)
  const [show, setShow] = useState(false)
  const texto = DIALOGO.falas[fala]

  useEffect(() => { const id = requestAnimationFrame(() => setShow(true)); return () => cancelAnimationFrame(id) }, [])
  useEffect(() => { setN(0) }, [fala])
  useEffect(() => {
    if (n >= texto.length) { api.talk(false); return }
    api.talk(true)
    const id = setTimeout(() => setN((v) => v + 1), 28)
    return () => clearTimeout(id)
  }, [n, texto, api])

  return (
    <div className={`mdialog ${show ? 'is-in' : ''}`} style={{ '--ac': PALETTES[api.palette].iris }}>
      <span className="mdname">{DIALOGO.nome}</span>
      <p className="mdtext" onClick={() => setN(texto.length)}>{texto.slice(0, n)}<span className="mcaret">▼</span></p>
      <div className="mdopts">
        {DIALOGO.opcoes.map((o) => (
          <button key={o.id} {...hv} onClick={() => { api.press(); setFala(o.id) }}><span className="marrow">▶</span>{o.texto}</button>
        ))}
        <button {...hv} onClick={() => { api.press(); onSair() }}><Icone nome="voltar" size={16} {...cores} />Back</button>
      </div>
    </div>
  )
}
