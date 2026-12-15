// Tudo do menu que você vai querer mexer fica aqui.
//
// Cada botão abre uma tela. "anim" escolhe qual das 4 transições ela usa:
//   'desce'  -> o conteúdo cai, a plataforma estica pro lado e o novo conteúdo vem de cima; a Komi vai pra ESQUERDA
//   'cruza'  -> a plataforma desliza pro outro lado da tela mudando de formato; a Komi vai pra DIREITA
//   'vira'   -> a plataforma afina até virar um fio e abre de novo com a inclinação invertida
//   'dialogo'-> a plataforma vira um fio na borda e desce uma caixa de diálogo estilo RPG
// O formato da plataforma em cada tela fica em PLATAFORMA, logo abaixo.
// Pra trocar qual botão faz o quê, é só trocar o "anim".
//
// "foco" é pra onde a câmera vai nessa tela:
//   x   = quanto a Komi anda (fração da largura da tela, negativo = esquerda)
//   fov = 0 normal ... 1 bem aberto (ela cresce e as camadas se afastam)
//   px, py = pra onde o parallax puxa (-1 a 1)

// img = imagem de fundo do botão (public/menu/). A imagem fica à esquerda e some em gradiente pra direita, onde vai o texto.
// Pode ser pixel art pequena (ex.: 96×36): ela é aumentada sem borrar. Sem img, aparece o ícone.
export const BOTOES = [
  { id: 'galeria', img: '/menu/galeria.png', nome: 'Gallery', sub: 'art for sale', icone: 'galeria', anim: 'cruza', foco: { x: 0.26, y: 0, fov: 0.15, px: 0.7, py: 0 } },
  { id: 'custom', img: '/menu/custom.png', nome: 'Customize', sub: 'colors, scene, sprites', icone: 'pincel', anim: 'desce', foco: { x: -0.2, y: 0, fov: 0.3, px: -0.5, py: 0 } },
  { id: 'comissao', img: '/menu/comissao.png', nome: 'Commissions', sub: 'art, edits & websites', icone: 'pena', anim: 'vira', foco: { x: -0.16, y: 0, fov: 0.3, px: -0.2, py: -0.4 } },
  { id: 'sobre', img: '/menu/sobre.png', nome: 'About me', sub: 'who made this', icone: 'balao', anim: 'dialogo', foco: { x: 0, y: -0.08, fov: 0.55, px: 0, py: 0.35 } },
]
//   y   = sobe/desce a Komi (fração da altura, negativo = sobe). Útil quando a câmera chega perto do rosto.

// Formato da plataforma (o fundo inclinado do menu) em cada tela.
//   lado     = 'dir' ou 'esq'
//   w        = largura em fração da tela, presa entre min e max (px)
//   inclina  = graus de inclinação (positivo = "/", negativo = "\\")
export const PLATAFORMA = {
  margem: 0.06, // distância da borda da tela
  menu: { lado: 'dir', w: 0.25, min: 290, max: 370, inclina: 7 },
  galeria: { lado: 'esq', w: 0.4, min: 300, max: 560, inclina: -7 },
  custom: { lado: 'dir', w: 0.34, min: 290, max: 480, inclina: 7 },
  comissao: { lado: 'dir', w: 0.32, min: 300, max: 460, inclina: -7 },
  sobre: { lado: 'dir', w: 0, min: 14, max: 14, inclina: 7 },
}

// Redes no rodapé do menu principal
export const REDES = [
  { nome: 'art', icone: 'insta', url: 'https://www.instagram.com/xmega_latiosx/' },
  { nome: 'dev', icone: 'insta', url: 'https://www.instagram.com/js.webdev/' },
  { nome: 'discord', icone: 'controle', url: 'https://discord.gg/YwGzyVYxzt' },
]

// Botão de apoio (Ko-fi, Buy Me a Coffee...). Troque o link quando criar a conta.
export const APOIO = { texto: 'Support my work', url: 'https://ko-fi.com/' }

// Travar um nome (só quem tem o código edita). A pessoa paga pelo link e você trava no painel (#admin) e manda o código.
export const TRAVA = { preco: '$1', url: 'https://ko-fi.com/' }

// Telas que mostram a Komi ORIGINAL (sem os sprites/posições trocados pelo visitante)
export const TELAS_KOMI_ORIGINAL = ['comissao']

// foco no menu inicial
export const FOCO_MENU = { x: -0.08, y: 0, fov: 0, px: 0, py: 0 }

// Customização: cada aba leva a câmera pra um lugar diferente
export const ABAS_CUSTOM = [
  { id: 'rosto', nome: 'Face', foco: { x: -0.14, y: -0.16, fov: 1.1, px: -0.1, py: 0.15 } },
  { id: 'cabelo', nome: 'Colors', foco: { x: -0.2, y: -0.08, fov: 0.7, px: -0.3, py: 0 } },
  { id: 'fundo', nome: 'Scene', foco: { x: -0.32, y: 0, fov: 0, px: 0.8, py: -0.7 } },
  { id: 'sprites', nome: 'Sprites', foco: { x: -0.2, y: -0.1, fov: 0.8, px: -0.2, py: 0 } },
]

// Galeria (troque pelos seus desenhos: coloque as imagens em public/galeria/ e ponha o caminho em "img",
// tipo '/galeria/komi.png'). "link" é a página de compra (Ko-fi, INPRNT, Etsy...).
export const GALERIA = [
  { titulo: 'Komi at dusk', preco: '$25', status: 'for sale', img: null, link: null, cor: ['#ff8aa6', '#7552e0'] },
  { titulo: 'Petal night', preco: '$18', status: 'for sale', img: null, link: null, cor: ['#46287a', '#ffb3cf'] },
  { titulo: 'Expression study', preco: '$12', status: 'sold', img: null, link: null, cor: ['#2fbf9a', '#ffb02e'] },
  { titulo: 'Violet hills', preco: '$30', status: 'for sale', img: null, link: null, cor: ['#2a1d55', '#a58cff'] },
]

// Comissões. Cada tipo mostra uma prévia na cena quando você passa o mouse:
//   'icone'  -> zoom no rosto dentro de uma moldura de quadro
//   'chibi'  -> ela se esconde e aparece a versão chibi
//   'busto'  -> câmera afasta até mostrar o busto
//   'corpo'  -> aparece a versão de corpo inteiro
//   'fundo'  -> ela se esconde e fica só o cenário
//   'anim'   -> mini animação (troca os quadros em "quadros")
//   'edit'   -> ela dança com um equalizador (edits com música)
//   'site'   -> telinha de site com ela dentro
// "img"/"quadros" ficam em public/comissoes/ (os de agora são placeholder, é só substituir os PNGs).
// "exemplos" = imagens de referência que aparecem quando o tipo está aberto (null = quadradinho de cor).
export const COMISSOES = {
  vagas: 3, total: 5,
  tipos: [
    { id: 'icon', nome: 'Icon', desc: 'face only, framed', preco: '$15', preview: 'icone', foco: { x: -0.16, y: -0.22, fov: 1.2, px: 0, py: 0 }, exemplos: [null, null, null] },
    { id: 'chibi', nome: 'Chibi', desc: 'tiny full body, big head', preco: '$20', preview: 'chibi', img: '/comissoes/chibi.png', foco: { x: -0.16, y: 0, fov: 0.1, px: 0, py: 0 }, exemplos: [null, null, null] },
    { id: 'bust', nome: 'Bust', desc: 'up to the shoulders', preco: '$30', preview: 'busto', foco: { x: -0.16, y: -0.12, fov: 0.55, px: 0, py: 0 }, exemplos: [null, null, null] },
    { id: 'full', nome: 'Full body', desc: 'any pose, simple background', preco: '$45', preview: 'corpo', img: '/comissoes/corpo-inteiro.png', foco: { x: -0.16, y: 0, fov: 0, px: 0, py: 0 }, exemplos: [null, null, null] },
    { id: 'bg', nome: 'Background', desc: 'a scene like this one', preco: '$35', preview: 'fundo', foco: { x: -0.1, y: 0, fov: 0.1, px: 0.6, py: -0.7 }, exemplos: [null, null, null] },
    { id: 'anim', nome: 'Simple animation', desc: 'short pixel art loop', preco: '$60', preview: 'anim', quadros: ['/comissoes/animacao-1.png', '/comissoes/animacao-2.png', '/comissoes/animacao-3.png', '/comissoes/animacao-4.png'], foco: { x: -0.16, y: 0, fov: 0.1, px: 0, py: 0 }, exemplos: [null, null, null] },
    { id: 'edit', nome: 'Music + art edit', desc: 'your art synced to a song', preco: '$40', preview: 'edit', foco: { x: -0.16, y: -0.05, fov: 0.45, px: 0, py: 0.2 }, exemplos: [null, null, null] },
    { id: 'site', nome: 'Website', desc: 'interactive sites like this one', preco: 'from $250', preview: 'site', foco: { x: -0.16, y: 0, fov: 0, px: 0, py: 0 }, exemplos: [null, null, null] },
  ],
  // Extras: cada um muda a prévia de verdade.
  //   personagem -> personagens extras entram deslizando (public/comissoes/extra-1..3.png e extra-chibi-1..3.png)
  //   fundo      -> troca os morros pelos de public/sprites/cenario-detalhado/
  //   pet        -> o pet aparece do lado dela (public/comissoes/pet.png)
  extras: [
    { id: 'personagem', nome: 'Extra character', preco: 15, max: 3 },
    { id: 'fundo', nome: 'Detailed background', preco: 20 },
    { id: 'pet', nome: 'Pet', preco: 8 },
  ],
  aviso: 'Prices are a starting point. I reserve the right to decline any commission for personal reasons.',
  link: 'https://www.instagram.com/xmega_latiosx/', // troque se quiser (formulário, e-mail...)
}

// "Sobre mim": falas da Komi na caixa de diálogo
export const DIALOGO = {
  nome: 'Komi',
  falas: {
    inicio: "Hi! I'm Komi. Mega drew me and coded me. Ask me anything!",
    quem: "Mega is a pixel artist and web developer from Brazil. He makes characters that react to you, like me.",
    como: "I'm just hand-drawn PNGs and a bit of code running in your browser. No video!",
    site: "Yep! Mega builds websites too: portfolios, shops, pages for small businesses... and fun interactive ones like this.",
    pedir: "Want one like me? Art, music edits or a whole website, it's all in Commissions.",
  },
  opcoes: [
    { id: 'quem', texto: 'Who is Mega?' },
    { id: 'como', texto: 'How do you work?' },
    { id: 'site', texto: 'Does he make websites?' },
    { id: 'pedir', texto: 'I want one like you!' },
  ],
}
