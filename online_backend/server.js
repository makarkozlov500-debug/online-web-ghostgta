const http = require('http');
const { queryServer } = require('./aseQuery');
const { queryOnlineHttp } = require('./httpOnlineQuery');

// Налаштування через env-змінні (задаються в Render → Environment):
//   MTA_HOST              g1.ketrix.cloud
//   MTA_PORT              20032   (ігровий порт)
//   MTA_QUERY_OFFSET      123     (ASE query-порт = MTA_PORT + це значення)
//   MTA_HTTP_PORT         22106   (httpport з mtaserver.conf, для fallback)
//   SERVER_NAME           Центральна Україна
const MTA_HOST = process.env.MTA_HOST || 'g1.ketrix.cloud';
const MTA_PORT = parseInt(process.env.MTA_PORT || '20032', 10);
const MTA_QUERY_OFFSET = parseInt(process.env.MTA_QUERY_OFFSET || '123', 10);
const MTA_HTTP_PORT = process.env.MTA_HTTP_PORT ? parseInt(process.env.MTA_HTTP_PORT, 10) : null;
const SERVER_NAME = process.env.SERVER_NAME || 'Центральна Україна';

const PORT = process.env.PORT || 3000;

// Кеш на кілька секунд, щоб не бомбити ігровий сервер запитом на кожне
// відкриття сайту — фронт і так опитує /api/online раз на 15с, але
// відвідувачів може бути багато одночасно.
const CACHE_TTL_MS = 10000;
let cache = { at: 0, data: null };

async function fetchOnline() {
  const now = Date.now();
  if (cache.data && now - cache.at < CACHE_TTL_MS) {
    return cache.data;
  }

  let result = await queryServer(MTA_HOST, MTA_PORT + MTA_QUERY_OFFSET);

  if (!result && MTA_HTTP_PORT) {
    const online = await queryOnlineHttp(MTA_HOST, MTA_HTTP_PORT);
    if (online !== null) {
      result = { players: online, maxPlayers: null };
    }
  }

  const payload = {
    online: !!result,
    players: result ? result.players : null,
    maxPlayers: result ? result.maxPlayers : null,
    configured: true,
    servers: [
      {
        id: 'main',
        name: SERVER_NAME,
        online: !!result,
        players: result ? result.players : null,
        maxPlayers: result ? result.maxPlayers : null,
        configured: true,
      },
    ],
  };

  cache = { at: now, data: payload };
  return payload;
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.url === '/api/online') {
    try {
      const data = await fetchOnline();
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ online: false, players: null, maxPlayers: null, configured: false, servers: [] }));
    }
    return;
  }

  if (req.url === '/' || req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('not found');
});

server.listen(PORT, () => {
  console.log(`online-web listening on :${PORT}`);
  console.log(`polling MTA at ${MTA_HOST}:${MTA_PORT} (ASE +${MTA_QUERY_OFFSET})${MTA_HTTP_PORT ? `, http fallback :${MTA_HTTP_PORT}` : ''}`);
});
