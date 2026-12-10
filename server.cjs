const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.ico':'image/x-icon'};
const allowed = new Set(['index.html','styles.css','app.js','prompts.json','manifest.webmanifest','sw.js','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png']);
const server = http.createServer((req,res) => {
  let relative; try { relative = decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '') || 'index.html'; } catch { res.writeHead(400); return res.end('Bad request'); }
  if (!allowed.has(relative)) { res.writeHead(404); return res.end('Nie znaleziono pliku'); }
  fs.readFile(path.join(root,relative),(error,data) => {
    if (error) { res.writeHead(404); return res.end('Nie znaleziono pliku'); }
    res.writeHead(200,{'Content-Type':types[path.extname(relative)] || 'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}); res.end(req.method === 'HEAD' ? undefined : data);
  });
});
const port = Number(process.env.PORT) || 4173;
server.listen(port,'127.0.0.1',() => console.log(`Pracownia promptów: http://localhost:${port}`));
server.on('error',error => { console.error('Nie można uruchomić serwera:',error.message); process.exitCode = 1; });
