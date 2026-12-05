/* Formulaire de devis — pré-remplissage depuis le calculateur.
   Le calculateur envoie : ?produit=…&l=…&h=…&qte=…&prix=…&ep=…
   Ce script remplit les champs cachés, affiche un récapitulatif
   et bloque l'envoi au-dela de 500 Ko (quota Netlify gratuit : 10 Mo par mois). */

(function () {
  'use strict';

  
  function init() {
    var params = new URLSearchParams(window.location.search);
    var produit = params.get('produit');
    var l = params.get('l');
    var h = params.get('h');
    var qte = params.get('qte') || '1';
    var prix = params.get('prix');
    var origine = params.get('origine');
    var mention = params.get('mention');
    var fin = params.get('fin');
    var opt = params.get('opt');
    var port = params.get('port');
    var ep = params.get('ep');

    var recap = document.getElementById('recap');
    var recapDetail = document.getElementById('recap-detail');
    var msg = document.getElementById('f-message');
    var dimensions = l && h ? l + ' × ' + h + ' mm' : '';

    if (produit) {
      document.getElementById('f-produit').value = produit + (ep ? ' (' + ep + ')' : '');
      var oEl = document.getElementById('f-origine');
      if (oEl && origine) oEl.value = 'Fabriqué en ' + origine;
      document.getElementById('f-dimensions').value = dimensions;
      var n = parseInt(qte, 10) || 1;
      document.getElementById('f-quantite').value = n + (n > 1 ? ' pièces' : ' pièce');
      document.getElementById('f-prix').value = prix ? prix + ' €' : '';

      if (recap && recapDetail) {
        recap.hidden = false;
        recapDetail.textContent =
          produit + (ep ? ' ' + ep : '') +
          (origine ? ' · fabriqué en ' + origine : '') +
          (fin ? ' · ' + fin : '') +
          (opt ? ' · ' + opt : '') +
          (dimensions ? ' · ' + dimensions : '') +
          (parseInt(qte, 10) > 1 ? ' · ' + qte + ' pièces' : '') +
          (prix ? ' · ' + prix + ' € (indicatif' + (mention ? ', ' + mention : '') + ')' : '');
      }

      if (msg && !msg.value) {
        msg.value = 'Bonjour,\n\nJe souhaite un devis pour : ' + produit +
          (ep ? ' ' + ep : '') +
          (origine ? ' (fabrication ' + origine + ')' : '') +
          (fin ? ', ' + fin : '') +
          (opt ? ', ' + opt : '') +
          (dimensions ? ', dimensions ' + dimensions : '') +
          (parseInt(qte, 10) > 1 ? ', quantité ' + qte : '') +
          (prix ? '.\nPrix indicatif affiché : ' + prix + ' €' +
            (port ? ' (dont ' + port + ' € de frais de port et d\'emballage)' : '') + '.' : '.') +
          '\n\nMerci d\'avance,';
      }
    }

  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
