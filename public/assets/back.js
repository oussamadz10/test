// ChronoDevis – bouton « Retour » dans l'en-tête des pages secondaires (guides, pages légales, vérification).
// Revient à la page précédente si le visiteur vient du site ; sinon, ouvre la page parente.
(function () {
  'use strict';
  var L = {
    fr: '← Retour', en: '← Back', es: '← Volver', ar: '→ رجوع'
  };
  function lang() {
    var l = (document.documentElement.lang || 'fr').slice(0, 2);
    try { var q = new URLSearchParams(location.search).get('lang'); if (q && L[q]) l = q; } catch (e) {}
    return L[l] ? l : 'fr';
  }
  function parent() {
    var p = location.pathname;
    if (/^\/blog\/.+/.test(p)) return '/blog/';
    return '/';
  }
  function fromSite() {
    try { return !!document.referrer && new URL(document.referrer).host === location.host && history.length > 1; }
    catch (e) { return false; }
  }
  function init() {
    var wrap = document.querySelector('header.top .wrap');
    if (!wrap || document.getElementById('cd-back')) return;
    var a = document.createElement('a');
    a.id = 'cd-back';
    a.className = 'btn btn-g btn-sm';
    a.href = parent();
    a.textContent = L[lang()];
    a.addEventListener('click', function (e) {
      if (fromSite()) { e.preventDefault(); history.back(); }
    });
    // le bouton et le logo restent groupés à gauche (l'en-tête est en « space-between »)
    var box = document.createElement('div');
    box.style.cssText = 'display:flex;align-items:center;gap:10px;min-width:0';
    var logo = wrap.querySelector('.logo');
    wrap.insertBefore(box, wrap.firstChild);
    box.appendChild(a);
    if (logo) box.appendChild(logo);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
