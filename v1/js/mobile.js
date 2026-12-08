/* Domaine des Chabriers : scripts de la version mobile (29/10/2026).
   Chargé après main.js. Tout ce qui touche à la mise en page d'un téléphone (carrousels, bandes qui défilent,
   « voir plus », éléments déplacés) est construit quand l'écran fait 767 px ou moins puis défait au-delà :
   sur ordinateur, la page reste exactement celle que le générateur a écrite.
   Source : outils/mobile/mobile.js, copiée dans SITE-V3/js/ et SITE-V3/en/js/ par construire-v3.py. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var EN = (document.documentElement.lang || 'fr').slice(0, 2) === 'en';
  var T = EN
    ? { plus: 'See more', moins: 'See less', deplier: 'Show the lodging pages', adresse: /^address$/i }
    : { plus: 'Voir plus', moins: 'Voir moins', deplier: 'Déplier les pages des gîtes', adresse: /^adresse$/i };
  var CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var tel = window.matchMedia('(max-width: 767px)');
  var defaire = [];
  var el = function (tag, classe, html) { var e = document.createElement(tag); if (classe) e.className = classe; if (html) e.innerHTML = html; return e; };

  /* Pas de zoom : ni pincement, ni double tape ------------------------------------------------------ */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (nom) {
    document.addEventListener(nom, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });

  /* Arrivée sur le site : toujours tout en haut, barre du menu sans fond (Safari rouvre sinon la page là où on l'avait laissée) */
  (function () {
    var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    if (!tel.matches || location.hash || (nav && nav.type === 'back_forward')) return;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    var touche = false;
    ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (n) { window.addEventListener(n, function () { touche = true; }, { passive: true, once: true }); });
    var haut = function () {
      if (touche) return;
      if (window.scrollY > 0) window.scrollTo(0, 0);
      window.dispatchEvent(new Event('scroll'));
    };
    haut();
    window.addEventListener('load', haut);
    window.addEventListener('pageshow', function (e) { if (!e.persisted) haut(); });
    setTimeout(haut, 120);
  })();

  /* Menu : fiable partout, avec la flèche qui déroule les gîtes -------------------------------------- */
  var entete = $('.entete'), burger = $('.entete__burger'), gites = $('.menu__gites'), deplier = null;
  function majDeplier(ouvert) {
    if (!gites || !deplier) return;
    gites.classList.toggle('m-deplie', ouvert);
    deplier.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
    var l = $('a', gites);
    if (l) { if (entete.classList.contains('menu-ouvert')) l.setAttribute('aria-expanded', ouvert ? 'true' : 'false'); else l.removeAttribute('aria-expanded'); }
  }
  function fermerMenu() {
    if (entete && entete.classList.contains('menu-ouvert')) {
      entete.classList.remove('menu-ouvert');
      if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', burger.getAttribute('data-libelle-ouvrir') || burger.getAttribute('aria-label')); }
      document.body.style.overflow = '';
    }
    majDeplier(false);
  }
  if (entete && burger) {
    burger.setAttribute('data-libelle-ouvrir', burger.getAttribute('aria-label') || '');
    if (gites) {
      deplier = el('button', 'menu__deplier', CHEVRON);
      deplier.type = 'button';
      deplier.setAttribute('aria-expanded', 'false');
      deplier.setAttribute('aria-label', T.deplier);
      var sm = $('.sous-menu', gites);
      if (sm) { sm.id = sm.id || 'm-sous-menu-gites'; deplier.setAttribute('aria-controls', sm.id); }
      gites.insertBefore(deplier, sm);
      deplier.tabIndex = -1;
      // menu ouvert : toute la ligne « Les gîtes » (lien et flèche) déroule les pages ; « Tous les gîtes » est la première
      gites.addEventListener('click', function (e) {
        if (!entete.classList.contains('menu-ouvert') || e.target.closest('.sous-menu')) return;
        e.preventDefault(); e.stopPropagation();
        majDeplier(!gites.classList.contains('m-deplie'));
      }, true);
    }
    // main.js bascule déjà le menu : ici on referme proprement la flèche et on garde le bouton cohérent
    burger.addEventListener('click', function () { if (!entete.classList.contains('menu-ouvert')) majDeplier(false); });
    $$('.menu a', entete).forEach(function (a) { a.addEventListener('click', function () { fermerMenu(); }); });
    var appel = $('.entete__appel', entete);
    if (appel) appel.addEventListener('click', function () { fermerMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermerMenu(); });
    // retour arrière (page remise telle quelle par le navigateur) : le menu ne doit jamais rester ouvert
    window.addEventListener('pageshow', fermerMenu);
    window.addEventListener('orientationchange', fermerMenu);
    var large = window.matchMedia('(min-width: 1101px)');
    var surLarge = function (e) { if (e.matches) fermerMenu(); };
    if (large.addEventListener) large.addEventListener('change', surLarge); else large.addListener(surLarge);
  }

  /* Carrousel : bande de photos ou de cartes qu'on fait glisser, flèches et points ---------------------- */
  function carrousel(piste, classe) {
    if (!piste || !piste.parentNode) return null;
    var cartes = Array.prototype.slice.call(piste.children);
    if (cartes.length < 2) return null;
    var enveloppe = el('div', 'm-car' + (classe ? ' ' + classe : ''));
    piste.parentNode.insertBefore(enveloppe, piste);
    enveloppe.appendChild(piste);
    piste.classList.add('m-piste');
    var nav = el('div', 'm-nav');
    var points = el('div', 'm-points');
    points.setAttribute('aria-hidden', 'true');
    cartes.forEach(function (c, i) {
      var p = el('span');
      p.addEventListener('click', function () { aller(i); });
      points.appendChild(p);
    });
    nav.appendChild(points);
    enveloppe.appendChild(nav);
    var courant = 0;
    function proche() {
      var milieu = piste.scrollLeft + piste.clientWidth / 2, meilleur = 0, ecart = Infinity;
      cartes.forEach(function (c, i) {
        var e = Math.abs(c.offsetLeft + c.offsetWidth / 2 - milieu);
        if (e < ecart) { ecart = e; meilleur = i; }
      });
      return meilleur;
    }
    function points_() {
      courant = proche();
      $$('span', points).forEach(function (p, i) { p.classList.toggle('est-actif', i === courant); });
    }
    function aller(i) {
      var c = cartes[i];
      piste.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - piste.clientWidth / 2, behavior: 'smooth' });
    }
    var maj = function () { points_(); };
    piste.addEventListener('scroll', maj, { passive: true });
    points_();
    defaire.push(function () {
      piste.removeEventListener('scroll', maj);
      piste.classList.remove('m-piste');
      enveloppe.parentNode.insertBefore(piste, enveloppe);
      enveloppe.remove();
    });
    return enveloppe;
  }

  /* Bande qui défile de droite à gauche -------------------------------------------------------------------- */
  function bande(liste, avecEnveloppe) {
    if (!liste) return;
    var originaux = Array.prototype.slice.call(liste.children);
    if (!originaux.length) return;
    var clones = originaux.map(function (li) {
      var c = li.cloneNode(true);
      c.classList.add('m-clone'); c.setAttribute('aria-hidden', 'true');
      $$('a, button', c).forEach(function (x) { x.tabIndex = -1; });
      liste.appendChild(c);
      return c;
    });
    var enveloppe = null;
    if (avecEnveloppe) {
      enveloppe = el('div', 'm-defile');
      liste.parentNode.insertBefore(enveloppe, liste);
      enveloppe.appendChild(liste);
    }
    var regler = function () {
      var largeur = liste.scrollWidth / 2;
      if (largeur > 0) liste.style.setProperty('--m-duree', Math.max(12, Math.round(largeur / 42)) + 's');
    };
    requestAnimationFrame(regler);
    window.addEventListener('load', regler);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(regler);
    defaire.push(function () {
      window.removeEventListener('load', regler);
      clones.forEach(function (c) { c.remove(); });
      liste.style.removeProperty('--m-duree');
      if (enveloppe) { enveloppe.parentNode.insertBefore(liste, enveloppe); enveloppe.remove(); }
    });
  }

  /* Voir plus, voir moins ----------------------------------------------------------------------------------- */
  function voirPlus(conteneur, garde) {
    if (!conteneur || conteneur.children.length <= garde) return;
    conteneur.classList.add('m-replie', 'm-garde-' + garde);
    var b = el('button', 'm-voir', '<span>' + T.plus + '</span>' + CHEVRON);
    b.type = 'button';
    b.setAttribute('aria-expanded', 'false');
    conteneur.parentNode.insertBefore(b, conteneur.nextSibling);
    b.addEventListener('click', function () {
      var ouvrir = conteneur.classList.contains('m-replie');
      conteneur.classList.toggle('m-replie', !ouvrir);
      b.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
      $('span', b).textContent = ouvrir ? T.moins : T.plus;
      if (!ouvrir) {
        var haut = conteneur.getBoundingClientRect().top;
        if (haut < 70) window.scrollTo({ top: window.scrollY + haut - 90, behavior: 'smooth' });
      }
    });
    defaire.push(function () {
      conteneur.classList.remove('m-replie', 'm-garde-' + garde);
      b.remove();
    });
  }

  /* Éléments copiés ou déplacés, mobile seulement -------------------------------------------------------------- */
  function copier(source, apres, classes) {
    if (!source || !apres || !apres.parentNode) return null;
    var c = source.cloneNode(true);
    c.classList.add('m-seul');
    (classes || []).forEach(function (k) { c.classList.add(k); });
    c.removeAttribute('id');
    apres.parentNode.insertBefore(c, apres.nextSibling);
    defaire.push(function () { c.remove(); });
    return c;
  }

  /* Héros dont le titre tient sur une ligne : on mesure l'écart avec la hauteur de deux lignes réservée par la feuille de style */
  function titresHeros() {
    $$('.heros--centre').forEach(function (h) {
      var t = $('h1', h);
      if (!t) return;
      h.classList.remove('m-h1-une'); h.style.removeProperty('--m-ecart');
      var plein = t.offsetHeight;
      var avant = t.style.minHeight; t.style.minHeight = '0';
      var naturel = t.offsetHeight;
      t.style.minHeight = avant;
      if (naturel > 0 && plein - naturel > 8) { h.classList.add('m-h1-une'); h.style.setProperty('--m-ecart', ((plein - naturel) / 2) + 'px'); }
    });
  }
  function construire() {
    titresHeros();
    var reajuster = function () { titresHeros(); };
    window.addEventListener('resize', reajuster);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reajuster);
    defaire.push(function () {
      window.removeEventListener('resize', reajuster);
      $$('.heros--centre').forEach(function (h) { h.classList.remove('m-h1-une'); h.style.removeProperty('--m-ecart'); });
    });
    /* Vos hôtes : la vidéo est retirée sur téléphone (on ne télécharge pas ses 7 Mo pour rien) */
    $$('#hotes video').forEach(function (v) {
      var sources = $$('source', v), poster = v.getAttribute('poster');
      sources.forEach(function (s) { s.remove(); });
      v.removeAttribute('autoplay'); v.pause(); v.load();
      defaire.push(function () {
        sources.forEach(function (s) { v.appendChild(s); });
        v.setAttribute('autoplay', ''); v.load(); var p = v.play(); if (p && p.catch) p.catch(function () {});
      });
    });

    /* Accueil : bande sous le héros */
    bande($('.bande-mots__carte'), false);

    /* Accueil : histoire en carrousel (cinq photos, centré) */
    var hp = $('.histoire-photos');
    if (hp) {
      var piste = el('div');
      $$('.photo-cadre', hp).forEach(function (p) {
        var c = el('div', 'photo-cadre');
        c.innerHTML = p.innerHTML;
        $$('img', c).forEach(function (im) { im.removeAttribute('data-agrandir'); });
        piste.appendChild(c);
      });
      hp.parentNode.insertBefore(piste, hp.nextSibling);
      defaire.push(function () { piste.remove(); });
      carrousel(piste, 'm-histoire');
    }

    /* Accueil : les lettres du plan mènent à la case correspondante */
    $$('.plan--blocs .point[data-bloc]').forEach(function (p) {
      var lettre = p.getAttribute('data-bloc');
      var bloc = $('.plan--blocs .bloc[data-bloc="' + lettre + '"]');
      if (!bloc) return;
      p.setAttribute('role', 'button'); p.setAttribute('tabindex', '0'); p.removeAttribute('aria-hidden');
      p.setAttribute('aria-label', (EN ? 'Go to building ' : 'Aller au bâtiment ') + lettre);
      var aller = function () {
        if (!tel.matches) return;
        bloc.scrollIntoView({ behavior: 'smooth', block: 'center' });
        bloc.classList.remove('m-pointe'); void bloc.offsetWidth; bloc.classList.add('m-pointe');
        $$('[data-bloc]', $('.plan--blocs')).forEach(function (x) { x.classList.toggle('est-allume', x.getAttribute('data-bloc') === lettre); });
        setTimeout(function () { bloc.classList.remove('m-pointe'); }, 1500);
      };
      var cl = function () { aller(); };
      var kd = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aller(); } };
      p.addEventListener('click', cl); p.addEventListener('keydown', kd);
      defaire.push(function () {
        p.removeEventListener('click', cl); p.removeEventListener('keydown', kd);
        p.removeAttribute('role'); p.removeAttribute('tabindex'); p.removeAttribute('aria-label'); p.setAttribute('aria-hidden', 'true');
      });
    });

    /* Voir plus, voir moins */
    voirPlus($('.mosaique--longue'), 5);
    voirPlus($('.galerie-fete'), 3);
    voirPlus($('#formules .galerie--4'), 4);

    /* Carrousels de cartes et de photos */
    ['.cases-grille', '.chambres--grille', '#vivre-ensemble .galerie', '.galerie-projet', '#exterieurs .galerie', '.vecu',
     '[data-agenda-venir]', '[data-agenda-passes]'].forEach(function (s) { $$(s).forEach(function (c) { carrousel(c); }); });
    $$('.services').forEach(function (c) { carrousel(c, 'm-car--petit'); });

    /* Bandes de pastilles */
    bande($('.dehors .pastilles'), true);
    bande($('#espaces .pastilles'), true);

    /* Château : « Pour les grands groupes » en tête de section, l'avis sous les photos des pièces communes */
    var enc = $('.encart--trois');
    if (enc) copier($('.encart__texte .sur-titre', enc), { parentNode: enc.parentNode, nextSibling: enc }, []);
    var vivre = $('#vivre-ensemble .split');
    if (vivre) {
      var evt = $('.eventail', vivre), cit = $('.citations', vivre);
      if (evt && cit) copier(cit, evt, ['m-citations-bas']);
    }

    /* Contact : la carte sous le formulaire, la case Adresse retirée */
    var formu = $('.demande .formulaire'), carte = $('.demande__intro .contact-carte');
    if (formu && carte) copier(carte, formu, []);
    $$('.bon-a-savoir > div').forEach(function (b) {
      var h = $('h3', b);
      if (h && T.adresse.test(h.textContent.trim())) { b.classList.add('m-cache'); defaire.push(function () { b.classList.remove('m-cache'); }); }
    });
  }

  function demonter() { while (defaire.length) { try { defaire.pop()(); } catch (e) { /* élément déjà retiré */ } } }
  var actif = false;
  function suivre() {
    if (tel.matches && !actif) { actif = true; construire(); }
    else if (!tel.matches && actif) { actif = false; demonter(); }
  }
  suivre();
  if (tel.addEventListener) tel.addEventListener('change', suivre); else tel.addListener(suivre);
})();
