/* selfrecover.fr — « Comprendre » : la dérivation pas à pas, par le dériveur de la bibliothèque.
 * Le mot ne sort pas de cette fonction : il n'est recopié nulle part dans la page. */
(function () {
  'use strict';
  var mot = document.getElementById('d-mot');
  if (!mot || typeof window.srDerive !== 'function') return;
  var C = window.Coulisses;
  var $ = function (id) { return document.getElementById(id); };
  var etapes = Array.prototype.slice.call(document.querySelectorAll('.chaine .maillon'));
  var hote = window.location.hostname.toLowerCase();
  var sel = window.srEngendrerSel(), tour = 0, minuteur = 0, minuteurJournal = 0;
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)');

  function mode() { return $('d-mode-label').checked ? 'label' : 'hostname'; }
  function materiel() { return mode() === 'label' ? ($('d-label').value || '') : hote; }

  function allumer(jusqua) {
    etapes.forEach(function (e, i) { e.classList.toggle('allume', i < jusqua); });
  }

  // 🔑 Le message est « <matériel>|v2<sel> » : seul le matériel change d'un mode à l'autre, et il
  // était rendu dans la même couleur que les 32 caractères de sel qui ne bougent jamais. On le
  // distingue, sinon l'écran montre une chaîne qui change sans dire OÙ.
  //
  // ⚠️ Par nœuds de texte, jamais par `innerHTML` : le matériel vient d'un champ que le visiteur
  // remplit (étiquette, nom de la copie). Une page qui explique la sécurité ne s'ouvre pas une
  // injection dans sa propre démonstration.
  // ⚠️ TROIS parties, pas deux. En deux, « 127.0.0.1|v2357251430ac… » se lit « v2357251430 » d'un
  // bloc : on ne voit plus où finit le numéro de format et où commence le sel. Le découpage en deux
  // déplaçait l'ambiguïté au lieu de la lever — vu sur une capture de la sonde de rendu le
  // 13/12/2026, et par rien d'autre : le banc de `poserMessage` était vert.
  function poserMessage(id, mat, sel) {
    var c = $(id);
    c.textContent = '';
    bout(c, mat, 'mut');
    bout(c, '|v2', 'sep');
    bout(c, sel, 'fixe');
  }

  // Le trajet complet, du mot à ce que le serveur range. Il existe parce qu'une chaîne de quatre
  // maillons dit les étapes sans dire le voyage : ce qui sort du navigateur, ce qui n'en sort pas,
  // et ce que le mode change — « c'est un site pour découvrir un module que personne à part nous
  // connaît » (Pierroons, 13/12/2026), donc un schéma de trop ne coûte rien.
  //
  // ⚠️ Par nœuds de texte, comme `poserMessage` : le matériel et le nom de la copie viennent de
  // champs que le visiteur remplit.
  function bout(parent, texte, classe) {
    var e = document.createElement('span');
    if (classe) e.className = classe;
    e.textContent = texte;
    parent.appendChild(e);
  }

  function poserTrajet(mat, empreinte) {
    var c = $('d-trajet');
    c.textContent = '';
    var estLabel = mode() === 'label';
    var sansMot = !mot.value;

    bout(c, 'TON NAVIGATEUR\n', 'sec');
    bout(c, '  1 · la clé       ');
    bout(c, sansMot ? '— tape un mot —' : 'ton mot');
    bout(c, '  ← le seul secret, il ne sort pas d\'ici\n');

    bout(c, '  2 · le matériel  ');
    bout(c, mat || '— vide —', 'mut');
    bout(c, '\n                   ' + (estLabel
      ? '↑ étiquette fournie par le site : elle survit à un changement\n'
        + '                     d\'adresse, mais une copie qui la reprend obtient la MÊME empreinte\n'
      : '↑ nom d\'hôte lu par ton navigateur : une copie servie ailleurs\n'
        + '                     obtient une empreinte sans valeur ici\n'));

    bout(c, '  3 · le message   ');
    bout(c, mat || '', 'mut');
    bout(c, '|v2', 'sep');
    bout(c, sel + '\n', 'fixe');
    bout(c, '  4 · le calcul    HMAC-SHA256 · clé = ton mot · message = la ligne 3\n');
    bout(c, '  5 · l\'empreinte  ');
    bout(c, (empreinte || '— en attente —') + '\n');

    bout(c, '\n  ══ ce qui part ══▶ l\'empreinte seule (et le sel, à l\'inscription)\n');
    bout(c, '     ✗ ton mot ne part jamais — il meurt avec l\'onglet\n', 'non');

    bout(c, '\nLE SERVEUR\n', 'sec');
    bout(c, '  range Argon2id(empreinte) — 64 Mio, t=4, p=2.\n'
          + '  Il ne peut remonter ni à l\'empreinte, ni à ton mot.\n');
  }

  function poser(id, valeur, anime) {
    var c = $(id);
    if (anime && C) C.decrypter(c, valeur); else c.textContent = valeur;
  }

  async function calculer() {
    var n = ++tour, m = mot.value;
    $('d-materiel').textContent = materiel() || '— étiquette vide —';
    $('d-sel').textContent = sel;
    poserMessage('d-message', materiel(), sel);
    if (!m || !materiel()) {
      // « Son message : » suivi de rien ressemble à une panne. Chaque étiquette dit son état.
      allumer(0);
      poser('d-empreinte', '— tape un mot —');
      $('d-message-copie').textContent = '— tape un mot —';
      poser('d-empreinte-copie', '— tape un mot —');
      $('d-verdict').textContent = '';
      poserTrajet(materiel(), null);
      return;
    }
    var empreinte;
    try {
      empreinte = await window.srDerive(m, sel, mode() === 'label' ? { mode: 'label', label: materiel() } : { mode: 'hostname' });
    } catch (e) { poser('d-empreinte', 'refusé par le dériveur : ' + e.message); return; }
    if (n !== tour) return;
    // 🔑 Ce que la page AFFIRME, elle doit le MONTRER : « une copie servie ailleurs obtient une
    // empreinte sans valeur ici » invitait à un essai que personne ne pouvait faire, puisque le mode
    // `hostname` lit `location` et que nul ne peut changer l'adresse de la page qu'il consulte.
    // Dériver en mode `label` avec le nom de la copie n'est pas une approximation : le message est
    // `<matériel>|v2` + sel dans les DEUX modes (`sr-derive.js`, l. 57 et 89), donc l'empreinte
    // obtenue est exactement celle qu'un site de ce nom produirait en mode `hostname`.
    // ⚠️ `.toLowerCase()` n'est pas une coquetterie : le mode `hostname` abaisse le nom
    // (`sr-derive.js:101`, `h.toLowerCase()`) et le mode `label` le rend BRUT (l. 110). Sans cet
    // abaissement, « Selfrec0ver.EXAMPLE » produirait ici une empreinte que le site de ce nom
    // n'obtiendrait jamais, et la page afficherait un chiffre faux sans que rien ne le dise.
    // Mesuré le 13/12/2026 : avec abaissement `ccdbba318b58f964`, sans lui `812c607458ac15e7`.
    //
    // 🔑 Et le nom proposé par défaut est en `.example`, TLD réservé — jamais un domaine
    // enregistrable. Décision de Pierroons du 31/10/2026, portée par `essai.js:7` : un faux site
    // montré à des visiteurs ne doit pas pouvoir devenir un vrai. `copie-selfrecover.fr`, mis ici
    // d'abord, était enregistrable.
    var copie = ($('d-copie').value || '').trim().toLowerCase();
    if (copie === '') {
      poser('d-empreinte-copie', '— donne un nom —');
      $('d-message-copie').textContent = '';
      $('d-verdict').textContent = '';
    } else {
      var empreinteCopie = null;
      try {
        empreinteCopie = await window.srDerive(m, sel, { mode: 'label', label: copie });
      } catch (e) { empreinteCopie = null; }
      if (n !== tour) return;
      if (empreinteCopie === null) {
        poser('d-empreinte-copie', 'refusé par le dériveur');
        $('d-message-copie').textContent = '';
        $('d-verdict').textContent = '';
      } else {
        poserMessage('d-message-copie', copie, sel);
        poser('d-empreinte-copie', empreinteCopie);
        // Le verdict dit ce qui est mesuré, jamais une promesse : deux empreintes égales ou non.
        $('d-verdict').textContent = empreinteCopie === empreinte
          ? 'Identique. Cette copie obtiendrait la même empreinte que toi — c\'est le revers du mode étiquette.'
          : 'Différente. L\'empreinte obtenue par cette copie ne vaut rien ici.';
      }
    }
    // L'allumage pas à pas suit l'ordre du calcul ; sous mouvement réduit, tout s'allume d'un coup.
    var pas = reduit.matches ? 0 : 220;
    etapes.forEach(function (e, i) { window.setTimeout(function () { if (n === tour) allumer(i + 1); }, pas * i); });
    window.setTimeout(function () { if (n === tour) poser('d-empreinte', empreinte, true); }, pas * etapes.length);
    poserTrajet(materiel(), empreinte);
    window.clearTimeout(minuteurJournal);
    minuteurJournal = window.setTimeout(function () {
      if (!C) return;
      C.emit('nav', 'La page « Comprendre » a dérivé ton mot, ici, sans rien envoyer.', [
        ['mode', mode() === 'label' ? 'étiquette « ' + materiel() + ' »' : 'nom d\'hôte'],
        ['message HMAC', materiel() + '|v2' + sel],
        ['empreinte', empreinte, true]]);
    }, 800);
  }

  function relancer() { window.clearTimeout(minuteur); minuteur = window.setTimeout(calculer, 120); }
  mot.addEventListener('input', relancer);
  $('d-label').addEventListener('input', relancer);
  $('d-copie').addEventListener('input', relancer);
  [$('d-mode-hote'), $('d-mode-label')].forEach(function (r) {
    r.addEventListener('change', function () { $('d-label').disabled = mode() !== 'label'; relancer(); });
  });
  $('d-resel').addEventListener('click', function () { sel = window.srEngendrerSel(); relancer(); });
  $('d-hote').textContent = hote;
  calculer();
})();
