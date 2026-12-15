/*
  commissions-donnees.js — La liste des commissions (pour la démo).

  Pas encore de base de données : tout est écrit ici, à la main.
  Pour ajouter une commission ou un lien, on copie un bloc et on le modifie.
  Plus tard (avec PocketBase), ces données viendront du serveur
  et l'admin les gérera depuis le site.

  Pour chaque commission :
  - id          : un mot court, sans espace ni accent (sert dans l'adresse de la page)
  - theme       : le nom affiché
  - description : une phrase
  - acces       : 'ouverte'  → tout le monde entre
                  'fermee'   → seulement les membres
                  'archivee' → travail fini : bureau clos, bibliothèque en lecture seule
  - membres     : les pseudos des membres de la commission
  - ressources  : la bibliothèque, une liste de liens
                  type = 'doc' (document collaboratif), 'video', 'audio', 'pdf' ou 'site'
*/
const COMMISSIONS = [
  {
    id: 'demo',
    theme: 'Commission démo',
    description: 'Une commission ouverte pour essayer le bureau et la bibliothèque.',
    acces: 'ouverte',
    membres: [],
    ressources: [
      { titre: '[Compte rendu commun]', url: 'https://cryptpad.fr/', type: 'doc' },
      { titre: '[Tableau des idées]', url: 'https://framacalc.org/', type: 'doc' },
      { titre: '[Vidéo de référence]', url: 'https://joinpeertube.org/', type: 'video' },
      { titre: '[Article de fond]', url: 'https://fr.wikipedia.org/', type: 'site' }
    ]
  },
  {
    id: 'theme2',
    theme: '[THÈME 2]',
    description: 'Une commission fermée : seuls ses membres entrent.',
    acces: 'fermee',
    // Pour la démo : entre avec l'un de ces pseudos pour passer la porte
    membres: ['membre', 'admin'],
    ressources: [
      { titre: '[Document de travail]', url: 'https://cryptpad.fr/', type: 'doc' },
      { titre: '[Rapport]', url: 'https://fr.wikipedia.org/', type: 'pdf' }
    ]
  },
  {
    id: 'theme3',
    theme: '[THÈME 3]',
    description: 'Un travail terminé, gardé en archive.',
    acces: 'archivee',
    membres: ['membre'],
    ressources: [
      { titre: '[Synthèse finale]', url: 'https://cryptpad.fr/', type: 'doc' },
      { titre: '[Entretien enregistré]', url: 'https://fr.wikipedia.org/', type: 'audio' }
    ]
  }
];

/* Les noms affichés pour chaque type de lien */
const TYPES_RESSOURCE = {
  doc: { nom: 'Document collaboratif', abrege: 'DOC' },
  video: { nom: 'Vidéo', abrege: 'VID' },
  audio: { nom: 'Audio', abrege: 'AUD' },
  pdf: { nom: 'PDF', abrege: 'PDF' },
  site: { nom: 'Site / article', abrege: 'WEB' }
};
