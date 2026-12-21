// ChronoDevis – pixel Meta sans script tiers.
// Les évènements sont envoyés par l'image officielle https://www.facebook.com/tr (aucun fbevents.js,
// donc aucune modification de la politique de sécurité CSP) et UNIQUEMENT si le visiteur a accepté
// les cookies (clé cd_consent). Aucune donnée personnelle n'est envoyée : ni e-mail, ni nom, ni paramètres d'URL.
(function () {
  'use strict';
  var PIXEL_ID = '1490746736527354';   // identifiant du jeu de données Meta (Gestionnaire d'évènements)
  var MAX_AGE = 1000 * 60 * 60 * 24 * 182;

  function consented() {
    try {
      var v = JSON.parse(localStorage.getItem('cd_consent') || 'null');
      return !!(v && v.c === 'yes' && Date.now() - v.t < MAX_AGE);
    } catch (e) { return false; }
  }
  // Cookie navigateur _fbp (même format que le pixel Meta), créé seulement après accord
  function fbp() {
    var m = document.cookie.match(/(?:^|; )_fbp=([^;]+)/);
    if (m) return decodeURIComponent(m[1]);
    var v = 'fb.1.' + Date.now() + '.' + Math.floor(Math.random() * 2147483647);
    document.cookie = '_fbp=' + v + '; Max-Age=' + (90 * 86400) + '; Path=/; SameSite=Lax; Secure';
    return v;
  }
  // Cookie _fbc : identifiant du clic publicitaire (?fbclid=), créé seulement après accord.
  // Permet à Meta de relier l'inscription à la publicité qui a amené le visiteur.
  function fbc() {
    var m = document.cookie.match(/(?:^|; )_fbc=([^;]+)/);
    var id = null;
    try { id = new URLSearchParams(location.search).get('fbclid'); } catch (e) {}
    if (id && /^[A-Za-z0-9_-]{10,500}$/.test(id)) {
      var cur = m ? decodeURIComponent(m[1]) : '';
      if (cur.split('.').slice(3).join('.') !== id) {
        var v = 'fb.1.' + Date.now() + '.' + id;
        document.cookie = '_fbc=' + encodeURIComponent(v) + '; Max-Age=' + (90 * 86400) + '; Path=/; SameSite=Lax; Secure';
        return v;
      }
      return cur;
    }
    return m ? decodeURIComponent(m[1]) : '';
  }
  function rid() {
    var a = new Uint32Array(2);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return a[0].toString(36) + a[1].toString(36);
  }
  var ALLOWED = { PageView: 1, CompleteRegistration: 1, Lead: 1, StartTrial: 1, Subscribe: 1 };

  window.cdMeta = function (ev, data) {
    if (!PIXEL_ID || !ALLOWED[ev] || !consented()) return false;
    var p = {
      id: PIXEL_ID, ev: ev, dl: location.origin + location.pathname, rl: '', if: 'false',
      ts: String(Date.now()), eid: ev + '.' + rid(), fbp: fbp(), noscript: '1'
    };
    var c = fbc();
    if (c) p.fbc = c;
    data = data || {};
    Object.keys(data).forEach(function (k) {
      if (/^[a-z_]{1,30}$/.test(k) && (typeof data[k] === 'string' || typeof data[k] === 'number')) p['cd[' + k + ']'] = String(data[k]).slice(0, 100);
    });
    var q = Object.keys(p).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(p[k]); }).join('&');
    var img = new Image(1, 1);
    img.referrerPolicy = 'origin';
    img.src = 'https://www.facebook.com/tr?' + q;
    // Copie côté serveur (API Conversions, même event_id : Meta dédoublonne) pour les
    // navigateurs qui bloquent l'image facebook.com/tr.
    try {
      var cd = {};
      Object.keys(p).forEach(function (k) { var m = /^cd\[([a-z_]+)\]$/.exec(k); if (m) cd[m[1]] = p[k]; });
      var body = JSON.stringify({ ev: ev, eid: p.eid, dl: p.dl, fbp: p.fbp, fbc: p.fbc || '', cd: cd });
      var blob = new Blob([body], { type: 'application/json' });
      if (!(navigator.sendBeacon && navigator.sendBeacon('/api/meta-event', blob))) {
        fetch('/api/meta-event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
      }
    } catch (e) {}
    return true;
  };
  // Retrait du consentement : on efface le cookie _fbp
  window.cdMetaClear = function () {
    document.cookie = '_fbp=; Max-Age=0; Path=/';
    document.cookie = '_fbc=; Max-Age=0; Path=/';
  };
})();
