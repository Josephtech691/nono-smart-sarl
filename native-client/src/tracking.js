// Application livreurs : partage de la position GPS avec le client, y compris écran éteint ou application en
// arrière-plan. Tant qu'une livraison est en cours, un service Android « au premier plan » affiche une notification
// permanente (« Livraison en cours ») et envoie la position au serveur toutes les ~15 secondes.
//
// Le site (hook useLocationBroadcast) annonce le début / la fin du suivi par l'événement « ff:tracking ».
// Le plugin @capacitor-community/background-geolocation est installé par le workflow (option « background_gps »).
// S'il est absent, rien ne casse : le suivi du site continue, mais seulement écran allumé.
import { registerPlugin } from '@capacitor/core';

const BackgroundGeolocation = registerPlugin('BackgroundGeolocation');
const SEND_EVERY_MS = 15000;

export function setupTracking({ apiUrl, readAuth, toast }) {
  let watcherId = null;
  let starting = false;
  let lastSent = 0;

  const send = (loc) => {
    const auth = readAuth();
    if (!auth || !loc) return;
    fetch(`${apiUrl}/drivers/me/location`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth}` },
      body: JSON.stringify({ latitude: loc.latitude, longitude: loc.longitude }),
    }).catch(() => {}); // un trou de réseau ne doit pas gêner le livreur : prochain envoi dans 15 s
  };

  async function start() {
    if (watcherId !== null || starting) return;
    starting = true;
    try {
      watcherId = await BackgroundGeolocation.addWatcher(
        {
          backgroundTitle: 'Livraison en cours',
          backgroundMessage: 'Votre position est partagée avec le client.',
          requestPermissions: true,
          stale: false,
          distanceFilter: 20,
        },
        (location, error) => {
          if (error) {
            if (error.code === 'NOT_AUTHORIZED') toast('Autorisez la localisation pour partager votre position');
            return;
          }
          const now = Date.now();
          if (now - lastSent < SEND_EVERY_MS) return;
          lastSent = now;
          send(location);
        }
      );
    } catch (e) {
      watcherId = null; // plugin absent : le suivi du site (écran allumé) reste actif
    } finally {
      starting = false;
    }
  }

  async function stop() {
    if (watcherId === null) return;
    const id = watcherId;
    watcherId = null;
    try {
      await BackgroundGeolocation.removeWatcher({ id });
    } catch (e) {
      /* déjà arrêté */
    }
  }

  window.addEventListener('ff:tracking', (e) => (e.detail && e.detail.active ? start() : stop()));
  if (window.__ffTracking) start();
  // Déconnexion pendant le suivi : on coupe le service.
  setInterval(() => { if (watcherId !== null && !readAuth()) stop(); }, 3000);
}
