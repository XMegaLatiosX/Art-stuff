// Ferramentas pra desenhar pixel a pixel num canvas pequeno (depois o CSS aumenta sem borrar).
// Tudo arredonda pra inteiro: pixel art não tem meio pixel.

export function painter(ctx) {
  const px = (x, y, c) => {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1)
  }
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  // linha horizontal de x0 até x1 (inclusive)
  const hline = (x0, x1, y, c) => rect(Math.min(x0, x1), y, Math.abs(x1 - x0) + 1, 1, c)

  // Preenche linha por linha uma forma descrita por "meia largura em cada y".
  // halfWidth(y) devolve quantos pixels pra cada lado do centro, ou -1 pra pular a linha.
  const shape = (cx, y0, y1, halfWidth, c, outline) => {
    if (outline) {
      for (let y = y0 - 1; y <= y1 + 1; y++) {
        const hw = Math.max(halfWidth(y - 1), halfWidth(y), halfWidth(y + 1))
        if (hw >= 0) hline(cx - hw - 1, cx + hw + 1, y, outline)
      }
    }
    for (let y = y0; y <= y1; y++) {
      const hw = halfWidth(y)
      if (hw >= 0) hline(cx - hw, cx + hw, y, c)
    }
  }

  const ellipse = (cx, cy, rx, ry, c, outline) =>
    shape(cx, Math.round(cy - ry), Math.round(cy + ry), (y) => {
      const t = (y - cy) / ry
      return Math.abs(t) > 1 ? -1 : Math.round(rx * Math.sqrt(1 - t * t))
    }, c, outline)

  return { px, rect, hline, shape, ellipse, ctx }
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const lerp = (a, b, t) => a + (b - a) * t

// mistura duas cores hex: mix('#000000', '#ffffff', 0.5) -> '#808080'
export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const ch = (v, sh) => (v >> sh) & 255
  const c = (sh) => Math.round(ch(pa, sh) + (ch(pb, sh) - ch(pa, sh)) * t)
  return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)
}
// noite (0) -> pôr do sol (0.5) -> dia (1)
export const mix3 = (night, dusk, day, t) => (t < 0.5 ? mix(night, dusk, t * 2) : mix(dusk, day, (t - 0.5) * 2))
