/* Lou Cabanat V4 : données de démonstration pour le panneau de réservation OBT.
 *
 * Le panneau est le vrai script de l'application (obt-gestion.com/blocks/obt-booking.js), le même que sur le site
 * de T'Nature. Lou Cabanat n'a pas de compte dans l'application : ce fichier répond à sa place, dans le navigateur,
 * pour une adresse factice (DEMO_API). Rien n'est lu dans l'application, rien n'y est écrit ; la demande finale
 * n'est envoyée nulle part.
 *
 * Ce qu'on loue, dans l'ordre voulu par Tom (05/12/2026) : d'abord la maison entière (15 personnes), ensuite chaque
 * appartement seul. La maison entière contient les trois appartements : réserver l'un bloque la maison, et l'inverse.
 *
 * Prix de la maison entière : trois prix de semaine relevés le 26/11/2026 dans le calendrier Clévacances
 * (_recherche/textes/prix-releves.txt) :
 *  - semaine: 200000  (du 12 au 19/12/2026) : le reste de l'année ;
 *  - semaine: 229000  (du 2 au 9/01/2027)   : janvier, mars et l'été (l'été n'est pas encore ouvert chez Clévacances) ;
 *  - semaine: 255500  (du 20 au 27/02/2027) : les fêtes et les vacances de février.
 * Prix des appartements seuls : HYPOTHÈSE DE DÉMONSTRATION, la fiche Clévacances ne les donne pas. Chaque appartement
 * prend la part de la semaine de la maison qui correspond à ses places (T2 4/15, T3 5/15, grand T3 6/15). À remplacer
 * par les vrais prix de Brigitte.
 * Une semaine coûte exactement son prix : les centimes de la division par 7 sont répartis sur les nuits.
 */
(function () {
  "use strict";
  var DEMO_API = "https://demo-loucabanat.obt.invalid";
  var DEMO_ENVOI = "https://demo-loucabanat.obt.invalid/envoi";

  var JOUR = 86400000;
  var iso = function (d) { return d.toISOString().slice(0, 10); };
  var date = function (s) { return new Date(s + "T00:00:00Z"); };
  var auj = new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
  var an = auj.getUTCFullYear();
  var plus = function (n) { return iso(new Date(auj.getTime() + n * JOUR)); };

  var PERIODES = {
    base: { semaine: 200000 },
    ski: { semaine: 229000 },
    haute: { semaine: 255500 },
  };
  function periode(s) {
    var md = s.slice(5);
    if (md >= "12-19" || md < "01-02") return "haute";       // Noël et jour de l'an
    if (md >= "02-06" && md < "03-06") return "haute";       // vacances de février
    if (md < "04-03") return "ski";                          // janvier et mars
    if (md >= "07-01" && md < "09-01") return "ski";         // l'été
    return "base";
  }

  var IMG = "assets/img/";
  var LOGEMENTS = [
    { id: "maison", name: "La maison entière", kind: "gite", capacity: 15, minNights: 2, part: 15, contains: ["t2", "t3", "grand"], image: IMG + "maison-salle.jpg",
      note: "Toute la maison pour 15 : la grande salle avec cheminée au rez-de-chaussée, le T2, le T3 et le grand T3 aux étages" },
    { id: "t2", name: "Le T2, seul", kind: "gite", capacity: 4, minNights: 2, part: 4, contains: [], image: IMG + "t2-salon.jpg",
      note: "1er étage, 4 personnes : un salon avec canapé convertible, une chambre (lit de 140), une douche hydromassante" },
    { id: "t3", name: "Le T3, seul", kind: "gite", capacity: 5, minNights: 2, part: 5, contains: [], image: IMG + "t3-sejour.jpg",
      note: "1er étage, 5 personnes : deux chambres (lit de 160 ; lit de 140 et lit de 90), une cheminée d'ambiance, une baignoire" },
    { id: "grand", name: "Le grand T3, seul", kind: "gite", capacity: 6, minNights: 2, part: 6, contains: [], image: IMG + "grand-salon.jpg",
      note: "2e étage, 6 personnes : un grand séjour, deux chambres (lit de 160 ; deux lits de 110), un coin détente" },
  ];
  var byId = function (id) { return LOGEMENTS.filter(function (l) { return l.id === id; })[0]; };

  // Dates prises : un exemple (le calendrier de Brigitte les remplacera à la mise en service)
  var PRIS = { maison: [{ start: plus(5), end: plus(9) }], t2: [{ start: plus(16), end: plus(19) }], t3: [], grand: [{ start: plus(23), end: plus(26) }] };
  [an, an + 1].forEach(function (a) {
    PRIS.maison.push({ start: a + "-12-26", end: (a + 1) + "-01-02" }, { start: a + "-08-07", end: a + "-08-14" });
  });
  // la maison entière occupe les trois appartements, et chaque appartement occupe la maison
  function occupe(id) {
    if (id === "maison") return PRIS.maison.concat(PRIS.t2, PRIS.t3, PRIS.grand);
    return PRIS[id].concat(PRIS.maison);
  }

  var OPTIONS = [
    { id: "lit-bebe", name: "Lit bébé (2 disponibles)", priceCents: 0, unit: "sejour" },
    { id: "chaise-haute", name: "Chaise haute (2 disponibles)", priceCents: 0, unit: "sejour" },
    { id: "luge", name: "Luge prêtée", priceCents: 0, unit: "sejour" },
  ].map(function (o) {
    return { id: o.id, name: o.name, priceCents: o.priceCents, unit: o.unit, logementIds: [], appliesTo: "all",
      minGuests: null, minNights: null, included: false, mandatory: false, maxGuests: null, maxNights: null,
      periodStart: null, periodEnd: null, includedGuests: null, adultsOnly: false };
  });

  var CONDITIONS = [
    { id: "accueil", title: "Arrivée et départ", body: "Brigitte et Jean-Pierre vous accueillent à l’arrivée et au départ. Pendant les vacances de février et de fin d’année, la maison se loue à la semaine." },
    { id: "linge", title: "Linge et prêts", body: "Lits faits à l’arrivée. Appareils à raclette, fondue, plancha et crêpes prêtés gratuitement." },
    { id: "caution", title: "Dépôt de garantie", body: "800 €, demandé à l’arrivée. Paiement en espèces, chèque, virement ou chèques vacances (papier et ANCV Connect)." },
    { id: "taxe", title: "Taxe de séjour", body: "En plus du séjour : la taxe de séjour de la commune, par personne majeure et par nuit." },
    { id: "regles", title: "Non-fumeur", body: "Les animaux ne sont pas admis." },
  ];
  var QUESTIONS = [
    { id: "heure", label: "À quelle heure pensez-vous arriver ?" },
    { id: "groupe", label: "Qui vient ? Une famille, des amis, plusieurs familles ?" },
    { id: "bebe", label: "Avez-vous des enfants de moins de 3 ans ?" },
  ];

  var nuits = function (a, b) { return Math.round((date(b) - date(a)) / JOUR); };
  var chevauche = function (a, b, r) { return a < r.end && r.start < b; };
  var libre = function (l, a, b) { return !occupe(l.id).some(function (r) { return chevauche(a, b, r); }); };

  // prix de chaque nuit : 7 nuits d'une même période font exactement le prix de la semaine (part de la maison pour un appartement)
  function prixNuits(l, a, b) {
    var t = [];
    for (var i = 0; i < nuits(a, b); i++) {
      var j = iso(new Date(date(a).getTime() + i * JOUR));
      var w = Math.round(PERIODES[periode(j)].semaine * l.part / 15), k = i % 7;
      t.push({ date: j, priceCents: Math.round(w * (k + 1) / 7) - Math.round(w * k / 7) });
    }
    return t;
  }
  var somme = function (t) { return t.reduce(function (s, x) { return s + x.priceCents; }, 0); };

  function planning() {
    return { hidden: false, today: iso(auj), privacyUrl: null, questions: QUESTIONS, conditions: CONDITIONS, options: OPTIONS,
      logements: LOGEMENTS.map(function (l) {
        return { id: l.id, name: l.name, kind: l.kind, capacity: l.capacity, note: l.note, image: new URL(l.image, location.href).href,
          minNights: l.minNights, minStays: [], contains: l.contains, occupied: occupe(l.id) };
      }) };
  }

  function disponibilites(p) {
    var a = p.get("start"), b = p.get("end"), g = +p.get("guests") || 1, n = nuits(a, b);
    return { hidden: false, nights: n, guests: g, logements: LOGEMENTS.map(function (l) {
      var ok = libre(l, a, b), assez = n >= l.minNights;
      return { id: l.id, name: l.name, kind: l.kind, capacity: l.capacity, note: l.note, image: new URL(l.image, location.href).href,
        fits: g <= l.capacity, minNights: l.minNights, available: ok && assez,
        reason: !ok ? "occupe" : !assez ? "nuits_minimum" : g > l.capacity ? "places" : null,
        accommodationCents: ok && assez ? somme(prixNuits(l, a, b)) : null };
    }) };
  }

  function devis(p) {
    var ids = (p.get("logement") || "").split(",").filter(Boolean), a = p.get("start"), b = p.get("end");
    var g = +p.get("guests") || 1, enfants = +p.get("children") || 0, n = nuits(a, b);
    var choisis = ids.map(byId).filter(Boolean);
    // la maison et l'un de ses appartements ne se réservent pas ensemble
    var recouvre = choisis.some(function (l) { return l.contains.some(function (c) { return ids.indexOf(c) >= 0; }); });
    var dispo = choisis.length > 0 && !recouvre && choisis.every(function (l) { return libre(l, a, b) && n >= l.minNights; });
    var places = choisis.reduce(function (s, l) { return s + l.capacity; }, 0);
    var lignes = [], nuitees = {};
    choisis.forEach(function (l) {
      var t = prixNuits(l, a, b);
      t.forEach(function (x) { nuitees[x.date] = (nuitees[x.date] || 0) + x.priceCents; });
      lignes.push({ id: l.id, name: l.name, accommodationCents: somme(t) });
    });
    var hebergement = lignes.reduce(function (s, x) { return s + x.accommodationCents; }, 0);
    var voulues = {};
    (p.get("options") || "").split(",").filter(Boolean).forEach(function (t) { var x = t.split(":"); voulues[x[0]] = +x[1] || 1; });
    var extras = OPTIONS.filter(function (o) { return voulues[o.id]; }).map(function (o) {
      return { id: o.id, name: o.name, unit: o.unit, quantity: 1, unitPriceCents: o.priceCents, totalCents: 0 };
    });
    return { hidden: false, available: dispo && g <= places, nights: n, guests: g, children: enfants, minNights: 2, capacity: places,
      nightly: Object.keys(nuitees).sort().map(function (d) { return { date: d, priceCents: nuitees[d] }; }),
      lines: lignes, accommodationCents: hebergement, extras: extras, totalCents: hebergement };
  }

  var repondre = function (corps) {
    return Promise.resolve(new Response(JSON.stringify(corps), { status: 200, headers: { "Content-Type": "application/json" } }));
  };
  var vraiFetch = window.fetch.bind(window);
  window.fetch = function (entree, init) {
    var url = typeof entree === "string" ? entree : entree && entree.url;
    if (!url || url.indexOf(DEMO_API) !== 0) return vraiFetch(entree, init);
    var u = new URL(url);
    if (url.indexOf(DEMO_ENVOI) === 0 || /\/requests$/.test(u.pathname)) return repondre({ success: true, demo: true });
    if (/\/image\//.test(u.pathname)) return vraiFetch(entree, init);
    if (/\/planning$/.test(u.pathname)) return repondre(planning());
    if (/\/availability$/.test(u.pathname)) return repondre(disponibilites(u.searchParams));
    if (/\/quote$/.test(u.pathname)) return repondre(devis(u.searchParams));
    return Promise.resolve(new Response("{}", { status: 404 }));
  };
})();
