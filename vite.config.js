import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('.', import.meta.url))

// Deixa o editor de posições (tecla E) salvar direto em public/sprites/posicoes.json enquanto roda npm run dev
const salvarPosicoes = {
  name: 'salvar-posicoes',
  configureServer(server) {
    server.middlewares.use('/__salvar-posicoes', (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; return res.end() }
      let body = ''
      req.on('data', (c) => { body += c })
      req.on('end', () => {
        try {
          JSON.parse(body)
          writeFileSync(resolve(raiz, 'public/sprites/posicoes.json'), body)
          res.end('ok')
        } catch {
          res.statusCode = 400
          res.end('json inválido')
        }
      })
    })
  },
}

export default defineConfig({ plugins: [react(), tailwindcss(), salvarPosicoes] })
