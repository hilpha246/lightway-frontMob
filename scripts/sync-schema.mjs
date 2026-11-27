import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const backendPath =
  process.env.LIGHTWAY_BACKEND_PATH || path.resolve(rootDir, '..', 'lightway-backend');
const schemaUrl = process.env.LIGHTWAY_SCHEMA_URL;
const targetSchemaPath = path.join(rootDir, 'schema', 'schema.graphql');

async function syncSchema() {
  if (schemaUrl) {
    console.log(`[schema:sync] Téléchargement du schéma depuis ${schemaUrl}...`);
    try {
      const response = await fetch(schemaUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      const content = await response.text();
      fs.mkdirSync(path.dirname(targetSchemaPath), { recursive: true });
      fs.writeFileSync(targetSchemaPath, content, 'utf-8');
      console.log(`[schema:sync] Schéma mis à jour avec succès dans ${targetSchemaPath}`);
      return;
    } catch (err) {
      console.error(`[schema:sync] Erreur de téléchargement du schéma :`, err);
      process.exit(1);
    }
  }

  const candidateLocalPaths = [
    path.join(backendPath, 'contracts', 'graphql', 'schema.graphql'),
    path.join(backendPath, 'schema.graphql'),
  ];

  for (const candidate of candidateLocalPaths) {
    if (fs.existsSync(candidate)) {
      console.log(`[schema:sync] Copie du schéma depuis ${candidate}...`);
      fs.mkdirSync(path.dirname(targetSchemaPath), { recursive: true });
      fs.copyFileSync(candidate, targetSchemaPath);
      console.log(`[schema:sync] Schéma copié avec succès vers ${targetSchemaPath}`);
      return;
    }
  }

  console.error(
    `[schema:sync] Impossible de trouver le schéma GraphQL backend.\n` +
      `Vérifiez que le dépôt lightway-backend existe dans '${backendPath}' ou définissez LIGHTWAY_SCHEMA_URL.\n` +
      `Si le backend n'est pas encore prêt, le fichier schema/schema.graphql reste optionnel pour ce lot.`,
  );
  process.exit(1);
}

syncSchema();
