/*
  admin.js — Le "cerveau" de la page Administration.

  - Créer un bureau : on lit le formulaire et on range la nouvelle commission
    dans la mémoire du navigateur (fonction creerCommission, dans commissions-donnees.js).
  - Les bureaux : un tableau avec, pour chacun, son accès (modifiable),
    un lien pour l'ouvrir, et "Supprimer" pour ceux créés sur cet ordinateur.
*/

function $(id) { return document.getElementById(id); }

const NOMS_ACCES = { ouverte: 'Ouverte à tous', fermee: 'Fermée (membres)', archivee: 'Archivée' };

/* ---------------------------------------------------------------
   LE TABLEAU DES BUREAUX
---------------------------------------------------------------- */
function afficherBureaux() {
  const corps = $('liste-bureaux');
  corps.innerHTML = '';

  toutesLesCommissions().forEach(function (c) {
    const ligne = document.createElement('tr');
    ligne.innerHTML =
      '<td><a class="nom"></a></td>' +
      '<td><select aria-label="Accès"></select></td>' +
      '<td class="membres"></td>' +
      '<td class="docs"></td>' +
      '<td class="actions"></td>';

    // Nom (lien vers la page de la commission)
    const lien = ligne.querySelector('a.nom');
    lien.href = 'commission.html?id=' + encodeURIComponent(c.id);
    lien.textContent = c.theme;

    // Liste déroulante de l'accès : un changement est enregistré tout de suite
    const choix = ligne.querySelector('select');
    Object.keys(NOMS_ACCES).forEach(function (cle) {
      const option = document.createElement('option');
      option.value = cle;
      option.textContent = NOMS_ACCES[cle];
      option.selected = c.acces === cle;
      choix.appendChild(option);
    });
    choix.setAttribute('aria-label', 'Accès de ' + c.theme);
    choix.addEventListener('change', function () {
      changerAcces(c.id, choix.value);
    });

    ligne.querySelector('.membres').textContent = c.membres.length ? c.membres.join(', ') : '—';
    ligne.querySelector('.docs').textContent = c.ressources.length;

    // Supprimer : seulement les bureaux créés ici (les autres sont écrits dans le code)
    if (c.locale) {
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'bouton bordeaux petit';
      bouton.textContent = 'Supprimer';
      bouton.addEventListener('click', function () {
        if (confirm('Supprimer le bureau « ' + c.theme + ' » et ses documents ?')) {
          supprimerCommission(c.id);
          afficherBureaux();
        }
      });
      ligne.querySelector('.actions').appendChild(bouton);
    }

    corps.appendChild(ligne);
  });
}

/* ---------------------------------------------------------------
   CRÉER UN BUREAU
---------------------------------------------------------------- */
$('form-creer').addEventListener('submit', function (e) {
  e.preventDefault();
  $('message-creer').textContent = '';
  const theme = $('champ-theme').value.trim();
  if (!theme) { $('erreur-creer').textContent = 'Donne un thème à la commission.'; return; }

  const acces = document.querySelector('input[name="acces"]:checked').value;
  // "a, b ,c" → ["a", "b", "c"] (on enlève les espaces et les vides)
  const membres = $('champ-membres').value.split(',')
    .map(function (m) { return m.trim(); })
    .filter(function (m) { return m; });

  if (acces === 'fermee' && !membres.length) {
    $('erreur-creer').textContent = 'Une commission fermée a besoin d’au moins un membre.';
    return;
  }

  const commission = {
    id: fabriquerId(theme),
    theme: theme,
    description: $('champ-description').value.trim() || 'Nouvelle commission.',
    acces: acces,
    membres: membres,
    ressources: []
  };
  if (!creerCommission(commission)) {
    $('erreur-creer').textContent = 'Impossible d’enregistrer (navigation privée ?).';
    return;
  }

  $('erreur-creer').textContent = '';
  $('form-creer').reset();
  $('message-creer').textContent = 'Bureau « ' + theme + ' » créé. Il apparaît dans la Salle des Commissions.';
  afficherBureaux();
});

$('champ-theme').addEventListener('input', function () { $('erreur-creer').textContent = ''; });

/* ---------------------------------------------------------------
   TOUT REMETTRE À ZÉRO
---------------------------------------------------------------- */
$('btn-zero').addEventListener('click', function () {
  if (confirm('Effacer les bureaux, documents et changements d’accès faits sur cet ordinateur ?')) {
    effacerTousLesAjouts();
    afficherBureaux();
  }
});

afficherBureaux();
