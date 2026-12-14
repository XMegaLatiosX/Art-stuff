# O que desenhar

Todas as texturas ficam aqui, em PNG. Cada arquivo já vem com o desenho atual, então dá pra abrir no Aseprite, redesenhar por cima e salvar com o mesmo nome. O site pega a mudança na hora (com `npm run dev` rodando, é só dar F5).

Regras gerais:
- **Fundo transparente** em tudo, menos no céu.
- **Não muda o tamanho** dos PNGs da personagem: todos têm **56×83** e ficam empilhados no mesmo lugar, igual layers do Aseprite. Dica: abre todos juntos como camadas de um arquivo só e exporta cada camada.
- **Cores**: desenha com as cores da paleta "uva" (roxo/rosa) quando for cabelo, íris, roupa, pele e céu de noite. Aí as teclas 1–4 trocam essas cores sozinhas pelas das outras paletas. Cor nova que você inventar fica igual em todas as paletas.
- Arquivo que não existe é simplesmente ignorado. Se faltar uma peça numa expressão, ela usa a do `normal`.

---

## Personagem (`personagem/`)

O centro da cabeça é o pixel **(28, 25)** do quadro. Os olhos ficam centrados em **(21, 29)** e **(35, 29)**. Se mudar isso no desenho, troca os números em `src/scene/sprites.js` (`CABECA` e `OLHOS`).

### `base/` (sempre aparece, por baixo ou por cima das expressões)

| Arquivo | O que é | Ordem |
|---|---|---|
| `cabelo-tras.png` | cabelo que fica atrás da cabeça e do corpo (balança atrasado na batida) | 1º, bem no fundo |
| `corpo.png` | pescoço, ombros e roupa (não acompanha o olhar, só a cabeça mexe) | 2º |
| `rosto.png` | pele do rosto com contorno, **sem olhos e sem boca**; inclui a sombrinha da franja na testa | 3º |
| `franja.png` | franja, topo da cabeça e mechas da frente | por cima do rosto |
| `ahoge.png` | o fiozinho rebelde do topo (balança na batida) | por cima da franja |
| `iris.png` | **pequena (5×7)**: uma íris só. O código desenha ela nos dois olhos e move até 2 pixels pros lados e 1 pra cima/baixo seguindo o mouse | dentro do branco do olho |

### `expressoes/<nome>/` (uma pasta por expressão)

Peças que cada pasta pode ter:

| Peça | O que é |
|---|---|
| `olhos-fundo.png` | **só o branco dos olhos**. Serve de "máscara": a íris só aparece onde tem pixel aqui |
| `olhos.png` | contorno, cílios, pálpebra: tudo que fica **por cima** da íris. Num olho fechado, é o desenho inteiro do olho |
| `iris.png` | (opcional) íris diferente só nessa expressão |
| `sobrancelhas.png` | as duas sobrancelhas (ficam por cima da franja, como em anime) |
| `boca.png` | a boca |
| `bochechas.png` | o rubor |
| `extra.png` | (opcional) detalhe da expressão: suor, sinal de raiva, etc. |

O que desenhar em cada uma:

| Pasta | Quando aparece | Peças |
|---|---|---|
| `normal/` | mouse longe | olhos-fundo, olhos (cílios), sobrancelhas retas, boca sorrisinho, bochechas leves |
| `feliz/` | mouse perto | olhos-fundo, olhos, sobrancelhas levantadas, boca aberta sorrindo, bochechas fortes |
| `surpresa/` | mouse em cima do rosto | olhos-fundo **maior** (olho arregalado), olhos, **iris menor**, sobrancelhas bem altas, boca em "o", bochechas, extra = gota de suor |
| `brava/` | clicou no rosto | **sem olhos-fundo** (o olho é o `> <` inteiro em `olhos.png`), sobrancelhas franzidas, biquinho, bochechas, extra = sinal de raiva |
| `sono/` | 5 s parada | olhos-fundo, olhos = **pálpebra caída** (pinta pele por cima da metade de cima do olho, tapando a íris), boca reta |
| `dormindo/` | 10 s parada | olhos = olhos fechados, `boca.png` e `boca-2.png` (alterna = ronco), `zzz.png` **pequeno (4×4)**: um "Z" que o código faz subir 3 vezes |
| `piscando/` | piscada automática | só `olhos.png` com os olhos fechados |

Quer uma expressão nova (ex.: "envergonhada")? Cria a pasta com as peças e me fala quando ela deve aparecer, que eu ligo no código.

---

## Cenário (`cenario/`)

As camadas de trás pra frente. Cada uma anda um tanto com o mouse (parallax) e cresce um tanto com o FOV.

| Pasta | Arquivos | Tamanho | Observação |
|---|---|---|---|
| `ceu/` | `noite.png`, `por-do-sol.png`, `dia.png` | 256×112 | **emenda na horizontal** (a borda direita encaixa na esquerda: ele repete de lado) |
| `lua/` | `lua.png` | livre (hoje 17×17) | desce quando vai virando dia |
| `sol/` | `sol.png` | livre (hoje 23×23) | sobe quando vai virando dia |
| `nuvens/` | `nuvem-1.png` até `nuvem-6.png` | livre | desenha **em tons claros/branco**: o código pinta de roxo à noite e laranja no pôr do sol, mantendo o sombreado |
| `morros-longe/` | `noite.png`, `por-do-sol.png`, `dia.png` | 256×112 | emenda na horizontal; o resto da imagem transparente |
| `morros-perto/` | `noite.png`, `por-do-sol.png`, `dia.png` | 256×112 | idem, mais na frente |
| `petalas/` | `petala-tras.png`, `petala-frente.png` | livre (hoje 2×1 e 2×2) | as de trás passam atrás dela, as da frente na frente |

As versões de noite, pôr do sol e dia se misturam suavemente no meio do caminho, então desenha as três com o mesmo formato (mesmo morro, só muda a cor/luz).

As **estrelas** continuam em código (piscam, somem de dia e brilham na batida). Se quiser uma estrela desenhada, me fala.

Dica pra emendar: no Aseprite, View > Tiled Mode > Tile in X mostra a imagem repetida do lado enquanto você desenha.
