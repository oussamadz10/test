// ChronoDevis – page d'accueil (fichier externe : aucun script inline, CSP stricte)
var L = JSON.parse(document.getElementById('lp-data').textContent);
CD.setLang(document.documentElement.lang || 'fr');
// Choix de la langue (sans attribut onchange : compatible avec la CSP stricte)
document.querySelectorAll('select.lang').forEach(function (s) { s.addEventListener('change', function () { location.href = s.value; }); });
// Avis Trustpilot : note et nombre d'avis réels, affichés à partir de 3 avis.
fetch('/api/config').then(function (r) { return r.json(); }).then(function (c) {
  var id = c && c.trustpilotBusinessUnitId;
  if (!id || !/^[a-f0-9]{24}$/.test(id)) return;
  return fetch('https://widget.trustpilot.com/trustbox-data/56278e9abfbbba0bdcd568bc?businessUnitId=' + id + '&locale=fr-FR').then(function (r) { return r.json(); });
}).then(function (j) {
  var b = j && j.businessEntity; if (!b || !b.numberOfReviews || b.numberOfReviews.total < 3) return;
  var st = Math.round((b.stars || b.trustScore || 0) * 2) / 2, html = '';
  for (var i = 1; i <= 5; i++) {
    var f = st >= i ? 100 : (st >= i - 0.5 ? 50 : 0);
    html += '<span style="width:26px;height:26px;display:inline-grid;place-items:center;color:#fff;font-size:17px;background:linear-gradient(90deg,#00b67a ' + f + '%,#dcdce6 ' + f + '%)">★</span>';
  }
  var n = b.numberOfReviews.total, ts = String(b.trustScore).replace('.', CD.lang === 'en' ? '.' : ',');
  document.getElementById('tp-sum').innerHTML = '<span style="display:inline-flex;gap:2px">' + html + '</span><span><strong>TrustScore ' + ts + '</strong> · ' + n + ' ' + (CD.lang === 'en' ? 'reviews' : CD.lang === 'es' ? 'opiniones' : CD.lang === 'ar' ? 'رأي' : 'avis') + ' · <strong style="color:#00b67a">★ Trustpilot</strong></span>';
  document.getElementById('avis').hidden = false;
}).catch(function () {});
document.getElementById('tog').addEventListener('click', function (ev) {
  var b = ev.target.closest('button'); if (!b) return;
  this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
  var y = b.dataset.i === 'y';
  document.querySelectorAll('.amt').forEach(function (a) { a.textContent = y ? a.dataset.y : a.dataset.m; });
  document.querySelectorAll('.per').forEach(function (a) { a.textContent = y ? a.dataset.y : a.dataset.m; });
  document.querySelectorAll('.yr').forEach(function (a) { a.classList.toggle('hidden', !y); });
});
(function () {
  var picker = CD.photoPicker(document.getElementById('demo-photo'), 1);
  var out = document.getElementById('demo-out'), go = document.getElementById('demo-go');
  go.onclick = async function () {
    var text = document.getElementById('demo-text').value.trim(), photos = picker.get();
    if (text.length < 8 && !photos.length) { CD.toast(CD.T('err.describe')); return; }
    go.disabled = true; go.innerHTML = '<span class="spin"></span> ' + CD.T('analyzing');
    out.innerHTML = '';
    try {
      var est = await CD.api('analyze-devis', { description: text, images: photos, lang: CD.lang });
      if (est.outOfScope) { out.append(CD.el('div', { class: 'alert info', text: est.message })); return; }
      var lines = CD.buildLines(est), t = CD.totals(lines, 0);
      var tb = CD.el('table', { class: 'tbl' });
      lines.forEach(function (l) { tb.append(CD.el('tr', {}, CD.el('td', { text: l.label }), CD.el('td', { class: 'r', text: l.qty + ' ' + l.unit }), CD.el('td', { class: 'r', text: CD.eur(l.qty * l.unitPrice) }))); });
      out.append(CD.el('div', { class: 'est-head' }, CD.el('div', { class: 'k', text: L.est_title }), CD.el('h3', { text: est.title, style: 'margin:4px 0 0' })),
        CD.el('div', { class: 'est-body' }, CD.el('p', { class: 'small muted', text: est.summary }), tb,
          CD.el('div', { class: 'sum-row tot' }, CD.el('span', { text: L.est_total }), CD.el('span', { text: CD.eur(t.ht) })),
          CD.el('p', { class: 'small muted', text: L.est_more }),
          CD.el('a', { class: 'btn btn-p btn-block', href: L.signup, text: L.est_cta })));
    } catch (e) {
      out.append(CD.el('div', { class: 'alert err' }, e.message, e.code === 'demo_limit' ? CD.el('div', {}, CD.el('a', { href: L.signup, text: L.est_cta })) : ''));
    } finally { go.disabled = false; go.textContent = L.demo_btn; }
  };
})();
CD.installBanner();
