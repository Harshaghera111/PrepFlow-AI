import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { handleDaily, handleNews, handleCheckAnswer, handleRun } from './api/_lib/handlers.js'

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 100_000) req.destroy()
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        resolve({})
      }
    })
    req.on('error', () => resolve({}))
  })
}

// Serves the same /api/* handlers as Vercel Functions during `vite dev` and `vite preview`,
// so API keys stay server-side in local development too.
function localApiPlugin(serverEnv) {
  const middleware = async (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/')) return next()

    const url = new URL(req.url, 'http://localhost')
    const send = (result) => {
      res.statusCode = result.status
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store, max-age=0')
      res.end(JSON.stringify(result.body))
    }

    try {
      if (url.pathname === '/api/daily') {
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify({ error: 'Method not allowed' }))
        }
        return send(await handleDaily({ query: Object.fromEntries(url.searchParams), env: serverEnv }))
      }

      if (url.pathname === '/api/news') {
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify({ error: 'Method not allowed' }))
        }
        return send(await handleNews({ query: Object.fromEntries(url.searchParams), env: serverEnv }))
      }

      if (url.pathname === '/api/check-answer') {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify({ error: 'Method not allowed' }))
        }
        const body = await readJsonBody(req)
        return send(await handleCheckAnswer({ method: req.method, body, env: serverEnv }))
      }

      if (url.pathname === '/api/run') {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify({ error: 'Method not allowed' }))
        }
        const body = await readJsonBody(req)
        return send(await handleRun({ method: req.method, body, env: serverEnv }))
      }

      return next()
    } catch (err) {
      console.error('Local API error:', err)
      res.statusCode = 500
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'Internal server error' }))
    }
  }

  return {
    name: 'prepflow-local-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, process.cwd(), '')
  const serverEnv = { ...process.env, ...fileEnv }

  return {
    plugins: [react(), tailwindcss(), localApiPlugin(serverEnv)],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'firebase', test: /node_modules[\\/](@firebase|firebase)[\\/]/ },
              { name: 'motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/ },
            ],
          },
        },
      },
    },
  }
})
