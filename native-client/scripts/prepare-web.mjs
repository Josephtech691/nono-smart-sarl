// Prépare le dossier « www » de l'application : le site clients déjà construit (frontend/dist/client) + la couche
// native (src/native.js, compilée en un seul fichier) injectée dans index.html. Le site lui-même n'est pas modifié.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// APP = client (par défaut) ou admin : l'application à préparer (voir apps.json).
const appName = process.env.APP || 'client';
const apps = JSON.parse(fs.readFileSync(path.join(root, 'apps.json'), 'utf8'));
const app = apps[appName];
if (!app) {
  console.error('APP inconnue : "' + appName + '". Valeurs possibles : ' + Object.keys(apps).join(', '));
  process.exit(1);
}
const dist = path.resolve(root, '../frontend/dist/' + appName);
const www = path.join(root, 'www');
const apiUrl = (process.env.VITE_API_URL || '').trim();

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('Site introuvable : lancez d\'abord « npm run build:' + appName + ' » dans frontend/.');
  process.exit(1);
}
if (!/^https:\/\/.+\/api$/.test(apiUrl)) {
  console.error('VITE_API_URL doit valoir https://votre-api.vercel.app/api (https, terminée par /api). Reçu : "' + apiUrl + '"');
  process.exit(1);
}

fs.rmSync(www, { recursive: true, force: true });
fs.cpSync(dist, www, { recursive: true });

// Dans l'application, pas de service worker (le contenu est déjà dans l'application) ni de manifeste web.
fs.rmSync(path.join(www, 'sw.js'), { force: true });

await build({
  entryPoints: [path.join(root, 'src/native.js')],
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'es2019',
  outfile: path.join(www, 'native.js'),
  define: {
    __API_URL__: JSON.stringify(apiUrl),
    __APP_HOME__: JSON.stringify(app.home),
    __APP_KIND__: JSON.stringify(app.kind),
    __CHANNEL_NAME__: JSON.stringify(app.channelName),
    __CHANNEL_DESC__: JSON.stringify(app.channelDescription),
  },
});

const indexPath = path.join(www, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
html = html.replace('</body>', '<script src="/native.js"></script></body>');
fs.writeFileSync(indexPath, html);

// Configuration Capacitor de CETTE application (nom, identifiant, couleur de l'écran de démarrage).
const configPath = path.join(root, 'capacitor.config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
config.appId = app.appId;
config.appName = app.appName;
config.backgroundColor = app.splashColor;
config.plugins.SplashScreen.backgroundColor = app.splashColor;
fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');

console.log('Application « ' + app.appName + ' » (' + app.appId + ') prête dans www (API : ' + apiUrl + ').');
