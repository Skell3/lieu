/*
  commission.js — Le "cerveau" de la page d'une commission.

  1. Trouve la commission demandée dans l'adresse (commission.html?id=demo).
  2. Selon son accès :
     - ouverte  → on montre directement le bureau et la bibliothèque ;
     - fermee   → on demande le pseudo, et on n'ouvre que pour les membres ;
     - archivee → bibliothèque seulement, le bureau est clos.
  3. Le bureau est une salle Jitsi propre à la commission (pas de règles de parole).

  ATTENTION (démo) : la vérification des membres se fait dans le navigateur,
  avec le pseudo tapé. Ce n'est PAS une vraie sécurité : n'importe qui peut
  taper le bon pseudo. La vraie version vérifiera le compte sur le serveur.
*/

const JITSI_DOMAINE = 'meet.jit.si';
// Ajouté au nom de la salle Jitsi pour qu'il soit difficile à deviner
const SUFFIXE_SALLE = 'k7q3m9xz2';

let api = null;            // l'objet qui pilote la visio Jitsi
let filtreActuel = 'tout'; // le filtre de la bibliothèque

function $(id) { return document.getElementById(id); }

/* Mémoire du navigateur, pour ne pas retaper son pseudo */
function lireMemoire(cle) {
  try { return localStorage.getItem(cle) || ''; } catch (e) { return ''; }
}
function ecrireMemoire(cle, valeur) {
  try { localStorage.setItem(cle, valeur); } catch (e) { /* pas grave */ }
}

/* Est-ce que ce pseudo fait partie des membres ? (sans tenir compte des majuscules) */
function estMembre(commission, pseudo) {
  const p = pseudo.trim().toLowerCase();
  return commission.membres.some(function (m) { return m.toLowerCase() === p; });
}

/* ---------------------------------------------------------------
   LA BIBLIOTHÈQUE : boutons de filtre + liste de liens
---------------------------------------------------------------- */
function afficherBibliotheque(commission) {
  // Les filtres : "Tout" + seulement les types présents dans cette commission
  const types = ['tout'];
  commission.ressources.forEach(function (r) {
    if (types.indexOf(r.type) === -1) types.push(r.type);
  });
  $('filtres').innerHTML = '';
  types.forEach(function (t) {
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'filtre';
    bouton.textContent = t === 'tout' ? 'Tout' : TYPES_RESSOURCE[t].nom;
    bouton.setAttribute('aria-pressed', t === filtreActuel ? 'true' : 'false');
    bouton.addEventListener('click', function () {
      filtreActuel = t;
      afficherBibliotheque(commission);
    });
    $('filtres').appendChild(bouton);
  });

  // Les liens (on garde ceux du type choisi)
  $('liens').innerHTML = '';
  const visibles = commission.ressources.filter(function (r) {
    return filtreActuel === 'tout' || r.type === filtreActuel;
  });
  if (!visibles.length) {
    $('liens').innerHTML = '<li class="discret">Aucun lien pour l’instant.</li>';
  }
  visibles.forEach(function (r) {
    const type = TYPES_RESSOURCE[r.type] || TYPES_RESSOURCE.site;
    const li = document.createElement('li');
    li.className = 'lien';
    li.innerHTML =
      '<span class="abrege" aria-hidden="true"></span>' +
      '<div style="display: flex; flex-direction: column; gap: 2px; min-width: 0;">' +
      '  <a target="_blank" rel="noopener"></a>' +
      '  <span class="discret"></span>' +
      '</div>';
    li.querySelector('.abrege').textContent = type.abrege;
    li.querySelector('a').href = r.url;
    li.querySelector('a').textContent = r.titre + ' ↗';
    // On affiche le nom du site (ex. cryptpad.fr) pour savoir où mène le lien
    li.querySelector('span.discret').textContent = type.nom + ' · ' + new URL(r.url).hostname +
      (r.local ? ' · ajouté sur cet ordinateur' : '');
    $('liens').appendChild(li);
  });
}

/* ---------------------------------------------------------------
   AJOUTER UN DOCUMENT à la bibliothèque
---------------------------------------------------------------- */
function brancherAjout(commission) {
  // Commission archivée : bibliothèque en lecture seule, pas de bouton
  if (commission.acces === 'archivee') {
    $('btn-ajouter').hidden = true;
    return;
  }

  function fermerFormulaire() {
    $('form-ajout').hidden = true;
    $('form-ajout').reset();
    $('erreur-ajout').textContent = '';
    $('btn-ajouter').hidden = false;
  }

  $('btn-ajouter').addEventListener('click', function () {
    $('form-ajout').hidden = false;
    $('btn-ajouter').hidden = true;
    $('ajout-titre').focus();
  });
  $('btn-annuler-ajout').addEventListener('click', fermerFormulaire);

  $('form-ajout').addEventListener('submit', function (e) {
    e.preventDefault();
    const titre = $('ajout-titre').value.trim();
    const url = $('ajout-url').value.trim();
    if (!titre) { $('erreur-ajout').textContent = 'Donne un titre au document.'; return; }
    // On n'accepte que les adresses web (http ou https)
    let adresseValide = false;
    try { adresseValide = /^https?:$/.test(new URL(url).protocol); } catch (err) { adresseValide = false; }
    if (!adresseValide) { $('erreur-ajout').textContent = 'Le lien doit commencer par https://'; return; }

    const ressource = { titre: titre, url: url, type: $('ajout-type').value };
    if (!ajouterRessource(commission.id, ressource)) {
      $('erreur-ajout').textContent = 'Impossible d’enregistrer (navigation privée ?).';
      return;
    }
    // On l'ajoute aussi à la liste affichée, puis on remet tout à jour
    commission.ressources.push(Object.assign({ local: true }, ressource));
    filtreActuel = 'tout';
    afficherBibliotheque(commission);
    fermerFormulaire();
  });
}

/* ---------------------------------------------------------------
   LE BUREAU : la visio Jitsi de la commission
---------------------------------------------------------------- */
function chargerJitsi() {
  return new Promise(function (resolve, reject) {
    if (window.JitsiMeetExternalAPI) { resolve(); return; }
    const script = document.createElement('script');
    script.src = 'https://' + JITSI_DOMAINE + '/external_api.js';
    script.onload = resolve;
    script.onerror = function () { reject(new Error('Impossible de charger la visio.')); };
    document.head.appendChild(script);
  });
}

function nomSalle(commission) {
  return 'lieu-commission-' + commission.id + '-' + SUFFIXE_SALLE;
}

async function ouvrirBureau(commission, pseudo) {
  try {
    await chargerJitsi();
  } catch (err) {
    $('erreur-bureau').textContent = err.message + ' Vérifie ta connexion internet.';
    return;
  }
  $('visio').innerHTML = '';           // on retire le petit formulaire
  $('visio').classList.remove('visio-attente');
  api = new JitsiMeetExternalAPI(JITSI_DOMAINE, {
    roomName: nomSalle(commission),
    parentNode: $('visio'),
    width: '100%',
    height: '100%',
    userInfo: { displayName: pseudo },
    configOverwrite: {
      prejoinPageEnabled: false,
      startWithAudioMuted: false       // on travaille librement : micro ouvert
    },
    interfaceConfigOverwrite: { SHOW_JITSI_WATERMARK: false }
  });
  api.addListener('readyToClose', quitterBureau);
  $('btn-quitter').hidden = false;
}

function quitterBureau() {
  if (api) { api.dispose(); api = null; }
  // On recharge la page : le formulaire "S'installer au bureau" revient
  window.location.reload();
}

/* ---------------------------------------------------------------
   AFFICHER L'ESPACE DE TRAVAIL
---------------------------------------------------------------- */
function afficherEspace(commission) {
  $('ecran-entree').hidden = true;
  $('ecran-espace').hidden = false;
  $('description').textContent = commission.description;

  // Membres
  $('membres').innerHTML = '';
  if (!commission.membres.length) {
    $('membres').innerHTML = '<li>Ouverte à tous</li>';
  }
  commission.membres.forEach(function (m) {
    const li = document.createElement('li');
    li.textContent = m;
    $('membres').appendChild(li);
  });

  afficherBibliotheque(commission);
  brancherAjout(commission);

  if (commission.acces === 'archivee') {
    $('bloc-visio').hidden = true;
    $('bloc-archive').hidden = false;
    return;
  }

  // Bureau actif
  $('lien-direct').href = 'https://' + JITSI_DOMAINE + '/' + nomSalle(commission);
  $('champ-pseudo-bureau').value = lireMemoire('pseudo');
  $('form-bureau').addEventListener('submit', function (e) {
    e.preventDefault();
    const pseudo = $('champ-pseudo-bureau').value.trim();
    if (!pseudo) { $('erreur-bureau').textContent = 'Écris ton pseudo d’abord.'; return; }
    ecrireMemoire('pseudo', pseudo);
    ouvrirBureau(commission, pseudo);
  });
  $('btn-quitter').addEventListener('click', quitterBureau);
}

/* ---------------------------------------------------------------
   DÉMARRAGE
---------------------------------------------------------------- */
function demarrer() {
  // On lit "?id=..." dans l'adresse de la page
  const id = new URLSearchParams(window.location.search).get('id');
  const commission = toutesLesCommissions().find(function (c) { return c.id === id; });

  if (!commission) {
    $('ecran-introuvable').hidden = false;
    $('etiquette').hidden = true;
    return;
  }

  // En-tête : nom et état
  document.title = commission.theme;
  $('titre').textContent = commission.theme;
  const etats = { ouverte: 'OUVERTE À TOUS', fermee: 'FERMÉE · MEMBRES', archivee: 'ARCHIVÉE' };
  $('etiquette').textContent = etats[commission.acces];
  $('etiquette').classList.add(commission.acces);

  // Ouverte ou archivée : tout le monde voit l'espace
  if (commission.acces !== 'fermee') {
    afficherEspace(commission);
    return;
  }

  // Fermée : on demande d'abord qui entre
  $('ecran-entree').hidden = false;
  $('champ-pseudo').value = lireMemoire('pseudo');
  $('form-entree').addEventListener('submit', function (e) {
    e.preventDefault();
    const pseudo = $('champ-pseudo').value.trim();
    if (!pseudo) { $('erreur-entree').textContent = 'Écris ton pseudo d’abord.'; return; }
    ecrireMemoire('pseudo', pseudo);
    if (estMembre(commission, pseudo)) {
      afficherEspace(commission);
    } else {
      $('ecran-entree').hidden = true;
      $('ecran-refus').hidden = false;
    }
  });
}

demarrer();
