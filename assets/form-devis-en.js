/* Quote form (EN) — prefill from the calculator.
   Le calculateur envoie : ?produit=…&l=…&h=…&qte=…&prix=…&ep=…
   Ce script remplit les champs cachés, affiche un récapitulatif
   and blocks sending above 500 KB (free Netlify quota: 10 MB per month). */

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
      if (oEl && origine) oEl.value = 'Made in ' + origine;
      document.getElementById('f-dimensions').value = dimensions;
      var n = parseInt(qte, 10) || 1;
      document.getElementById('f-quantite').value = n + (n > 1 ? ' pcs' : ' pc');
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
        msg.value = 'Hello,\n\nI would like a quote for: ' + produit +
          (ep ? ' ' + ep : '') +
          (origine ? ' (made in ' + origine + ')' : '') +
          (fin ? ', ' + fin : '') +
          (opt ? ', ' + opt : '') +
          (dimensions ? ', dimensions ' + dimensions : '') +
          (parseInt(qte, 10) > 1 ? ', quantity ' + qte : '') +
          (prix ? '.\nIndicative price: ' + prix + ' €' +
            (port ? ' (including €' + port + ' shipping and packaging)' : '') + '.' : '.') +
          '\n\nThank you,';
      }
    }

  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
