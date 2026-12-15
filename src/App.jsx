import { useEffect, useMemo, useRef, useState } from 'react'
import { createLayers, drawScene, composite } from './scene/render'
import { modoOriginal as modoOriginalPos } from './scene/posicoes'
import { loadSprites, QUADRO, CABECA, RES_PERSONAGEM as R } from './scene/sprites'
import { carregar as carregarPosicoes, get as posicao } from './scene/posicoes'
import Editor from './Editor'
import { PALETTES } from './scene/palette'
import { clamp, lerp } from './scene/pixel'
import Menu from './menu/Menu'
import { FOCO_MENU } from './menu/config'

// A cena tem sempre ~112 pixels de altura e a largura acompanha a tela.
// O canvas tem o tamanho real da tela (contando o zoom do Windows) e cada pixel vira um número inteiro de pixels de tela.
const BASE = 112
function sceneSize() {
  const dpr = window.devicePixelRatio || 1
  const cw = Math.round(window.innerWidth * dpr), ch = Math.round(window.innerHeight * dpr)
  const scale = Math.max(1, Math.floor(ch / BASE))
  return { W: Math.ceil(cw / scale), H: Math.ceil(ch / scale), scale, cw, ch, dpr }
}
// nomes das pastas de expressão em public/sprites/personagem/expressoes
const PASTA = { neutral: 'normal', happy: 'feliz', surprised: 'surpresa', annoyed: 'brava', sleepy: 'sono', asleep: 'dormindo' }
// personagem centralizada e apoiada no rodapé (+ ajuste do editor de posições)
// dx = quanto ela andou pro lado (menu manda)
const headOf = (W, H, dx = 0, dy = 0) => { const o = posicao('personagem'); return { x: Math.round(W / 2 + dx) + o.x, y: Math.round(H - (QUADRO.h - CABECA.y) / R + dy) + o.y } }

/*
  Comportamento:
  - olhos e cabeça seguem o mouse
  - mouse longe = normal; perto = feliz; em cima do rosto = surpresa; clicar no rosto = brava (> <)
  - parado 5s = sono; 10s = dorme (Zzz). Mexer acorda.
  - modo dança: balança no BPM (com música carregada, sincroniza com o tempo da música)
  - câmera: FOV (V, as camadas se afastam e ela cresce), zoom (roda do mouse ou Z), pulso na batida, deriva lenta do parallax
  - texturas: tudo em PNG dentro de public/sprites (ver O-QUE-DESENHAR.md)
  - dia e noite: controle no painel ou ciclo automático (N)
  Atalhos: H esconde o painel (pra gravar), F tela cheia do navegador, V abre/fecha o FOV, Z zoom no rosto, N ciclo dia/noite,
  T marca o tempo (tap tempo), D liga/desliga a dança, 1-4 trocam a paleta, M esconde o menu.
  Menu (src/menu): ↑ ↓ escolhe, Enter abre, Esc volta. Botões, telas e transições ficam em src/menu/config.js.
*/
export default function App() {
  const canvas = useRef(null)
  const audio = useRef(null)
  const [palette, setPalette] = useState('uva')
  const [bpm, setBpm] = useState(120)
  const [dance, setDance] = useState(false)
  const [click, setClick] = useState(false)
  const [ui, setUi] = useState(false) // painel de controles (H); começa escondido pra não brigar com o menu
  const [edit, setEdit] = useState(false) // editor escondido de posições (tecla E)
  const [menu, setMenu] = useState(true) // menu de jogo à direita (tecla M)
  const [fab, setFab] = useState(false) // botão "Show menu" quando escondeu pelo botão (M esconde tudo, pra gravar)
  const [forced, setForced] = useState(null) // expressão escolhida na customização
  const [song, setSong] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [offset, setOffset] = useState(0)
  const [size, setSize] = useState(sceneSize)
  useEffect(() => {
    const on = () => setSize(sceneSize())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const [day, setDay] = useState(0) // 0 noite, 0.5 pôr do sol, 1 dia
  const [cycle, setCycle] = useState(false) // dia e noite passando sozinhos
  const [cycleSecs, setCycleSecs] = useState(40) // duração de um ciclo completo
  const [drift, setDrift] = useState(true) // câmera mexendo sozinha
  const [zoomBeat, setZoomBeat] = useState(false) // pulso de zoom na batida
  const [fov, setFov] = useState(0) // 0 = normal, 1 = lente bem aberta
  const [fovBeat, setFovBeat] = useState(true) // pulso de FOV na batida
  const fovRef = useRef(null)
  const dayRef = useRef(null) // mostra o valor do ciclo no slider sem re-render a cada frame

  // tudo que o loop lê fica num ref pra não recriar o loop a cada mudança
  const live = useRef({})
  live.current = { ...live.current, palette, bpm, dance, click, playing, offset, size, day, cycle, cycleSecs, drift, zoomBeat, fov, fovBeat }

  // ── loop de desenho
  useEffect(() => {
    const ctx = canvas.current.getContext('2d')
    const st = {
      mouse: null, // posição em pixels da cena (0..112) ou null fora
      look: { x: 0, y: 0 },
      lastMove: performance.now(),
      pressFace: 0,
      blinkUntil: 0,
      nextBlink: performance.now() + 2500,
      danceStart: performance.now(),
      zoom: 1, zoomTarget: 1, cycleStart: performance.now(), dayNow: 0,
      fovNow: 0, fovTarget: 0, charScale: 1, sprites: null, layers: createLayers(),
      lastBeat: -1,
      audioCtx: null,
      // menu: foco da câmera (Komi anda, FOV, parallax) e reações
      foco: { ...FOCO_MENU }, focoT: { ...FOCO_MENU },
      menuHover: false, react: 0, hop: 0, forceExpr: null, talking: false,
      hide: 0, hideT: 0, frame: 0, frameT: 0, view: null, // prévias das comissões
    }
    live.current.st = st
    Promise.all([loadSprites(), carregarPosicoes()]).then(([sp]) => { st.sprites = sp })

    const toScene = (e) => {
      const r = canvas.current.getBoundingClientRect()
      const { W, H } = live.current.size
      return { x: ((e.clientX - r.left) / r.width) * (live.current.size.cw / live.current.size.scale), y: ((e.clientY - r.top) / r.height) * (live.current.size.ch / live.current.size.scale) }
    }
    const onMove = (e) => { st.mouse = toScene(e); st.lastMove = performance.now() }
    const onLeave = () => { st.mouse = null }
    const onDown = (e) => {
      const m = toScene(e)
      st.lastMove = performance.now()
      const { W, H } = live.current.size
      const h = headOf(W, H, st.foco.x * W, st.foco.y * H)
      const oo = posicao('olhos')
      if (Math.hypot(m.x - h.x - oo.x / R, m.y - (h.y + (4 + oo.y) / R)) < (18 / R) * st.charScale) st.pressFace = performance.now() + 900
    }
    const onWheel = (e) => {
      if (e.target.closest?.('aside, .mstrip, .mdialog')) return
      st.zoomTarget = clamp(st.zoomTarget * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 1, 3)
    }
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerdown', onDown)
    document.addEventListener('pointerleave', onLeave)

    let raf
    const frame = (now) => {
      const L = live.current
      const pal = PALETTES[L.palette]
      const { W, H } = L.size
      // foco do menu: suaviza até o alvo (Komi anda, FOV abre/fecha, parallax puxa)
      for (const k of ['x', 'y', 'fov', 'px', 'py']) st.foco[k] = lerp(st.foco[k] ?? 0, st.focoT[k] ?? 0, 0.075)
      const HEAD = headOf(W, H, st.foco.x * W, st.foco.y * H)
      const oo = posicao('olhos') // os olhos podem ter sido movidos no editor: o rosto "de verdade" é onde eles estão
      const FACE = { x: HEAD.x + oo.x / R, y: HEAD.y + (4 + oo.y) / R } // ponto que ela "sente" o mouse
      const t = now / 1000

      // pra onde olhar (suavizado, mas o desenho arredonda pro pixel)
      const target = st.mouse
        ? { x: clamp((st.mouse.x - FACE.x) / 30, -1, 1), y: clamp((st.mouse.y - FACE.y) / 30, -1, 1) }
        : { x: Math.sin(t * 0.4) * 0.3, y: 0 }
      st.look.x = lerp(st.look.x, target.x, 0.18)
      st.look.y = lerp(st.look.y, target.y, 0.18)

      // expressão
      const idle = (now - st.lastMove) / 1000
      const d = st.mouse ? Math.hypot(st.mouse.x - FACE.x, st.mouse.y - FACE.y) : 999
      let expr = 'neutral'
      if (now < st.pressFace) expr = 'annoyed'
      else if (st.forceExpr) expr = st.forceExpr
      else if (now < st.react) expr = 'surprised'
      else if (st.talking) expr = Math.floor(t * 7) % 3 === 0 ? 'surprised' : 'happy' // "falando"
      else if (st.menuHover) expr = 'happy'
      else if (idle > 10 && !L.dance) expr = 'asleep'
      else if (idle > 5 && !L.dance) expr = 'sleepy'
      else if (d < (17 / R) * st.charScale) expr = 'surprised'
      else if (d < (36 / R) * st.charScale) expr = 'happy'
      else if (L.dance) expr = 'happy'

      // piscada
      if (now > st.nextBlink) { st.blinkUntil = now + 110; st.nextBlink = now + 2200 + Math.random() * 3200 }
      const blink = now < st.blinkUntil

      // batida
      let phase = 0, beatIdx = -1
      if (L.dance) {
        const el = audio.current
        const secs = L.playing && el ? el.currentTime - L.offset : (now - st.danceStart) / 1000
        const beats = (secs * L.bpm) / 60
        beatIdx = Math.floor(beats)
        phase = beats - beatIdx
        if (L.click && beatIdx !== st.lastBeat && beatIdx >= 0) tick(st, beatIdx % 4 === 0)
        st.lastBeat = beatIdx
      }
      let bob = L.dance ? (phase < 0.18 ? 2 : phase < 0.32 ? 1 : 0) : Math.round(Math.sin(t * 1.6) * 0.6) // respiração quando parada
      if (now < st.hop) bob -= now < st.hop - 130 ? 2 : 1 // pulinho quando clica no menu
      const hairLag = L.dance ? (phase > 0.12 && phase < 0.4 ? 1 : 0) : 0
      const sway = L.dance ? (beatIdx % 2 === 0 ? -1 : 1) : 0
      const beatGlow = L.dance ? 1 - phase : 0

      // parallax: mouse + deriva lenta da câmera (a cena nunca fica parada)
      const par = st.mouse ? { x: (st.mouse.x - W / 2) / (W / 2), y: (st.mouse.y - H / 2) / (H / 2) } : { x: 0, y: 0 }
      if (L.drift) { par.x += Math.sin(t * 0.13) * 0.45; par.y += Math.sin(t * 0.09 + 1) * 0.2 }
      par.x += st.foco.px; par.y += st.foco.py // o parallax vai pra onde o foco está

      // dia e noite: manual pelo slider ou ciclo automático (noite -> dia -> noite)
      let dayT = L.day
      if (L.cycle) {
        const c = (((now - st.cycleStart) / 1000) / L.cycleSecs) % 1
        dayT = (1 - Math.cos(c * Math.PI * 2)) / 2
        if (dayRef.current) dayRef.current.value = dayT
      }
      st.dayNow = dayT

      // zoom suave em direção ao rosto (+ pulso na batida)
      st.zoom = lerp(st.zoom, st.zoomTarget, 0.08)
      const pulse = L.dance && L.zoomBeat ? (phase < 0.12 ? 0.035 * (1 - phase / 0.12) : 0) : 0

      // FOV: o slider manda, a tecla V anima até o alvo; o pulso na batida abre um pouquinho
      if (st.fovTarget !== null) { st.fovNow = lerp(st.fovNow, st.fovTarget, 0.06); if (Math.abs(st.fovNow - st.fovTarget) < 0.002) { st.fovNow = st.fovTarget; st.fovTarget = null; if (fovRef.current) fovRef.current.value = st.fovNow } }
      else st.fovNow = L.fov
      const fovPulse = L.dance && L.fovBeat ? (phase < 0.15 ? 0.25 * (1 - phase / 0.15) : 0) : 0
      const fovNow = clamp(st.fovNow + fovPulse + st.foco.fov, 0, 1.4)
      st.charScale = 1 + fovNow * 0.9

      if (st.sprites) {
        drawScene(st.layers, st.sprites, {
          W, H, t, day: dayT, beat: beatGlow, palName: L.palette, pal,
          hx: HEAD.x + sway, hy: HEAD.y, detalhado: st.detalhado, look: st.look, expr: PASTA[expr], blink, bob, hairLag,
        })
        st.hide = lerp(st.hide, st.hideT, 0.12)
        st.frame = lerp(st.frame, st.frameT, 0.1)
        st.view = composite(ctx, st.layers, { scale: L.size.scale, par, fov: fovNow, zoom: st.zoom * (1 + pulse), focal: FACE, hide: st.hide, frame: st.frame })
      } else {
        ctx.fillStyle = pal.sky[0]; ctx.fillRect(0, 0, L.size.cw, L.size.ch)
      }

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  // ── atalhos
  const taps = useRef([])
  const tap = () => {
    const now = performance.now()
    taps.current = [...taps.current.filter((x) => now - x < 3000), now]
    if (taps.current.length >= 3) {
      const gaps = taps.current.slice(1).map((x, i) => x - taps.current[i])
      setBpm(Math.round(60000 / (gaps.reduce((a, b) => a + b) / gaps.length)))
      live.current.st.danceStart = taps.current.at(-1) // a última batida vira o "1"
    }
  }
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return
      const k = e.key.toLowerCase()
      if (k === 'h') setUi((v) => !v)
      if (k === 'e') setEdit((v) => !v)
      if (k === 'm') { setMenu((v) => !v); setFab(false) }
      if (k === 'z') { const st = live.current.st; st.zoomTarget = st.zoomTarget > 1.2 ? 1 : 2 }
      if (k === 'n') toggleCycle()
      if (k === 'v') { const st = live.current.st; const cur = st.fovNow; st.fovTarget = cur > 0.3 ? 0 : 0.7; setFov(st.fovTarget) }
      if (k === 'f') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.() }
      if (k === 'd') toggleDance()
      if (k === 't') tap()
      const keys = Object.keys(PALETTES)
      if (/^[1-9]$/.test(k) && keys[+k - 1]) setPalette(keys[+k - 1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const toggleCycle = () => setCycle((v) => {
    const st = live.current.st
    if (!v) { // começa o ciclo de onde o slider está
      const d = live.current.day
      st.cycleStart = performance.now() - (Math.acos(1 - 2 * d) / (Math.PI * 2)) * live.current.cycleSecs * 1000
    } else setDay(Math.round(st.dayNow * 100) / 100)
    return !v
  })
  const toggleDance = () => setDance((v) => { if (!v) live.current.st.danceStart = performance.now(); return !v })

  const loadSong = (file) => {
    if (!file) return
    if (song) URL.revokeObjectURL(song.url)
    setSong({ name: file.name, url: URL.createObjectURL(file) })
    setPlaying(false)
  }
  const togglePlay = () => {
    const el = audio.current
    if (!el) return
    if (el.paused) { el.play(); setPlaying(true); setDance(true) } else { el.pause(); setPlaying(false) }
  }

  // o que o menu pode fazer na cena
  const api = useMemo(() => ({
    hover: (on) => { live.current.st.menuHover = on; live.current.st.lastMove = performance.now() },
    press: () => { const st = live.current.st; const n = performance.now(); st.react = n + 420; st.hop = n + 260; st.lastMove = n },
    foco: (f) => {
      const { cw, ch } = live.current.size
      const x = cw < ch && f.x ? Math.sign(f.x) * Math.max(Math.abs(f.x), 0.28) : f.x // celular: sai de trás do menu
      live.current.st.focoT = { ...f, x }
    },
    forceExpr: (e) => { live.current.st.forceExpr = e; setForced(e) },
    // prévias das comissões: esconder a Komi, moldura no rosto, dança (edits)
    preview: (modo) => {
      const st = live.current.st
      st.hideT = ['fundo', 'chibi', 'corpo', 'anim'].includes(modo) ? 1 : 0
      st.frameT = modo === 'icone' ? 1 : 0
      if (modo === 'edit' && !live.current.dance) { st.previewDance = true; toggleDance() }
      else if (modo !== 'edit' && st.previewDance) { st.previewDance = false; if (live.current.dance) toggleDance() }
    },
    // onde o rosto está na tela (px CSS) e o tamanho do pixel dela, pras prévias em HTML se alinharem
    view: () => {
      const { st, size } = live.current
      const v = st?.view
      return v ? { x: v.x / size.dpr, y: v.y / size.dpr, px: v.px / size.dpr, retrato: size.cw < size.ch } : null
    },
    canvas: () => canvas.current,
    detalhado: (on) => { if (live.current.st) live.current.st.detalhado = on },
    // troca de sprites pela customização. `fonte` = arquivo do computador ou URL (sprite salvo no banco)
    sprite: (slot) => { const sp = live.current.st?.sprites; return sp && (slot.grupo === 'base' ? sp.base[slot.k] : sp.expr[slot.expr]?.[slot.k]) },
    spritesProntos: () => !!live.current.st?.sprites,
    trocarSprite: (slot, fonte) => new Promise((ok) => {
      const sp = live.current.st.sprites
      if (!sp || !fonte) return ok(false)
      const img = new Image()
      if (typeof fonte === 'string') img.crossOrigin = 'anonymous' // a paleta lê os pixels, precisa de CORS
      img.onload = () => {
        const alvo = slot.grupo === 'base' ? sp.base : (sp.expr[slot.expr] ??= {})
        sp.originais ??= {}
        const chave = `${slot.grupo}:${slot.expr ?? ''}:${slot.k}`
        if (!(chave in sp.originais)) sp.originais[chave] = alvo[slot.k] ?? null
        alvo[slot.k] = img
        ok(true)
      }
      img.onerror = () => ok(false)
      img.src = typeof fonte === 'string' ? fonte : URL.createObjectURL(fonte)
    }),
    restaurarSprite: (slot) => {
      const sp = live.current.st.sprites
      const chave = `${slot.grupo}:${slot.expr ?? ''}:${slot.k}`
      if (!sp?.originais || !(chave in sp.originais)) return
      const alvo = slot.grupo === 'base' ? sp.base : sp.expr[slot.expr]
      alvo[slot.k] = sp.originais[chave]
      delete sp.originais[chave]
    },
    // tira todas as trocas de sprite (ao abrir outro nome)
    restaurarTudo: () => {
      const sp = live.current.st?.sprites
      if (!sp?.originais) return
      for (const [chave, img] of Object.entries(sp.originais)) {
        const [grupo, expr, k] = chave.split(':')
        const alvo = grupo === 'base' ? sp.base : sp.expr[expr]
        if (alvo) alvo[k] = img
      }
      sp.originais = {}
      sp.guardados = null
    },
    // telas como as comissões mostram a Komi original: guarda as trocas, põe as originais e depois devolve
    modoOriginal: (on) => {
      modoOriginalPos(on)
      const sp = live.current.st?.sprites
      if (!sp?.originais) return
      const slot = (chave) => { const [grupo, expr, k] = chave.split(':'); return grupo === 'base' ? [sp.base, k] : [sp.expr[expr], k] }
      if (on && !sp.guardados) {
        sp.guardados = {}
        for (const [chave, img] of Object.entries(sp.originais)) { const [alvo, k] = slot(chave); if (!alvo) continue; sp.guardados[chave] = alvo[k]; alvo[k] = img }
      } else if (!on && sp.guardados) {
        for (const [chave, img] of Object.entries(sp.guardados)) { const [alvo, k] = slot(chave); if (alvo) alvo[k] = img }
        sp.guardados = null
      }
    },
    talk: (on) => { live.current.st.talking = on },
    palette, setPalette, day, setDay: (v) => { if (cycle) toggleCycle(); setDay(v) }, cycle, toggleCycle, expr: forced, pasta: PASTA,
  }), [palette, day, cycle, forced]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex h-full items-center justify-center overflow-hidden">
      <canvas ref={canvas} width={size.cw} height={size.ch}
        className="fixed left-0 top-0"
        style={{ width: size.cw / size.dpr, height: size.ch / size.dpr }} />

      <Menu visible={menu} api={api} onEsconder={() => { setMenu(false); setFab(true) }} />
      {!menu && fab && <button className="mfab" onClick={() => { setMenu(true); setFab(false) }}>☰ Show menu</button>}
      {edit && <Editor onClose={() => setEdit(false)} />}
      {ui && (
        <aside className="fixed left-4 top-4 z-10 max-h-[calc(100vh-2rem)] w-64 space-y-4 overflow-y-auto rounded-xl bg-black/50 p-4 text-sm backdrop-blur">
          <p className="font-semibold">Controles <span className="font-normal text-white/50">(H esconde)</span></p>
          <p className="text-xs text-white/50">F = tela cheia do navegador, sem barra nenhuma.</p>

          <div className="space-y-2">
            <p className="text-white/60">Câmera</p>
            <div className="flex gap-2">
              <button onClick={() => { live.current.st.zoomTarget = live.current.st.zoomTarget > 1.2 ? 1 : 2 }} className="flex-1 rounded bg-white/10 py-1.5 hover:bg-white/20">Zoom (Z)</button>
              <button onClick={() => { live.current.st.zoomTarget = 1 }} className="flex-1 rounded bg-white/10 py-1.5 hover:bg-white/20">Afastar</button>
            </div>
            <p className="text-xs text-white/50">Roda do mouse também dá zoom.</p>
            <label className="flex items-center gap-2 text-white/60"><input type="checkbox" checked={drift} onChange={(e) => setDrift(e.target.checked)} /> câmera mexendo sozinha</label>
            <label className="flex items-center gap-2 text-white/60"><input type="checkbox" checked={zoomBeat} onChange={(e) => setZoomBeat(e.target.checked)} /> pulso de zoom na batida</label>
            <p className="flex justify-between pt-1 text-white/60"><span>FOV (V)</span><span className="text-xs">camadas se afastam</span></p>
            <input ref={fovRef} type="range" min={0} max={1} step={0.01} defaultValue={fov}
              onChange={(e) => { live.current.st.fovTarget = null; setFov(+e.target.value) }} className="w-full" />
            <label className="flex items-center gap-2 text-white/60"><input type="checkbox" checked={fovBeat} onChange={(e) => setFovBeat(e.target.checked)} /> pulso de FOV na batida</label>
          </div>

          <div className="space-y-2">
            <p className="flex justify-between text-white/60"><span>Dia / noite</span><span className="text-xs">🌙 → 🌅 → ☀️</span></p>
            <input ref={dayRef} type="range" min={0} max={1} step={0.01} defaultValue={day} disabled={cycle}
              onChange={(e) => setDay(+e.target.value)} className="w-full disabled:opacity-60" />
            <div className="flex items-center gap-2">
              <button onClick={toggleCycle} className={`flex-1 rounded py-1.5 ${cycle ? 'bg-pink-500' : 'bg-white/10 hover:bg-white/20'}`}>{cycle ? 'Ciclo rodando' : 'Ciclo (N)'}</button>
              <input type="number" min={5} max={600} value={cycleSecs} onChange={(e) => setCycleSecs(+e.target.value || 40)} title="segundos por ciclo"
                className="w-16 rounded bg-white/10 px-2 py-1 text-right" />
              <span className="text-xs text-white/50">s</span>
            </div>
          </div>

          <div>
            <p className="mb-1 text-white/60">Paleta (1-4)</p>
            <div className="flex gap-2">
              {Object.entries(PALETTES).map(([k, p]) => (
                <button key={k} onClick={() => setPalette(k)} title={k}
                  className={`size-8 rounded-full border-2 ${palette === k ? 'border-white' : 'border-transparent'}`}
                  style={{ background: `linear-gradient(135deg, ${p.hair} 50%, ${p.iris} 50%)` }} />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center justify-between gap-2">
              <span className="text-white/60">BPM</span>
              <input type="number" min={40} max={240} value={bpm} onChange={(e) => setBpm(+e.target.value || 120)}
                className="w-20 rounded bg-white/10 px-2 py-1 text-right" />
            </label>
            <div className="flex gap-2">
              <button onClick={tap} className="flex-1 rounded bg-white/10 py-1.5 hover:bg-white/20">Tap (T)</button>
              <button onClick={toggleDance} className={`flex-1 rounded py-1.5 ${dance ? 'bg-pink-500' : 'bg-white/10 hover:bg-white/20'}`}>{dance ? 'Dançando' : 'Dançar (D)'}</button>
            </div>
            <label className="flex items-center gap-2 text-white/60">
              <input type="checkbox" checked={click} onChange={(e) => setClick(e.target.checked)} /> metrônomo
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-white/60">Música</p>
            <input type="file" accept="audio/*" onChange={(e) => loadSong(e.target.files[0])} className="w-full text-xs file:mr-2 file:rounded file:border-0 file:bg-white/10 file:px-2 file:py-1 file:text-white" />
            {song && (
              <>
                <audio ref={audio} src={song.url} onEnded={() => setPlaying(false)} />
                <button onClick={togglePlay} className="w-full rounded bg-white/10 py-1.5 hover:bg-white/20">{playing ? 'Pausar' : 'Tocar'}</button>
                <label className="flex items-center justify-between gap-2">
                  <span className="text-white/60">1ª batida em (s)</span>
                  <input type="number" step={0.01} value={offset} onChange={(e) => setOffset(+e.target.value || 0)} className="w-20 rounded bg-white/10 px-2 py-1 text-right" />
                </label>
              </>
            )}
          </div>

          <ul className="space-y-1 border-t border-white/10 pt-3 text-xs text-white/50">
            <li>Mouse perto: feliz. Em cima do rosto: surpresa.</li>
            <li>Clica no rosto: fica brava.</li>
            <li>Parado 5s: sono. 10s: dorme.</li>
          </ul>
        </aside>
      )}
    </div>
  )
}

// clique de metrônomo (mais agudo no 1)
function tick(st, accent) {
  st.audioCtx ??= new AudioContext()
  const ac = st.audioCtx
  const o = ac.createOscillator()
  const g = ac.createGain()
  o.frequency.value = accent ? 1400 : 900
  g.gain.setValueAtTime(0.25, ac.currentTime)
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.05)
  o.connect(g).connect(ac.destination)
  o.start()
  o.stop(ac.currentTime + 0.06)
}
