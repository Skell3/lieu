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

/* ---------------------------------------------------------------
   LES AJOUTS FAITS DEPUIS LE SITE (démo)

   Pas de serveur : ce qu'on ajoute (un document, un nouveau bureau,
   un changement d'accès) est rangé dans la mémoire du navigateur
   (localStorage). Conséquence : c'est visible SEULEMENT sur cet ordinateur,
   dans ce navigateur. Les autres ne le voient pas.
   Plus tard, ces fonctions parleront au serveur (PocketBase) à la place.

   Ce qui est rangé :
   {
     nouvelles:  [ commissions créées depuis la page Administration ],
     acces:      { id: 'ouverte' | 'fermee' | 'archivee' },  (accès modifiés)
     ressources: { id: [ documents ajoutés à cette commission ] }
   }
---------------------------------------------------------------- */
const CLE_STOCKAGE = 'lieu-commissions-demo';

function lireAjouts() {
  let a = {};
  try { a = JSON.parse(localStorage.getItem(CLE_STOCKAGE) || '{}') || {}; } catch (e) { a = {}; }
  // On complète ce qui manque, pour ne jamais avoir "undefined"
  a.nouvelles = a.nouvelles || [];
  a.acces = a.acces || {};
  a.ressources = a.ressources || {};
  return a;
}

function ecrireAjouts(a) {
  try { localStorage.setItem(CLE_STOCKAGE, JSON.stringify(a)); return true; }
  catch (e) { return false; } // navigation privée : rien n'est gardé
}

/* La liste complète : celles écrites dans ce fichier + celles créées sur cet ordinateur,
   avec les accès modifiés et les documents ajoutés. */
function toutesLesCommissions() {
  const a = lireAjouts();
  return COMMISSIONS.concat(a.nouvelles).map(function (c) {
    const ajoutes = (a.ressources[c.id] || []).map(function (r) {
      return Object.assign({ local: true }, r); // "local" : ajouté sur cet ordinateur
    });
    return Object.assign({}, c, {
      acces: a.acces[c.id] || c.acces,
      ressources: c.ressources.concat(ajoutes),
      locale: a.nouvelles.some(function (n) { return n.id === c.id; })
    });
  });
}

function ajouterRessource(idCommission, ressource) {
  const a = lireAjouts();
  a.ressources[idCommission] = (a.ressources[idCommission] || []).concat([ressource]);
  return ecrireAjouts(a);
}

/* Crée un identifiant à partir du thème : "Écologie urbaine" → "ecologie-urbaine-k3f9" */
function fabriquerId(theme) {
  const base = theme.toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')   // enlève les accents
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    .slice(0, 30) || 'commission';
  return base + '-' + Date.now().toString(36).slice(-4);
}

function creerCommission(commission) {
  const a = lireAjouts();
  a.nouvelles.push(commission);
  return ecrireAjouts(a);
}

function changerAcces(idCommission, acces) {
  const a = lireAjouts();
  a.acces[idCommission] = acces;
  return ecrireAjouts(a);
}

/* On ne peut supprimer que les commissions créées sur cet ordinateur */
function supprimerCommission(idCommission) {
  const a = lireAjouts();
  a.nouvelles = a.nouvelles.filter(function (n) { return n.id !== idCommission; });
  delete a.acces[idCommission];
  delete a.ressources[idCommission];
  return ecrireAjouts(a);
}

function effacerTousLesAjouts() {
  try { localStorage.removeItem(CLE_STOCKAGE); } catch (e) { /* rien */ }
}

/* Les noms affichés pour chaque type de lien */
const TYPES_RESSOURCE = {
  doc: { nom: 'Document collaboratif', abrege: 'DOC' },
  video: { nom: 'Vidéo', abrege: 'VID' },
  audio: { nom: 'Audio', abrege: 'AUD' },
  pdf: { nom: 'PDF', abrege: 'PDF' },
  site: { nom: 'Site / article', abrege: 'WEB' }
};
