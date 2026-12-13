(function () {
  'use strict';
  const { T, el, eur, $ } = CD;
  const root = $('#root'), lang = $('#lang');
  const fromPath = (location.pathname.match(/\/v\/([A-Za-z0-9-]+)/) || [])[1] || new URLSearchParams(location.search).get('code') || '';
  const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const fmtCode = (c) => c.length === 10 ? c.slice(0, 5) + '-' + c.slice(5) : c;
  const date = (d) => d ? new Date(d).toLocaleDateString('fr-FR') : '—';
  lang.value = CD.lang;
  lang.onchange = () => { CD.setLang(lang.value); render(); };
  let data = null, code = norm(fromPath);

  function codeForm() {
    const inp = el('input', { class: 'in', value: fmtCode(code), placeholder: 'XXXXX-XXXXX', maxlength: 14, style: 'text-transform:uppercase;letter-spacing:.08em;font-weight:700' });
    return el('form', { class: 'row', style: 'gap:8px;flex-wrap:nowrap;margin-top:10px', onsubmit: (e) => { e.preventDefault(); code = norm(inp.value); history.replaceState(null, '', '/v/' + code); load(); } },
      inp, el('button', { class: 'btn btn-p', type: 'submit' }, CD.icon('search'), T('v.check')));
  }
  function reportForm() {
    const msg = el('textarea', { class: 'in', style: 'min-height:80px', required: true }), contact = el('input', { class: 'in' }), trap = el('input', { name: 'website', style: 'display:none', tabindex: '-1', autocomplete: 'off' });
    const btn = el('button', { class: 'btn btn-l', type: 'submit' }, T('v.send')), out = el('div');
    const det = el('details', { class: 'card', style: 'margin-top:16px' }, el('summary', { style: 'cursor:pointer;font-weight:700' }, T('v.report')),
      el('form', { style: 'margin-top:12px', onsubmit: async (e) => {
        e.preventDefault(); btn.disabled = true;
        try { await CD.api('report', { code, message: msg.value, contact: contact.value, website: trap.value }); det.lastChild.replaceWith(el('div', { class: 'alert ok', style: 'margin-top:12px', text: T('v.thanks') })); }
        catch (x) { out.innerHTML = ''; out.append(el('div', { class: 'alert err', text: x.message })); btn.disabled = false; }
      } }, el('div', { class: 'field' }, el('label', { class: 'f', text: T('v.reportMsg') }), msg), el('div', { class: 'field' }, el('label', { class: 'f', text: T('v.reportContact') }), contact), trap, out, btn));
    return det;
  }
  function render() {
    document.title = T('v.title') + ' – ChronoDevis';
    root.innerHTML = '';
    root.append(el('h1', { text: T('v.title') }), el('p', { class: 'muted', text: T('v.intro') }));
    const card = el('div', { class: 'card' }, el('label', { class: 'f', text: T('v.code') }), codeForm());
    root.append(card);
    if (!code) return;
    if (!data) { root.append(el('div', { class: 'empty' }, el('span', { class: 'spin dk' }))); return; }
    if (!data.found) { root.append(el('div', { class: 'vbox bad' }, el('h2', {}, CD.icon('x'), T('v.notFound').split('.')[0] + '.'), el('div', { text: T('v.notFound').split('.').slice(1).join('.').trim() })), reportForm()); return; }
    if (data.type === 'invoice') return renderInvoice();
    const q = data.quote, c = data.company;
    const level = !c.verified ? 'bad' : data.account === 'paid' ? 'ok' : 'warn';
    const note = !c.verified ? T('v.unverified') : data.account === 'trial' ? T('v.trial') : data.account === 'inactive' ? T('v.inactive') : T('v.verified');
    root.append(el('div', { class: 'vbox ' + level }, el('h2', {}, CD.icon(level === 'ok' ? 'check' : 'lock'), T('v.found')), el('div', { text: note })));
    const row = (k, v) => [el('dt', { text: k }), el('dd', {}, el('bdi', { text: v || '—' }))];
    root.append(el('div', { class: 'card' }, el('h3', { text: T('v.company') }), el('dl', { class: 'kv' },
        ...row(T('v.company'), c.name), ...(c.verified && c.officialName ? row('INSEE', c.officialName) : []), ...row('SIRET', c.siret), ...(c.city ? row('', c.city) : []))),
      el('div', { class: 'card', style: 'margin-top:16px' }, el('h3', { text: T('v.doc') }), el('dl', { class: 'kv' },
        ...row(T('v.number'), q.number), ...row(T('v.date'), date(q.createdAt)), ...row(T('v.updated'), date(q.updatedAt)), ...row(T('v.object'), q.title),
        ...row(T('v.client'), [q.client, q.city].filter(Boolean).join(' – ')), ...row(T('v.totalHt'), eur(q.totalHt)), ...row(T('v.total'), eur(q.totalTtc)), ...row(T('v.status'), T('status.' + (q.status || 'draft'))),
        ...(q.signedAt ? row('✓', T('v.signed', { date: new Date(q.signedAt).toLocaleString('fr-FR'), name: q.signedBy })) : []),
        ...(q.hash ? row(T('v.hash'), q.hash.slice(0, 16) + '…') : []),
        ...(q.declinedAt ? row('✕', T('v.declinedOn', { date: date(q.declinedAt) })) : []))),
      el('div', { class: 'alert info', style: 'margin-top:16px', text: T('v.compare') }), reportForm());
  }
  function renderInvoice() {
    const i = data.invoice, c = data.company, ib = data.iban;
    const row = (k, v) => [el('dt', { text: k }), el('dd', {}, el('bdi', { text: v || '—' }))];
    const level = !c.verified || i.status === 'cancelled' || (ib.document && !ib.same) ? 'bad' : data.account === 'paid' ? 'ok' : 'warn';
    const note = !c.verified ? T('v.unverified') : data.account === 'trial' ? T('v.trial') : data.account === 'inactive' ? T('v.inactive') : T('v.verified');
    root.append(el('div', { class: 'vbox ' + level }, el('h2', {}, CD.icon(level === 'ok' ? 'check' : 'lock'), T('v.found')), el('div', { text: note })));
    const ibanBox = el('div', { class: 'card', style: 'margin-top:16px' }, el('h3', { text: T('v.ibanOfficial') }));
    if (i.kind !== 'credit') {
      if (ib.current) ibanBox.append(el('div', { style: 'font:700 1.15rem/1.4 ui-monospace,monospace;letter-spacing:.04em;word-break:break-all;margin:6px 0 10px', text: ib.current.replace(/(.{4})/g, '$1 ').trim() }), el('div', { class: 'alert info', text: T('v.ibanCheck') }));
      else ibanBox.append(el('div', { class: 'alert info', text: T('v.ibanNone') }));
      if (ib.document && !ib.same) ibanBox.append(el('div', { class: 'alert err', style: 'margin-top:10px', text: T('v.ibanMismatch') }));
      if (ib.recentChange || ib.pending) ibanBox.append(el('div', { class: 'alert err', style: 'margin-top:10px', text: T('v.ibanRecent') }));
    }
    root.append(el('div', { class: 'card' }, el('h3', { text: T('v.company') }), el('dl', { class: 'kv' },
        ...row(T('v.company'), c.name), ...(c.verified && c.officialName ? row('INSEE', c.officialName) : []), ...row('SIRET', c.siret), ...(c.city ? row('', c.city) : []), ...(c.phone ? row('☎', c.phone) : []))),
      el('div', { class: 'card', style: 'margin-top:16px' }, el('h3', { text: i.kind === 'credit' ? T('inv.st.credit') : T('v.invDoc') }), el('dl', { class: 'kv' },
        ...row(T('v.number'), i.number), ...row(T('v.issueDate'), date(i.issueDate)), ...(i.dueDate ? row(T('v.dueDate'), date(i.dueDate)) : []), ...row(T('v.object'), i.title),
        ...row(T('v.client'), [i.client, i.city].filter(Boolean).join(' – ')), ...row(T('v.total'), eur(i.totalTtc)),
        ...(i.kind === 'credit' ? row(T('v.creditOf'), i.creditOf) : [...row(T('v.invDue'), eur(i.due)), ...row(T('v.status'), T('v.invStatus.' + i.status))]))),
      ibanBox, reportForm());
  }
  async function load() {
    data = null; render();
    if (!code) return;
    try { const r = await fetch('/api/verify?code=' + encodeURIComponent(code)); data = await r.json(); if (!r.ok && r.status !== 404) throw new Error(data.error); if (r.status === 404) data = { found: false }; }
    catch (e) { data = { found: false }; }
    render();
  }
  load();
})();
