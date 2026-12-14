import { useEffect, useRef, useState } from 'react'

/*
  Prévias das comissões que são feitas em HTML por cima da cena
  (chibi, corpo inteiro, animação, telinha de site, equalizador do edit).
  As que mexem só na cena (ícone, busto, fundo) ficam no App/render.
  Tudo se alinha com o rosto da Komi e usa o mesmo tamanho de pixel dela, pra não virar mixel.
*/
export default function Vitrine({ api, tipo, pal }) {
  const [v, setV] = useState(() => api.view())
  const [quadro, setQuadro] = useState(0)
  const [dentro, setDentro] = useState(false)

  // acompanha onde o rosto dela está (ela anda até o foco)
  useEffect(() => {
    let raf
    const loop = () => { setV(api.view()); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    const t = setTimeout(() => setDentro(true), 60)
    return () => { cancelAnimationFrame(raf); clearTimeout(t) }
  }, [api])

  useEffect(() => {
    if (!tipo.quadros) return
    const id = setInterval(() => setQuadro((q) => (q + 1) % tipo.quadros.length), 160)
    return () => clearInterval(id)
  }, [tipo])

  if (!v) return null
  const cls = `mvitrine ${dentro ? 'is-in' : ''}`

  if (tipo.preview === 'chibi' || tipo.preview === 'corpo' || tipo.preview === 'anim') {
    const src = tipo.quadros ? tipo.quadros[quadro] : tipo.img
    const escala = tipo.preview === 'corpo' ? 1 : 2 // chibi/animação aparecem 2x maiores
    return (
      <div className={`${cls} mv-pe`} style={{ left: v.x }}>
        <PixelImg src={src} px={v.px * escala} />
        <span className="mv-tag">{tipo.nome}</span>
      </div>
    )
  }

  if (tipo.preview === 'site') return <Site api={api} v={v} cls={cls} pal={pal} />

  if (tipo.preview === 'edit') {
    return (
      <div className={`${cls} mv-eq`} style={{ left: v.x }} aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className={i === 8 ? 'mv-gap' : ''} style={{ animationDelay: `${-((i * 37) % 23) / 20}s`, animationDuration: `${0.45 + ((i * 13) % 7) / 14}s`, background: i % 3 ? pal.iris : pal.hairLight }} />
        ))}
      </div>
    )
  }
  return null
}

// imagem em pixel art com tamanho inteiro de pixel
function PixelImg({ src, px }) {
  const [tam, setTam] = useState(null)
  return (
    <img src={src} alt="" className="mv-img" onLoad={(e) => setTam({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
      style={tam ? { width: tam.w * px, height: tam.h * px } : { visibility: 'hidden' }} />
  )
}

// telinha de site com a própria cena dentro (copia o canvas principal a cada quadro)
function Site({ api, v, cls, pal }) {
  const ref = useRef(null)
  useEffect(() => {
    let raf
    const loop = () => {
      const src = api.canvas(), c = ref.current
      if (src && c) {
        const x = c.getContext('2d')
        x.imageSmoothingEnabled = true
        x.drawImage(src, 0, 0, c.width, c.height)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [api])
  return (
    <div className={`${cls} mv-site`} style={{ left: v.x, '--ac': pal.iris }}>
      <div className="mv-bar"><i /><i /><i /><span>yourname.art</span></div>
      <div className="mv-tela">
        <canvas ref={ref} width={480} height={270} />
        <div className="mv-menu">
          <b>Your work</b><b>Shop</b><b>Contact</b>
        </div>
        <p className="mv-hero">Your character,<br />your site.</p>
      </div>
    </div>
  )
}

/*
  Extras das comissões por cima da cena: personagens extras entram deslizando da esquerda e fazem pose,
  o pet entra pela direita. Só aparecem nas prévias que mostram a Komi de pé/busto.
*/
const MODO = { chibi: 'pe', anim: 'pe', corpo: 'pe', busto: 'cena', edit: 'cena' }
const LADO = [-1, 1, -2] // onde cada extra fica em relação à Komi
export function Extras({ api, tipo, extras }) {
  const [v, setV] = useState(() => api.view())
  useEffect(() => {
    let raf
    const loop = () => { setV(api.view()); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [api])
  if (!v) return null
  const modo = MODO[tipo.preview]
  const chibi = tipo.preview === 'chibi' || tipo.preview === 'anim'
  const esc = chibi ? 2 : 1
  const px = v.px * esc
  const larg = (chibi ? 40 : 64) * px // largura de um personagem
  const passo = chibi ? larg * 0.95 : modo === 'pe' ? larg * 0.8 : 44 * v.px

  const pos = (lado) => (modo === 'cena'
    ? { left: v.x + lado * passo - 32 * px, top: v.y - 33 * px } // rosto alinhado com o dela
    : { left: v.x + lado * passo - larg / 2, bottom: 0 })

  return (
    <div className={`mextras-cena ${modo ? '' : 'is-off'}`} aria-hidden="true">
      {LADO.map((lado, i) => {
        const dentro = i < extras.personagem
        return (
          <div key={i} className={`mx-char ${dentro ? 'is-in' : ''}`} style={{ ...pos(lado), transitionDelay: dentro ? '0s' : `${i * 0.05}s` }}>
            <PixelImg src={chibi ? `/comissoes/extra-chibi-${i + 1}.png` : `/comissoes/extra-${i + 1}.png`} px={px} />
          </div>
        )
      })}
      <div className={`mx-pet ${extras.pet ? 'is-in' : ''}`} style={{ left: v.x + (modo === 'cena' ? 26 * px : larg * 0.42), bottom: 0 }}>
        <PixelImg src="/comissoes/pet.png" px={modo === 'cena' ? v.px : px} />
      </div>
    </div>
  )
}
