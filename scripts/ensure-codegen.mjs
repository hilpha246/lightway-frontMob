import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const schemaPath = path.join(rootDir, 'schema', 'schema.graphql');
const generatedDir = path.join(rootDir, 'src', 'core', 'graphql', 'generated');

if (!fs.existsSync(generatedDir)) {
  fs.mkdirSync(generatedDir, { recursive: true });
}

const gitkeepPath = path.join(generatedDir, '.gitkeep');
if (!fs.existsSync(gitkeepPath)) {
  fs.writeFileSync(gitkeepPath, '', 'utf-8');
}

if (!fs.existsSync(schemaPath)) {
  console.log('[codegen] Aucun schéma schema/schema.graphql trouvé. Codegen ignoré.');
  process.exit(0);
}

try {
  execSync('graphql-codegen --config codegen.ts', { stdio: 'inherit', cwd: rootDir });
} catch (_error) {
  console.warn('[codegen] Avertissement lors de la génération GraphQL (non bloquant).');
}
