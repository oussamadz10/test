// ChronoDevis – mesure de l'inscription pour Google (GA4 / Google Ads), dans l'espace client.
// Rien n'est chargé à l'ouverture de l'application : Google Tag Manager n'est chargé qu'au moment
// de la création d'un compte, et UNIQUEMENT si le visiteur a accepté les cookies sur le site public
// (clé cd_consent, bandeau de consent.js). Aucune donnée personnelle n'est envoyée : ni e-mail, ni nom.
// La conversion Google Ads est envoyée directement (gtag, send_to) ; l'évènement « sign_up » est aussi poussé
// dans le dataLayer pour Google Analytics.
(function () {
  'use strict';
  var GTM_ID = 'GTM-M4X9PDCP';
  var ADS_ID = 'AW-865905253';
  // Action de conversion Google Ads « ChronoDevis – Inscription essai gratuit »
  var ADS_SIGNUP = 'AW-865905253/yKwECKHX6tMdEOXU8pwD';
  var MAX_AGE = 1000 * 60 * 60 * 24 * 182;
  var ALLOWED = { sign_up: 1, begin_checkout: 1, purchase: 1 };
  var loaded = false;

  function consented() {
    try {
      var v = JSON.parse(localStorage.getItem('cd_consent') || 'null');
      return !!(v && v.c === 'yes' && Date.now() - v.t < MAX_AGE);
    } catch (e) { return false; }
  }

  window.cdConv = function (ev, data) {
    if (!ALLOWED[ev] || !consented()) return false;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    if (!loaded) {
      loaded = true;
      gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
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
    if (ev === 'sign_up') gtag('event', 'conversion', { send_to: ADS_SIGNUP });
    var o = { event: ev };
    data = data || {};
    Object.keys(data).forEach(function (k) {
      if (/^[a-z_]{1,30}$/.test(k) && (typeof data[k] === 'string' || typeof data[k] === 'number')) o[k] = String(data[k]).slice(0, 100);
    });
    window.dataLayer.push(o);
    return true;
  };
})();
