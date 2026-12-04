export const fr = {
  "app.title": "Japon 2027",
  "tab.map": "Carte",
  "tab.trips": "Itinéraires",
  "tab.links": "Liens",
  "tab.docs": "Docs",
  "tab.me": "Moi",

  "welcome.title": "Qui es-tu ?",
  "welcome.subtitle": "Choisis ton profil ou crée-le. Pas de compte, pas de mot de passe.",
  "welcome.new": "Nouveau profil",
  "welcome.empty": "Aucun profil pour l'instant : crée le premier !",

  "profile.create": "Créer mon profil",
  "profile.edit": "Modifier le profil",
  "profile.name": "Prénom ou surnom",
  "profile.avatar": "Avatar",
  "profile.photo": "Ma photo",
  "profile.photoHint": "La photo reste sur ce téléphone, les autres voient ton animal.",
  "profile.removePhoto": "Retirer la photo",
  "profile.color": "Couleur",
  "profile.save": "Enregistrer",
  "profile.switch": "Changer de profil",
  "profile.group": "Le groupe",

  "settings.title": "Réglages",
  "settings.language": "Langue",
  "settings.theme": "Thème",
  "settings.followSystem": "Suivre le système (clair/sombre)",
  "settings.sync": "Synchronisation",
  "settings.version": "Version {version}",

  "sync.syncing": "Synchronisation…",
  "sync.ok": "À jour · {time}",
  "sync.never": "Jamais synchronisé",
  "sync.error": "Hors ligne ou erreur, données locales affichées",
  "sync.disabled": "Synchro désactivée (pas de token dans ce build)",
  "sync.now": "Synchroniser",

  "common.cancel": "Annuler",
  "common.back": "Retour",
  "common.soon": "Bientôt disponible",
};

export type Messages = Record<keyof typeof fr, string>;
