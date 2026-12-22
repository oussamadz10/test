/* ChronoDevis – application de l'artisan (une seule page, navigation par #ancre). */
(function () {
    'use strict';
    const { T, el, eur, $, toast } = CD;
    const root = $('#root');
    let P = null;            // profil de l'artisan
    let newRequests = 0;

    const TRADES = ['plombier', 'chauffagiste', 'climaticien', 'electricien', 'macon', 'peintre', 'plaquiste', 'carreleur', 'menuisier', 'charpentier', 'couvreur',
        'facadier', 'serrurier', 'vitrier', 'solier', 'cuisiniste', 'paysagiste', 'terrassier', 'piscine', 'domotique', 'ramoneur', 'demenageur', 'nettoyage', 'multiservices', 'autre'];
    const FORMS = ['micro', 'ei', 'eurl', 'sarl', 'sasu', 'sas', 'sa', 'scop', 'autre'];
    const FORM_LABEL = CD.FORM_LABEL;

    // ---------- langue ----------
    const langSel = $('#lang');
    CD.setLang(CD.lang); langSel.value = CD.lang; CD.applyI18n();
    langSel.onchange = () => { CD.setLang(langSel.value); CD.applyI18n(); if (P) { CD.db('/profiles?id=eq.' + P.id, { method: 'PATCH', body: { lang: CD.lang } }).catch(() => {}); } route(); };
    $('#logout').onclick = async () => { await CD.auth.signOut(); P = null; location.hash = ''; boot(); };

    // ---------- accès (même logique que le serveur) ----------
    function access(p) {
        const paid = ['active', 'past_due'].includes(p.sub_status) && (p.plan === 'essentiel' || p.plan === 'pro');
        if (paid) return { ok: true, plan: p.plan };
        const left = p.trial_ends_at ? Date.parse(p.trial_ends_at) - Date.now() : 0;
        return left > 0 ? { ok: true, plan: 'trial', days: Math.ceil(left / 864e5) } : { ok: false, plan: 'expired' };
    }
    const isFranchise = () => P.vat_regime === 'franchise';

    // ---------- démarrage ----------
    async function boot() {
        const h = CD.auth.fromHash();
        if (h && h.error) {   // retour Google / Apple en erreur : message clair, adresse nettoyée
            toast(/exchange external code|invalid_client|server_error/i.test(h.error) ? T('auth.oauthFail') : h.error, 7000);
            history.replaceState(null, '', '/app/');
        }
        if (!CD.session) { $('#logout').classList.add('hidden'); return authView(new URLSearchParams(location.search).get('signup') ? 'signup' : 'login'); }
        if (h && h.type === 'recovery') return newPasswordView();
        try {
            const factor = await CD.mfa.needed();
            if (factor) return mfaLoginView(factor);
        } catch (e) { if (/JWT|session|401/i.test(e.message)) return authView('login'); }
        try {
            await CD.db('/rpc/apply_pending_iban', { method: 'POST', body: {} }).catch(() => {});
            const rows = await CD.db('/profiles?select=*');
            P = rows && rows[0];
            if (!P) throw new Error(T('err.profile'));
        } catch (e) {
            if (e.code === 'auth') return authView('login');
            root.innerHTML = ''; root.append(el('div', { class: 'wrap', style: 'padding:30px 20px' }, el('div', { class: 'alert err', text: e.message }))); return;
        }
        $('#logout').classList.remove('hidden');
        if (P.lang && P.lang !== CD.lang && !new URLSearchParams(location.search).get('lang')) { CD.setLang(P.lang); langSel.value = P.lang; CD.applyI18n(); }
        if (CD.ref && !P.referred_by && P.ref_code !== CD.ref && Date.now() - new Date(P.created_at).getTime() < 864e5) {
            CD.api('referral', { action: 'claim', code: CD.ref }, true).then((r) => { if (r && r.ok) P.referred_by = r.referred_by; }).catch(() => {});
        }
        if (!P.company_name) return onboardingView();
        if (new URLSearchParams(location.search).get('paid')) { toast(T('billing.thanks'), 5000); history.replaceState(null, '', '/app/' + location.hash); }
        countRequests();
        route();
    }
    addEventListener('hashchange', () => P && P.company_name && route());

    async function countRequests() {
        try { const r = await CD.db('/requests?select=id&status=eq.new'); newRequests = r.length; const b = $('#badge-req'); if (b) { b.textContent = newRequests; b.classList.toggle('hidden', !newRequests); } } catch (e) {}
    }

    // ---------- coquille ----------
    const NAV = [['home', 'home', 'nav.home'], ['new', 'plus', 'nav.new'], ['quotes', 'file', 'nav.quotes'], ['invoices', 'receipt', 'nav.invoices'], ['requests', 'inbox', 'nav.requests'], ['page', 'link', 'nav.page'], ['prices', 'tag', 'nav.prices'], ['settings', 'settings', 'nav.settings'], ['billing', 'card', 'nav.billing']];
    function shell(active, ...content) {
        root.innerHTML = '';
        const side = el('nav', { class: 'side no-print' }, NAV.map(([k, ic, t]) => el('a', { href: '#' + k, class: (active === k ? 'on' : '') + (k === 'prices' || k === 'billing' || k === 'invoices' ? ' m-hide' : '') }, CD.icon(ic), el('span', { class: k === 'settings' || k === 'billing' || k === 'page' || k === 'prices' ? 't2' : '', text: T(t) }),
            k === 'requests' ? el('span', { class: 'badge' + (newRequests ? '' : ' hidden'), id: 'badge-req', text: newRequests }) : null)));
        const main = el('main', { class: 'main' }, accessBanner(), ...content);
        root.append(el('div', { class: 'app-shell' }, side, main));
        scrollTo(0, 0);
        return main;
    }
    function accessBanner() {
        const a = access(P);
        if (a.plan === 'trial') return el('div', { class: 'banner trial no-print' }, el('span', { text: T('trial.left', { n: a.days }) }), el('a', { class: 'btn btn-p btn-sm', href: '#billing', text: T('trial.choose') }));
        if (!a.ok) return el('div', { class: 'banner exp no-print' }, el('span', { text: T('trial.over') }), el('a', { class: 'btn btn-p btn-sm', href: '#billing', text: T('trial.choose') }));
        return null;
    }
    function route() {
        const [view, id] = location.hash.replace(/^#/, '').split('/');
        ({ home: homeView, new: () => editorView(null, id === 'exemple' ? sampleQuote() : null), quotes: quotesView, quote: () => quoteView(id), invoices: invoicesView, invoice: () => invoiceView(id), correct: () => correctView(id), edit: () => editQuote(id), requests: requestsView, request: () => requestView(id), page: pageView, prices: pricesView, settings: settingsView, billing: billingView }[view] || homeView)();
    }
    // mot de passe : 8 caractères minimum, au moins une lettre et un chiffre (même règle côté Supabase)
    const strongPass = (v) => String(v).length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v);
    const busy = (btn, on, label) => { btn.disabled = on; if (on) { btn.dataset.h = btn.innerHTML; btn.innerHTML = '<span class="spin"></span> ' + CD.esc(label || ''); } else if (btn.dataset.h != null) btn.innerHTML = btn.dataset.h; else btn.textContent = label || ''; };
    const field = (label, input, hint) => el('div', { class: 'field' }, el('label', { class: 'f', text: label }), input, hint ? el('div', { class: 'hint', text: hint }) : null);
    const input = (val, attrs) => el('input', Object.assign({ class: 'in', value: val == null ? '' : val }, attrs || {}));
    const select = (val, opts) => { const s = el('select', { class: 'in' }, opts.map(([v, l]) => el('option', { value: v, text: l }))); s.value = val == null ? '' : String(val); return s; };
    const isPro = () => ['pro', 'trial'].includes(access(P).plan);
    // Anti-fraude : un devis « propre » exige un SIRET vérifié ET un abonnement payé
    // App installée sur iPhone/iPad : window.print() n'y fait rien. On crée alors un vrai PDF,
    // ouvert dans la feuille de partage (Enregistrer dans Fichiers, Imprimer, WhatsApp, Mail…).
    const iosApp = () => navigator.standalone === true || (!!(window.matchMedia && matchMedia('(display-mode: standalone)').matches)
        && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)));
    async function shareFile(name, data, type, msg) {
        const file = typeof File === 'function' ? new File([data], name, { type }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /iphone|ipad|ipod|android/i.test(navigator.userAgent)) {
            try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
        }
        const a = el('a', { href: URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' })), download: name });
        document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        toast(msg, 5000);
    }
    const docMark = () => !P.siret_verified ? 'ENTREPRISE NON VÉRIFIÉE' : !['essentiel', 'pro'].includes(access(P).plan) ? 'DOCUMENT DE DÉMONSTRATION' : '';
    async function verifySiret(value) {
        const j = await CD.api('siret', { siret: String(value || '').replace(/\s+/g, '') }, true).catch((e) => { throw new Error(T('si.e.' + (e.code === 'busy' ? 'unavailable' : e.code || 'unavailable'))); });
        const fresh = (await CD.db('/profiles?id=eq.' + P.id + '&select=*'))[0];
        if (fresh) Object.assign(P, fresh);
        return j;
    }
    const DISPOSABLE = /@(yopmail|mailinator|guerrillamail|sharklasers|10minutemail|temp-?mail|tempmail|trashmail|getnada|dispostable|maildrop|throwawaymail|fakeinbox|mailnesia|mohmal|emailondeck|spamgourmet|mintemail|tmail|tmpmail|moakt|burnermail|discard\.email|mail\.tm|inboxkitten)\./i;

    // ---------- bibliothèque de prix (cache) ----------
    let CAT = null;
    async function loadCatalog(force) {
        if (CAT && !force) return CAT;
        try { CAT = await CD.db('/catalog?select=*&order=label.asc&limit=1000'); CAT.ready = true; } catch (e) { CAT = []; CAT.ready = false; }
        return CAT;
    }
    const normLabel = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
    const findCat = (label) => (CAT || []).find((c) => normLabel(c.label) === normLabel(label));
    const KIND_OF_LINE = { labor: 'labor', material: 'material', extra: 'material' };
    async function saveLineToCatalog(l) {
        await loadCatalog();
        if (!CAT.ready) return toast(T('pr.notReady'), 5000);
        if (!String(l.label || '').trim()) return;
        const body = { label: l.label.trim(), unit: l.unit || 'u', unit_price: Number(l.unitPrice) || 0, kind: KIND_OF_LINE[l.kind] || 'other', updated_at: new Date().toISOString() };
        const ex = findCat(l.label);
        try {
            if (ex) { await CD.db('/catalog?id=eq.' + ex.id, { method: 'PATCH', body }); Object.assign(ex, body); toast(T('pr.updatedLine')); }
            else { const r = await CD.db('/catalog', { method: 'POST', body: Object.assign({ user_id: P.id }, body), headers: { Prefer: 'return=representation' } }); CAT.push(r[0]); toast(T('pr.savedLine')); }
        } catch (e) { toast(e.message); }
    }

    // ---------- connexion / inscription ----------
    // Renvoi de l'email de confirmation (délai minimum imposé par le serveur : 60 s)
    function resendBtn(addr) {
        const b = el('button', { type: 'button', class: 'btn btn-l btn-sm', style: 'margin-top:8px', text: T('auth.resend'), onclick: async () => {
            if (!addr) return toast(T('f.email'));
            busy(b, true);
            try { await CD.auth.resend(addr); toast(T('auth.resent'), 5000); }
            catch (e) { toast(/seconds|security purposes|rate limit/i.test(e.message) ? T('auth.wait') : e.message, 6000); }
            busy(b, false);
        } });
        return el('div', {}, b);
    }
    const GOOGLE_SVG = '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.2 5.6c4.2-3.9 7.1-9.6 7.1-17z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.2-5.6c-2 1.4-4.7 2.3-8.7 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
    const APPLE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 4.9c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z"/></svg>';
    function oauthBox(mode) {
        const box = el('div', { class: 'oauth' });
        CD.auth.providers().then((ex) => {
            const list = [['google', GOOGLE_SVG, T('auth.google')], ['apple', APPLE_SVG, T('auth.apple')]].filter(([k]) => ex[k]);
            if (!list.length) return;
            list.forEach(([k, svg, label]) => {
                const b = el('button', { type: 'button', class: 'btn btn-l btn-block oauth-btn oauth-' + k, onclick: () => { busy(b, true); CD.auth.oauth(k); } });
                b.innerHTML = svg; b.append(document.createTextNode(' ' + label)); box.append(b);
            });
            if (mode === 'signup') box.append(el('p', { class: 'muted xs', style: 'margin:6px 0 0' }, T('auth.oauthTerms') + ' ', el('a', { href: '/legal.html#cgv', target: '_blank', text: T('auth.terms') }), '.'));
            box.append(el('div', { class: 'or' }, el('span', { text: T('auth.or') })));
        });
        return box;
    }
    function checkMail(form, addr) {
        form.innerHTML = '';
        form.append(el('h2', { text: T('auth.checkTitle') }), el('p', { class: 'muted', text: T('auth.checkText', { email: addr }) }),
            el('p', { class: 'muted small', text: T('auth.spam') }), resendBtn(addr),
            el('p', { class: 'small', style: 'margin-top:16px' }, el('a', { href: '#', text: T('auth.haveAccount'), onclick: (e) => { e.preventDefault(); authView('login'); } })));
    }
    function authView(mode) {
        root.innerHTML = '';
        const email = input('', { type: 'email', autocomplete: 'email', required: true }), pass = input('', { type: 'password', autocomplete: mode === 'signup' ? 'new-password' : 'current-password', minlength: 8 });
        const err = el('div'), btn = el('button', { class: 'btn btn-p btn-block', type: 'submit', text: T(mode === 'signup' ? 'auth.create' : mode === 'forgot' ? 'auth.sendLink' : 'auth.login') });
        const consent = el('input', { type: 'checkbox', required: true });
        const form = el('form', { class: 'card pad-lg', style: 'max-width:440px;margin:40px auto', onsubmit: async (ev) => {
            ev.preventDefault(); err.innerHTML = ''; busy(btn, true);
            try {
                if (mode === 'signup') {
                    if (DISPOSABLE.test(email.value)) throw new Error(T('su.disposable'));
                    if (!strongPass(pass.value)) throw new Error(T('auth.passHint'));
                    const j = await CD.auth.signUp(email.value.trim(), pass.value, CD.ref ? { lang: CD.lang, ref: CD.ref } : { lang: CD.lang });
                    // Mesure des publicités Meta : seulement si les cookies ont été acceptés, sans e-mail ni nom
                    try { if (window.cdMeta) window.cdMeta('CompleteRegistration', { content_name: 'signup', status: j.access_token ? 'confirmed' : 'pending' }); } catch (_) {}
                    if (j.access_token) return boot();
                    return checkMail(form, email.value.trim());
                }
                if (mode === 'forgot') { await CD.auth.recover(email.value.trim()); err.append(el('div', { class: 'alert ok', text: T('auth.linkSent') })); busy(btn, false); return; }
                await CD.auth.signIn(email.value.trim(), pass.value); boot();
            } catch (e) {
                const addr = email.value.trim();
                if (mode === 'signup' && /sending confirmation|confirmation email/i.test(e.message)) {
                    err.append(el('div', { class: 'alert err' }, T('auth.sendFail'), ' ', resendBtn(addr)));
                } else if (/confirm/i.test(e.message)) {
                    err.append(el('div', { class: 'alert err' }, T('auth.confirmFirst'), ' ', resendBtn(addr)));
                } else err.append(el('div', { class: 'alert err', text: /Invalid login/i.test(e.message) ? T('auth.bad') : e.message }));
                busy(btn, false);
            }
        } },
            el('h2', { text: T(mode === 'signup' ? 'auth.signupTitle' : mode === 'forgot' ? 'auth.forgotTitle' : 'auth.loginTitle') }),
            mode === 'signup' ? el('p', { class: 'muted small', text: T('auth.signupSub') }) : null,
            mode === 'signup' && CD.ref ? el('div', { class: 'alert ok' }, CD.icon('gift'), ' ', T('ref.invited')) : null,
            err, mode !== 'forgot' ? oauthBox(mode) : null, field(T('f.email'), email), mode !== 'forgot' ? field(T('f.password'), pass, mode === 'signup' ? T('auth.passHint') : null) : null,
            mode === 'signup' ? el('label', { class: 'chk', style: 'margin-bottom:14px' }, consent, el('span', {}, T('auth.accept') + ' ', el('a', { href: '/legal.html#cgv', target: '_blank', text: T('auth.terms') }))) : null,
            btn,
            el('div', { class: 'row between small', style: 'margin-top:16px' },
                mode !== 'login' ? el('a', { href: '#', text: T('auth.haveAccount'), onclick: (e) => { e.preventDefault(); authView('login'); } }) : el('a', { href: '#', text: T('auth.noAccount'), onclick: (e) => { e.preventDefault(); authView('signup'); } }),
                mode === 'login' ? el('a', { href: '#', text: T('auth.forgot'), onclick: (e) => { e.preventDefault(); authView('forgot'); } }) : null));
        if (mode === 'forgot') pass.required = false;
        root.append(el('div', { class: 'wrap' }, form));
    }
    function newPasswordView() {
        root.innerHTML = '';
        const pass = input('', { type: 'password', minlength: 8, required: true, autocomplete: 'new-password' }), btn = el('button', { class: 'btn btn-p btn-block', text: T('auth.save') }), err = el('div');
        root.append(el('div', { class: 'wrap' }, el('form', { class: 'card pad-lg', style: 'max-width:440px;margin:40px auto', onsubmit: async (e) => {
            e.preventDefault(); busy(btn, true);
            try { if (!strongPass(pass.value)) throw new Error(T('auth.passHint')); await CD.auth.updatePassword(pass.value); toast(T('auth.passChanged')); location.hash = ''; boot(); } catch (x) { err.innerHTML = ''; err.append(el('div', { class: 'alert err', text: x.message })); busy(btn, false); }
        } }, el('h2', { text: T('auth.newPass') }), err, field(T('f.password'), pass, T('auth.passHint')), btn)));
    }

    // ---------- première configuration ----------
    function tradeChips(selected) {
        const set = new Set(selected || []);
        const box = el('div', { class: 'row', style: 'gap:8px' });
        TRADES.forEach((t) => {
            const b = el('button', { type: 'button', class: 'btn btn-sm ' + (set.has(t) ? 'btn-p' : 'btn-l'), text: T('trade.' + t), onclick: () => { set.has(t) ? set.delete(t) : set.add(t); b.className = 'btn btn-sm ' + (set.has(t) ? 'btn-p' : 'btn-l'); } });
            box.append(b);
        });
        box.get = () => Array.from(set);
        return box;
    }
    function onboardingView() {
        root.innerHTML = '';
        const name = input(P.company_name, { required: true }), trades = tradeChips(P.trades), form = select(P.legal_form, FORMS.map((f) => [f, T('form.' + f)]));
        const vat = select(P.vat_regime, [['franchise', T('vat.franchise')], ['assujetti', T('vat.assujetti')]]);
        const siret = input(P.siret, { inputmode: 'numeric', maxlength: 17 }), cp = input(P.postal_code, { inputmode: 'numeric', maxlength: 5 }), city = input(P.city), phone = input(P.phone, { type: 'tel' });
        form.onchange = () => { if (form.value !== 'micro' && vat.value === 'franchise') vat.value = 'assujetti'; };
        const btn = el('button', { class: 'btn btn-p btn-lg btn-block', text: T('onb.go') }), err = el('div');
        root.append(el('div', { class: 'wrap narrow', style: 'padding:30px 16px' }, el('form', { class: 'card pad-lg', onsubmit: async (e) => {
            e.preventDefault(); err.innerHTML = '';
            if (!trades.get().length) { err.append(el('div', { class: 'alert err', text: T('onb.pickTrade') })); return; }
            busy(btn, true);
            const slug = (name.value + '-' + (city.value || '')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36) || P.slug;
            const patch = { company_name: name.value.trim(), trades: trades.get(), legal_form: form.value, vat_regime: vat.value, siret: siret.value.trim(), postal_code: cp.value.trim(), city: city.value.trim(), phone: phone.value.trim(), lang: CD.lang };
            try {
                await CD.db('/profiles?id=eq.' + P.id, { method: 'PATCH', body: Object.assign({ slug }, patch) }).catch(() => CD.db('/profiles?id=eq.' + P.id, { method: 'PATCH', body: Object.assign({ slug: slug + '-' + P.id.slice(0, 4) }, patch) }));
                if (/^\d{14}$/.test(patch.siret.replace(/\s+/g, ''))) await verifySiret(patch.siret).catch(() => {});
                boot();
            } catch (x) { err.append(el('div', { class: 'alert err', text: x.message })); busy(btn, false); }
        } },
            el('h2', { text: T('onb.title') }), el('p', { class: 'muted', text: T('onb.sub') }), err,
            field(T('f.company'), name), field(T('f.trades'), trades),
            el('div', { class: 'grid g2' }, field(T('f.legalForm'), form), field(T('f.vat'), vat)),
            el('div', { class: 'grid g2' }, field('SIRET', siret), field(T('f.phone'), phone)),
            el('div', { class: 'grid g2' }, field(T('f.postal'), cp), field(T('f.city'), city)),
            btn)));
    }

    // ---------- premiers pas ----------
    // Exemple de chantier selon le métier, pour essayer l'estimation IA dès la première visite
    const SAMPLES = {
        plombier: "Remplacement d'un chauffe-eau électrique 200 L vertical dans un cellier, avec groupe de sécurité neuf et évacuation de l'ancien appareil.",
        chauffagiste: "Remplacement d'une chaudière gaz murale par une chaudière à condensation dans une maison de 100 m², avec désembouage du circuit.",
        climaticien: "Pose d'une climatisation réversible mono-split 3,5 kW dans un salon de 30 m², unité extérieure posée au sol à 5 m.",
        electricien: "Mise aux normes du tableau électrique d'un appartement de 60 m² : nouveau tableau 2 rangées, interrupteurs différentiels 30 mA, 8 circuits.",
        macon: "Construction d'un muret de clôture en parpaings de 12 m de long sur 1 m de haut, avec semelle de fondation et enduit.",
        peintre: "Peinture d'un salon de 25 m², murs et plafond : rebouchage, ponçage, sous-couche et 2 couches d'acrylique blanc mat.",
        plaquiste: "Création d'une cloison en plaques de plâtre BA13 de 4 m × 2,5 m avec isolation phonique et un bloc-porte.",
        carreleur: "Dépose de l'ancien sol et pose de carrelage 60×60 dans une cuisine de 15 m², plinthes comprises.",
        menuisier: "Remplacement de 3 fenêtres PVC double vitrage 120×135 cm en rénovation, avec pose et finitions intérieures.",
        charpentier: "Remplacement de 6 chevrons abîmés et traitement de la charpente d'un garage de 25 m².",
        couvreur: "Remplacement de 20 tuiles cassées et révision des faîtages sur une maison de plain-pied de 90 m².",
        facadier: "Nettoyage et ravalement d'une façade enduite de 80 m² avec traitement anti-mousse et peinture façade.",
        serrurier: "Remplacement d'une serrure 3 points sur porte d'entrée avec cylindre de sécurité et 5 clés.",
        vitrier: "Remplacement d'un double vitrage cassé de 100×120 cm sur une baie coulissante en aluminium.",
        solier: "Pose de parquet stratifié dans 2 chambres (28 m² au total) avec sous-couche et plinthes.",
        cuisiniste: "Pose d'une cuisine en kit de 3,5 m linéaires : meubles hauts et bas, plan de travail et raccordement de l'évier.",
        paysagiste: "Création d'une pelouse de 150 m² : préparation du sol, semis et arrosage intégré simple.",
        terrassier: "Terrassement pour une dalle de 30 m² : décapage, évacuation des terres et hérisson de 20 cm.",
        piscine: "Remplacement du liner d'une piscine 8 × 4 m et changement des pièces à sceller.",
        domotique: "Installation de 6 volets roulants connectés et d'une box domotique avec réglages sur smartphone.",
        ramoneur: "Ramonage d'un conduit de cheminée et d'un conduit de chaudière fioul, avec certificat.",
        demenageur: "Déménagement d'un T3 de 60 m² au 2e étage sans ascenseur, vers une maison à 25 km.",
        nettoyage: "Nettoyage de fin de chantier d'une maison neuve de 110 m², vitres comprises.",
        multiservices: "Montage de 4 meubles, pose de 3 étagères et remplacement de 2 robinets mitigeurs."
    };
    const DEFAULT_SAMPLE = "Rénovation d'une salle de bain de 6 m² : dépose de la baignoire, pose d'une douche à l'italienne, faïence et meuble vasque.";
    function sampleQuote() {
        const t = (P.trades || []).find((x) => SAMPLES[x]);
        return { client_name: T('ob.sampleClient'), client_city: P.city || '', description: t ? SAMPLES[t] : DEFAULT_SAMPLE, sample: true };
    }
    // Liste « Premiers pas » de l'accueil : disparaît quand tout est fait ou si l'artisan la masque
    function firstSteps(qs) {
        let hidden = false; try { hidden = localStorage.getItem('cd_ob_hide_' + P.id) === '1'; } catch (e) {}
        const steps = [
            { done: !!(P.siret && P.address && P.insurance), label: T('ob.profile'), href: '#settings', cta: T('ob.profileCta') },
            { done: !!P.logo_url, label: T('ob.logo'), href: '#settings', cta: T('ob.logoCta') },
            { done: qs.length > 0, label: T('ob.first'), href: '#new/exemple', cta: T('ob.firstCta') },
            { done: qs.some((q) => ['sent', 'accepted', 'refused'].includes(q.status)), label: T('ob.send'), href: qs[0] ? '#quote/' + qs[0].id : '#new/exemple', cta: T('ob.sendCta') }
        ];
        const n = steps.filter((x) => x.done).length;
        if (hidden || n === steps.length) return '';
        const box = el('div', { class: 'card', style: 'margin-bottom:18px' });
        box.append(
            el('div', { class: 'row between', style: 'gap:10px' }, el('h3', { style: 'margin:0', text: T('ob.title') }),
                el('button', { class: 'btn btn-g btn-sm', type: 'button', text: T('ob.hide'), onclick: () => { try { localStorage.setItem('cd_ob_hide_' + P.id, '1'); } catch (e) {} box.remove(); } })),
            el('div', { style: 'height:8px;border-radius:99px;background:#e2e8f0;overflow:hidden;margin:12px 0' }, el('div', { style: 'height:100%;background:#ea580c;width:' + Math.round(n / steps.length * 100) + '%' })),
            el('p', { class: 'small muted', style: 'margin:0 0 6px', text: T('ob.progress', { n, total: steps.length }) }),
            el('div', { class: 'list' }, steps.map((x) => el('div', { class: 'list-item', style: 'cursor:default' },
                el('div', { class: 'row', style: 'gap:10px' }, el('span', { class: 'pill ' + (x.done ? 'ok' : ''), 'aria-hidden': 'true' }, CD.icon(x.done ? 'check' : 'plus')),
                    el('span', { style: x.done ? 'text-decoration:line-through;color:#64748b' : 'font-weight:600', text: x.label })),
                x.done ? '' : el('a', { class: 'btn btn-l btn-sm', href: x.href, text: x.cta })))));
        return box;
    }

    // ---------- accueil ----------
    async function homeView() {
        const main = shell('home', el('h1', { text: T('home.hello', { name: P.company_name }) }));
        const stats = el('div', { class: 'grid g3', style: 'margin:18px 0' });
        main.append(el('div', { class: 'row', style: 'margin:6px 0 4px' }, el('a', { class: 'btn btn-p btn-lg', href: '#new' }, CD.icon('plus'), T('nav.new')), el('a', { class: 'btn btn-l', href: '#page' }, CD.icon('link'), T('home.share'))), stats);
        if (!P.siret_verified) main.append(el('div', { class: 'alert info row between', style: 'margin:14px 0 0;gap:10px' }, el('span', {}, CD.icon('lock'), ' ', T('si.banner')), el('a', { class: 'btn btn-l btn-sm', href: '#settings' }, T('si.bannerBtn'))));
        const dash = el('div', { class: 'card dash', style: 'margin-bottom:18px' });
        const recent = el('div', { class: 'card' }, el('h3', { text: T('home.recent') }), el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        const review = el('div');
        const lateBox = el('div'), stepsBox = el('div');
        main.append(ibanPendingBanner(), stepsBox, lateBox, dash, review, refTeaser(), recent);
        lateInvoices(lateBox);
        dashboard(dash);
        try {
            const month = new Date().toISOString().slice(0, 7);
            const [qs, rs] = await Promise.all([CD.db('/quotes?select=id,number,title,client_name,total_ht,status,created_at&order=created_at.desc&limit=6'), CD.db('/requests?select=id&status=eq.new')]);
            const lim = { trial: 60, essentiel: 40, pro: 400 }[access(P).plan] || 40;
            [[T('home.statQuotes'), qs.length >= 6 ? '6+' : qs.length], [T('home.statReq'), rs.length], [T('home.statAi'), (P.ai_month === month ? P.ai_used : 0) + ' / ' + lim]]
                .forEach(([k, v]) => stats.append(el('div', { class: 'card' }, el('div', { class: 'muted small', text: k }), el('div', { style: 'font-size:1.8rem;font-weight:800', text: v }))));
            recent.lastChild.remove();
            const fs = firstSteps(qs); if (fs) stepsBox.append(fs);
            if (!qs.length) recent.append(el('div', { class: 'empty' }, el('p', { text: T('home.noQuotes') }), el('a', { class: 'btn btn-p', href: '#new/exemple' }, CD.icon('sparkles'), T('ob.firstCta'))));
            qs.forEach((q) => recent.append(quoteItem(q)));
            reviewAsk(review, qs.length);
        } catch (e) { recent.lastChild.replaceWith(el('div', { class: 'alert err', text: e.message })); }
    }
    async function dashboard(box) {
        const head = el('div', { class: 'row between' }, el('h3', { style: 'margin:0' }, CD.icon('chart'), ' ', T('db.title')), el('span', { class: 'muted small', text: T('db.sub') }));
        if (!isPro()) {
            box.classList.add('locked');
            box.append(head, el('p', { class: 'muted', style: 'margin:10px 0 14px', text: T('db.locked') }), el('a', { class: 'btn btn-d btn-sm', href: '#billing' }, CD.icon('lock'), T('db.discover')));
            return;
        }
        box.append(head, el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        try {
            const now = new Date(), months = [];
            for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ key: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), label: d.toLocaleDateString(CD.lang, { month: 'short' }), q: 0, s: 0 }); }
            const since = new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString();
            const [qs, rs] = await Promise.all([CD.db('/quotes?select=total_ttc,status,created_at&created_at=gte.' + since + '&limit=5000'), CD.db('/requests?select=status&created_at=gte.' + since + '&limit=5000')]);
            const byKey = Object.fromEntries(months.map((m) => [m.key, m]));
            let pending = 0, acc = 0, decided = 0;
            qs.forEach((q) => {
                const m = byKey[String(q.created_at).slice(0, 7)], v = Number(q.total_ttc) || 0;
                if (m) { m.q += v; if (q.status === 'accepted') m.s += v; }
                if (q.status === 'sent') pending += v;
                if (q.status === 'accepted') acc++;
                if (['sent', 'accepted', 'refused'].includes(q.status)) decided++;
            });
            const cur = months[months.length - 1], won = rs.filter((r) => r.status === 'won').length;
            const kpi = (k, v, sub) => el('div', { class: 'kpi' }, el('div', { class: 'muted small', text: k }), el('div', { class: 'v', text: v }), sub ? el('div', { class: 'xs muted', text: sub }) : null);
            const max = Math.max(1, ...months.map((m) => m.q));
            const bars = el('div', { class: 'bars' }, months.map((m) => el('div', { class: 'bcol', title: m.label + ' · ' + T('db.legendQuoted') + ' ' + eur(m.q) + ' · ' + T('db.legendSigned') + ' ' + eur(m.s) },
                el('div', { class: 'bstack' }, el('div', { class: 'b q', style: 'height:' + Math.round(m.q / max * 100) + '%' }), el('div', { class: 'b s', style: 'height:' + Math.round(m.s / max * 100) + '%' })),
                el('div', { class: 'xs muted', text: m.label }))));
            box.lastChild.remove();
            box.append(el('div', { class: 'kpis' },
                kpi(T('db.signed'), eur(cur.s)), kpi(T('db.quoted'), eur(cur.q)), kpi(T('db.pending'), eur(pending)),
                kpi(T('db.rate'), decided ? Math.round(acc / decided * 100) + ' %' : '—'), kpi(T('db.requests'), String(rs.length), won + ' ' + T('db.won'))),
                bars, el('div', { class: 'legend xs muted' }, el('span', { class: 'lg q' }), T('db.legendQuoted'), el('span', { class: 'lg s' }), T('db.legendSigned')),
                decided ? '' : el('p', { class: 'hint', text: T('db.hint') }));
        } catch (e) { box.lastChild.replaceWith(el('div', { class: 'alert err', text: e.message })); }
    }

    // ---------- bibliothèque de prix ----------
    async function pricesView() {
        const list = el('div', { class: 'card' }, el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        const q = input('', { placeholder: T('pr.search'), type: 'search' });
        const nl = input('', { placeholder: T('q.label') }), nu = input('u', { style: 'width:80px' }), np = input('', { inputmode: 'decimal', placeholder: '0,00', style: 'width:110px' });
        const kinds = [['material', T('pr.material')], ['labor', T('pr.labor')], ['other', T('pr.other')]];
        const nk = select('material', kinds);
        const add = el('button', { class: 'btn btn-p', type: 'submit' }, CD.icon('plus'), T('pr.add'));
        const form = el('form', { class: 'card prform', style: 'margin-bottom:16px' }, el('div', { class: 'prrow' }, field(T('q.label'), nl), field(T('q.unit'), nu), field(T('q.pu'), np), field(T('pr.kind'), nk), el('div', { class: 'field' }, el('label', { class: 'f', html: '&nbsp;' }), add)));
        const count = el('span', { class: 'muted small' });
        shell('prices', el('h1', { text: T('nav.prices') }), el('p', { class: 'muted', text: T('pr.sub') }), form, el('div', { class: 'row between', style: 'margin-bottom:10px' }, el('div', { style: 'flex:1;max-width:340px' }, q), count), list);
        const cat = await loadCatalog(true);
        if (!cat.ready) { list.innerHTML = ''; list.append(el('div', { class: 'alert info', text: T('pr.notReady') })); form.classList.add('hidden'); return; }
        const num = (v) => Number(String(v).replace(',', '.')) || 0;
        const patch = (c, body) => CD.db('/catalog?id=eq.' + c.id, { method: 'PATCH', body: Object.assign(body, { updated_at: new Date().toISOString() }) }).then(() => { Object.assign(c, body); toast(T('saved')); }).catch((e) => toast(e.message));
        function draw() {
            list.innerHTML = '';
            const f = normLabel(q.value);
            const rows = CAT.filter((c) => !f || normLabel(c.label).includes(f));
            count.textContent = T('pr.count', { n: CAT.length });
            if (!rows.length) { list.append(el('div', { class: 'empty', text: T('pr.none') })); return; }
            rows.forEach((c) => {
                const k = select(c.kind, kinds); k.onchange = () => patch(c, { kind: k.value });
                list.append(el('div', { class: 'prrow item' },
                    el('input', { class: 'in', value: c.label, onchange: (e) => e.target.value.trim() && patch(c, { label: e.target.value.trim() }) }),
                    el('input', { class: 'in', value: c.unit, style: 'width:80px', onchange: (e) => patch(c, { unit: e.target.value.trim() || 'u' }) }),
                    el('input', { class: 'in', value: Number(c.unit_price), inputmode: 'decimal', style: 'width:110px', onchange: (e) => patch(c, { unit_price: num(e.target.value) }) }),
                    k,
                    el('button', { class: 'btn btn-g btn-sm', type: 'button', title: T('pr.delete'), 'aria-label': T('pr.delete'), onclick: async () => {
                        try { await CD.db('/catalog?id=eq.' + c.id, { method: 'DELETE' }); CAT.splice(CAT.indexOf(c), 1); draw(); } catch (e) { toast(e.message); }
                    } }, CD.icon('trash'))));
            });
        }
        q.oninput = draw;
        form.onsubmit = async (e) => {
            e.preventDefault();
            if (!nl.value.trim()) return nl.focus();
            busy(add, true);
            try {
                const body = { user_id: P.id, label: nl.value.trim(), unit: nu.value.trim() || 'u', unit_price: num(np.value), kind: nk.value };
                const ex = findCat(body.label);
                if (ex) await patch(ex, { unit: body.unit, unit_price: body.unit_price, kind: body.kind });
                else { const r = await CD.db('/catalog', { method: 'POST', body, headers: { Prefer: 'return=representation' } }); CAT.push(r[0]); CAT.sort((a, b) => a.label.localeCompare(b.label)); }
                nl.value = ''; np.value = ''; nl.focus(); draw();
            } catch (x) { toast(x.message); }
            busy(add, false);
        };
        draw();
    }

    const STATUS = { draft: '', sent: 'acc', accepted: 'ok', refused: 'bad' };
    function quoteItem(q) {
        return el('div', { class: 'list-item', onclick: () => { location.hash = 'quote/' + q.id; } },
            el('div', {}, el('div', { style: 'font-weight:700', text: (q.number || '') + ' · ' + (q.title || T('q.untitled')) }), el('div', { class: 'small muted', text: (q.client_name || '—') + ' · ' + new Date(q.created_at).toLocaleDateString() })),
            el('div', { class: 'row' }, el('span', { class: 'pill ' + (STATUS[q.status] || ''), text: T('status.' + q.status) }), el('b', { text: eur(q.total_ht) })));
    }

    // ---------- création / modification d'un devis ----------
    function editorView(existing, prefill) {
        const ex = existing || {}, d = ex.data || {};
        const main = shell(existing ? 'quotes' : 'new', el('h1', { text: existing ? T('q.edit') + ' ' + (ex.number || '') : T('nav.new') }));
        const a = access(P);
        // client
        const cName = input(ex.client_name || (prefill && prefill.client_name)), cEmail = input(ex.client_email || (prefill && prefill.client_email), { type: 'email' }),
            cPhone = input(ex.client_phone || (prefill && prefill.client_phone), { type: 'tel' }), cAddr = input(ex.client_address || (prefill && prefill.client_city));
        main.append(el('div', { class: 'card', style: 'margin-bottom:16px' }, el('h3', { text: T('q.client') }),
            el('div', { class: 'grid g2' }, field(T('f.clientName'), cName), field(T('f.email'), cEmail), field(T('f.phone'), cPhone), field(T('f.clientAddress'), cAddr))));
        // IA
        const desc = el('textarea', { class: 'in', placeholder: T('q.descPh') }); desc.value = (prefill && prefill.description) || '';
        if (prefill && prefill.sample) main.append(el('div', { class: 'alert info', style: 'margin-bottom:16px' }, CD.icon('sparkles'), ' ', T('ob.sampleHint')));
        const type = select('reno', [['reno', T('q.reno')], ['neuf', T('q.neuf')], ['depannage', T('q.depannage')]]);
        const gamme = select('Standard', [['Standard', T('q.std')], ['Haut de gamme', T('q.premium')]]);
        const site = input(prefill && prefill.client_city, { placeholder: T('q.sitePh') });
        const photoBox = el('div');
        const picker = CD.photoPicker(photoBox, 5);
        const aiBtn = el('button', { class: 'btn btn-d', type: 'button' }, CD.icon('sparkles'), T('q.analyze')), aiMsg = el('div');
        // dictée vocale (Pro)
        const micHint = el('div', { class: 'hint hidden', text: T('mic.listening') });
        const micBtn = el('button', { class: 'btn btn-l btn-sm mic', type: 'button' });
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        let rec = null, dog = null;
        const micIdle = () => { clearTimeout(dog); rec = null; micBtn.classList.remove('on'); micBtn.innerHTML = ''; micBtn.append(CD.icon(isPro() ? 'mic' : 'lock'), T('mic.start')); micHint.classList.add('hidden'); };
        const stopRec = (hard) => { const r = rec; if (!r) return; try { hard ? r.abort() : r.stop(); } catch (e) {} setTimeout(() => { if (rec === r) micIdle(); }, 1200); };
        micIdle();
        micBtn.onclick = () => {
            if (!isPro()) return toast(T('mic.pro'), 4500);
            if (!SR) return toast(T('mic.unsupported'), 6000);
            if (rec) return stopRec();
            const r = rec = new SR();
            r.lang = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', ar: 'ar-SA' }[CD.lang] || 'fr-FR';
            r.continuous = false; r.interimResults = true; r.maxAlternatives = 1;   // une phrase à la fois : fiable sur Android et iPhone
            const base = desc.value ? desc.value.replace(/\s*$/, ' ') : '';
            let done = '', started = false;
            const arm = (ms) => { clearTimeout(dog); dog = setTimeout(() => { if (!started) toast(T('mic.unsupported'), 6000); stopRec(!started); }, ms); };
            r.onstart = () => { started = true; arm(15000); };
            r.onresult = (ev) => {
                if (rec !== r) return;
                let live = '';
                for (let i = ev.resultIndex; i < ev.results.length; i++) { const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) done += t + ' '; else live += t; }
                desc.value = (base + done + live).replace(/[ \t]+/g, ' ');
                arm(6000);
            };
            r.onerror = (ev) => {
                if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') toast(T('mic.denied'), 6000);
                else if (ev.error === 'no-speech') toast(T('mic.noSpeech'), 4000);
                else if (ev.error !== 'aborted') toast(T('mic.unsupported'), 6000);
            };
            r.onend = () => { if (rec === r) micIdle(); };
            try { r.start(); micBtn.classList.add('on'); micBtn.innerHTML = ''; micBtn.append(CD.icon('stop'), T('mic.stop')); micHint.classList.remove('hidden'); arm(6000); }
            catch (e) { micIdle(); toast(T('mic.unsupported'), 6000); }
        };
        addEventListener('hashchange', () => stopRec(true), { once: true });
        const aiCard = el('div', { class: 'card', style: 'margin-bottom:16px' }, el('h3', { text: T('q.aiTitle') }), el('p', { class: 'muted small', text: T('q.aiSub') }),
            el('div', { class: 'field' }, el('div', { class: 'row between', style: 'margin-bottom:6px' }, el('label', { class: 'f', style: 'margin:0', text: T('q.desc') }), micBtn), desc, micHint), el('div', { class: 'grid g3' }, field(T('q.type'), type), field(T('q.range'), gamme), field(T('q.site'), site)),
            el('div', { class: 'field' }, el('label', { class: 'f', text: T('q.photos') }), a.plan === 'essentiel' ? el('div', { class: 'hint', text: T('q.photosPro') }) : photoBox),
            aiMsg, aiBtn);
        if (!existing) main.append(aiCard);
        // lignes
        let lines = (d.lines || (prefill && prefill.lines) || []).map((l) => Object.assign({}, l));
        let info = { summary: d.summary || (prefill && prefill.summary) || '', steps: d.steps || (prefill && prefill.steps) || [], assumptions: d.assumptions || [], photoFindings: d.photoFindings || (prefill && prefill.photoFindings) || [] };
        const title = input(ex.title || (prefill && prefill.title), { placeholder: T('q.titlePh') });
        const vatSel = select(String(d.vatRate != null ? d.vatRate : (isFranchise() ? 0 : P.default_vat_rate || 20)), isFranchise() ? [['0', T('vat.none')]] : [['20', '20 %'], ['10', '10 %'], ['5.5', '5,5 %'], ['0', '0 %']]);
        const validity = input(d.validityDays || P.quote_validity_days || 30, { type: 'number', min: 1, max: 365 });
        const startDate = input(d.startDate || '', { type: 'date' });
        const tbody = el('tbody'), tot = el('div');
        const summaryBox = el('div', { class: 'small muted' });
        const catList = el('datalist', { id: 'cat-list' });
        loadCatalog().then((c) => { c.forEach((x) => catList.append(el('option', { value: x.label }))); });
        function drawLines() {
            tbody.innerHTML = '';
            lines.forEach((l, i) => {
                const upd = (k, isNum) => (e) => { l[k] = isNum ? Number(String(e.target.value).replace(',', '.')) || 0 : e.target.value; if (k === 'unitPrice' && l.fromCatalog) { l.fromCatalog = false; e.target.closest('tr').querySelector('.in').classList.remove('cat-in'); } drawTotals(); };
                const pick = (e) => { const c = findCat(e.target.value); if (c) { l.label = c.label; l.unit = c.unit; l.unitPrice = Number(c.unit_price); l.fromCatalog = true; if (c.kind === 'labor') l.kind = 'labor'; drawLines(); } };
                tbody.append(el('tr', {},
                    el('td', {}, el('input', { class: 'in' + (l.fromCatalog ? ' cat-in' : ''), value: l.label, list: 'cat-list', title: l.fromCatalog ? T('pr.fromLib') : null, oninput: upd('label'), onchange: pick })),
                    el('td', { style: 'width:80px' }, el('input', { class: 'in', value: l.qty, inputmode: 'decimal', oninput: upd('qty', true) })),
                    el('td', { style: 'width:70px' }, el('input', { class: 'in', value: l.unit, oninput: upd('unit') })),
                    el('td', { style: 'width:100px' }, el('input', { class: 'in', value: l.unitPrice, inputmode: 'decimal', oninput: upd('unitPrice', true) })),
                    el('td', { class: 'r', id: 'lt' + i, text: eur(l.qty * l.unitPrice) }),
                    el('td', { class: 'acts' }, el('button', { class: 'btn btn-g btn-sm', type: 'button', title: T('pr.saveLine'), 'aria-label': T('pr.saveLine'), onclick: () => saveLineToCatalog(l) }, CD.icon('bookmark')),
                        el('button', { class: 'btn btn-g btn-sm', type: 'button', 'aria-label': T('remove'), onclick: () => { lines.splice(i, 1); drawLines(); } }, CD.icon('x')))));
            });
            drawTotals();
        }
        function drawTotals() {
            lines.forEach((l, i) => { const c = document.getElementById('lt' + i); if (c) c.textContent = eur(l.qty * l.unitPrice); });
            const t = CD.totals(lines, Number(vatSel.value));
            tot.innerHTML = '';
            tot.append(el('div', { class: 'sum-row' }, el('span', { text: T('t.ht') }), el('b', { text: eur(t.ht) })),
                isFranchise() ? el('div', { class: 'xs muted', text: T('vat.293b') }) : el('div', { class: 'sum-row' }, el('span', { text: T('t.vat') + ' ' + vatSel.value + ' %' }), el('span', { text: eur(t.vat) })),
                el('div', { class: 'sum-row tot' }, el('span', { text: isFranchise() ? T('t.total') : T('t.ttc') }), el('span', { text: eur(isFranchise() ? t.ht : t.ttc) })));
        }
        function drawSummary() {
            summaryBox.innerHTML = '';
            if (info.summary) summaryBox.append(el('p', { text: info.summary }));
            if (info.photoFindings.length) summaryBox.append(el('p', { html: '<b>' + T('q.photoFindings') + '</b>' }), el('ul', {}, info.photoFindings.map((s) => el('li', { text: s }))));
            if (info.assumptions.length) summaryBox.append(el('p', { html: '<b>' + T('q.assumptions') + '</b>' }), el('ul', {}, info.assumptions.map((s) => el('li', { text: s }))));
        }
        vatSel.onchange = drawTotals;
        const addLine = el('button', { class: 'btn btn-l btn-sm', type: 'button', onclick: () => { lines.push({ kind: 'other', label: '', qty: 1, unit: 'u', unitPrice: 0 }); drawLines(); } }, CD.icon('plus'), T('q.addLine'));
        const saveBtn = el('button', { class: 'btn btn-p btn-lg', type: 'button', text: T('q.save') });
        const linesCard = el('div', { class: 'card' + (lines.length || existing ? '' : ' hidden') },
            el('h3', { text: T('q.lines') }), field(T('q.title'), title), summaryBox, catList,
            el('div', { style: 'overflow-x:auto' }, el('table', { class: 'tbl' }, el('thead', {}, el('tr', {}, el('th', { text: T('q.label') }), el('th', { text: T('q.qty') }), el('th', { text: T('q.unit') }), el('th', { text: T('q.pu') }), el('th', { class: 'r', text: T('q.lineTotal') }), el('th'))), tbody)),
            el('div', { style: 'margin:10px 0 16px' }, addLine),
            el('div', { class: 'grid g3' }, field(T('f.vatRate'), vatSel), field(T('q.validity'), validity), field(T('q.start'), startDate)),
            tot, el('div', { class: 'row', style: 'margin-top:16px' }, saveBtn));
        main.append(linesCard);
        if (!existing) main.append(el('div', { class: 'center', style: 'margin-top:12px' }, el('button', { class: 'btn btn-g btn-sm', type: 'button', text: T('q.manual'), onclick: () => { linesCard.classList.remove('hidden'); if (!lines.length) { lines.push({ kind: 'labor', label: T('line.labor'), qty: 1, unit: 'h', unitPrice: Number(P.hourly_rate) || 50 }); drawLines(); } } })));
        drawLines(); drawSummary();

        aiBtn.onclick = async () => {
            aiMsg.innerHTML = '';
            if (desc.value.trim().length < 8 && !picker.get().length) { aiMsg.append(el('div', { class: 'alert err', text: T('err.describe') })); return; }
            busy(aiBtn, true, T('analyzing'));
            try {
                const est = await CD.api('analyze-devis', { description: desc.value.trim(), images: picker.get(), type: type.options[type.selectedIndex].text, investment: gamme.value, site: site.value, lang: CD.lang }, true);
                if (est.outOfScope) { aiMsg.append(el('div', { class: 'alert info', text: est.message })); return; }
                lines = CD.buildLines(est);
                info = { summary: est.summary, steps: est.steps, assumptions: est.assumptions, photoFindings: est.photoFindings };
                if (!title.value) title.value = est.title;
                if (!isFranchise()) vatSel.value = String(est.suggestedVatRate || P.default_vat_rate || 20);
                linesCard.classList.remove('hidden'); drawLines(); drawSummary();
                aiMsg.append(el('div', { class: 'alert ok', text: T('q.aiDone', { n: lines.length }) + (est.catalogUsed ? ' ' + T('pr.used', { n: est.catalogUsed }) : '') }));
                linesCard.scrollIntoView({ behavior: 'smooth' });
            } catch (e) {
                aiMsg.append(el('div', { class: 'alert err' }, e.message, e.status === 402 ? el('div', {}, el('a', { href: '#billing', text: T('trial.choose') })) : null));
            } finally { busy(aiBtn, false, T('q.analyze')); }
        };
        saveBtn.onclick = async () => {
            if (!lines.length) return toast(T('q.noLines'));
            busy(saveBtn, true);
            const t = CD.totals(lines, Number(vatSel.value));
            const row = { client_name: cName.value.trim(), client_email: cEmail.value.trim(), client_phone: cPhone.value.trim(), client_address: cAddr.value.trim(), title: title.value.trim(),
                data: { lines, vatRate: Number(vatSel.value), validityDays: Number(validity.value) || 30, startDate: startDate.value, summary: info.summary, steps: info.steps, assumptions: info.assumptions, photoFindings: info.photoFindings },
                total_ht: t.ht, total_ttc: isFranchise() ? t.ht : t.ttc, updated_at: new Date().toISOString() };
            try {
                let id = ex.id;
                if (id) await CD.db('/quotes?id=eq.' + id, { method: 'PATCH', body: row });
                else {
                    const number = await CD.db('/rpc/next_quote_number', { method: 'POST', body: {} });
                    const saved = await CD.db('/quotes', { method: 'POST', body: Object.assign({ user_id: P.id, number, request_id: prefill && prefill.request_id || null }, row), headers: { Prefer: 'return=representation' } });
                    id = saved[0].id;
                    if (prefill && prefill.request_id) CD.db('/requests?id=eq.' + prefill.request_id, { method: 'PATCH', body: { status: 'quoted' } }).catch(() => {});
                }
                toast(T('q.saved')); location.hash = 'quote/' + id;
            } catch (e) { toast(e.message, 5000); busy(saveBtn, false, T('q.save')); }
        };
    }
    async function editQuote(id) {
        try {
            const r = await CD.db('/quotes?id=eq.' + id + '&select=*');
            if (r[0] && r[0].signed_at) { toast(T('q.lockedEdit'), 6000); location.hash = 'quote/' + id; return; }
            editorView(r[0]);
        } catch (e) { toast(e.message); }
    }

    // ---------- liste et affichage des devis ----------
    async function quotesView() {
        const box = el('div', { class: 'card' }, el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        shell('quotes', el('div', { class: 'row between' }, el('h1', { text: T('nav.quotes') }), el('div', { class: 'row' }, el('a', { class: 'btn btn-l', href: '#invoices' }, CD.icon('receipt'), T('nav.invoices')), el('a', { class: 'btn btn-p', href: '#new' }, CD.icon('plus'), T('nav.new')))), box);
        try {
            const qs = await CD.db('/quotes?select=id,number,title,client_name,total_ht,status,created_at&order=created_at.desc&limit=200');
            box.innerHTML = '';
            if (!qs.length) box.append(el('div', { class: 'empty', text: T('home.noQuotes') }));
            qs.forEach((q) => box.append(quoteItem(q)));
        } catch (e) { box.innerHTML = ''; box.append(el('div', { class: 'alert err', text: e.message })); }
    }

    // Devis imprimable (toujours en français : document légal en France)
    const devisDoc = (q) => CD.devisDoc(q, P, { mark: docMark() });
    async function quoteView(id) {
        const main = shell('quotes', el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        try {
            const q = (await CD.db('/quotes?id=eq.' + id + '&select=*'))[0];
            if (!q) throw new Error(T('q.notFound'));
            main.innerHTML = ''; main.append(accessBanner() || '');
            const st = select(q.status || 'draft', ['draft', 'sent', 'accepted', 'refused'].map((s) => [s, T('status.' + s)]));
            st.style.width = 'auto'; st.disabled = !!q.signed_at;
            st.onchange = () => CD.db('/quotes?id=eq.' + id, { method: 'PATCH', body: { status: st.value } }).then(() => toast(T('saved'))).catch((e) => toast(e.message));
            const link = q.share_token ? location.origin + '/s/' + q.share_token : '';
            const msg = link ? T('q.signMsg', { name: q.client_name || '', number: q.number, title: q.title, total: eur(q.total_ttc), company: P.company_name, link })
                : T('q.mailBody', { name: q.client_name || '', number: q.number, title: q.title, total: eur(q.total_ttc), company: P.company_name });
            const mail = 'mailto:' + encodeURIComponent(q.client_email || '') + '?subject=' + encodeURIComponent('Devis ' + q.number + ' – ' + P.company_name) + '&body=' + encodeURIComponent(msg);
            const markSent = () => { if ((q.status || 'draft') === 'draft') { q.status = 'sent'; st.value = 'sent'; CD.db('/quotes?id=eq.' + id, { method: 'PATCH', body: { status: 'sent' } }).catch(() => {}); } };
            const linkIn = el('input', { class: 'in', value: link, readonly: true, onfocus: (e) => e.target.select() });
            const phone = String(q.client_phone || '').replace(/[^\d+]/g, '');
            const sharePanel = el('div', { class: 'card no-print hidden', style: 'margin-bottom:14px' }, el('label', { class: 'f', text: T('q.signLink') }),
                el('div', { class: 'row', style: 'gap:8px;flex-wrap:nowrap' }, linkIn, el('button', { class: 'btn btn-l btn-sm', onclick: async () => { try { await navigator.clipboard.writeText(link); } catch (e) { linkIn.select(); document.execCommand('copy'); } markSent(); toast(T('q.copied')); } }, CD.icon('copy'), T('q.copy'))),
                el('div', { class: 'row', style: 'margin-top:10px' },
                    el('a', { class: 'btn btn-l btn-sm', href: mail, onclick: markSent }, CD.icon('mail'), 'Email'),
                    el('a', { class: 'btn btn-l btn-sm', href: 'https://wa.me/' + (phone.startsWith('0') ? '33' + phone.slice(1) : phone.replace('+', '')) + '?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener', onclick: markSent }, CD.icon('phone'), 'WhatsApp'),
                    el('a', { class: 'btn btn-l btn-sm', href: 'sms:' + phone + '?&body=' + encodeURIComponent(msg), onclick: markSent }, CD.icon('mail'), 'SMS')));
            const invPanel = el('div', { class: 'card no-print hidden', style: 'margin-bottom:14px' });
            const invBtn = el('button', { class: 'btn btn-d btn-sm', onclick: () => { invPanel.classList.toggle('hidden'); if (!invPanel.dataset.on) { invPanel.dataset.on = '1'; invoicePanel(invPanel, q); } } }, CD.icon('receipt'), T('inv.create'));
            const signBtn = link && !q.signed_at && !q.declined_at ? el('button', { class: 'btn btn-d btn-sm', onclick: () => sharePanel.classList.toggle('hidden') }, CD.icon('pencil'), T('q.sendSign')) : '';
            main.append(el('div', { class: 'row between no-print', style: 'margin-bottom:14px' },
                el('a', { class: 'btn btn-g btn-sm', href: '#quotes' }, CD.icon('back', 'flip'), T('nav.quotes')),
                el('div', { class: 'row' }, st,
                    el('button', { class: 'btn btn-p btn-sm', onclick: async (e) => {
                        if (iosApp() && CD.quotePdf) {
                            const b = e.currentTarget; busy(b, true);
                            try { const name = CD.quotePdfName(q); await shareFile(name, await CD.quotePdf(q, P, { mark: docMark() }), 'application/pdf', T('q.pdfSaved', { name })); }
                            catch (err) { console.error(err); toast(T('q.pdfErr'), 6000); }
                            busy(b, false); return;
                        }
                        const o = document.title; document.title = 'Devis ' + q.number; print(); setTimeout(() => { document.title = o; }, 500);
                    } }, CD.icon('printer'), T('q.pdf')),
                    signBtn, invBtn,
                    el('a', { class: 'btn btn-l btn-sm', href: mail, onclick: markSent }, CD.icon('mail'), T('q.send')),
                    q.signed_at ? '' : el('a', { class: 'btn btn-l btn-sm', href: '#edit/' + id }, CD.icon('pencil'), T('q.editBtn')),
                    el('button', { class: 'btn btn-l btn-sm', onclick: async () => {
                        const number = await CD.db('/rpc/next_quote_number', { method: 'POST', body: {} });
                        const c = Object.assign({}, q); ['id', 'created_at', 'updated_at', 'verify_code', 'share_token', 'signed_at', 'signed_name', 'signed_ip', 'signature', 'signed_hash', 'declined_at', 'decline_reason'].forEach((k) => delete c[k]); c.number = number; c.status = 'draft';
                        const s = await CD.db('/quotes', { method: 'POST', body: c, headers: { Prefer: 'return=representation' } }); location.hash = 'quote/' + s[0].id;
                    } }, CD.icon('copy'), T('q.duplicate')),
                    q.signed_at ? '' : el('button', { class: 'btn btn-bad btn-sm', 'aria-label': T('q.delete'), onclick: async () => { if (!confirm(T('q.confirmDelete'))) return; await CD.db('/quotes?id=eq.' + id, { method: 'DELETE' }); location.hash = 'quotes'; } }, CD.icon('trash')))),
                sharePanel, invPanel,
                q.signed_at ? el('div', { class: 'alert ok no-print' }, CD.icon('check'), ' ', T('q.signedOn', { date: new Date(q.signed_at).toLocaleString(CD.lang === 'ar' ? 'fr-FR' : CD.lang), name: q.signed_name })) : '',
                q.declined_at ? el('div', { class: 'alert err no-print', text: T('q.declinedOn', { date: new Date(q.declined_at).toLocaleDateString('fr-FR') }) + (q.decline_reason ? ' — « ' + q.decline_reason + ' »' : '') }) : '',
                (!P.siret || !P.address || !P.insurance) ? el('div', { class: 'alert info no-print' }, T('q.missingInfo') + ' ', el('a', { href: '#settings', text: T('nav.settings') })) : '',
                docMark() ? el('div', { class: 'alert info no-print' }, T('wm.why', { wm: docMark(), how: P.siret_verified ? T('wm.howPlan') : T('wm.howSiret') }) + ' ', el('a', { href: P.siret_verified ? '#billing' : '#settings', text: P.siret_verified ? T('nav.billing') : T('nav.settings') })) : '',
                el('div', { html: devisDoc(q) }));
        } catch (e) { main.innerHTML = ''; main.append(el('div', { class: 'alert err', text: e.message })); }
    }

    // ---------- factures ----------
    const INV_PILL = { paid: 'ok', late: 'bad', issued: 'acc', cancelled: 'bad', credit: '' };
    const invState = (inv) => inv.kind === 'credit' ? 'credit' : inv.status === 'cancelled' ? 'cancelled' : inv.status === 'paid' ? 'paid' : CD.invoiceLate(inv) ? 'late' : 'issued';
    const isoDay = (dt) => new Date(dt.getTime() - dt.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    const dayFr = (x) => x ? new Date(String(x).slice(0, 10) + 'T12:00:00').toLocaleDateString(CD.lang === 'ar' ? 'fr-FR' : CD.lang) : '';
    function invoiceItem(inv) {
        const st = invState(inv);
        return el('div', { class: 'list-item', onclick: () => { location.hash = 'invoice/' + inv.id; } },
            el('div', {}, el('div', { style: 'font-weight:700', text: inv.number + ' · ' + (inv.title || '') }),
                el('div', { class: 'small muted', text: (inv.client_name || '—') + ' · ' + T(inv.kind === 'invoice' ? 'inv.full' : inv.kind === 'credit' ? 'inv.st.credit' : inv.kind === 'deposit' && (inv.data || {}).situation ? 'inv.situation' : 'inv.' + inv.kind) + ' · ' + (st === 'credit' ? T('inv.creditFor', { number: (inv.data || {}).creditOfNumber || '' }) : st === 'cancelled' ? T('inv.st.cancelled') : st === 'paid' ? T('inv.paidOn', { date: dayFr(inv.paid_at) }) : T('inv.dueOn', { date: inv.due_date ? dayFr(inv.due_date) : T('inv.onReceipt') })) })),
            el('div', { class: 'row' }, el('span', { class: 'pill ' + INV_PILL[st], text: T('inv.st.' + st) }), el('b', { style: st === 'cancelled' ? 'text-decoration:line-through;opacity:.6' : '', text: (st === 'credit' ? '− ' : '') + eur(CD.invoiceDue(inv)) })));
    }
    // Panneau « Facturer » d'un devis : facture complète, acompte ou solde
    async function invoicePanel(box, q) {
        box.append(el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        let existing = [];
        try { existing = await CD.db('/invoices?quote_id=eq.' + q.id + '&select=*&order=created_at.asc'); } catch (e) { box.innerHTML = ''; box.append(el('div', { class: 'alert err', text: e.message })); return; }
        box.innerHTML = '';
        const deposits = existing.filter((i) => i.kind === 'deposit' && i.status !== 'cancelled');
        // Ce qui est déjà facturé en acomptes / situations, par rapport au total HT du devis
        const d0 = q.data || {}, rate0 = P.vat_regime === 'franchise' ? 0 : Number(d0.vatRate) || 0;
        const baseHT = CD.totals((d0.lines || []).map((l) => ({ qty: Number(l.qty) || 0, unitPrice: Number(l.unitPrice) || 0 })), rate0).ht;
        const r2 = (n) => Math.round(n * 100) / 100;
        const depHT = r2(deposits.reduce((s, i) => s + (Number(i.total_ht) || 0), 0));
        const donePct = baseHT > 0 ? depHT / baseHT * 100 : 0, restHT = r2(Math.max(0, baseHT - depHT));
        const nSit = deposits.filter((i) => (i.data || {}).situation).length;
        const kind = select(deposits.length ? 'balance' : 'invoice', [['invoice', T('inv.full')], ['deposit', T('inv.deposit')], ['situation', T('inv.situation')], ['balance', T('inv.balance')]]);
        const mode = select('pct', [['pct', T('inv.modePct')], ['eur', T('inv.modeEur')]]);
        const modeField = field(T('inv.mode'), mode);
        const pct = input(Math.max(1, Math.min(30, Math.floor(99 - donePct))), { type: 'number', min: 1, max: 99, step: 1 });
        const pctField = field(T('inv.pct'), pct);
        const amt = input('', { type: 'number', min: 0.01, step: 0.01, inputmode: 'decimal' });
        const amtField = field(T(rate0 ? 'inv.amountHt' : 'inv.amount'), amt);
        const prog = input(Math.min(99, Math.round(donePct) + 30), { type: 'number', min: 1, max: 99, step: 1 });
        const progField = field(T('inv.progress'), prog);
        const pf = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
        const bar = baseHT > 0 ? el('div', { style: 'margin:4px 0 12px' },
            el('div', { style: 'height:8px;border-radius:99px;background:#e2e8f0;overflow:hidden' }, el('div', { style: 'height:100%;background:#ea580c;width:' + Math.min(100, donePct).toFixed(1) + '%' })),
            el('p', { class: 'hint', style: 'margin-top:6px', text: T('inv.billed', { done: eur(depHT), total: eur(baseHT), pct: pf(donePct), rest: eur(restHT) }) })) : '';
        const dueDef = P.invoice_due_days == null ? 30 : Number(P.invoice_due_days);
        const due = select(String([0, 15, 30, 45, 60].includes(dueDef) ? dueDef : 30), [['0', T('inv.onReceipt')], ['15', T('inv.days', { n: 15 })], ['30', T('inv.days', { n: 30 })], ['45', T('inv.days', { n: 45 })], ['60', T('inv.days', { n: 60 })]]);
        const svc = input(isoDay(new Date()), { type: 'date' });
        const go = el('button', { class: 'btn btn-p', type: 'button' }, CD.icon('receipt'), T('inv.issue'));
        const depTotal = deposits.reduce((s, i) => s + (Number(i.total_ttc) || 0), 0);
        const sync = () => {
            const dep = kind.value === 'deposit';
            modeField.style.display = dep ? '' : 'none';
            pctField.style.display = dep && mode.value === 'pct' ? '' : 'none';
            amtField.style.display = dep && mode.value === 'eur' ? '' : 'none';
            progField.style.display = kind.value === 'situation' ? '' : 'none';
        };
        kind.onchange = sync; mode.onchange = sync; sync();
        if (existing.length) box.append(el('label', { class: 'f', text: T('inv.existing') }), el('div', { class: 'list', style: 'margin-bottom:12px' }, existing.map(invoiceItem)));
        box.append(bar, el('div', { class: 'grid g2' }, field(T('inv.create'), kind), modeField, pctField, amtField, progField, field(T('inv.dueDays'), due), field(T('inv.serviceDate'), svc)),
            deposits.length && !bar ? el('p', { class: 'hint', text: T('inv.depositsDone', { total: eur(depTotal) }) }) : '',
            el('p', { class: 'hint', text: T('inv.issueWarn') }), go);
        go.onclick = async () => {
            const d = q.data || {}, franchise = P.vat_regime === 'franchise', rate = franchise ? 0 : Number(d.vatRate) || 0;
            let lines = (d.lines || []).map((l) => ({ label: l.label, qty: Number(l.qty) || 0, unit: l.unit || '', unitPrice: Number(l.unitPrice) || 0, kind: l.kind }));
            let deductions = [], prepaid = 0, extra = {};
            const ref = ' le devis ' + q.number + (q.title ? ' – ' + q.title : '');
            if (kind.value === 'deposit' || kind.value === 'situation') {
                const base = CD.totals(lines, rate).ht;
                let amount, label;
                if (kind.value === 'situation') {
                    const p = Number(prog.value);
                    if (!(p > donePct + 0.05 && p < 100)) return toast(T('inv.progressBad', { pct: pf(donePct) }), 6000);
                    amount = r2(base * p / 100 - depHT);
                    label = 'Situation de travaux n° ' + (nSit + 1) + ' – avancement cumulé ' + p + ' % sur' + ref + (depHT > 0 ? ' (déjà facturé : ' + pf(donePct) + ' %)' : '');
                    extra = { situation: nSit + 1, progress: p };
                } else if (mode.value === 'pct') {
                    const p = Number(pct.value);
                    if (!(p >= 1 && p <= 99)) return toast(T('inv.pctBad'));
                    amount = r2(base * p / 100);
                    label = 'Acompte de ' + p + ' % sur' + ref;
                    extra = { depositPct: p };
                } else {
                    amount = r2(Number(String(amt.value).replace(',', '.')));
                    if (!(amount > 0)) return toast(T('inv.amountBad'));
                    label = 'Acompte sur' + ref;
                }
                if (depHT + amount > base - 0.005) return toast(T('inv.overBill', { rest: eur(restHT) }), 7000);
                lines = [{ label, qty: 1, unit: '', unitPrice: amount, kind: 'deposit' }];
            } else if (kind.value === 'balance') {
                deductions = deposits.map((i) => ({ number: i.number, ht: Number(i.total_ht), vat: Number(i.total_vat), ttc: Number(i.total_ttc) }));
                prepaid = Math.round(depTotal * 100) / 100;
            }
            const storeKind = kind.value === 'situation' ? 'deposit' : kind.value;
            if (storeKind !== 'deposit' && existing.some((i) => ['invoice', 'balance'].includes(i.kind) && i.status !== 'cancelled') && !confirm(T('inv.already'))) return;
            const t = CD.totals(lines, rate);
            const days = Number(due.value), dueDate = days > 0 ? isoDay(new Date(Date.now() + days * 864e5)) : null;
            const body = {
                user_id: P.id, quote_id: q.id, kind: storeKind, due_date: dueDate, service_date: svc.value || null,
                client_name: q.client_name || '', client_email: q.client_email || '', client_phone: q.client_phone || '', client_address: q.client_address || '',
                title: q.title || '', total_ht: t.ht, total_vat: franchise ? 0 : t.vat, total_ttc: franchise ? t.ht : t.ttc, prepaid,
                data: { lines, vatRate: rate, quoteNumber: q.number, depositPct: extra.depositPct || null, situation: extra.situation || null, progress: extra.progress || null, deductions, seller: CD.sellerSnapshot(P) }
            };
            busy(go, true);
            try {
                const r = await CD.db('/invoices', { method: 'POST', body, headers: { Prefer: 'return=representation' } });
                if (q.status !== 'accepted' && !q.declined_at) CD.db('/quotes?id=eq.' + q.id, { method: 'PATCH', body: { status: 'accepted' } }).catch(() => {});
                location.hash = 'invoice/' + r[0].id;
            } catch (e) { toast(e.message); busy(go, false); }
        };
    }
    async function lateInvoices(box) {
        try {
            const list = await CD.db('/invoices?status=eq.issued&kind=neq.credit&due_date=lt.' + isoDay(new Date()) + '&select=total_ttc,prepaid&limit=1000');
            if (!list.length) return;
            const total = list.reduce((s, i) => s + CD.invoiceDue(i), 0);
            box.append(el('a', { class: 'alert err', href: '#invoices', style: 'display:flex;gap:8px;align-items:center;margin-bottom:14px;text-decoration:none' }, CD.icon('receipt'), T('inv.lateAlert', { n: list.length, total: eur(total) })));
        } catch (e) { /* table absente : rien à afficher */ }
    }
    async function invoicesView() {
        const main = shell('invoices', el('div', { class: 'row between' }, el('h1', { text: T('nav.invoices') }), el('a', { class: 'btn btn-l btn-sm', href: '#quotes' }, CD.icon('file'), T('nav.quotes'))),
            el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        try {
            const list = await CD.db('/invoices?select=*&order=created_at.desc&limit=500');
            main.lastChild.remove();
            if (!list.length) { main.append(el('div', { class: 'card empty', text: T('inv.empty') })); return; }
            const month = isoDay(new Date()).slice(0, 7);
            let open = 0, late = 0, paidMonth = 0;
            list.forEach((i) => { const st = invState(i), v = CD.invoiceDue(i); if (st === 'issued' || st === 'late') open += v; if (st === 'late') late += v; if (st === 'paid' && String(i.paid_at).slice(0, 7) === month) paidMonth += v; });
            const kpi = (k, v, cls) => el('div', { class: 'kpi' }, el('div', { class: 'muted small', text: k }), el('div', { class: 'v' + (cls ? ' ' + cls : ''), text: v }));
            const box = el('div', { class: 'list' });
            let filter = 'all';
            const draw = () => { box.innerHTML = ''; list.filter((i) => filter === 'all' || invState(i) === filter).forEach((i) => box.append(invoiceItem(i))); };
            const chip = (k, label) => el('button', { class: 'btn btn-sm ' + (k === filter ? 'btn-d' : 'btn-l'), type: 'button', text: label, onclick: (e) => { filter = k; e.target.parentNode.querySelectorAll('button').forEach((b) => { b.className = 'btn btn-sm ' + (b === e.target ? 'btn-d' : 'btn-l'); }); draw(); } });
            main.append(el('div', { class: 'kpis', style: 'grid-template-columns:repeat(3,1fr)' }, kpi(T('inv.toCollect'), eur(open)), kpi(T('inv.lateTotal'), eur(late), late ? 'bad' : ''), kpi(T('inv.paidMonth'), eur(paidMonth))),
                el('div', { class: 'row', style: 'margin-bottom:12px' }, chip('all', T('inv.all')), chip('issued', T('inv.st.issued')), chip('late', T('inv.st.late')), chip('paid', T('inv.st.paid')), chip('credit', T('inv.st.credit'))), box);
            draw();
        } catch (e) { main.lastChild.replaceWith(el('div', { class: 'alert err', text: e.message })); }
    }
    async function invoiceView(id) {
        const main = shell('invoices', el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        try {
            const inv = (await CD.db('/invoices?id=eq.' + id + '&select=*'))[0];
            if (!inv) throw new Error(T('q.notFound'));
            main.innerHTML = '';
            const st = invState(inv), due = CD.invoiceDue(inv);
            const vars = { name: inv.client_name || '', number: inv.number, title: inv.title, total: eur(due), company: (inv.data.seller || {}).company_name || P.company_name, date: inv.due_date ? dayFr(inv.due_date) : '',
                due: inv.due_date ? T('inv.dueText.date', { date: dayFr(inv.due_date) }) : T('inv.dueText.receipt') };
            const phone = String(inv.client_phone || '').replace(/[^\d+]/g, ''), wa = phone.startsWith('0') ? '33' + phone.slice(1) : phone.replace('+', '');
            const channels = (msg, subject, onUse) => el('div', { class: 'row', style: 'margin-top:10px' },
                el('a', { class: 'btn btn-l btn-sm', href: 'mailto:' + encodeURIComponent(inv.client_email || '') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(msg), onclick: onUse }, CD.icon('mail'), 'Email'),
                phone ? el('a', { class: 'btn btn-l btn-sm', href: 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener', onclick: onUse }, CD.icon('phone'), 'WhatsApp') : '',
                phone ? el('a', { class: 'btn btn-l btn-sm', href: 'sms:' + phone + '?&body=' + encodeURIComponent(msg), onclick: onUse }, CD.icon('mail'), 'SMS') : '');
            const sendPanel = el('div', { class: 'card no-print hidden', style: 'margin-bottom:14px' }, el('p', { class: 'hint', text: T('q.pdf') + ' → ' + T('inv.send') }), channels(T('inv.mailBody', vars), 'Facture ' + inv.number + ' – ' + vars.company));
            const remindPanel = el('div', { class: 'card no-print hidden', style: 'margin-bottom:14px' }, channels(T('inv.remindBody', vars), 'Relance – facture ' + inv.number, () => {
                CD.db('/invoices?id=eq.' + id, { method: 'PATCH', body: { reminders: (inv.reminders || 0) + 1, last_reminder_at: new Date().toISOString() } }).catch(() => {});
            }));
            const PM_FR = { transfer: 'Virement', check: 'Chèque', cash: 'Espèces', card: 'Carte bancaire' };
            const method = select('Virement', Object.entries(PM_FR).map(([k, fr]) => [fr, T('pm.' + k)]));
            method.style.width = 'auto';
            const correct = el('button', { class: 'btn btn-bad btn-sm', onclick: async (e) => {
                if (!confirm(T('inv.correctConfirm', { number: inv.number }))) return;
                busy(e.currentTarget, true);
                try {
                    await CD.db('/invoices', { method: 'POST', body: { user_id: P.id, kind: 'credit', title: inv.title, data: { creditOf: inv.id } }, headers: { Prefer: 'return=representation' } });
                    location.hash = 'correct/' + inv.id;
                } catch (err) { toast(err.message); busy(e.currentTarget, false); }
            } }, CD.icon('pencil'), T('inv.correct'));
            let related = '';
            if (st === 'cancelled') {
                try {
                    const cr = (await CD.db('/invoices?kind=eq.credit&data->>creditOf=eq.' + inv.id + '&select=id,number'))[0];
                    related = el('div', { class: 'alert err no-print', style: 'margin-bottom:14px' }, T('inv.cancelledBy', { number: cr ? cr.number : '' }) + ' ',
                        cr ? el('a', { href: '#invoice/' + cr.id, text: T('inv.seeCredit') }) : '', ' · ', el('a', { href: '#correct/' + inv.id, text: T('inv.newCorrected') }));
                } catch (e) { /* lien facultatif */ }
            } else if (st === 'credit') related = el('div', { class: 'alert info no-print', style: 'margin-bottom:14px' }, T('inv.creditFor', { number: (inv.data || {}).creditOfNumber || '' }) + ' ', el('a', { href: '#invoice/' + inv.data.creditOf, text: T('inv.seeInvoice') }));
            const payBox = st === 'credit' || st === 'cancelled' ? '' : st === 'paid'
                ? el('button', { class: 'btn btn-l btn-sm', onclick: async () => { await CD.db('/invoices?id=eq.' + id, { method: 'PATCH', body: { status: 'issued' } }); invoiceView(id); } }, T('inv.unpay'))
                : el('div', { class: 'row', style: 'gap:6px' }, method, el('button', { class: 'btn btn-p btn-sm', onclick: async () => { await CD.db('/invoices?id=eq.' + id, { method: 'PATCH', body: { status: 'paid', paid_at: new Date().toISOString(), payment_method: method.value } }); toast(T('saved')); invoiceView(id); } }, CD.icon('check'), T('inv.markPaid')));
            // Fichier XML à enregistrer (pas à afficher) : il est destiné au logiciel du comptable
            const saveFile = async (name, data, type, msg) => {
                const file = typeof File === 'function' ? new File([data], name, { type }) : null;
                if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /iphone|ipad|ipod|android/i.test(navigator.userAgent)) {
                    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
                }
                const a = el('a', { href: URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' })), download: name });
                document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
                toast(msg, 5000);
            };
            const xml = () => { const name = String(inv.number || 'facture').replace(/[^A-Za-z0-9._-]+/g, '_') + '_factur-x.xml'; return saveFile(name, CD.facturX(inv), 'application/xml', T('inv.xmlSaved', { name })); };
            const fxPdf = async (e) => {
                const b = e.currentTarget; busy(b, true);
                try {
                    if (!CD.facturXPdf) throw new Error('module');
                    const bytes = await CD.facturXPdf(inv, { mark: docMark() }), name = CD.facturXPdfName(inv);
                    await saveFile(name, bytes, 'application/pdf', T('inv.fxPdfSaved', { name }));
                } catch (err) { console.error(err); toast(T('inv.fxPdfErr'), 6000); }
                busy(b, false);
            };
            main.append(el('div', { class: 'row between no-print', style: 'margin-bottom:14px' },
                el('a', { class: 'btn btn-g btn-sm', href: '#invoices' }, CD.icon('back', 'flip'), T('nav.invoices')),
                el('div', { class: 'row' }, el('span', { class: 'pill ' + INV_PILL[st], text: T('inv.st.' + st) }),
                    el('button', { class: 'btn btn-p btn-sm', onclick: (e) => { if (iosApp() && CD.facturXPdf) return fxPdf(e); const o = document.title; document.title = 'Facture ' + inv.number; print(); setTimeout(() => { document.title = o; }, 500); } }, CD.icon('printer'), T('q.pdf')),
                    el('button', { class: 'btn btn-l btn-sm', onclick: () => sendPanel.classList.toggle('hidden') }, CD.icon('mail'), T('inv.send')),
                    st === 'issued' || st === 'late' ? el('button', { class: 'btn btn-l btn-sm', onclick: () => remindPanel.classList.toggle('hidden') }, CD.icon('mail'), T('inv.remind')) : '',
                    el('button', { class: 'btn btn-l btn-sm', title: T('inv.fxPdfHint'), onclick: fxPdf }, CD.icon('file'), T('inv.fxPdf')),
                    el('button', { class: 'btn btn-g btn-sm', title: T('inv.xmlHint'), onclick: xml }, T('inv.xml')),
                    inv.quote_id ? el('a', { class: 'btn btn-g btn-sm', href: '#quote/' + inv.quote_id }, T('inv.seeQuote')) : '',
                    st === 'credit' || st === 'cancelled' ? '' : correct)),
                related, sendPanel, remindPanel,
                el('div', { class: 'card no-print row between', style: 'margin-bottom:14px;gap:10px' }, el('div', { class: 'small muted', text: T('inv.locked') + (inv.reminders ? ' · ' + T('inv.reminded', { n: inv.reminders, date: dayFr(inv.last_reminder_at) }) : '') }), payBox),
                el('div', { html: CD.invoiceDoc(inv, { mark: docMark() }) }));
        } catch (e) { main.innerHTML = ''; main.append(el('div', { class: 'alert err', text: e.message })); }
    }

    // Facture corrigée après un avoir : tout le contenu de l'ancienne facture, modifiable
    async function correctView(oldId) {
        const main = shell('invoices', el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        try {
            const old = (await CD.db('/invoices?id=eq.' + oldId + '&select=*'))[0];
            if (!old) throw new Error(T('q.notFound'));
            const d = old.data || {}, franchise = P.vat_regime === 'franchise';
            main.innerHTML = '';
            const cName = input(old.client_name), cEmail = input(old.client_email, { type: 'email' }), cPhone = input(old.client_phone, { type: 'tel' }), cAddr = input(old.client_address), cSiren = input(old.client_siren, { inputmode: 'numeric', maxlength: 11 });
            const title = input(old.title);
            const vat = select(String(franchise ? 0 : d.vatRate || 20), franchise ? [['0', T('vat.franchise')]] : [['20', '20 %'], ['10', '10 %'], ['5.5', '5,5 %']]);
            const dueDef = P.invoice_due_days == null ? 30 : Number(P.invoice_due_days);
            const due = select(String([0, 15, 30, 45, 60].includes(dueDef) ? dueDef : 30), [['0', T('inv.onReceipt')], ['15', T('inv.days', { n: 15 })], ['30', T('inv.days', { n: 30 })], ['45', T('inv.days', { n: 45 })], ['60', T('inv.days', { n: 60 })]]);
            const svc = input(old.service_date || isoDay(new Date()), { type: 'date' });
            const lines = (d.lines || []).map((l) => Object.assign({}, l));
            const tbody = el('div'), totals = el('div', { class: 'row', style: 'justify-content:flex-end;font-weight:700;margin-top:10px' });
            const drawTotals = () => { const t = CD.totals(lines, franchise ? 0 : Number(vat.value)); totals.textContent = T('q.lineTotal') + ' : ' + eur(t.ht) + (franchise ? '' : ' · TTC : ' + eur(t.ttc)); };
            const draw = () => {
                tbody.innerHTML = '';
                lines.forEach((l, i) => {
                    const lab = input(l.label), q = input(l.qty, { type: 'number', step: 'any', min: 0, style: 'width:80px' }), u = input(l.unit, { style: 'width:70px' }), pu = input(l.unitPrice, { type: 'number', step: '0.01', style: 'width:110px' });
                    lab.oninput = () => { l.label = lab.value; }; u.oninput = () => { l.unit = u.value; };
                    q.oninput = () => { l.qty = Number(q.value) || 0; drawTotals(); }; pu.oninput = () => { l.unitPrice = Number(pu.value) || 0; drawTotals(); };
                    tbody.append(el('div', { class: 'row', style: 'gap:6px;flex-wrap:nowrap;margin-bottom:6px' }, lab, q, u, pu,
                        el('button', { class: 'btn btn-g btn-sm', type: 'button', 'aria-label': T('remove'), onclick: () => { lines.splice(i, 1); draw(); } }, CD.icon('x'))));
                });
                drawTotals();
            };
            vat.onchange = drawTotals;
            const go = el('button', { class: 'btn btn-p btn-lg', type: 'button' }, CD.icon('receipt'), T('inv.issueCorrected'));
            main.append(el('h1', { text: T('inv.correctTitle', { number: old.number }) }),
                el('div', { class: 'alert info', style: 'margin-bottom:14px', text: T('inv.correctHint', { number: old.number }) }),
                el('div', { class: 'card', style: 'margin-bottom:16px' }, el('h3', { text: T('q.client') }),
                    el('div', { class: 'grid g2' }, field(T('f.clientName'), cName), field(T('f.email'), cEmail), field(T('f.phone'), cPhone), field(T('f.clientAddress'), cAddr), field(T('inv.siren'), cSiren, T('inv.sirenHint')))),
                el('div', { class: 'card', style: 'margin-bottom:16px' }, field(T('q.title'), title),
                    el('label', { class: 'f', text: T('q.lines') + ' — ' + [T('q.label'), T('q.qty'), T('q.unit'), T('q.pu')].join(' · ') }), tbody,
                    el('button', { class: 'btn btn-l btn-sm', type: 'button', onclick: () => { lines.push({ label: '', qty: 1, unit: 'u', unitPrice: 0 }); draw(); } }, CD.icon('plus'), T('q.addLine')), totals,
                    el('div', { class: 'grid g3', style: 'margin-top:12px' }, field('TVA', vat), field(T('inv.dueDays'), due), field(T('inv.serviceDate'), svc))),
                el('p', { class: 'hint', text: T('inv.issueWarn') }),
                el('div', { class: 'row' }, go, el('a', { class: 'btn btn-g', href: '#invoices', text: T('inv.later') })));
            draw();
            go.onclick = async () => {
                const clean = lines.filter((l) => String(l.label || '').trim() && Number(l.qty) > 0);
                if (!clean.length) return toast(T('q.noLines'));
                const rate = franchise ? 0 : Number(vat.value), t = CD.totals(clean, rate);
                const days = Number(due.value);
                const prepaid = old.kind === 'balance' ? Number(old.prepaid) || 0 : 0;
                busy(go, true);
                try {
                    const r = await CD.db('/invoices', { method: 'POST', headers: { Prefer: 'return=representation' }, body: {
                        user_id: P.id, quote_id: old.quote_id, kind: old.kind, due_date: days > 0 ? isoDay(new Date(Date.now() + days * 864e5)) : null, service_date: svc.value || null,
                        client_name: cName.value.trim(), client_email: cEmail.value.trim(), client_phone: cPhone.value.trim(), client_address: cAddr.value.trim(), client_siren: cSiren.value.replace(/\s/g, ''),
                        title: title.value.trim(), total_ht: t.ht, total_vat: franchise ? 0 : t.vat, total_ttc: franchise ? t.ht : t.ttc, prepaid,
                        data: { lines: clean, vatRate: rate, quoteNumber: d.quoteNumber, depositPct: d.depositPct || null, situation: d.situation || null, progress: d.progress || null, deductions: old.kind === 'balance' ? d.deductions || [] : [], replaces: old.number, seller: CD.sellerSnapshot(P) } } });
                    location.hash = 'invoice/' + r[0].id;
                } catch (e) { toast(e.message); busy(go, false); }
            };
        } catch (e) { main.innerHTML = ''; main.append(el('div', { class: 'alert err', text: e.message })); }
    }

    // ---------- IBAN en attente (délai de sécurité de 72 h) ----------
    function ibanPendingBanner(inSettings) {
        if (!P || !P.iban_pending) return '';
        const until = new Date(new Date(P.iban_pending_at).getTime() + 72 * 3600e3).toLocaleString(CD.lang === 'ar' ? 'fr-FR' : CD.lang, { dateStyle: 'medium', timeStyle: 'short' });
        const cancel = el('button', { class: 'btn btn-bad btn-sm', type: 'button', onclick: async () => {
            try { await CD.db('/profiles?id=eq.' + P.id, { method: 'PATCH', body: { iban_pending: '' } }); P.iban_pending = ''; toast(T('iban.cancelled')); route(); } catch (e) { toast(e.message); }
        } }, T('iban.cancel'));
        return el('div', { class: 'alert ' + (inSettings ? 'info' : 'err'), style: 'margin:12px 0 14px' },
            el('div', { text: T('iban.pending', { iban: P.iban_pending, date: until }) }),
            el('div', { class: 'small', style: 'margin:6px 0 8px', text: T('iban.notYou') }), cancel);
    }

    // ---------- double authentification ----------
    function mfaLoginView(factor) {
        $('#logout').classList.remove('hidden');
        const code = input('', { inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 12, placeholder: '123456', style: 'font-size:1.4rem;letter-spacing:.3em;text-align:center' });
        code.addEventListener('input', () => { const v = code.value.replace(/\D/g, '').slice(0, 6); if (v !== code.value) code.value = v; });
        const go = el('button', { class: 'btn btn-p btn-lg', type: 'submit', text: T('mfa.verify') }), msg = el('div');
        root.innerHTML = '';
        root.append(el('div', { class: 'auth' }, el('form', { class: 'card', onsubmit: async (e) => {
            e.preventDefault(); msg.innerHTML = ''; busy(go, true);
            try { await CD.mfa.verifyAny(code.value); boot(); return; }
            catch (err) {
                const k = err.code === 'format' ? 'mfa.format' : err.status === 429 ? 'mfa.tooMany' : err.status === 401 || err.status === 403 ? 'err.session' : err.status === 422 || err.code === 'mfa_verification_failed' ? 'mfa.bad' : null;
                msg.append(el('div', { class: 'alert err', text: k ? T(k) : err.message }));
                if (k === 'mfa.bad') msg.append(el('div', { class: 'alert info', style: 'margin-top:8px' }, el('b', { text: T('mfa.helpTitle') }), el('ul', { style: 'margin:6px 0 0;padding-inline-start:18px' }, el('li', { text: T('mfa.help1') }), el('li', { text: T('mfa.help2') }), el('li', { text: T('mfa.help3') }))));
                busy(go, false, T('mfa.verify')); code.value = ''; code.focus();
            }
        } }, el('h1', { style: 'font-size:1.4rem' }, CD.icon('lock'), ' ', T('mfa.title')), el('p', { class: 'muted', text: T('mfa.loginHint') }), code, msg,
            el('div', { class: 'row', style: 'margin-top:12px' }, go, el('button', { class: 'btn btn-g', type: 'button', text: T('logout'), onclick: async () => { await CD.auth.signOut(); location.reload(); } })))));
        setTimeout(() => code.focus(), 50);
    }
    function securityCard(sec) {
        const box = el('div', {}, el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        const draw = async () => {
            box.innerHTML = '';
            let on = [];
            try { on = await CD.mfa.verified(); } catch (e) { box.append(el('div', { class: 'alert err', text: e.message })); return; }
            if (on.length) {
                box.append(el('div', { class: 'row between', style: 'gap:10px' }, el('div', {}, el('span', { class: 'pill ok' }, CD.icon('check'), T('mfa.on')), el('p', { class: 'hint', text: T('mfa.onHint') })),
                    el('button', { class: 'btn btn-l btn-sm', type: 'button', text: T('mfa.disable'), onclick: async () => {
                        if (!confirm(T('mfa.disableConfirm'))) return;
                        try { for (const f of on) await CD.mfa.unenroll(f.id); toast(T('mfa.disabled')); draw(); } catch (e) { toast(e.message); }
                    } })));
                return;
            }
            const start = el('button', { class: 'btn btn-d', type: 'button' }, CD.icon('lock'), T('mfa.enable'));
            box.append(el('p', { class: 'hint', text: T('mfa.why') }), start);
            start.onclick = async () => {
                busy(start, true);
                let f;
                try { f = await CD.mfa.enroll(); } catch (e) { toast(e.message); busy(start, false, T('mfa.enable')); return; }
                const code = input('', { inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, placeholder: '123456', style: 'max-width:160px;letter-spacing:.2em' });
                const ok = el('button', { class: 'btn btn-p', type: 'button', text: T('mfa.confirm') });
                box.innerHTML = '';
                box.append(el('ol', { style: 'padding-inline-start:18px;margin:0 0 10px' }, el('li', { text: T('mfa.step1') }), el('li', { text: T('mfa.step2') }), el('li', { text: T('mfa.step3') })),
                    el('div', { class: 'row', style: 'gap:16px;align-items:flex-start' },
                        (window.QR && f.totp.uri
                            // QR dessiné localement à partir de l'URI (l'image fournie par Supabase ne s'affiche pas partout)
                            ? el('div', { role: 'img', 'aria-label': 'QR code', html: window.QR.svg(f.totp.uri, 168), style: 'background:#fff;border-radius:10px;padding:6px;border:1px solid var(--line);line-height:0' })
                            : el('img', { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(String(f.totp.qr_code || '').replace(/^data:image\/svg\+xml;[^,]*,/, '')), alt: 'QR code', width: 180, height: 180, style: 'background:#fff;border-radius:10px;padding:6px;border:1px solid var(--line)' })),
                        el('div', {}, el('div', { class: 'small muted', text: T('mfa.manual') }), el('code', { style: 'word-break:break-all;font-size:.85rem', text: f.totp.secret }),
                            el('div', { class: 'row', style: 'margin-top:12px;gap:8px' }, code, ok))));
                ok.onclick = async () => {
                    busy(ok, true);
                    try { await CD.mfa.verify(f.id, code.value); toast(T('mfa.enabled'), 5000); draw(); }
                    catch (e) { toast(T('mfa.bad')); busy(ok, false, T('mfa.confirm')); }
                };
                setTimeout(() => code.focus(), 50);
            };
        };
        draw();
        return sec(T('mfa.section'), box);
    }

    // ---------- demandes clients ----------
    async function requestsView() {
        const box = el('div', { class: 'card' }, el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        shell('requests', el('h1', { text: T('nav.requests') }), el('p', { class: 'muted', text: T('req.sub') }), box);
        try {
            const rs = await CD.db('/requests?select=*&order=created_at.desc&limit=200');
            box.innerHTML = '';
            if (!rs.length) box.append(el('div', { class: 'empty' }, T('req.none') + ' ', el('a', { href: '#page', text: T('home.share') })));
            rs.forEach((r) => box.append(el('div', { class: 'list-item', onclick: () => { location.hash = 'request/' + r.id; } },
                el('div', {}, el('div', { style: 'font-weight:700', text: (r.estimate && r.estimate.title) || r.description.slice(0, 60) || '—' }),
                    el('div', { class: 'small muted', text: (r.client_name || r.client_email) + ' · ' + (r.client_city || '') + ' · ' + new Date(r.created_at).toLocaleString() })),
                el('div', { class: 'row' }, el('span', { class: 'pill ' + (r.status === 'new' ? 'acc' : r.status === 'won' ? 'ok' : ''), text: T('rs.' + r.status) }),
                    r.estimate && r.estimate.totalHt ? el('b', { text: eur(r.estimate.totalHt) }) : null))));
        } catch (e) { box.innerHTML = ''; box.append(el('div', { class: 'alert err', text: e.message })); }
    }
    async function requestView(id) {
        const main = shell('requests', el('div', { class: 'empty' }, el('span', { class: 'spin dk' })));
        try {
            const r = (await CD.db('/requests?id=eq.' + id + '&select=*'))[0];
            if (!r) throw new Error(T('q.notFound'));
            if (r.status === 'new') { CD.db('/requests?id=eq.' + id, { method: 'PATCH', body: { status: 'contacted' } }).then(countRequests).catch(() => {}); r.status = 'contacted'; }
            const e = r.estimate || {};
            const st = select(r.status, ['new', 'contacted', 'quoted', 'won', 'lost'].map((s) => [s, T('rs.' + s)])); st.style.width = 'auto';
            st.onchange = () => CD.db('/requests?id=eq.' + id, { method: 'PATCH', body: { status: st.value } }).then(() => toast(T('saved')));
            main.innerHTML = '';
            main.append(el('a', { class: 'btn btn-g btn-sm', href: '#requests' }, CD.icon('back', 'flip'), T('nav.requests')),
                el('div', { class: 'card', style: 'margin-top:12px' },
                    el('div', { class: 'row between' }, el('h2', { text: e.title || T('req.request') }), st),
                    e.kind === 'visit' ? el('span', { class: 'pill acc', text: T('req.visit') }) : null,
                    el('p', { class: 'muted small', text: new Date(r.created_at).toLocaleString() }),
                    el('div', { class: 'grid g2' },
                        el('div', {}, el('b', { text: T('q.client') }), el('div', { text: r.client_name || '—' }), el('div', {}, el('a', { href: 'mailto:' + r.client_email, text: r.client_email })),
                            r.client_phone ? el('div', {}, el('a', { href: 'tel:' + r.client_phone, text: r.client_phone })) : null, el('div', { text: r.client_city })),
                        el('div', {}, el('b', { text: T('req.estimate') }), el('div', { style: 'font-size:1.6rem;font-weight:800', text: e.totalHt ? eur(e.totalHt) + ' HT' : '—' }), e.investment ? el('div', { class: 'small muted', text: e.investment }) : null)),
                    el('h3', { style: 'margin-top:16px', text: T('q.desc') }), el('p', { style: 'white-space:pre-line', text: r.description || '—' }),
                    (e.photoFindings || []).length ? el('div', {}, el('b', { text: T('q.photoFindings') + ' (' + r.photos_count + ')' }), el('ul', {}, e.photoFindings.map((s) => el('li', { text: s })))) : null,
                    el('div', { class: 'row', style: 'margin-top:16px' },
                        el('button', { class: 'btn btn-p', onclick: () => editorView(null, { request_id: r.id, client_name: r.client_name, client_email: r.client_email, client_phone: r.client_phone, client_city: r.client_city,
                            description: r.description, title: e.title, summary: e.summary, steps: e.steps, photoFindings: e.photoFindings, lines: e.lines }) }, CD.icon('file'), T('req.makeQuote')),
                        r.client_phone ? el('a', { class: 'btn btn-l', href: 'tel:' + r.client_phone }, CD.icon('phone'), T('req.call')) : null,
                        el('a', { class: 'btn btn-l', href: 'mailto:' + r.client_email }, CD.icon('mail'), T('req.reply')))));
        } catch (x) { main.innerHTML = ''; main.append(el('div', { class: 'alert err', text: x.message })); }
    }

    // ---------- page client ----------
    function pageView() {
        const link = location.origin + '/p/' + P.slug;
        const slug = input(P.slug, { pattern: '[a-z0-9-]{3,40}' }), on = el('input', { type: 'checkbox' }); on.checked = P.public_page_enabled !== false;
        const color = input(P.accent_color || '#f97316', { type: 'color', style: 'height:46px;padding:4px' });
        const logoPrev = el('div'); let logo = P.logo_url || '';
        const drawLogo = () => { logoPrev.innerHTML = ''; if (logo) logoPrev.append(el('img', { src: logo, alt: '', style: 'max-height:60px;margin-top:8px' }), ' ', el('button', { class: 'btn btn-g btn-sm', type: 'button', text: T('remove'), onclick: () => { logo = ''; drawLogo(); } })); };
        const pro = access(P).plan !== 'essentiel';
        const logoIn = el('input', { type: 'file', accept: 'image/*', onchange: async (e) => { try { logo = await CD.compressImage(e.target.files[0], 360, 0.85); drawLogo(); } catch (x) { toast(T('photos.bad')); } } });
        const save = el('button', { class: 'btn btn-p', text: T('saveBtn') });
        const main = shell('page', el('h1', { text: T('nav.page') }), el('p', { class: 'muted', text: T('page.sub') }),
            el('div', { class: 'card', style: 'margin-bottom:16px' }, el('label', { class: 'f', text: T('page.link') }),
                el('div', { class: 'row' }, el('input', { class: 'in', value: link, readonly: true, style: 'flex:1;min-width:220px' }),
                    el('button', { class: 'btn btn-d', text: T('copy'), onclick: () => navigator.clipboard.writeText(link).then(() => toast(T('copied'))) }),
                    navigator.share ? el('button', { class: 'btn btn-l', text: T('share'), onclick: () => navigator.share({ title: P.company_name, url: link }).catch(() => {}) }) : null,
                    el('a', { class: 'btn btn-l', href: link, target: '_blank', text: T('page.open') })),
                el('p', { class: 'hint', text: T('page.tips') })),
            el('div', { class: 'card' }, el('label', { class: 'chk', style: 'margin-bottom:14px' }, on, el('span', { text: T('page.enabled') })),
                field(T('page.slug'), slug, T('page.slugHint')),
                pro ? el('div', { class: 'grid g2' }, field(T('page.color'), color), el('div', { class: 'field' }, el('label', { class: 'f', text: T('page.logo') }), logoIn, logoPrev)) : el('div', { class: 'hint', text: T('page.proBrand') }),
                save));
        drawLogo();
        save.onclick = async () => {
            const s = slug.value.trim().toLowerCase();
            if (!/^[a-z0-9-]{3,40}$/.test(s)) return toast(T('page.slugBad'));
            busy(save, true);
            try {
                const body = { slug: s, public_page_enabled: on.checked };
                if (pro) Object.assign(body, { accent_color: color.value, logo_url: logo });
                await CD.db('/profiles?id=eq.' + P.id, { method: 'PATCH', body });
                Object.assign(P, body); toast(T('saved')); pageView();
            } catch (e) { toast(/duplicate|unique/i.test(e.message) ? T('page.slugTaken') : e.message); busy(save, false, T('saveBtn')); }
        };
        return main;
    }

    // ---------- paramètres ----------
    function settingsView() {
        const F = {};
        const mk = (k, attrs) => (F[k] = input(P[k], attrs));
        const trades = tradeChips(P.trades);
        const form = select(P.legal_form, FORMS.map((f) => [f, T('form.' + f)])), vat = select(P.vat_regime, [['franchise', T('vat.franchise')], ['assujetti', T('vat.assujetti')]]);
        const vatRate = select(String(P.default_vat_rate || 20), [['20', '20 %'], ['10', '10 %'], ['5.5', '5,5 %']]);
        const terms = el('textarea', { class: 'in', style: 'min-height:70px' }); terms.value = P.payment_terms || '';
        const save = el('button', { class: 'btn btn-p btn-lg', text: T('saveBtn') });
        mk('siret', { inputmode: 'numeric', maxlength: 17 });
        const siretBox = el('div');
        function drawSiret() {
            siretBox.innerHTML = '';
            if (P.siret_verified) {
                F.siret.disabled = true; F.siret.value = P.siret;
                siretBox.append(el('label', { class: 'f' }, 'SIRET ', el('span', { class: 'pill ok' }, CD.icon('check'), T('si.ok'))), F.siret,
                    el('div', { class: 'hint', text: T('si.official', { name: P.siret_name || '' }) + ' · ' + T('si.lockedHint') }));
                return;
            }
            const vb = el('button', { class: 'btn btn-d', type: 'button' }, CD.icon('check'), T('si.verify')), msg = el('div');
            vb.onclick = async () => {
                msg.innerHTML = ''; busy(vb, true);
                try { await verifySiret(F.siret.value); toast(T('si.ok')); drawSiret(); }
                catch (e) { msg.append(el('div', { class: 'alert err', style: 'margin-top:8px', text: e.message })); busy(vb, false); }
            };
            siretBox.append(el('label', { class: 'f', text: 'SIRET' }), el('div', { class: 'row', style: 'gap:8px;flex-wrap:nowrap' }, F.siret, vb), el('div', { class: 'hint', text: T('si.why') }), msg);
        }
        drawSiret();
        const sec = (title, ...kids) => el('div', { class: 'card', style: 'margin-bottom:16px' }, el('h3', { text: title }), ...kids);
        shell('settings', el('h1', { text: T('nav.settings') }),
            el('div', { class: 'row m-only', style: 'margin-bottom:14px' }, el('a', { class: 'btn btn-l btn-sm', href: '#prices' }, CD.icon('tag'), T('nav.prices')), el('a', { class: 'btn btn-l btn-sm', href: '#billing' }, CD.icon('card'), T('nav.billing'))),
            sec(T('set.company'), el('div', { class: 'grid g2' }, field(T('f.company'), mk('company_name')), field(T('f.legalForm'), form), el('div', { class: 'field' }, siretBox), field(T('f.rcs'), mk('rcs_rm'), T('f.rcsHint')),
                field(T('f.vat'), vat), field(T('f.vatNumber'), mk('vat_number')), field(T('f.vatDefault'), vatRate), field(T('f.insurance'), mk('insurance'), T('f.insuranceHint')))),
            sec(T('set.contact'), el('div', { class: 'grid g2' }, field(T('f.address'), mk('address')), field(T('f.postal'), mk('postal_code')), field(T('f.city'), mk('city')), field(T('f.phone'), mk('phone', { type: 'tel' })),
                field(T('f.contactEmail'), mk('contact_email', { type: 'email' }), T('f.contactHint')), field(T('f.website'), mk('website')))),
            sec(T('f.trades'), trades),
            sec(T('set.pricing'), el('p', { class: 'hint', text: T('set.pricingHint') }), el('div', { class: 'grid g3' }, field(T('f.hourly'), mk('hourly_rate', { type: 'number', min: 0, step: '0.5', placeholder: 'IA' })),
                field(T('f.travel'), mk('travel_fee', { type: 'number', min: 0, placeholder: 'IA' })), field(T('f.radius'), mk('service_radius_km', { type: 'number', min: 1 })))),
            sec(T('set.quotes'), el('div', { class: 'grid g2' }, field(T('q.validity'), mk('quote_validity_days', { type: 'number', min: 1 })), field(T('f.mediator'), mk('mediator'), T('f.mediatorHint'))), field(T('f.terms'), terms)),
            sec(T('set.invoices'), el('div', { class: 'grid g2' }, field(T('f.iban'), mk('iban', { autocomplete: 'off', placeholder: 'FR76 …' }), T('iban.hint')), field(T('f.dueDays'), mk('invoice_due_days', { type: 'number', min: 0, max: 60 }), T('f.dueDaysHint'))), ibanPendingBanner(true)),
            el('div', { class: 'row' }, save),
            securityCard(sec),
            sec(T('set.account'), el('div', { class: 'row' },
                el('a', { class: 'btn btn-l', href: REVIEW_URL, target: '_blank', rel: 'noopener' }, CD.icon('star'), T('rv.settings')),
                el('button', { class: 'btn btn-l', text: T('set.changePass'), onclick: async () => { try { await CD.auth.recover(P.email); toast(T('auth.linkSent'), 5000); } catch (e) { toast(e.message); } } }),
                el('button', { class: 'btn btn-bad', text: T('set.delete'), onclick: async () => {
                    const c = prompt(T('set.deleteConfirm')); if (c !== 'SUPPRIMER') return;
                    try { await CD.api('account', { action: 'delete', confirm: 'SUPPRIMER' }, true); await CD.auth.signOut(); location.href = '/'; } catch (e) { toast(e.message); }
                } }))));
        save.onclick = async () => {
            busy(save, true);
            const n = (v) => v === '' ? null : Number(v);
            const body = { legal_form: form.value, vat_regime: vat.value, default_vat_rate: Number(vatRate.value), trades: trades.get(), payment_terms: terms.value.trim() };
            ['company_name', 'siret', 'rcs_rm', 'vat_number', 'insurance', 'address', 'postal_code', 'city', 'phone', 'contact_email', 'website', 'mediator', 'iban'].forEach((k) => { body[k] = F[k].value.trim(); });
            body.invoice_due_days = Math.min(60, Math.max(0, parseInt(F.invoice_due_days.value, 10) || 0));
            body.hourly_rate = n(F.hourly_rate.value); body.travel_fee = n(F.travel_fee.value);
            body.service_radius_km = n(F.service_radius_km.value) || 50; body.quote_validity_days = n(F.quote_validity_days.value) || 30;
            const ibanBefore = P.iban || '';
            try {
                await CD.db('/profiles?id=eq.' + P.id, { method: 'PATCH', body }); Object.assign(P, body);
                const fresh = (await CD.db('/profiles?select=*'))[0]; if (fresh) P = fresh;
                F.iban.value = P.iban || '';
                if (P.iban_pending && body.iban && body.iban.replace(/\s/g, '') !== ibanBefore.replace(/\s/g, '')) { toast(T('iban.pendingToast'), 7000); settingsView(); return; }
                toast(T('saved'));
            }
            catch (e) { toast(e.message); }
            busy(save, false, T('saveBtn'));
        };
    }

    // ---------- avis Trustpilot ----------
    // Proposé à tous les artisans actifs (au moins 3 devis), sans tenir compte de leur satisfaction :
    // les règles de Trustpilot interdisent de n'inviter que les clients contents.
    const REVIEW_URL = 'https://fr.trustpilot.com/evaluate/chronodevisia.fr';
    function reviewAsk(box, nQuotes) {
        let st = null; try { st = JSON.parse(localStorage.getItem('cdReview') || 'null'); } catch (e) {}
        if (nQuotes < 3 || (st && (st.done || Date.now() - st.later < 30 * 864e5))) return;
        const save = (v) => { try { localStorage.setItem('cdReview', JSON.stringify(v)); } catch (e) {} box.innerHTML = ''; };
        box.append(el('div', { class: 'card rvcard row between', style: 'margin-bottom:18px;gap:12px' },
            el('div', { class: 'row', style: 'gap:12px' }, el('span', { class: 'refic' }, CD.icon('star')),
                el('div', {}, el('strong', { text: T('rv.title') }), el('div', { class: 'muted small', text: T('rv.text') }))),
            el('div', { class: 'row', style: 'gap:8px' },
                el('a', { class: 'btn btn-p btn-sm', href: REVIEW_URL, target: '_blank', rel: 'noopener', text: T('rv.btn'), onclick: () => save({ done: Date.now() }) }),
                el('button', { class: 'btn btn-l btn-sm', type: 'button', text: T('rv.later'), onclick: () => save({ later: Date.now() }) }))));
    }

    // ---------- parrainage ----------
    function refTeaser() {
        return el('a', { class: 'card refcard row between', href: '#billing', style: 'margin-bottom:18px;text-decoration:none;color:inherit' },
            el('div', { class: 'row', style: 'gap:12px' }, el('span', { class: 'refic' }, CD.icon('gift')), el('div', {}, el('strong', { text: T('ref.title') }), el('div', { class: 'muted small', text: T('ref.teaser') }))),
            el('span', { class: 'btn btn-l btn-sm', text: T('ref.invite') }));
    }
    async function referralCard(box) {
        box.append(el('div', { class: 'row', style: 'gap:12px;margin-bottom:6px' }, el('span', { class: 'refic' }, CD.icon('gift')), el('h3', { style: 'margin:0', text: T('ref.title') })),
            el('p', { class: 'muted', style: 'margin:6px 0 12px', text: T('ref.how') }));
        try {
            const r = await CD.api('referral', {}, true);
            const msg = T('ref.msg', { link: r.link });
            const link = el('input', { class: 'in', readonly: true, value: r.link, onclick: (e) => e.target.select() });
            const enc = encodeURIComponent;
            box.append(el('div', { class: 'row', style: 'gap:8px;flex-wrap:nowrap' }, link,
                el('button', { class: 'btn btn-p', onclick: async () => { try { await navigator.clipboard.writeText(r.link); toast(T('copied')); } catch (e) { link.select(); } } }, CD.icon('copy'), T('copy'))),
                el('div', { class: 'row', style: 'gap:8px;margin-top:10px' },
                    el('a', { class: 'btn btn-l btn-sm', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + enc(msg) }, CD.icon('phone'), 'WhatsApp'),
                    el('a', { class: 'btn btn-l btn-sm', href: 'sms:?&body=' + enc(msg) }, CD.icon('phone-app'), 'SMS'),
                    el('a', { class: 'btn btn-l btn-sm', href: 'mailto:?subject=' + enc(T('ref.subject')) + '&body=' + enc(msg) }, CD.icon('mail'), 'Email'),
                    navigator.share ? el('button', { class: 'btn btn-l btn-sm', onclick: () => navigator.share({ title: 'ChronoDevis', text: msg }).catch(() => {}) }, CD.icon('link'), T('share')) : null),
                el('div', { class: 'grid g3 refstats', style: 'margin-top:14px' },
                    [[T('ref.sInvited'), r.invited], [T('ref.sConverted'), r.converted], [T('ref.sEarned'), r.earned + ' / ' + r.max]].map(([k, v]) =>
                        el('div', {}, el('div', { class: 'muted xs', text: k }), el('div', { style: 'font-size:1.4rem;font-weight:800' }, el('bdi', { dir: 'ltr', text: String(v) }))))),
                el('p', { class: 'muted xs', style: 'margin:12px 0 0', text: T('ref.rules') }));
        } catch (e) { box.append(el('div', { class: 'alert err', text: e.message })); }
    }

    // ---------- abonnement ----------
    async function billingView() {
        const a = access(P);
        let yearly = false;
        const plans = el('div', { class: 'grid g2', style: 'margin-top:16px' });
        const status = el('div', { class: 'card', style: 'margin-bottom:16px' });
        const launch = el('div'), refBox = el('div', { class: 'card', style: 'margin-top:18px' });
        shell('billing', el('h1', { text: T('nav.billing') }), status, launch,
            el('div', { class: 'tog' }, el('button', { class: 'on', text: T('monthly'), onclick: (e) => { yearly = false; tog(e.target); } }), el('button', { text: T('yearly') + ' -20 %', onclick: (e) => { yearly = true; tog(e.target); } })), plans, refBox);
        referralCard(refBox);
        if (!P.stripe_subscription_id) CD.api('billing', { action: 'status' }, true).then((st) => { if (st.launch) launch.append(el('div', { class: 'alert ok', style: 'margin-bottom:14px' }, CD.icon('sparkles'), ' ', T('launch.app'))); }).catch(() => {});
        function tog(b) { b.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); drawPlans(); }
        const PL = { essentiel: { m: 19, y: 182, f: ['plan.e1', 'plan.e2', 'plan.e5', 'plan.e3', 'plan.e4'] }, pro: { m: 39, y: 374, f: ['plan.p1', 'plan.p2', 'plan.p5', 'plan.p6', 'plan.p3', 'plan.p4'] } };
        function drawPlans() {
            plans.innerHTML = '';
            Object.entries(PL).forEach(([k, p]) => {
                const current = a.plan === k;
                const b = el('button', { class: 'btn btn-block ' + (k === 'pro' ? 'btn-p' : 'btn-d'), text: current ? T('plan.current') : T('plan.choose'), disabled: current });
                b.onclick = async () => { busy(b, true); try { const r = await CD.api('billing', { action: 'checkout', plan: k, interval: yearly ? 'year' : 'month' }, true); location.href = r.url; } catch (e) { toast(e.message, 5000); busy(b, false, T('plan.choose')); } };
                plans.append(el('div', { class: 'card pad-lg price' + (k === 'pro' ? ' best' : '') }, el('h3', { text: k === 'pro' ? 'Pro' : 'Essentiel' }),
                    el('div', {}, el('span', { class: 'amt', text: yearly ? p.y : p.m }), ' ', el('span', { class: 'muted small', text: yearly ? T('perYear') : T('perMonth') })),
                    el('ul', {}, p.f.map((x) => el('li', { text: T(x) }))), b));
            });
        }
        drawPlans();
        const label = a.plan === 'trial' ? T('trial.left', { n: a.days }) : a.ok ? T('plan.active', { plan: a.plan === 'pro' ? 'Pro' : 'Essentiel' }) : T('trial.over');
        status.append(...[el('h3', { text: label }),
            (P.current_period_end && a.ok && a.plan !== 'trial') ? el('p', { class: 'muted small', text: T('plan.renew', { date: new Date(P.current_period_end).toLocaleDateString() }) }) : null,
            P.stripe_customer_id ? el('button', { class: 'btn btn-l', text: T('plan.manage'), onclick: async (e) => { busy(e.target, true); try { location.href = (await CD.api('billing', { action: 'portal' }, true)).url; } catch (x) { toast(x.message); busy(e.target, false, T('plan.manage')); } } }) : null].filter(Boolean));
    }

    CD.installBanner();
    boot();
})();
