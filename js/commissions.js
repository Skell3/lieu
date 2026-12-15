/*
  commissions.js — Fabrique les cartes du hall à partir de la liste COMMISSIONS
  (écrite dans commissions-donnees.js, chargé juste avant ce fichier).
*/

const zoneEnCours = document.getElementById('en-cours');
const zoneArchives = document.getElementById('liste-archives');

toutesLesCommissions().forEach(function (c) {
  // L'adresse de la page d'une commission : commission.html?id=demo
  const adresse = 'commission.html?id=' + encodeURIComponent(c.id);

  if (c.acces === 'archivee') {
    // Une ligne dans les archives
    const ligne = document.createElement('div');
    ligne.className = 'ligne-archive';
    ligne.innerHTML =
      '<span class="discret">ARCHIVÉE</span>' +
      '<a></a>' +
      '<span class="discret"></span>';
    ligne.querySelector('a').href = adresse;
    ligne.querySelector('a').textContent = c.theme;
    ligne.querySelectorAll('span')[1].textContent = c.ressources.length + ' ressources';
    zoneArchives.appendChild(ligne);
    return;
  }

  // Une carte pour une commission en cours
  const carte = document.createElement('a');
  carte.className = 'carte' + (c.acces === 'fermee' ? ' fermee' : '');
  carte.href = adresse;
  carte.innerHTML =
    '<span class="etat"></span>' +
    '<strong></strong>' +
    '<span class="discret"></span>' +
    '<span class="bas"></span>';
  // textContent (et pas innerHTML) : le texte est affiché tel quel, sans risque
  carte.querySelector('.etat').textContent = c.acces === 'fermee' ? '🔒 FERMÉE · MEMBRES SEULEMENT' : '● OUVERTE À TOUS';
  carte.querySelector('strong').textContent = c.theme;
  carte.querySelector('.discret').textContent = c.description;
  carte.querySelector('.bas').textContent = c.acces === 'fermee'
    ? c.membres.length + ' membres'
    : c.ressources.length + ' ressources';
  zoneEnCours.appendChild(carte);
});

if (!zoneArchives.children.length) {
  zoneArchives.innerHTML = '<p class="discret">Aucune commission archivée.</p>';
}
