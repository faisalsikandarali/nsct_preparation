const fs = require('fs');
const http = require('http');
const path = require('path');
const dotenv = require('dotenv');

// Load root or backend .env before importing backend modules
const rootEnvPath = path.join(__dirname, '.env');
const backendEnvPath = path.join(__dirname, 'backend', '.env');
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}
if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
}

const next = require('next');
const { createApiApp, initDatabase } = require('./backend/dist/server');

const PORT = Number(process.env.PORT) || 3000;
const frontendDir = path.join(__dirname, 'frontend');

async function start() {
  await initDatabase();

  const apiApp = createApiApp();
  const nextApp = next({ dev: false, dir: frontendDir });
  await nextApp.prepare();
  const nextHandler = nextApp.getRequestHandler();

  const server = http.createServer((req, res) => {
    const url = req.url || '/';
    if (
      url === '/health' ||
      url.startsWith('/health?') ||
      url === '/api' ||
      url.startsWith('/api/')
    ) {
      return apiApp(req, res);
    }
    return nextHandler(req, res);
  });

  server.listen(PORT, () => {
    console.log(`[nsctpreparation] Production server listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('[nsctpreparation] Fatal startup error:', err);
  process.exit(1);
});
