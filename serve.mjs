import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { execFile } from 'node:child_process'
const host = '127.0.0.1',
  port = 5173,
  url = 'http://' + host + ':' + port + '/'
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
function open() {
  if (process.argv.includes('--open')) execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url])
}
const server = createServer(async (req, res) => {
  if (req.headers.host !== host + ':' + port || req.method !== 'GET') {
    res.writeHead(403).end()
    return
  }
  const path = req.url.split('?')[0]
  const file = /^\/(?:assets\/)?[a-zA-Z0-9_-]+\.(js|css|svg|woff2)$/.test(path) ? path : '/index.html'
  try {
    const bytes = await readFile(new URL('./dist' + file, import.meta.url))
    res.writeHead(200, {
      'Content-Type': mime[extname(file)],
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy':
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'",
    })
    res.end(bytes)
  } catch {
    res.writeHead(404).end()
  }
})
server.on('error', async (error) => {
  if (error.code === 'EADDRINUSE') {
    try {
      const response = await fetch(url)
      if ((await response.text()).includes('Финора')) {
        open()
        return
      }
    } catch {}
  }
  console.error(error.message)
  process.exitCode = 1
})
server.listen(port, host, () => {
  console.log('Finora   ' + url + '   Ctrl+C to stop')
  open()
})
