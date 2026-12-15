import { useEffect, useRef, useState } from 'react'
import { get, set, salvar, editor } from '../scene/posicoes'
import { db } from '../db/supabase'
import { meus, chaveSlot, subirSprite, aplicar } from '../db/nicks'


/*
  Aba "Sprites" da customização: troca as peças da Komi por imagens do computador e ajusta a posição.
  Por enquanto a imagem nova só vale nesta aba do navegador (não tem banco de dados ainda).
  As posições usam o mesmo arquivo do editor escondido (tecla E): public/sprites/posicoes.json.
*/
const PECAS = [
  { id: 'rosto', nome: 'Face', grupo: 'base' },
  { id: 'franja', nome: 'Bangs', grupo: 'base' },
  { id: 'cabelo-tras', nome: 'Back hair', grupo: 'base' },
  { id: 'ahoge', nome: 'Ahoge', grupo: 'base' },
  { id: 'corpo', nome: 'Body', grupo: 'base' },
  { id: 'iris', nome: 'Iris', grupo: 'base', pos: ['olho-esquerdo', 'olho-direito'] },
  { id: 'olhos', nome: 'Eyes', grupo: 'expr' },
  { id: 'olhos-fundo', nome: 'Eye whites', grupo: 'expr' },
  { id: 'sobrancelhas', nome: 'Brows', grupo: 'expr' },
  { id: 'boca', nome: 'Mouth', grupo: 'expr' },
  { id: 'bochechas', nome: 'Cheeks', grupo: 'expr' },
]
const SETAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

// miniatura: recorta o espaço vazio do PNG
const thumbs = new WeakMap()
function thumb(img) {
  if (!img) return null
  if (thumbs.has(img)) return thumbs.get(img)
  const c = document.createElement('canvas')
  c.width = img.width; c.height = img.height
  const x = c.getContext('2d')
  x.drawImage(img, 0, 0)
  const d = x.getImageData(0, 0, c.width, c.height).data
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1
  for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) {
    if (d[(y * c.width + i) * 4 + 3]) { x0 = Math.min(x0, i); y0 = Math.min(y0, y); x1 = Math.max(x1, i); y1 = Math.max(y1, y) }
  }
  if (x1 < 0) return null
  const o = document.createElement('canvas')
  o.width = x1 - x0 + 1; o.height = y1 - y0 + 1
  o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height)
  const url = o.toDataURL()
  thumbs.set(img, url)
  return url
}

export default function AbaSprites({ api, peca, setPeca, hv, mk }) {
  const [, force] = useState(0)
  const [msg, setMsg] = useState('')
  const file = useRef(null)
  const atual = PECAS.find((p) => p.id === peca) ?? PECAS[0]
  const pasta = api.pasta[api.expr ?? 'neutral'] ?? 'normal'
  const slot = (p) => ({ grupo: p.grupo, k: p.id, expr: p.grupo === 'expr' ? pasta : undefined })
  const posIds = atual.pos ?? [atual.id]
  const pos = get(posIds[0])

  const guardarPos = () => {
    posIds.forEach((id) => { meus.pos[id] = get(id) })
    mk.mudou()
  }
  const mover = (dx, dy) => {
    posIds.forEach((id) => { const p = get(id); set(id, p.x + dx, p.y + dy) })
    guardarPos()
    setMsg(''); force((n) => n + 1)
  }

  // peça escolhida pisca na cena; setas movem
  useEffect(() => {
    editor.aberto = true; editor.sel = posIds[0]
    const onKey = (e) => {
      const d = SETAS[e.key]
      if (!d || e.target.tagName === 'INPUT') return
      e.preventDefault()
      const k = e.shiftKey ? 5 : 1
      mover(d[0] * k, d[1] * k)
    }
    window.addEventListener('keydown', onKey)
    return () => { editor.aberto = false; window.removeEventListener('keydown', onKey) }
  }, [peca]) // eslint-disable-line react-hooks/exhaustive-deps

  // as miniaturas aparecem depois que os sprites carregam
  useEffect(() => { const id = setTimeout(() => force((n) => n + 1), 600); return () => clearTimeout(id) }, [])

  const trocar = async (f) => {
    if (!f) return
    const ok = await api.trocarSprite(slot(atual), f)
    if (!ok) { setMsg("Couldn't open that image"); return }
    force((n) => n + 1)
    if (!db) { setMsg('Replaced (only on this device for now)'); return }
    setMsg('Uploading...')
    try {
      meus.sprites[chaveSlot(slot(atual))] = await subirSprite(f)
      mk.mudou()
      setMsg(mk.nome ? 'Replaced. Hit Save above to keep it.' : 'Replaced. Give your Komi a name to keep it.')
    } catch (e) { setMsg(`Replaced here, but couldn't upload: ${e.message}`) }
  }
  const desfazer = () => {
    api.restaurarSprite(slot(atual))
    delete meus.sprites[chaveSlot(slot(atual))]
    mk.mudou()
    setMsg(''); force((n) => n + 1)
  }

  return (
    <div className="msprites">
      <div className="mpecas">
        {PECAS.map((p) => {
          const src = thumb(api.sprite(slot(p)))
          return (
            <button key={p.id} className={`mpeca ${peca === p.id ? 'is-on' : ''}`} {...hv} onClick={() => { setPeca(p.id); api.press() }}>
              <span className="mpeca-img">{src && <img src={src} alt="" />}</span>
              {p.nome}
            </button>
          )
        })}
      </div>

      <div className="mpeca-edit">
        <p className="mname">{atual.nome}{atual.grupo === 'expr' && <span className="msub"> · {pasta}</span>}</p>
        <div className="mpeca-row">
          <button className="mchip" {...hv} onClick={() => file.current?.click()}>Replace image</button>
          <button className="mchip" {...hv} onClick={desfazer}>Undo</button>
          <input ref={file} type="file" accept="image/png,image/*" hidden onChange={(e) => { trocar(e.target.files[0]); e.target.value = '' }} />
        </div>
        <div className="mpeca-row">
          <div className="mdpad">
            <span /><button {...hv} onClick={() => mover(0, -1)}>▲</button><span />
            <button {...hv} onClick={() => mover(-1, 0)}>◀</button>
            <button {...hv} onClick={() => { posIds.forEach((id) => set(id, 0, 0)); guardarPos(); force((n) => n + 1) }} title="reset position">●</button>
            <button {...hv} onClick={() => mover(1, 0)}>▶</button>
            <span /><button {...hv} onClick={() => mover(0, 1)}>▼</button><span />
          </div>
          <div className="mpeca-info">
            <span>x {pos.x}, y {pos.y}</span>
            <span className="msub">arrow keys move it, Shift = 5px</span>
            {import.meta.env.DEV && <button className="mchip" {...hv} onClick={async () => setMsg(await salvar())} title="grava no posicoes.json do projeto (só no npm run dev)">Save to project</button>}
          </div>
        </div>
        {msg && <p className="mhint">{msg}</p>}
        {atual.grupo === 'expr' && <p className="mhint">Face parts follow the expression picked in the Face tab.</p>}
        <button className="mchip mreset" {...hv} onClick={async () => {
          if (!window.confirm('Put the original Komi back?')) return
          await aplicar({}, api); mk.mudou(); force((n) => n + 1)
        }}>Back to original</button>
      </div>
    </div>
  )
}
