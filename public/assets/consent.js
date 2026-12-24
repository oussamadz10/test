// ChronoDevis – consentement aux cookies Google (Tag Manager, Analytics et mesure des publicités Google Ads)
// Conforme aux recommandations CNIL : rien n'est chargé avant le choix, « Refuser » aussi visible
// qu'« Accepter », choix conservé 6 mois, modifiable à tout moment (lien « Cookies » du pied de page).
// Chargé uniquement sur les pages publiques (accueil, guides, pages légales), jamais dans l'espace client.
(function () {
  var GTM_ID = 'GTM-M4X9PDCP';
  var ADS_ID = 'AW-865905253';   // Google Ads : enregistre le clic publicitaire (gclid) pour attribuer l'inscription
  var KEY = 'cd_consent';
  var MAX_AGE = 1000 * 60 * 60 * 24 * 182;   // 6 mois

  var T = {
    fr: { txt: 'Avec votre accord, nous mesurons la fréquentation du site et l\'efficacité de nos publicités (Google). Aucune donnée n\'est revendue et vous pouvez changer d\'avis à tout moment (lien « Cookies » en bas de page).', ok: 'Accepter', no: 'Refuser', more: 'En savoir plus', link: 'Cookies' },
    en: { txt: 'With your consent, we measure site traffic and how well our ads work (Google). No data is sold, and you can change your mind at any time (\u201cCookies\u201d link at the bottom of the page).', ok: 'Accept', no: 'Decline', more: 'Learn more', link: 'Cookies' },
    es: { txt: 'Con su consentimiento, medimos el tráfico del sitio y la eficacia de nuestros anuncios (Google). No vendemos ningún dato y puede cambiar de opinión en cualquier momento (enlace «Cookies» al pie de página).', ok: 'Aceptar', no: 'Rechazar', more: 'Más información', link: 'Cookies' },
    ar: { txt: 'بموافقتك، نقيس عدد زيارات الموقع وفعالية إعلاناتنا (Google). لا نبيع أي بيانات، ويمكنك تغيير رأيك في أي وقت (رابط «ملفات تعريف الارتباط» أسفل الصفحة).', ok: 'قبول', no: 'رفض', more: 'اعرف المزيد', link: 'ملفات تعريف الارتباط' }
  };
  var lang = (document.documentElement.lang || 'fr').slice(0, 2);
  var t = T[lang] || T.fr;

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && (v.c === 'yes' || v.c === 'no') && Date.now() - v.t < MAX_AGE) return v.c;
    } catch (e) {}
    return null;
  }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify({ c: c, t: Date.now() })); } catch (e) {} }

  // Mode de consentement Google : tout est refusé par défaut
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });

  var loaded = false;
  function loadGtm() {
    if (loaded) return; loaded = true;
    // Google : mesure d'audience + mesure des conversions Google Ads (accord donné via « Accepter »)
    gtag('consent', 'update', { analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', ADS_ID);
    var a = document.createElement('script');
    a.async = true;
    a.src = 'https://www.googletagmanager.com/gtag/js?id=' + ADS_ID;
    document.head.appendChild(a);
  }
  function clearGaCookies() {
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^_ga|^_gid|^_gat|^_gcl/.test(n)) {
        var host = location.hostname, parts = host.split('.');
        [host, '.' + host, '.' + parts.slice(-2).join('.')].forEach(function (d) {
          document.cookie = n + '=; Max-Age=0; path=/; domain=' + d;
        });
        document.cookie = n + '=; Max-Age=0; path=/';
      }
    });
  }

  var bar = null;
  function hide() { if (bar) { bar.remove(); bar = null; } }
  function show() {
    if (bar) return;
    bar = document.createElement('div');
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', t.link);
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:720px;margin:0 auto;background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:14px;box-shadow:0 10px 30px rgba(15,23,42,.18);padding:16px 18px;font-size:14px;line-height:1.5;font-family:inherit;display:flex;flex-wrap:wrap;gap:12px;align-items:center';
    var p = document.createElement('p');
    p.style.cssText = 'margin:0;flex:1 1 300px';
    p.textContent = t.txt + ' ';
    var a = document.createElement('a');
    a.href = '/legal.html#confidentialite'; a.textContent = t.more; a.style.color = '#ea580c';
    p.appendChild(a);
    var box = document.createElement('div');
    box.style.cssText = 'display:flex;gap:8px;flex:0 0 auto';
    function btn(label, primary, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      // même taille et même visibilité pour les deux choix (exigence CNIL)
      b.style.cssText = 'cursor:pointer;min-width:110px;padding:10px 16px;border-radius:10px;font-family:inherit;font-weight:600;font-size:14px;border:1px solid #ea580c;' + (primary ? 'background:#ea580c;color:#fff' : 'background:#fff;color:#ea580c');
      b.addEventListener('click', fn);
      return b;
    }
    box.appendChild(btn(t.no, false, function () { var was = loaded; save('no'); clearGaCookies(); hide(); if (was) location.reload(); }));
    box.appendChild(btn(t.ok, true, function () { save('yes'); hide(); loadGtm(); }));
    bar.appendChild(p); bar.appendChild(box);
    document.body.appendChild(bar);
  }

  // Lien « Cookies » du pied de page : permet de changer d'avis à tout moment
  function addFooterLink() {
    var row = document.querySelector('footer .row') || document.querySelector('footer .wrap');
    if (!row || document.getElementById('cd-cookies')) return;
    var a = document.createElement('a');
    a.id = 'cd-cookies'; a.href = '#'; a.textContent = t.link;
    a.addEventListener('click', function (e) {
      e.preventDefault();
      show();   // le visiteur peut accepter ou retirer son consentement
    });
    row.appendChild(a);
  }

  function init() {
    addFooterLink();
    var c = read();
    if (c === 'yes') loadGtm();
    else if (c === null) show();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
