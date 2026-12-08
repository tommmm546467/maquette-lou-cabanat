/* Lou Cabanat : l'écran d'entrée (la photo de la cheminée et le logo) s'efface seul au bout de 2 secondes. */
(function () {
  'use strict';
  var entree = document.querySelector('.entree');
  if (!entree) return;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  document.documentElement.style.overflow = 'hidden';
  setTimeout(function () {
    entree.classList.add('est-partie');
    document.documentElement.style.overflow = '';
    setTimeout(function () { entree.remove(); }, 900);
  }, 2000);
})();
