/* Formulaire de devis — pré-remplissage depuis le calculateur.
   Le calculateur envoie : ?produit=…&l=…&h=…&qte=…&prix=…&ep=…
   Ce script remplit les champs cachés, affiche un récapitulatif
   et bloque l'envoi au-dela de 500 Ko (quota Netlify gratuit : 10 Mo par mois). */

(function () {
  'use strict';

  var MAX_OCTETS = 500 * 1024;        // 500 Ko : quota Netlify gratuit de 10 Mo/mois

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

    // Plafond maison a 500 Ko : le quota Netlify gratuit est de 10 Mo par mois
    var files = ['file1', 'file2', 'file3'].map(function (id) { return document.getElementById(id); });
    var note = document.getElementById('file-note');
    var submit = document.getElementById('submit-btn');

    function checkSize() {
      var total = 0;
      var n = 0;
      files.forEach(function (input) {
        if (input && input.files && input.files[0]) {
          total += input.files[0].size;
          n++;
        }
      });
      var mo = (total / (1024 * 1024));

      if (total > MAX_OCTETS) {
        if (note) {
          note.innerHTML = '<strong style="color:#c0392b">Fichiers trop volumineux : ' +
            mo.toFixed(1).replace('.', ',') + ' Mo</strong> — la limite est de <strong>500 Ko</strong>. ' +
            'Retirez le fichier pour envoyer votre demande, puis transmettez-le via ' +
            '<a href="https://www.swisstransfer.com/fr" target="_blank" rel="noopener">SwissTransfer</a> ' +
            'en collant le lien dans le message.';
        }
        if (submit) { submit.disabled = true; submit.style.opacity = '0.5'; }
      } else {
        if (note) {
          note.innerHTML = 'Formats : PNG, JPG, PDF, AI, PSD, SVG, CDR — <strong>500 Ko maximum</strong>.' +
            (n ? ' (' + mo.toFixed(1).replace('.', ',') + ' Mo)' : '') +
            ' La pièce jointe est facultative : vous pouvez aussi nous l\'envoyer plus tard, ' +
            'ou déposer un fichier plus lourd sur SwissTransfer et coller le lien.';
        }
        if (submit) { submit.disabled = false; submit.style.opacity = '1'; }
      }
    }

    files.forEach(function (input) {
      if (input) input.addEventListener('change', checkSize);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
