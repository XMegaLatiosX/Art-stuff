# Artistic Coding

Experimentos visuais pra aba de artistas do portfólio (e clipes pro Insta).

```
npm install
npm run dev
```

## 01 — Personagem que segue o mouse

- Olhos e cabeça seguem o cursor (arredondado pro pixel, sem meio pixel).
- Mouse longe: normal. Perto: feliz. Em cima do rosto: surpresa. Clicar no rosto: brava (> <).
- Parado 5s: sono. 10s: dorme (Zzz). Mexer acorda.
- Dançar: balança no BPM. Dá pra carregar uma música, apertar Tocar e acertar a "1ª batida" em segundos.
- Fundo com parallax: estrelas, lua/sol, nuvens, morros e pétalas andam em velocidades diferentes com o mouse, e a câmera deriva sozinha.
- Câmera: zoom no rosto (Z ou roda do mouse) e pulso de zoom na batida.
- Dia e noite: slider (noite → pôr do sol → dia) ou ciclo automático (N) com duração ajustável.

Atalhos: **H** esconde o painel (pra gravar), **F** tela cheia do navegador, **V** FOV (camadas se afastam), **E** editor de posições (escondido), **Z** zoom, **N** ciclo dia/noite, **D** dança, **T** tap tempo, **1–4** trocam a paleta.

## Texturas

Tudo em PNG dentro de `public/sprites`, uma pasta por peça. O guia do que desenhar em cada uma está em `public/sprites/O-QUE-DESENHAR.md`.

## Editor de posições (tecla E)

Abre um painel na esquerda com cada peça (da personagem e do cenário). Clica numa, ela pisca na cena, e move com as setas (Shift = 5 px). **Salvar** grava em `public/sprites/posicoes.json` (com `npm run dev` rodando). Os números são o quanto a peça andou a partir da posição padrão.

## Onde mexer no código

- `src/scene/render.js`: monta as camadas (céu, estrelas, sol/lua, nuvens, morros, pétalas, personagem) e junta com parallax e FOV. A lista `CAMADAS` diz quanto cada uma anda com o mouse (`k`) e cresce com o FOV (`f`).
- `src/scene/sprites.js`: carrega os PNGs; posição da cabeça e dos olhos no quadro.
- `src/scene/palette.js`: as paletas de noite (uma por tecla 1–4) e as cores de pôr do sol (`DUSK`) e de dia (`DAY`).
- `src/scene/character.js` e `background.js`: o desenho antigo em código, guardado só de referência (não é mais usado). `tools/gerar.html` usa ele pra gerar os PNGs iniciais de novo, se quiser recomeçar.
- `src/App.jsx`: regras de expressão, piscada, batida e o painel.

A cena tem 112 pixels de altura e a largura acompanha a tela; o CSS aumenta sem borrar (`image-rendering: pixelated`). Pra gravar: F, H, Win+Alt+R.

## Menu de jogo

Plataforma inclinada à direita com 4 botões: Gallery, Customize, Commissions e About me. O site fica em inglês.
- ↑ ↓ escolhe, Enter abre, Esc volta. "Hide menu" esconde e deixa um botão "Show menu"; M esconde tudo (pra gravar). H abre o painel de controles (à esquerda). E abre o editor de posições.
- Tudo que dá pra mudar (textos, preços, links, transições, foco da câmera, formato da plataforma) fica em `src/menu/config.js`.
- Comissões: os extras funcionam de verdade (personagens extras entram deslizando, fundo detalhado troca os morros, pet aparece) e a estimativa soma tudo.
- Comissões: cada tipo mostra uma prévia na cena (moldura no rosto, chibi, corpo inteiro, só o cenário, animação, edit com equalizador, telinha de site).
  As imagens de prévia ficam em `public/comissoes/` e as de agora são placeholder: é só substituir os PNGs com o mesmo nome.
- Customize > Sprites: troca qualquer peça da Komi por uma imagem do computador e move com as setas. A imagem nova só vale
  naquela aba do navegador por enquanto (não tem banco de dados). com banco configurado, dá pra salvar num nome (ver Banco de dados). "Save to project" (só no `npm run dev`) grava as posições em `public/sprites/posicoes.json`.
- A Komi agora tem o dobro de resolução do cenário (`RES_PERSONAGEM` em `src/scene/sprites.js`), por isso aparece com metade do tamanho.
  Redesenhada com o dobro de pixels (112×166), ela volta ao tamanho antigo com mais detalhe.
- Pixel art sem mixel: tudo é aumentado por números inteiros de pixels de tela (o zoom/FOV pula de 4 pra 5 pra 6 pixels).
- A fonte Pixelify Sans fica em `src/menu/fonts` (licença OFL), não precisa instalar nada.

### Pendências
- Animação com música pro "Music + art edit" (hoje: ela dança + equalizador de placeholder).
- Animações das comissões no estilo do menu principal do Persona 5.
- Sprites finais: Komi em 112×166, `public/comissoes/` (chibi, corpo inteiro, animação, extra-1..3, extra-chibi-1..3, pet) e `public/sprites/cenario-detalhado/`.
- Layout de celular em pé (a Komi ainda fica grande e o menu cobre parte dela).
- Link do Ko-fi no botão Support (`APOIO` em `src/menu/config.js`).

## Banco de dados (Supabase)

Guarda a **galeria** (você cadastra pelo painel de admin) e os **nomes da Komi**: o visitante dá um nome pra Komi
customizada (paleta, céu, ciclo, expressão, posições e sprites) e qualquer pessoa que abrir esse nome vê e pode editar.
Toda edição vira uma versão no histórico (dá pra voltar). Nome travado só edita quem tem o código.
Sem nome, a customização fica só no navegador (rascunho). Sem Supabase configurado, o site funciona igual a antes.

A customização só muda a Komi da tela principal. Nas telas da lista `TELAS_KOMI_ORIGINAL` (config.js, hoje só
as comissões) aparece sempre a Komi original do projeto.

Dá pra usar o MESMO projeto do Supabase do xmegalatiosx: tudo da Komi tem prefixo `komi_` / `komi-`, nada colide.

Passo a passo (uma vez só):
1. **SQL Editor**: abre `supabase/setup.sql`, troca `SEU_EMAIL@exemplo.com` pelo e-mail do seu login de admin e clica em Run.
2. **Authentication > Sign In / Providers**: "Allow anonymous sign-ins" ligado (no projeto do xmegalatiosx já está, por causa do mural).
3. **Authentication > Users**: o seu usuário de admin precisa existir com esse e-mail (se já tem um do xmegalatiosx com o mesmo e-mail, serve).
4. **Project Settings > API**: copia a Project URL e a anon public key. Copia `.env.example` pra `.env.local` e cola lá.
5. `npm install` e `npm run dev`. Painel: `localhost:5173/#admin`.
6. Na Vercel: Settings > Environment Variables com as mesmas duas variáveis e um novo deploy.

Painel (`/#admin`):
- **Galeria**: "+ Nova arte" ou arrasta imagens; entram como rascunho, marca "No site" e salva.
- **Nomes**: mais recentes primeiro, com miniatura dos sprites que subiram. Dá pra ver o histórico e voltar uma versão,
  bloquear (ninguém vê nem edita), apagar e **travar com código**.

Travar um nome (venda por $1): a pessoa paga pelo link em `TRAVA` (config.js, hoje Ko-fi) dizendo o nome; você entra no
painel > Nomes > "Travar com código", inventa um código e manda pra ela. Ela digita o código uma vez e o navegador lembra.

Obs.: no plano grátis o projeto pausa se ficar 1 semana sem acesso; reativa no painel do Supabase.
O `.env.local` não vai pro GitHub (está no `.gitignore`).
