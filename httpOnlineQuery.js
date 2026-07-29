const http = require('http');

// Резервний спосіб дізнатись кількість гравців — через HTTP-export getOnline
// ресурсу "launcher" (той самий, що й у лаунчері, lib/httpOnlineQuery.js).
function queryOnlineHttp(host, httpPort, resourceName = 'launcher', timeoutMs = 3000) {
  return new Promise((resolve) => {
    const req = http.get(
      { host, port: httpPort, path: `/${resourceName}/getOnline`, timeout: timeoutMs },
      (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
          const count = parseInt(body.trim(), 10);
          resolve(Number.isFinite(count) ? count : null);
        });
      }
    );

    req.on('timeout', () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
  });
}

module.exports = { queryOnlineHttp };
