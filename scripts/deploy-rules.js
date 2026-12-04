// Deploys firestore.rules with the founder list from .founders.json (a JSON array of addresses, git-ignored).
// Usage: npm run deploy:rules
const { execFileSync } = require('node:child_process');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { withFounders } = require('./founders');

const root = join(__dirname, '..');
const founders = JSON.parse(readFileSync(join(root, '.founders.json'), 'utf8'));
const out = join(root, '.deploy');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'firestore.rules'), withFounders(readFileSync(join(root, 'firestore.rules'), 'utf8'), founders));
writeFileSync(join(out, 'firebase.json'), JSON.stringify({ firestore: { rules: 'firestore.rules' } }));
execFileSync('npx', ['firebase', 'deploy', '--only', 'firestore:rules', '--project', 'azayn-expense', '--config', join(out, 'firebase.json')],
  { stdio: 'inherit', cwd: root });
