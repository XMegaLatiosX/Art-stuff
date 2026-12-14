// Paletas trocáveis pelo painel: cada clipe pode sair com uma cor de cabelo/fundo diferente.
const base = {
  outline: '#2a1733',
  skin: '#ffe3d0',
  skinShade: '#f3bda4',
  blush: '#ff8aa6',
  mouth: '#9c2d4c',
  white: '#ffffff',
  pupil: '#1f0b26',
}

export const PALETTES = {
  uva: {
    ...base,
    hair: '#7552e0', hairDark: '#4a2fa3', hairLight: '#a58cff',
    iris: '#ff4f8b', irisDark: '#a8235a',
    shirt: '#25263f', shirtLight: '#3a3c5e',
    sky: ['#140f2e', '#1f1645', '#2e1f5e', '#46287a'],
    star: '#ffe9a8', far: '#2a1d55', near: '#1a1238', petal: '#ffb3cf',
  },
  menta: {
    ...base,
    hair: '#2fbf9a', hairDark: '#1b7f6a', hairLight: '#7ff0cf',
    iris: '#ffb02e', irisDark: '#b86a00',
    shirt: '#2b2340', shirtLight: '#43375e',
    sky: ['#0b1d24', '#0f2e36', '#164451', '#1f5e66'],
    star: '#d8fff2', far: '#123a40', near: '#0b2228', petal: '#fff3b0',
  },
  fogo: {
    ...base,
    hair: '#ff5a3c', hairDark: '#b3261a', hairLight: '#ffa07a',
    iris: '#3cc8ff', irisDark: '#1a6fa8',
    shirt: '#1d1d24', shirtLight: '#34343f',
    sky: ['#1a0b0b', '#2e1010', '#4a1a14', '#6e2a18'],
    star: '#ffd9a8', far: '#3a1410', near: '#220a08', petal: '#ffcf70',
  },
  neve: {
    ...base,
    hair: '#e8ecff', hairDark: '#a9b0d6', hairLight: '#ffffff',
    iris: '#8a5cff', irisDark: '#4f2bb3',
    shirt: '#2a2f4a', shirtLight: '#40476b',
    sky: ['#0c1022', '#141a38', '#1e2752', '#2b3870'],
    star: '#ffffff', far: '#1a2244', near: '#0f142b', petal: '#cfe0ff',
  },
}

// Cores de dia e de pôr do sol (iguais pra todas as paletas). O controle "Dia/noite" mistura com as da paleta.
export const DUSK = { sky: ['#2b1d4f', '#6b2f6b', '#d2556a', '#ffa25e'], far: '#4a2a55', near: '#2c1838', cloud: '#ff9e8a' }
export const DAY = { sky: ['#4fb6ff', '#7fcbff', '#a9ddff', '#d8f1ff'], far: '#6aa58c', near: '#4f8a6c', cloud: '#ffffff', sun: '#ffd25e' }
