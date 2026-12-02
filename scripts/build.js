const { execSync } = require('child_process');

const env = { ...process.env, NODE_ENV: 'production' };

console.log('[build] Compiling backend TypeScript...');
execSync('npm run build --prefix backend', { stdio: 'inherit', env });

console.log('[build] Building Next.js production frontend...');
execSync('npm run build --prefix frontend', { stdio: 'inherit', env });

console.log('[build] Backend and frontend builds completed.');
