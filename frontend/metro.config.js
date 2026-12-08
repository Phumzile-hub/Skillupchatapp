// Metro (the Expo dev server) also forwards the app's server calls to the
// backend on this computer (port 4000). The phone then only needs to reach
// Metro, so the app works over an Expo tunnel too (`npm run tunnel`).
const http = require('http');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Skip npm's command shortcuts in node_modules/.bin: the app never imports them,
// and OneDrive can turn them into links Metro can't read (EINVAL readlink).
const binFolder = /[\\/]node_modules[\\/]\.bin[\\/].*/;
const block = config.resolver.blockList;
config.resolver.blockList = block ? [].concat(block, binFolder) : [binFolder];
const BACKEND_PORT = Number(process.env.BACKEND_PORT || 4000);
const FORWARD = /^\/(api\/|socket\.io\/|health)/;

const previousEnhance = config.server?.enhanceMiddleware;
config.server = {
  ...config.server,
  enhanceMiddleware: (metroMiddleware, server) => {
    const base = previousEnhance ? previousEnhance(metroMiddleware, server) : metroMiddleware;
    return (req, res, next) => {
      if (!FORWARD.test(req.url || '')) return base(req, res, next);
      const upstream = http.request(
        {
          host: '127.0.0.1',
          port: BACKEND_PORT,
          method: req.method,
          path: req.url,
          headers: { ...req.headers, host: `127.0.0.1:${BACKEND_PORT}` },
        },
        (backendRes) => {
          res.writeHead(backendRes.statusCode || 502, backendRes.headers);
          backendRes.pipe(res);
        }
      );
      upstream.on('error', () => {
        if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'The backend is not running on this computer (port 4000).' }));
      });
      req.pipe(upstream);
    };
  },
};

module.exports = config;
