# Application Android « Fresh Fish — clients »

Enveloppe native (Capacitor) du **site clients** : mêmes pages, même design, car c'est le même code (`frontend`, `npm run build:client`), embarqué dans l'application. La couche native (`src/native.js`) ajoute :
notifications push (bannière en haut puis volet du téléphone), glisser vers le bas pour rafraîchir, bouton retour Android, écran de démarrage, bandeau hors connexion.

> **Seule l'application des clients est publiée sur Google Play.** L'administration et les livreurs ne sont pas
> publics : ils utilisent leurs propres sites (adresses non communiquées), installables comme application depuis
> Chrome (« Ajouter à l'écran d'accueil »), et pensés pour le téléphone.

## Ce qu'il faut faire une seule fois

### 1. Firebase (notifications)
1. https://console.firebase.google.com → créer un projet « Fresh Fish ».
2. Ajouter une application **Android**, nom de package : `cm.freshfish.client` (identique à `capacitor.config.json` ; ne pourra plus changer après publication). Télécharger `google-services.json`.
3. Dans Termux : `base64 -w0 google-services.json` → copier le résultat (secret `GOOGLE_SERVICES_JSON_BASE64`, voir 3).
4. Firebase → ⚙ Paramètres du projet → *Comptes de service* → *Générer une clé privée* → fichier JSON. Le mettre sur une ligne : `tr -d '\n' < cle.json`. Ce texte va dans la variable **`FIREBASE_SERVICE_ACCOUNT`** du projet Vercel **backend** (puis redéployer).

### 2. Clé de signature (Google Play)
Dans Termux (`pkg install openjdk-21`) :
```
keytool -genkeypair -v -keystore release.jks -alias freshfish -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.jks
```
**Gardez `release.jks` et ses mots de passe en lieu sûr (jamais sur GitHub).** Perdue, la clé ne se remplace qu'avec l'aide de Google.

### 3. Secrets GitHub
Dépôt → *Settings → Secrets and variables → Actions → New repository secret* :

| Secret | Valeur |
|---|---|
| `VITE_API_URL` | `https://frechfishapi.vercel.app/api` |
| `GOOGLE_SERVICES_JSON_BASE64` | résultat de l'étape 1.3 |
| `ANDROID_KEYSTORE_BASE64` | résultat de `base64 -w0 release.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | mot de passe du keystore |
| `ANDROID_KEY_ALIAS` | `freshfish` |
| `ANDROID_KEY_PASSWORD` | mot de passe de la clé |

### 4. Backend (Vercel)
- `FRONTEND_URL` : ajouter `https://localhost` à la liste (adresse interne de l'application), par ex.
  `https://frechfish.vercel.app,https://localhost`
- `FIREBASE_SERVICE_ACCOUNT` (étape 1.4), puis redéployer. La migration `20261114000000_device_tokens` s'applique au déploiement.

## Construire l'application
GitHub → onglet **Actions** → *Android clients* → *Run workflow*. Au bout de ~10 min, section *Artifacts* :
- `fresh-fish-clients-debug-apk` : à installer sur un téléphone pour tester ;
- `fresh-fish-clients-aab` : le fichier à envoyer sur Google Play.

## Publier sur Google Play (liste)
- Compte développeur Google Play (paiement unique de 25 $).
- Fiche : icône 512×512, image de présentation 1024×500, au moins 2 captures d'écran du téléphone, description courte et longue.
- **URL de la politique de confidentialité** : `https://frechfish.vercel.app/confidentialite`.
- Formulaire « Sécurité des données » (collecte : nom, téléphone, e-mail, adresse, position, identifiants d'appareil pour les notifications) et questionnaire de classification du contenu.
- **Suppression de compte** : disponible dans *Mon compte → Mon profil → Supprimer mon compte*. Adresse web à indiquer dans le formulaire Google Play : `https://frechfish.vercel.app/suppression-compte`.
- Tester d'abord en « test interne » (jusqu'à 100 testeurs) ; les nouveaux comptes personnels doivent aussi passer par un test fermé avec au moins 12 testeurs pendant 14 jours avant la production.
- Les applications qui ne font qu'afficher un site peuvent être refusées : c'est pourquoi celle-ci apporte des fonctions natives (notifications push, retour Android, hors connexion, pull-to-refresh).

## Limites connues
- La connexion « Continuer avec Google » est masquée dans l'application (Google la refuse dans une WebView) ; téléphone/e-mail + mot de passe fonctionnent.
- Si les versions `^8.0.0` des plugins Capacitor n'existent pas encore pour vous, remplacez `^8` par `^7` dans `package.json`.

---

# Application « Fresh Fish Admin » (privée, hors Google Play)

Même projet `native-client`, autre application : identifiant `cm.freshfish.admin`, icône verte foncée, ouverture directe sur l'administration (`/admin`). Elle reprend le site admin (`npm run build:admin`) : mêmes écrans, avec en plus les notifications push (nouvelle commande, paiement, stock bas), le glisser pour rafraîchir et le bouton retour d'Android.

## À faire une seule fois
1. **Firebase** : dans le même projet, *Ajouter une application Android* avec le package `cm.freshfish.admin`. Téléchargez le nouveau `google-services.json` (il contient désormais les deux applications), refaites `base64 -w0 google-services.json` et **remplacez** la valeur du secret `GOOGLE_SERVICES_JSON_BASE64` (l'application clients continue de fonctionner avec ce fichier).
2. Les autres secrets (clé de signature, `VITE_API_URL`) et `FRONTEND_URL` / `FIREBASE_SERVICE_ACCOUNT` sont déjà en place.

## Construire et installer
GitHub → *Actions* → **Android admin** → *Run workflow*. Récupérez `fresh-fish-admin-apk` (section *Artifacts*), décompressez-le, envoyez `fresh-fish-admin.apk` aux téléphones des administrateurs (WhatsApp, e-mail, USB) et installez-le (autoriser les sources inconnues). Pour mettre à jour : relancez le workflow, réinstallez le nouvel APK par-dessus ; les données et la connexion sont conservées.

## Sécurité
- Ne publiez pas cet APK sur un lien public ; le dépôt GitHub doit rester privé (les artefacts ne sont téléchargeables que par les personnes ayant accès au dépôt).
- Seuls les comptes ADMIN peuvent se connecter à l'administration ; désactivez le compte d'un administrateur qui perd son téléphone.

---

# Application « Fresh Fish Livreur » (privée, hors Google Play)

Identifiant `cm.freshfish.driver`, icône sable, ouverture sur l'espace livreur (`/livreur`). Même site que l'espace livreur en ligne, avec : barre d'icônes en bas, notifications push (nouvelle livraison assignée, changements), glisser pour rafraîchir, bouton retour d'Android et **partage de la position GPS écran éteint**.

## Suivi GPS écran éteint
Tant qu'une livraison est « récupérée » ou « en route », un service Android au premier plan affiche la notification permanente « Livraison en cours » et envoie la position au serveur (~toutes les 15 s) : le client voit le livreur avancer même si le téléphone est verrouillé. Il s'arrête tout seul à la fin de la livraison ou à la déconnexion.
- Au premier démarrage d'une livraison, le livreur doit **autoriser la localisation** (de préférence « Toujours » ou « Pendant l'utilisation »), sinon la carte du client ne bouge pas.
- Conseillez aux livreurs de désactiver l'optimisation de batterie pour l'application (Réglages → Applications → Fresh Fish Livreur → Batterie → Sans restriction), surtout sur Xiaomi, Tecno, Infinix, Huawei, qui coupent les applications en arrière-plan.
- Ce suivi repose sur le plugin communautaire `@capacitor-community/background-geolocation`, installé par le workflow. S'il empêche la construction, relancez le workflow en **décochant « background_gps »** : l'application fonctionne alors avec le suivi du site (écran allumé seulement).

## À faire une seule fois
1. **Firebase** : ajoutez une application Android avec le package `cm.freshfish.driver`, téléchargez le nouveau `google-services.json` (il contient maintenant les trois applications), refaites `base64 -w0 google-services.json` et remplacez le secret `GOOGLE_SERVICES_JSON_BASE64`.
2. Les autres secrets sont déjà en place.

## Construire et installer
GitHub → *Actions* → **Android livreurs** → *Run workflow*. Récupérez `fresh-fish-driver-apk`, décompressez, envoyez `fresh-fish-driver.apk` aux livreurs et installez (sources inconnues autorisées). Les mises à jour s'installent par-dessus.
