import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').replace(
  '<body>',
  '<body><aside style="padding:8px 16px;background:#fff1c8;color:#513d10;text-align:center">Local preview · AI responses are simulated · Data lasts until this preview stops</aside>'
);
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const DB = { prepare(sql) {
  const statement = sqlite.prepare(sql);
  let args = [];
  return {
    bind(...values) { args = values; return this; },
    async first() { return statement.get(...args) ?? null; },
    async all() { return { results: statement.all(...args) }; },
    async run() { return { meta: { changes: Number(statement.run(...args).changes) } }; }
  };
} };
// Preview only. This deliberately accepts every AI-reviewed entry.
const AI = { async run() {
  return { response: JSON.stringify({ score: 90, accept: true, explanation: 'Simulated preview response.' }) };
} };
const ASSETS = { async fetch() {
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
} };
const server = createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const request = new Request('http://127.0.0.1:' + server.address().port + req.url, {
      method: req.method, headers: req.headers, ...(body.length ? { body } : {})
    });
    const response = req.url === '/' ? await ASSETS.fetch(request) : await worker.fetch(request, { DB, AI, ASSETS });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error.message);
    res.writeHead(500); res.end('Local preview error');
  }
});
server.listen(0, '127.0.0.1', () => {
  console.log('Open http://127.0.0.1:' + server.address().port + ' for the local preview. Press Ctrl+C to stop.');
});
process.on('SIGINT', () => server.close(() => { sqlite.close(); process.exit(0); }));
