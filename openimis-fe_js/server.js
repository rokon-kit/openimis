const express = require('express');
const httpProxy = require('http-proxy');
const path = require('path');

const app = express();
const proxy = httpProxy.createProxyServer({
  proxyTimeout: 120000,
  timeout: 120000,
});
const apiProxyTarget = process.env.API_PROXY_TARGET || process.env.BACKEND_URL || 'http://127.0.0.1:8000';
const port = process.env.PORT || 3000;

// Serve static files from the build folder at /front/
app.use('/front', express.static(path.join(__dirname, 'build')));

// Proxy API requests from /api/* to the configured backend.
app.all('/api/*', (req, res) => {
  proxy.web(req, res, { target: apiProxyTarget, changeOrigin: true }, (err) => {
    console.error(`Proxy error for ${req.method} ${req.url} -> ${apiProxyTarget}:`, err);
    if (!res.headersSent) {
      res.status(502).send(`Proxy error to ${apiProxyTarget}: ${err.code || err.message}`);
    }
  });
});

// Handle SPA routing: Serve index.html for all routes under /front/*
app.get('/front/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// Handle proxy errors
proxy.on('error', (err, req, res) => {
  console.error(`Proxy error for ${req?.method} ${req?.url} -> ${apiProxyTarget}:`, err);
  if (!res.headersSent) {
    res.status(502).send(`Proxy error to ${apiProxyTarget}: ${err.code || err.message}`);
  }
});

app.listen(port, () => {
  console.log(`App served at http://localhost:${port}/front/`);
  console.log(`API requests proxied from /api/ to ${apiProxyTarget}`);
});
