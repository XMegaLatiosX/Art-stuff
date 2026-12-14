import { useEffect, useState } from 'react'
import { ITENS, editor, get, set, salvar } from './scene/posicoes'

/*
  Editor escondido de posições (tecla E abre/fecha).
  Clica numa peça na lista (ela pisca na cena) e move com as setas do teclado:
  seta = 1 pixel, Shift + seta = 5 pixels. "Salvar" grava em public/sprites/posicoes.json.
*/
export default function Editor({ onClose }) {
  const [sel, setSel] = useState(editor.sel ?? 'boca')
  const [, force] = useState(0)
  const [msg, setMsg] = useState('')
  const p = get(sel)

  useEffect(() => { editor.sel = sel }, [sel])
  useEffect(() => {
    editor.aberto = true
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return
      const step = e.shiftKey ? 5 : 1
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
      if (!d) return
      e.preventDefault()
      const cur = get(editor.sel)
      set(editor.sel, cur.x + d[0], cur.y + d[1])
      setMsg('')
      force((n) => n + 1)
    }
    window.addEventListener('keydown', onKey)
    return () => { editor.aberto = false; window.removeEventListener('keydown', onKey) }
  }, [])

  const grupos = [...new Set(ITENS.map((i) => i.grupo))]
  const mexidos = ITENS.filter((i) => { const v = get(i.id); return v.x || v.y }).length

  return (
    <aside className="fixed left-4 top-4 z-20 max-h-[calc(100vh-2rem)] w-72 space-y-3 overflow-y-auto rounded-xl bg-black/70 p-4 text-sm backdrop-blur">
      <div className="flex items-center justify-between">
        <p className="font-semibold">Posições <span className="font-normal text-white/50">(E fecha)</span></p>
        <button onClick={onClose} className="rounded px-2 text-white/60 hover:bg-white/10">✕</button>
      </div>
      <p className="text-xs text-white/50">Escolhe a peça (ela pisca) e move com as setas. Shift + seta = 5 px.</p>

      <div className="rounded-lg bg-white/5 p-3">
        <p className="mb-2 font-semibold">{ITENS.find((i) => i.id === sel)?.nome}</p>
        <div className="flex items-center gap-2">
          {['x', 'y'].map((k) => (
            <label key={k} className="flex items-center gap-1">
              <span className="text-white/60">{k}</span>
              <input type="number" value={p[k]} onChange={(e) => { const v = +e.target.value || 0; set(sel, k === 'x' ? v : p.x, k === 'y' ? v : p.y); force((n) => n + 1) }}
                className="w-16 rounded bg-white/10 px-2 py-1 text-right" />
            </label>
          ))}
          <button onClick={() => { set(sel, 0, 0); force((n) => n + 1) }} className="ml-auto rounded bg-white/10 px-2 py-1 hover:bg-white/20">zerar</button>
        </div>
        <div className="mt-2 grid w-28 grid-cols-3 gap-1">
          {[['', ''], ['↑', [0, -1]], ['', ''], ['←', [-1, 0]], ['•', null], ['→', [1, 0]], ['', ''], ['↓', [0, 1]], ['', '']].map(([l, d], i) =>
            l ? (
              <button key={i} disabled={!d} onClick={() => { set(sel, p.x + d[0], p.y + d[1]); force((n) => n + 1) }}
                className="rounded bg-white/10 py-1 hover:bg-white/20 disabled:opacity-30">{l}</button>
            ) : <span key={i} />,
          )}
        </div>
      </div>

      {grupos.map((g) => (
        <div key={g}>
          <p className="mb-1 text-xs uppercase tracking-wide text-white/40">{g}</p>
          <div className="space-y-0.5">
            {ITENS.filter((i) => i.grupo === g).map((i) => {
              const v = get(i.id)
              return (
                <button key={i.id} onClick={() => setSel(i.id)}
                  className={`flex w-full justify-between rounded px-2 py-1 text-left ${sel === i.id ? 'bg-pink-500' : 'hover:bg-white/10'}`}>
                  <span>{i.nome}</span>
                  {(v.x || v.y) ? <span className="text-xs text-white/70">{v.x}, {v.y}</span> : null}
                </button>
              )
            })}
          </div>
        </div>
      ))}

      <div className="sticky bottom-0 space-y-1 bg-black/0 pt-2">
        <button onClick={async () => setMsg(await salvar())} className="w-full rounded bg-pink-500 py-2 font-semibold hover:bg-pink-400">
          Salvar {mexidos ? `(${mexidos} mexida${mexidos > 1 ? 's' : ''})` : ''}
        </button>
        {msg && <p className="text-center text-xs text-white/70">{msg}</p>}
      </div>
    </aside>
  )
}
