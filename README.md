# Japan 2027

App mobile (Android, iOS plus tard) pour organiser le voyage au Japon à plusieurs : profils, carte et points, itinéraires partagés, liens, documents. FR / EN.

- **Pas de serveur, pas de compte.** Les données partagées sont des fichiers JSON dans [`data/`](data/) de ce repo (un fichier par élément), lus et écrits par l'app via l'API GitHub.
- **Ce qui reste sur le téléphone** : le profil choisi, les photos de profil, les documents/screenshots (sauf si on choisit de les partager au groupe).
- Stack : React + Vite + TypeScript + Tailwind (système de thèmes `src/themes`), zustand, Capacitor 6 (Android).

## Développer

```bash
npm install
npm run dev        # dans le navigateur, sans Java
npm test           # tests de la couche de synchro
npm run typecheck
```

Pour tester la synchro en local, copier `.env.example` en `.env.local` et y mettre un token (voir plus bas). Sans token, l'app fonctionne en local uniquement.

## Construire l'APK (GitHub Actions, aucun Java en local)

Le workflow [`android.yml`](.github/workflows/android.yml) compile un APK signé :
- automatiquement à chaque tag `v*` (l'APK est attaché à la release, créée en brouillon si besoin) ;
- à la main : onglet **Actions → Android APK → Run workflow** (APK dans les *artifacts* du run).

### Configuration unique (Settings → Secrets and variables → Actions)

| Secret | Contenu |
| --- | --- |
| `DATA_TOKEN` | Token *fine-grained* : **Only select repositories → japan-2027**, permission **Contents : Read and write**, rien d'autre. |
| `ANDROID_KEYSTORE_B64` | Contenu de `%USERPROFILE%\.japan2027\release.p12.base64.txt` |
| `ANDROID_KEYSTORE_PASSWORD` | Contenu de `%USERPROFILE%\.japan2027\password.txt` |

⚠️ **Garder `release.p12` et son mot de passe** (gestionnaire de mots de passe). Sans la même clé, Android refuse d'installer une nouvelle version par-dessus l'ancienne : il faudrait désinstaller et on perdrait les données locales (photos, documents).

### Sécurité du token

Le token est intégré à l'APK : quelqu'un qui décompile l'APK peut le lire. Il est donc limité à ce seul repo et aux fichiers (pas d'admin, pas de workflows). Ne partager l'APK qu'au groupe. En cas de fuite : révoquer le token sur GitHub, en créer un nouveau, mettre à jour `DATA_TOKEN`, relancer le build. Tout l'historique des données est dans git, donc réversible.

### Installer sur Android

Télécharger l'APK sur le téléphone, l'ouvrir, autoriser « Installer des applis inconnues » pour le navigateur/gestionnaire de fichiers. Les mises à jour s'installent par-dessus.

## iPhone : web app (sans App Store)

L'app web est publiée par [`web.yml`](.github/workflows/web.yml) dans le repo **public** `japan-2027-web` (GitHub Pages), qui ne contient **que l'app compilée, sans token ni données**. Ce repo-ci reste privé. Le workflow refuse de publier si un token se retrouve dans le build.

### Configuration unique
1. Créer le repo public **`japan-2027-web`** (vide), puis *Settings → Pages* : *Deploy from a branch*, branche `main`, dossier `/ (root)`.
2. Créer un token *fine-grained* **`japan-2027-web-deploy`** : uniquement `japan-2027-web`, **Contents : Read and write**. L'ajouter ici en secret **`WEB_DEPLOY_TOKEN`**.
3. Créer un token *fine-grained* **`japan-2027-iphone`** : uniquement `japan-2027` (ce repo), **Contents : Read and write**. Il n'est stocké nulle part : il sert à fabriquer les liens d'accès.

L'app web est publiée à chaque tag `v*` (ou *Actions → Web app (iPhone) → Run workflow*) sur `https://floriandaunay.github.io/japan-2027-web/`.

### Donner l'accès à un ami
Dans l'app : **Moi → Inviter un iPhone**, coller le token iPhone, *Copier le lien* et l'envoyer **en privé**. L'ami ouvre le lien dans Safari (la clé est mémorisée puis effacée de l'adresse), puis *Partager → Sur l'écran d'accueil*.

Sans le lien, le site n'affiche qu'un écran « Accès réservé au groupe ». En cas de fuite : révoquer le token iPhone sur GitHub, en créer un autre, renvoyer des liens (les Android ne sont pas touchés).

Limites : supprimer l'icône de l'écran d'accueil efface les documents gardés sur l'iPhone ; les PDF s'ouvrent via le menu de partage d'iOS.

## Note pour travailler sur le repo

L'app commit dans `data/` sur `main` : faire `git pull --rebase` avant de pousser.
