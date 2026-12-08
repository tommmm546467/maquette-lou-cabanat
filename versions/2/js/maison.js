/* Lou Cabanat V2 : les gestes du site (écran d'entrée, en-tête, menu, ouverture en fondu, ruban, visionneuse, formulaire). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  // Écran d'entrée : la photo et le logo, partis seuls au bout de 2 secondes
  var entree = $(".entree");
  if (entree) {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    document.documentElement.style.overflow = "hidden";
    setTimeout(function () {
      entree.classList.add("est-partie");
      document.documentElement.style.overflow = "";
      setTimeout(function () { entree.remove(); }, 900);
    }, 2000);
  }

  // En-tête : transparent sur la photo de l'accueil, plein dès qu'on défile
  var entete = $(".entete");
  var defile = function () { if (entete) entete.classList.toggle("a-defile", window.scrollY > 40); };
  defile();
  window.addEventListener("scroll", defile, { passive: true });

  // Menu sur téléphone et sous-menu « La maison »
  var menu = $(".menu-mobile");
  if (menu) menu.addEventListener("click", function () {
    var ouvert = entete.classList.toggle("menu-ouvert");
    menu.setAttribute("aria-expanded", ouvert ? "true" : "false");
    document.documentElement.style.overflow = ouvert ? "hidden" : "";
  });
  $$(".deroulant__bouton").forEach(function (b) {
    b.addEventListener("click", function () {
      var d = b.parentElement, o = d.classList.toggle("est-ouvert");
      b.setAttribute("aria-expanded", o ? "true" : "false");
    });
  });
  document.addEventListener("click", function (e) {
    $$(".deroulant.est-ouvert").forEach(function (d) { if (!d.contains(e.target)) d.classList.remove("est-ouvert"); });
  });
  $$(".navigation a").forEach(function (a) {
    a.addEventListener("click", function () {
      if (entete.classList.contains("menu-ouvert")) { entete.classList.remove("menu-ouvert"); document.documentElement.style.overflow = ""; }
    });
  });

  // Ouverture : trois pièces en fondu
  var photos = $$(".ouverture__photos img");
  if (photos.length > 1) {
    var n = 0;
    setInterval(function () { photos[n].classList.remove("est-active"); n = (n + 1) % photos.length; photos[n].classList.add("est-active"); }, 5500);
  }

  // Ruban de photos : flèches
  var ruban = $(".ruban");
  if (ruban) {
    var pas = function () { var p = ruban.firstElementChild; return p ? p.getBoundingClientRect().width + 14 : 400; };
    $(".ruban__prec").addEventListener("click", function () { ruban.scrollBy({ left: -pas(), behavior: "smooth" }); });
    $(".ruban__suiv").addEventListener("click", function () {
      var fin = ruban.scrollLeft + ruban.clientWidth >= ruban.scrollWidth - 4;
      ruban.scrollTo({ left: fin ? 0 : ruban.scrollLeft + pas(), behavior: "smooth" });
    });
  }

  // Apparition au défilement
  var aVoir = $$("[data-apparait]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("est-vu"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -6% 0px" });
    aVoir.forEach(function (el) { io.observe(el); });
  } else aVoir.forEach(function (el) { el.classList.add("est-vu"); });

  // Visionneuse : la photo entière, jamais recadrée
  var vignettes = $$("[data-galerie]");
  if (vignettes.length) {
    var v = document.createElement("div");
    v.className = "visionneuse";
    v.innerHTML = '<button class="v-fermer" aria-label="Fermer">&times;</button><button class="v-prec" aria-label="Photo précédente">&#8249;</button><img alt=""><p></p><button class="v-suiv" aria-label="Photo suivante">&#8250;</button>';
    document.body.appendChild(v);
    var im = $("img", v), leg = $("p", v), i = 0;
    var montre = function (k) {
      i = (k + vignettes.length) % vignettes.length;
      im.src = vignettes[i].getAttribute("data-galerie");
      im.alt = vignettes[i].getAttribute("data-legende") || "";
      leg.textContent = im.alt + " · " + (i + 1) + " / " + vignettes.length;
    };
    vignettes.forEach(function (b, k) { b.addEventListener("click", function () { montre(k); v.classList.add("est-ouverte"); }); });
    $(".v-fermer", v).onclick = function () { v.classList.remove("est-ouverte"); };
    $(".v-prec", v).onclick = function (e) { e.stopPropagation(); montre(i - 1); };
    $(".v-suiv", v).onclick = function (e) { e.stopPropagation(); montre(i + 1); };
    v.addEventListener("click", function (e) { if (e.target === v) v.classList.remove("est-ouverte"); });
    document.addEventListener("keydown", function (e) {
      if (!v.classList.contains("est-ouverte")) return;
      if (e.key === "Escape") v.classList.remove("est-ouverte");
      if (e.key === "ArrowLeft") montre(i - 1);
      if (e.key === "ArrowRight") montre(i + 1);
    });
  }

  // Formulaire des questions (démonstration : rien n'est envoyé)
  $$("form.formulaire").forEach(function (f) {
    f.addEventListener("submit", function (e) { e.preventDefault(); f.classList.add("est-envoye"); });
  });
})();
