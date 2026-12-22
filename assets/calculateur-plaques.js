/* Calculateur de plaques gravees — AM Marquage
   Tarifs dans partials/plaques.json, template dans partials/calculateur-plaques.html.
   Remise progressive : 1-9 plein tarif, 10-30 a -10 %, 31+ a -20 % sur les
   unites au-dela du seuil (pas sur le total, sinon 31 plaques couteraient
   moins cher que 30). */

(function () {
  'use strict';

  function init(box) {
    var cfg;
    try { cfg = JSON.parse(box.dataset.plaques || '{}'); } catch (e) { return; }
    if (!cfg.epaisseurs) return;
    var EN = box.dataset.lang === 'en';

    var q = function (role) { return box.querySelector('[data-role="' + role + '"]'); };
    var wRange = q('w-range'), wNum = q('w-num');
    var hRange = q('h-range'), hNum = q('h-num');
    var finition = q('finition'), qte = q('qte');
    var priceEl = q('price'), detailEl = q('detail'), mentionEl = q('mention'), cta = q('cta');
    var portEl = q('port-seuil');

    var epaisseur = Object.keys(cfg.epaisseurs)[0];
    var PAS = cfg.pas_cm2 || 6.5;
    var MAX_MM = (cfg.dimensions && cfg.dimensions.max_mm) || 300;

    Array.prototype.forEach.call(box.querySelectorAll('[data-role="epaisseur"]'), function (r) {
      r.addEventListener('change', function () { epaisseur = r.value; update(); });
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-role="option"]'), function (c) {
      c.addEventListener('change', function () {
        // les caches-vis se posent sur des trous : on coche les trous automatiquement
        if (c.id === 'pl-cachevis' && c.checked) {
          var trous = box.querySelector('#pl-trous');
          if (trous && !trous.checked) { trous.checked = true; }
        }
        update();
      });
    });
    if (finition) finition.addEventListener('change', update);
    if (qte) qte.addEventListener('input', update);

    function link(rangeEl, numEl) {
      rangeEl.addEventListener('input', function () { numEl.value = rangeEl.value; update(); });
      numEl.addEventListener('input', function () {
        var v = parseFloat(numEl.value);
        if (!isNaN(v)) rangeEl.value = v;
        update();
      });
    }
    link(wRange, wNum);
    link(hRange, hNum);

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    // Chanfrein : le travail suit le perimetre, pas la surface.
    function prixChanfrein(W, H) {
      var c = cfg.chanfrein;
      if (!c) return 0;
      var perimetre = 2 * (W + H) / 10;                 // en cm
      var tranches = Math.ceil(perimetre / (c.tranche_cm || 10));
      return Math.max(c.minimum || 0, tranches * (c.par_tranche || 1));
    }
    function frPrix(v) {
      return (Math.round(v * 100) % 100 === 0)
        ? String(Math.round(v))
        : (EN ? v.toFixed(2) : v.toFixed(2).replace('.', ','));
    }
    function fr(v, dec) {
      var s = Number(v).toFixed(dec === undefined ? 1 : dec);
      if (dec === undefined) s = s.replace(/\.0$/, '');
      return EN ? s : s.replace('.', ',');
    }

    function update() {
      var ep = cfg.epaisseurs[epaisseur];
      var W = clamp(parseFloat(wNum.value) || 5, 5, MAX_MM);
      var H = clamp(parseFloat(hNum.value) || 5, 5, MAX_MM);
      var area = (W / 10) * (H / 10);

      var paliers = Math.max(1, Math.ceil(area / PAS));
      var suppFinition = 0;
      if (finition && cfg.finitions) {
        var f = cfg.finitions[finition.selectedIndex];
        if (f && f.supplement_palier) suppFinition = f.supplement_palier * paliers;
      }
      var unit = ep.base + ep.increment * (paliers - 1) + suppFinition;

      var n = clamp(parseInt(qte.value, 10) || 1, 1, cfg.quantite_max || 250);

      // options payantes, prix par plaque : caches-vis (forfait) et chanfrein
      // (selon le perimetre, recalcule a chaque changement de dimensions)
      var suppOptions = 0;
      var chanfreinPrix = prixChanfrein(W, H);
      var chanfreinBadge = box.querySelector('[data-role="prix-chanfrein"]');
      if (chanfreinBadge) chanfreinBadge.textContent = '+' + frPrix(chanfreinPrix) + ' €';
      Array.prototype.forEach.call(box.querySelectorAll('[data-role="option"]'), function (c) {
        if (!c.checked) return;
        if (c.dataset.price) suppOptions += (parseFloat(c.dataset.price) || 0) * n;
        if (c.dataset.chanfrein) suppOptions += chanfreinPrix * n;
      });

      // remise progressive par tranche
      var seuils = (cfg.remises || []).slice().sort(function (a, b) { return a.a_partir_de - b.a_partir_de; });
      var total = 0, restant = n, couvert = 0, remiseAppliquee = 0;
      seuils.forEach(function (s) {
        var debut = s.a_partir_de;
        if (n < debut) return;
        var fin = Infinity;
        // borne haute = prochain seuil - 1
        var suivants = seuils.filter(function (x) { return x.a_partir_de > debut; });
        if (suivants.length) fin = Math.min.apply(null, suivants.map(function (x) { return x.a_partir_de; })) - 1;
        var unites = Math.min(n, fin) - debut + 1;
        if (unites > 0) { total += unit * (1 - s.taux) * unites; couvert += unites; remiseAppliquee = Math.max(remiseAppliquee, s.taux); }
      });
      var pleinTarif = n - couvert;
      if (pleinTarif > 0) total += unit * pleinTarif;

      // frais de port : offerts a partir du seuil, sinon forfaitaires
      var liv = cfg.livraison || { seuil_eur: 80, frais_eur: 10 };
      var prep = cfg.preparation ? cfg.preparation.montant : 0;
      var produit = total;
      // Le seuil est evalue sur le montant AVANT remise : sinon 10 plaques
      // a 8 EUR font 79,20 EUR apres -10 %, passent sous le seuil et
      // coutent 89 EUR, alors que 11 plaques coutent 86 EUR.
      var produitAvantRemise = unit * n;
      var frais = produitAvantRemise < liv.seuil_eur ? liv.frais_eur : 0;
      var totalFinal = produit + frais + prep + suppOptions;

      priceEl.innerHTML = Math.round(totalFinal) + ' €<small>' +
        (frais ? (EN ? 'incl. ' + frais + ' € shipping' : 'dont ' + frais + ' € de port')
               : (EN ? 'shipping included' : 'port inclus')) + '</small>';

      var txt = EN
        ? 'Artwork setup ' + prep + ' € · Area: ' + fr(area, 1) + ' cm² · ' +
          paliers + ' step' + (paliers > 1 ? 's' : '') + ' · thickness ' + ep.label
        : 'Préparation du motif ' + prep + ' € · Surface : ' + fr(area, 1) + ' cm² · ' +
          paliers + ' palier' + (paliers > 1 ? 's' : '') + ' · épaisseur ' + ep.label;
      if (finition && finition.selectedIndex > 0) txt += ' · ' + finition.options[finition.selectedIndex].text;
      var opts = [];
      Array.prototype.forEach.call(box.querySelectorAll('[data-role="option"]'), function (c) {
        if (c.checked) opts.push(c.dataset.label);
      });
      if (opts.length) txt += ' · ' + opts.join(', ');
      if (n > 1) txt += ' · ' + n + (EN ? ' plates (' : ' plaques (') + Math.round(unit) + ' €/u)';
      if (frais) {
        txt += EN ? ' · +' + frais + ' € shipping and packaging (free from ' + liv.seuil_eur + ' €)'
                  : ' · +' + frais + ' € de port et d\'emballage (offerts dès ' + liv.seuil_eur + ' €)';
      } else if (n > 0) {
        txt += EN ? ' · shipping and packaging included' : ' · port et emballage offerts';
      }
      detailEl.textContent = txt;

      // rappel du seuil de port offert, avec le montant restant
      if (portEl) {
        if (frais) {
          var manque = Math.ceil(liv.seuil_eur - produitAvantRemise);
          // n'affiche l'ecart que s'il est a portee : au-dela, c'est decourageant
          portEl.textContent = EN
            ? 'Shipping and packaging free from ' + liv.seuil_eur + ' € of plates' +
              (manque <= 25 ? ' — ' + manque + ' € to go.' : '.')
            : 'Port et emballage offerts dès ' + liv.seuil_eur + ' € de plaques' +
              (manque <= 25 ? ' — il vous manque ' + manque + ' €.' : '.');
        } else {
          portEl.textContent = EN ? 'Shipping and packaging included.' : 'Port et emballage offerts.';
        }
        portEl.hidden = false;
      }

      if (portEl && cfg.preparation) {
        var sup = cfg.preparation.par_motif_sup;
        var baseTxt = portEl.textContent;
        portEl.textContent = baseTxt + (EN
          ? ' Additional design: +' + sup + ' €, specified in the quote.'
          : ' Motif supplémentaire : +' + sup + ' €, précisé dans le devis.');
      }

      if (mentionEl) {
        // le rappel des remises figure deja sous le champ Quantite :
        // ici on n'affiche que la remise reellement appliquee
        mentionEl.textContent = remiseAppliquee
          ? (EN ? 'Discount of ' + Math.round(remiseAppliquee * 100) + '% applied.'
                : 'Remise de ' + Math.round(remiseAppliquee * 100) + ' % appliquée.')
          : '';
        mentionEl.hidden = !remiseAppliquee;
      }

      // Pas d'origine : les plaques ne sont fabriquees qu'en France.
      // L'epaisseur est portee par le parametre 'ep' : on ne la repete pas
      // dans le nom du produit, sinon le devis affiche « 2 mm 2 mm ».
      var params = '?produit=' + encodeURIComponent(EN ? 'Engraved brass plaque' : 'Plaque laiton gravée') +
        '&l=' + W + '&h=' + H + '&qte=' + n + '&prix=' + Math.round(totalFinal) +
        '&ep=' + encodeURIComponent(ep.label) +
        (finition && finition.selectedIndex > 0 ? '&fin=' + encodeURIComponent(finition.options[finition.selectedIndex].text) : '') +
        (opts.length ? '&opt=' + encodeURIComponent(opts.join(', ')) : '') +
        (frais ? '&port=' + frais : '') + (prep ? '&prep=' + prep : '');
      cta.href = (EN ? '/pages/contact-en.html' : '/pages/contact.html') + params;
    }

    update();
  }

  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.calc-plaques'), init);
  });
})();
