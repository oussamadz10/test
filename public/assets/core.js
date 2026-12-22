/* ChronoDevis – noyau JS commun : langue, Supabase (sans bibliothèque), photos, calculs, installation. */
(function () {
    'use strict';
    const CD = window.CD = window.CD || {};

    // ---------- parrainage : ?ref=CODE conservé 60 jours ----------
    CD.ref = (function () {
        try {
            const q = (new URLSearchParams(location.search).get('ref') || '').toUpperCase();
            if (/^[A-Z0-9]{4,12}$/.test(q)) localStorage.setItem('cdRef', JSON.stringify({ c: q, t: Date.now() }));
            const r = JSON.parse(localStorage.getItem('cdRef') || 'null');
            return r && Date.now() - r.t < 60 * 864e5 ? r.c : '';
        } catch (e) { return ''; }
    })();

    // ---------- langue ----------
    const LANGS = ['fr', 'en', 'es', 'ar'];
    CD.lang = (function () {
        const q = new URLSearchParams(location.search).get('lang');
        let l = q || (function () { try { return localStorage.getItem('cdLang'); } catch (e) { return null; } })() || document.documentElement.lang || (navigator.language || 'fr').slice(0, 2);
        return LANGS.includes(l) ? l : 'fr';
    })();
    CD.setLang = function (l) {
        if (!LANGS.includes(l)) return;
        try { localStorage.setItem('cdLang', l); } catch (e) {}
        CD.lang = l;
        document.documentElement.lang = l;
        document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
    };
    CD.T = function (key, vars) {
        const d = (CD.I18N && (CD.I18N[CD.lang] || CD.I18N.fr)) || {};
        let s = d[key] != null ? d[key] : ((CD.I18N && CD.I18N.fr && CD.I18N.fr[key]) != null ? CD.I18N.fr[key] : key);
        if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(vars[k]); });
        return s;
    };
    CD.applyI18n = function (root) {
        (root || document).querySelectorAll('[data-t]').forEach((el) => { el.textContent = CD.T(el.dataset.t); });
        (root || document).querySelectorAll('[data-tph]').forEach((el) => { el.placeholder = CD.T(el.dataset.tph); });
    };

    // ---------- petits utilitaires ----------
    CD.$ = (sel, root) => (root || document).querySelector(sel);
    CD.el = function (tag, attrs, ...kids) {
        const e = document.createElement(tag);
        Object.entries(attrs || {}).forEach(([k, v]) => {
            if (v == null || v === false) return;
            if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
            else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
        });
        kids.flat().forEach((c) => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
        return e;
    };
    // ---------- icônes (traits fins, style Lucide) ----------
    CD.ICONS = {"home": "<path d=\"M3 10.5 12 3l9 7.5\"/><path d=\"M5 9.5V21h14V9.5\"/><path d=\"M10 21v-6h4v6\"/>", "plus": "<path d=\"M12 5v14M5 12h14\"/>", "file": "<path d=\"M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z\"/><path d=\"M14 3v5h5M9 13h6M9 17h6\"/>", "inbox": "<path d=\"M22 12h-6l-2 3h-4l-2-3H2\"/><path d=\"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\"/>", "link": "<path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"/><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"/>", "settings": "<path d=\"M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6\"/>", "card": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>", "sparkles": "<path d=\"M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z\"/><path d=\"M19 15v4M17 17h4\"/>", "x": "<path d=\"M18 6 6 18M6 6l12 12\"/>", "back": "<path d=\"M19 12H5M12 19l-7-7 7-7\"/>", "printer": "<path d=\"M6 9V3h12v6\"/><rect x=\"3\" y=\"9\" width=\"18\" height=\"8\" rx=\"2\"/><path d=\"M6 14h12v7H6z\"/>", "mail": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"m3 7 9 6 9-6\"/>", "pencil": "<path d=\"M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z\"/>", "trash": "<path d=\"M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6\"/>", "phone": "<path d=\"M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z\"/>", "camera": "<path d=\"M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z\"/><circle cx=\"12\" cy=\"13\" r=\"3.5\"/>", "image": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"9\" cy=\"9\" r=\"2\"/><path d=\"m21 15-5-5L5 21\"/>", "check": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m8 12 3 3 5-6\"/>", "wrench": "<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z\"/>", "building": "<rect x=\"4\" y=\"2\" width=\"16\" height=\"20\" rx=\"1\"/><path d=\"M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01\"/>", "phone-app": "<rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\"/><path d=\"M11 18h2\"/>", "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z\"/>", "copy": "<rect x=\"9\" y=\"9\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1\"/>", "mic": "<rect x=\"9\" y=\"2\" width=\"6\" height=\"12\" rx=\"3\"/><path d=\"M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8\"/>", "stop": "<rect x=\"6\" y=\"6\" width=\"12\" height=\"12\" rx=\"2\"/>", "tag": "<path d=\"M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z\"/><circle cx=\"7.5\" cy=\"7.5\" r=\"1.2\"/>", "chart": "<path d=\"M3 3v18h18\"/><path d=\"M7 16v-4M12 16V8M17 16v-7\"/>", "lock": "<rect x=\"4\" y=\"11\" width=\"16\" height=\"10\" rx=\"2\"/><path d=\"M8 11V7a4 4 0 0 1 8 0v4\"/>", "search": "<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"m20 20-3.5-3.5\"/>", "bookmark": "<path d=\"M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\"/><path d=\"M12 7v6M9 10h6\"/>", "receipt": "<path d=\"M6 2h12v19l-3-2-3 2-3-2-3 2z\"/><path d=\"M9 7h6M9 11h6M9 15h3\"/>", "star": "<path d=\"M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z\"/>", "gift": "<rect x=\"3\" y=\"8\" width=\"18\" height=\"4\" rx=\"1\"/><path d=\"M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5\"/>"};
    CD.icon = function (name, cls) {
        const s = document.createElement('span'); s.className = 'i' + (cls ? ' ' + cls : ''); s.setAttribute('aria-hidden', 'true');
        s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (CD.ICONS[name] || '') + '</svg>';
        return s;
    };
    CD.eur = (n) => Number(n || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
    CD.toast = function (msg, ms) {
        const t = CD.el('div', { class: 'toast', role: 'status', text: msg });
        document.body.append(t); setTimeout(() => t.remove(), ms || 3200);
    };
    CD.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // ---------- configuration et Supabase ----------
    let cfgP = null;
    CD.config = () => cfgP || (cfgP = fetch('/api/config').then((r) => r.json()).catch(() => ({})));
    const SKEY = 'cdSession';
    CD.session = (function () { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } })();
    function saveSession(s) {
        CD.session = s ? { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || (Math.floor(Date.now() / 1000) + (s.expires_in || 3600)), user: s.user || (CD.session && CD.session.user) } : null;
        try { s ? localStorage.setItem(SKEY, JSON.stringify(CD.session)) : localStorage.removeItem(SKEY); } catch (e) {}
    }
    // ---------- anti-robot Cloudflare Turnstile (actif seulement si TURNSTILE_SITE_KEY est configurée) ----------
    // Widget invisible : il n'apparaît (en bas de l'écran) que si Cloudflare a un doute.
    CD.captcha = (function () {
        let loading = null, box = null, wid = null;
        function load() {
            if (loading) return loading;
            loading = new Promise((resolve, reject) => {
                window.__cdTs = () => resolve();
                const sc = document.createElement('script');
                sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__cdTs&render=explicit';
                sc.async = true; sc.onerror = () => { loading = null; reject(new Error('captcha')); };
                document.head.append(sc);
            });
            return loading;
        }
        async function token() {
            const c = await CD.config();
            if (!c.turnstileSiteKey) return null;
            try { await load(); } catch (e) { return null; }
            if (!box) {
                box = document.createElement('div');
                box.setAttribute('style', 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10000');
                document.body.append(box);
            }
            return new Promise((resolve) => {
                let settled = false;
                const done = (t) => { if (settled) return; settled = true; clearTimeout(timer); resolve(t || null); };
                const timer = setTimeout(() => done(null), 45000);
                try { if (wid !== null) window.turnstile.remove(wid); } catch (e) {}
                wid = window.turnstile.render(box, {
                    sitekey: c.turnstileSiteKey, appearance: 'interaction-only', action: 'form',
                    callback: done, 'error-callback': () => done(null), 'expired-callback': () => done(null), 'timeout-callback': () => done(null)
                });
            });
        }
        return { token };
    })();
    const CAPTCHA_AUTH = /^\/(signup|token\?grant_type=password|recover|resend)/;
    async function authFetch(path, body, opts) {
        const c = await CD.config();
        if (!c.supabaseUrl) throw new Error(CD.T('err.notConfigured'));
        if (body && c.turnstileSiteKey && CAPTCHA_AUTH.test(path)) {
            const t = await CD.captcha.token();
            if (t) body = Object.assign({}, body, { gotrue_meta_security: { captcha_token: t } });
        }
        const r = await fetch(c.supabaseUrl + '/auth/v1' + path, {
            method: (opts && opts.method) || 'POST',
            headers: Object.assign({ apikey: c.supabaseAnonKey, 'Content-Type': 'application/json' }, (opts && opts.token) ? { Authorization: 'Bearer ' + opts.token } : {}),
            body: body ? JSON.stringify(body) : undefined
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { const e = new Error(j.error_description || j.msg || j.message || ('Erreur ' + r.status)); e.status = r.status; e.code = j.error_code || j.code || ''; throw e; }
        return j;
    }
    CD.auth = {
        async signUp(email, password, meta) {
            const j = await authFetch('/signup?redirect_to=' + encodeURIComponent(location.origin + '/app/'), { email, password, data: meta || {} });
            if (j.access_token) saveSession(j);
            return j;
        },
        // Connexion Google / Apple : redirection vers Supabase, retour sur /app/#access_token=...
        async oauth(provider) { const c = await CD.config(); location.href = c.supabaseUrl + '/auth/v1/authorize?provider=' + provider + '&redirect_to=' + encodeURIComponent(location.origin + '/app/'); },
        async providers() {
            try { const c = await CD.config(); const r = await fetch(c.supabaseUrl + '/auth/v1/settings', { headers: { apikey: c.supabaseAnonKey } }); const j = await r.json(); return (j && j.external) || {}; }
            catch (e) { return {}; }
        },
        async signIn(email, password) { const j = await authFetch('/token?grant_type=password', { email, password }); saveSession(j); return j; },
        async resend(email) { return authFetch('/resend?redirect_to=' + encodeURIComponent(location.origin + '/app/'), { type: 'signup', email }); },
        async recover(email) { return authFetch('/recover?redirect_to=' + encodeURIComponent(location.origin + '/app/'), { email }); },
        async updatePassword(password) { return authFetch('/user', { password }, { method: 'PUT', token: await CD.token() }); },
        async signOut() { try { await authFetch('/logout', null, { token: CD.session && CD.session.access_token }); } catch (e) {} saveSession(null); },
        // lien reçu par email (confirmation ou mot de passe oublié) : #access_token=...&refresh_token=...
        fromHash() {
            const h = new URLSearchParams(location.hash.replace(/^#/, ''));
            if (!h.get('access_token')) return h.get('error_description') ? { error: h.get('error_description') } : null;
            saveSession({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: Number(h.get('expires_in')) || 3600 });
            history.replaceState(null, '', location.pathname + location.search);
            return { type: h.get('type') };
        }
    };
    // ---------- double authentification (TOTP, Supabase MFA) ----------
    CD.mfa = {
        aal() {
            try { const p = (CD.session && CD.session.access_token || '').split('.')[1]; return JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/'))).aal || 'aal1'; }
            catch (e) { return 'aal1'; }
        },
        async factors() { const u = await authFetch('/user', null, { method: 'GET', token: await CD.token() }); return (u.factors || []).filter((f) => f.factor_type === 'totp'); },
        async verified() { return (await this.factors()).filter((f) => f.status === 'verified'); },
        async enroll() {
            for (const f of await this.factors()) if (f.status !== 'verified') { try { await authFetch('/factors/' + f.id, null, { method: 'DELETE', token: await CD.token() }); } catch (e) {} }
            return authFetch('/factors', { factor_type: 'totp', friendly_name: 'ChronoDevis ' + new Date().toISOString().slice(0, 16) }, { token: await CD.token() });
        },
        async verify(factorId, code) {
            const tok = await CD.token();
            const ch = await authFetch('/factors/' + factorId + '/challenge', {}, { token: tok });
            const j = await authFetch('/factors/' + factorId + '/verify', { challenge_id: ch.id, code: String(code).replace(/\D/g, '') }, { token: tok });
            if (j.access_token) saveSession(j);
            return j;
        },
        // Connexion : essaie le code sur chaque facteur vérifié, du plus récent au plus ancien
        // (cas d'un compte qui a plusieurs entrées « ChronoDevis » dans l'application d'authentification)
        async verifyAny(code) {
            code = String(code || '').replace(/\D/g, '');
            if (code.length !== 6) { const e = new Error('format'); e.code = 'format'; throw e; }
            const list = (await this.verified()).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 5);
            let last = null;
            for (const f of list) {
                try { return await this.verify(f.id, code); }
                catch (e) { last = e; if (e.code !== 'mfa_verification_failed' && e.status !== 422) throw e; }
            }
            throw last || new Error('no factor');
        },
        async unenroll(factorId) { const j = await authFetch('/factors/' + factorId, null, { method: 'DELETE', token: await CD.token() }); return j; },
        // Session à confirmer par code ? (facteur vérifié mais session de niveau 1)
        async needed() { if (this.aal() === 'aal2') return null; const v = await this.verified(); return v.length ? v[0] : null; }
    };
    CD.token = async function () {
        const s = CD.session;
        if (!s) return null;
        if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
        try { const j = await authFetch('/token?grant_type=refresh_token', { refresh_token: s.refresh_token }); saveSession(j); return j.access_token; }
        catch (e) { saveSession(null); return null; }
    };
    CD.db = async function (path, opts) {
        const c = await CD.config(), tok = await CD.token();
        if (!tok) throw Object.assign(new Error(CD.T('err.session')), { code: 'auth' });
        const r = await fetch(c.supabaseUrl + '/rest/v1' + path, {
            method: (opts && opts.method) || 'GET',
            headers: Object.assign({ apikey: c.supabaseAnonKey, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, (opts && opts.headers) || {}),
            body: opts && opts.body !== undefined ? JSON.stringify(opts.body) : undefined
        });
        const t = await r.text();
        if (r.status === 401) { saveSession(null); throw Object.assign(new Error(CD.T('err.session')), { code: 'auth' }); }
        if (!r.ok) { let m = t; try { const j = JSON.parse(t); m = j.message || j.hint || t; } catch (e) {} throw new Error(m); }
        return t ? JSON.parse(t) : null;
    };
    CD.api = async function (path, body, needAuth) {
        const headers = { 'Content-Type': 'application/json' };
        if (needAuth) { const tok = await CD.token(); if (tok) headers.Authorization = 'Bearer ' + tok; }
        else if (/^(analyze-devis|request|report)$/.test(path)) {
            const t = await CD.captcha.token();
            if (t) body = Object.assign({}, body, { cfToken: t });
        }
        const r = await fetch('/api/' + path, { method: 'POST', headers, body: JSON.stringify(body || {}) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error(j.error || ('Erreur ' + r.status)), { status: r.status, code: j.code });
        return j;
    };

    CD.FORM_LABEL = { micro: 'Micro-entreprise', ei: 'Entreprise individuelle', eurl: 'EURL', sarl: 'SARL', sasu: 'SASU', sas: 'SAS', sa: 'SA', scop: 'SCOP', autre: '—' };
    // Devis imprimable (toujours en français). opts.mark = filigrane éventuel
    CD.devisDoc = function (q, P, opts) {
        opts = opts || {}; const eur = CD.eur, FORM_LABEL = CD.FORM_LABEL;
        const d = q.data || {}, lines = d.lines || [], franchise = P.vat_regime === 'franchise';
        const t = CD.totals(lines, franchise ? 0 : d.vatRate);
        const created = new Date(q.created_at || Date.now());
        const until = new Date(created.getTime() + (d.validityDays || 30) * 864e5);
        const f = (x) => x ? CD.esc(x) : '';
        const co = [f(P.address), [f(P.postal_code), f(P.city)].filter(Boolean).join(' ')].filter(Boolean).join('<br>');
        const ids = [P.siret ? 'SIRET ' + f(P.siret) : '', P.rcs_rm ? f(P.rcs_rm) : '', P.vat_regime === 'assujetti' && P.vat_number ? 'TVA ' + f(P.vat_number) : ''].filter(Boolean).join(' · ');
        const rows = lines.map((l) => `<tr><td>${f(l.label)}</td><td class="r">${(Number(l.qty) || 0).toLocaleString('fr-FR')} ${f(l.unit)}</td><td class="r">${eur(l.unitPrice)}</td><td class="r">${eur((Number(l.qty) || 0) * (Number(l.unitPrice) || 0))}</td></tr>`).join('');
        const steps = (d.steps || []).length ? `<p style="margin-top:12px"><b>Détail de l'intervention</b></p><ol style="margin:4px 0 0;padding-inline-start:18px">${d.steps.map((s) => '<li>' + f(s) + '</li>').join('')}</ol>` : '';
        const vatRows = franchise ? `<tr><td colspan="2" style="font-size:10.5px">TVA non applicable, art. 293 B du CGI</td></tr>` : `<tr><td>TVA ${String(Number(d.vatRate) || 0).replace('.', ',')} %</td><td class="r">${eur(t.vat)}</td></tr>`;
        const reduced = !franchise && (Number(d.vatRate) === 10 || Number(d.vatRate) === 5.5) ? '<p>Taux réduit de TVA applicable sous réserve de la remise par le client de l\'attestation simplifiée prévue à l\'article 279-0 bis du CGI (travaux dans un logement achevé depuis plus de 2 ans).</p>' : '';
        const mark = opts.mark || '', vurl = q.verify_code ? location.origin + '/v/' + q.verify_code : '';
        const vcode = q.verify_code ? q.verify_code.slice(0, 5) + '-' + q.verify_code.slice(5) : '';
        const verifyBlock = vurl && window.QR ? `<div class="vfy"><div class="qr">${window.QR.svg(vurl, 84)}</div><div><b>Vérifiez l'authenticité de ce devis</b><br>Scannez le QR code ou rendez-vous sur <b>${f(location.host)}/v</b> avec le code <b>${vcode}</b>.<br>${P.siret_verified ? 'SIRET vérifié auprès du registre officiel (INSEE).' : '<span style="color:#b91c1c">SIRET non vérifié.</span>'}</div></div>` : '';
        return `<div class="devis">${mark ? `<div class="wm" aria-hidden="true"><span>${mark}</span><span>${mark}</span><span>${mark}</span></div><div class="wm-top">${mark === 'ENTREPRISE NON VÉRIFIÉE' ? 'Entreprise non vérifiée – identité non contrôlée par ChronoDevis' : 'Document de démonstration – sans valeur commerciale'}</div>` : ''}
  <div style="display:flex;justify-content:space-between;gap:20px;align-items:flex-start">
    <div>${P.logo_url ? `<img src="${f(P.logo_url)}" alt="" style="max-height:60px;max-width:180px;margin-bottom:6px"><br>` : ''}<div class="co">${f(P.company_name)}</div>
      <div>${FORM_LABEL[P.legal_form] || ''}</div><div>${co}</div><div>${[f(P.phone), f(P.contact_email)].filter(Boolean).join(' · ')}</div><div style="font-size:11px;color:#555">${ids}</div></div>
    <div style="text-align:end"><h1>DEVIS</h1><div>N° <b>${f(q.number)}</b></div><div>Date : ${created.toLocaleDateString('fr-FR')}</div><div>Valable jusqu'au : ${until.toLocaleDateString('fr-FR')}</div>${d.startDate ? `<div>Début prévu : ${new Date(d.startDate).toLocaleDateString('fr-FR')}</div>` : ''}</div>
  </div>
  <div class="boxes"><div class="bx"><b>Objet</b><br>${f(q.title)}${d.summary ? `<div style="color:#555;margin-top:4px">${f(d.summary)}</div>` : ''}</div>
    <div class="bx"><b>Client</b><br>${f(q.client_name) || '—'}<br>${f(q.client_address)}<br>${[f(q.client_phone), f(q.client_email)].filter(Boolean).join(' · ')}</div></div>
  <table><thead><tr><th>Désignation</th><th class="r">Quantité</th><th class="r">Prix unitaire HT</th><th class="r">Total HT</th></tr></thead><tbody>${rows}</tbody></table>
  <table class="tot"><tr><td>Total HT</td><td class="r">${eur(t.ht)}</td></tr>${vatRows}<tr class="g"><td>${franchise ? 'Net à payer' : 'Total TTC'}</td><td class="r">${eur(franchise ? t.ht : t.ttc)}</td></tr></table>
  ${steps}
  <div class="legal">
    <p><b>Conditions de paiement :</b> ${f(P.payment_terms)}</p>
    <p>Devis gratuit. En cas de retard de paiement, pénalités au taux d'intérêt légal majoré de 10 points ; pour les clients professionnels, indemnité forfaitaire de 40 € pour frais de recouvrement (art. L441-10 du Code de commerce).</p>
    ${reduced}
    ${P.insurance ? `<p><b>Assurance professionnelle :</b> ${f(P.insurance)}</p>` : ''}
    ${P.mediator ? `<p><b>Médiateur de la consommation :</b> ${f(P.mediator)}</p>` : ''}
  </div>
  ${q.signed_at ? `<div class="sign"><div>L'entreprise</div><div class="signed">${q.signature ? `<img src="${f(q.signature)}" alt="Signature">` : ''}<b>Bon pour accord</b> – devis reçu avant l'exécution des travaux.<br>Signé électroniquement par <b>${f(q.signed_name)}</b> le ${new Date(q.signed_at).toLocaleString('fr-FR')}${q.signed_hash ? `<br><span style="font-size:9.5px;color:#6b7280;word-break:break-all">Empreinte SHA-256 : ${f(q.signed_hash)}</span>` : ''}</div></div>` : `<div class="sign"><div>L'entreprise</div><div>Le client : date, signature et mention manuscrite « Devis reçu avant l'exécution des travaux, bon pour accord »</div></div>`}
  ${verifyBlock}
</div>`;
    };

    // ---------- factures ----------
    // Copie figée du vendeur au moment de l'émission (la facture ne change plus si le profil change)
    CD.sellerSnapshot = function (P) {
        const keys = ['company_name', 'legal_form', 'address', 'postal_code', 'city', 'siret', 'rcs_rm', 'vat_number', 'vat_regime', 'insurance', 'payment_terms', 'phone', 'contact_email', 'logo_url', 'mediator', 'iban'];
        return Object.fromEntries(keys.map((k) => [k, P[k] == null ? '' : P[k]]));
    };
    CD.invoiceDue = (inv) => Math.round(((Number(inv.total_ttc) || 0) - (Number(inv.prepaid) || 0)) * 100) / 100;
    CD.invoiceLate = (inv) => inv.status === 'issued' && inv.kind !== 'credit' && inv.due_date && new Date(inv.due_date + 'T23:59:59') < new Date();
    const KIND_TITLE = { invoice: 'FACTURE', deposit: "FACTURE D'ACOMPTE", balance: 'FACTURE DE SOLDE', credit: 'AVOIR' };
    // Facture de situation (avancement des travaux) : rangée avec les acomptes (kind 'deposit'), déduite de la facture de solde
    CD.invoiceTitle = (inv) => (inv.kind === 'deposit' && inv.data && inv.data.situation ? 'FACTURE DE SITUATION' : KIND_TITLE[inv.kind] || 'FACTURE');
    CD.invoiceDoc = function (inv, opts) {
        opts = opts || {}; const eur = CD.eur, FORM_LABEL = CD.FORM_LABEL;
        const d = inv.data || {}, S = d.seller || {}, lines = d.lines || [], franchise = S.vat_regime === 'franchise';
        const f = (x) => x ? CD.esc(x) : '', day = (x) => x ? new Date(x + (String(x).length === 10 ? 'T12:00:00' : '')).toLocaleDateString('fr-FR') : '';
        const co = [f(S.address), [f(S.postal_code), f(S.city)].filter(Boolean).join(' ')].filter(Boolean).join('<br>');
        const ids = [S.siret ? 'SIRET ' + f(S.siret) : '', S.rcs_rm ? f(S.rcs_rm) : '', !franchise && S.vat_number ? 'TVA ' + f(S.vat_number) : ''].filter(Boolean).join(' · ');
        const due = CD.invoiceDue(inv), credit = inv.kind === 'credit', neg = (v) => credit ? '− ' + eur(v) : eur(v);
        const rows = lines.map((l) => `<tr><td>${f(l.label)}</td><td class="r">${(Number(l.qty) || 0).toLocaleString('fr-FR')} ${f(l.unit)}</td><td class="r">${eur(l.unitPrice)}</td><td class="r">${eur((Number(l.qty) || 0) * (Number(l.unitPrice) || 0))}</td></tr>`).join('');
        const vatRows = franchise ? `<tr><td colspan="2" style="font-size:10.5px">TVA non applicable, art. 293 B du CGI</td></tr>` : `<tr><td>TVA ${String(Number(d.vatRate) || 0).replace('.', ',')} %</td><td class="r">${neg(inv.total_vat)}</td></tr>`;
        const ded = (d.deductions || []).map((x) => `<tr><td>Acompte ${f(x.number)}</td><td class="r">− ${eur(x.ttc)}</td></tr>`).join('');
        const reduced = !franchise && (Number(d.vatRate) === 10 || Number(d.vatRate) === 5.5) ? '<p>Taux réduit de TVA appliqué sur la base de l\'attestation remise par le client (art. 279-0 bis du CGI).</p>' : '';
        const mark = opts.mark || '';
        const cancelled = inv.status === 'cancelled' ? `<div class="paidstamp" style="border-color:#b91c1c;color:#b91c1c">ANNULÉE PAR AVOIR</div>` : '';
        const creditRef = credit ? `<div class="bx" style="margin-top:12px"><b>Avoir établi en annulation totale de la facture n° ${f(d.creditOfNumber)} du ${day(d.creditOfDate)}.</b> Le montant ci-dessous vient en déduction de cette facture.</div>` : '';
        const vurl = inv.verify_code ? location.origin + '/v/' + inv.verify_code : '', vcode = inv.verify_code ? inv.verify_code.slice(0, 5) + '-' + inv.verify_code.slice(5) : '';
        const verifyBlock = vurl && window.QR ? `<div class="vfy"><div class="qr">${window.QR.svg(vurl, 84)}</div><div><b>Vérifiez cette ${credit ? 'pièce' : 'facture'} et l'IBAN avant de payer</b><br>Scannez le QR code ou rendez-vous sur <b>${f(location.host)}/v</b> avec le code <b>${vcode}</b>.<br>Si l'IBAN affiché en ligne est différent de celui de ce document, ne payez pas et appelez l'entreprise.</div></div>` : '';
        const paid = inv.status === 'paid' ? `<div class="paidstamp">PAYÉE le ${new Date(inv.paid_at).toLocaleDateString('fr-FR')}${inv.payment_method ? ' – ' + f(inv.payment_method) : ''}</div>` : '';
        return `<div class="devis">${mark ? `<div class="wm" aria-hidden="true"><span>${mark}</span><span>${mark}</span><span>${mark}</span></div><div class="wm-top">${mark === 'ENTREPRISE NON VÉRIFIÉE' ? 'Entreprise non vérifiée – identité non contrôlée par ChronoDevis' : 'Document de démonstration – sans valeur commerciale'}</div>` : ''}
  <div style="display:flex;justify-content:space-between;gap:20px;align-items:flex-start">
    <div>${S.logo_url ? `<img src="${f(S.logo_url)}" alt="" style="max-height:60px;max-width:180px;margin-bottom:6px"><br>` : ''}<div class="co">${f(S.company_name)}</div>
      <div>${FORM_LABEL[S.legal_form] || ''}</div><div>${co}</div><div>${[f(S.phone), f(S.contact_email)].filter(Boolean).join(' · ')}</div><div style="font-size:11px;color:#555">${ids}</div></div>
    <div style="text-align:end"><h1>${CD.invoiceTitle(inv)}</h1><div>N° <b>${f(inv.number)}</b></div><div>Date d'émission : ${day(inv.issue_date)}</div>${inv.service_date ? `<div>Date des travaux : ${day(inv.service_date)}</div>` : ''}${credit ? '' : `<div>Échéance : <b>${inv.due_date ? day(inv.due_date) : 'à réception'}</b></div>`}${d.quoteNumber ? `<div>Devis de référence : ${f(d.quoteNumber)}</div>` : ''}${d.replaces ? `<div>Annule et remplace la facture n° ${f(d.replaces)}</div>` : ''}</div>
  </div>
  ${paid}${cancelled}${creditRef}
  <div class="boxes"><div class="bx"><b>Objet</b><br>${f(inv.title)}<div style="color:#555;margin-top:4px">Opération : prestation de services</div></div>
    <div class="bx"><b>Client</b><br>${f(inv.client_name) || '—'}<br>${f(inv.client_address)}${inv.client_siren ? '<br>SIREN ' + f(inv.client_siren) : ''}<br>${[f(inv.client_phone), f(inv.client_email)].filter(Boolean).join(' · ')}</div></div>
  <table><thead><tr><th>Désignation</th><th class="r">Quantité</th><th class="r">Prix unitaire HT</th><th class="r">Total HT</th></tr></thead><tbody>${rows}</tbody></table>
  <table class="tot"><tr><td>Total HT</td><td class="r">${neg(inv.total_ht)}</td></tr>${vatRows}<tr class="${ded ? '' : 'g'}"><td>${credit ? "Montant de l'avoir" : franchise ? 'Total' : 'Total TTC'}</td><td class="r">${neg(inv.total_ttc)}</td></tr>${ded}${ded ? `<tr class="g"><td>${credit ? 'Avoir net' : 'Reste à payer'}</td><td class="r">${neg(due)}</td></tr>` : ''}</table>
  <div class="legal">
    ${credit ? '' : `<p><b>Conditions de paiement :</b> ${f(S.payment_terms) || 'paiement à réception'}${inv.due_date ? ' – au plus tard le ' + day(inv.due_date) : ''}.${S.iban ? ' Virement : IBAN ' + f(S.iban) + '.' : ''} Pas d'escompte pour paiement anticipé.</p>
    <p>En cas de retard de paiement, pénalités au taux d'intérêt légal majoré de 10 points ; pour les clients professionnels, indemnité forfaitaire de 40 € pour frais de recouvrement (art. L441-10 et D441-5 du Code de commerce).</p>`}
    ${reduced}
    ${S.insurance ? `<p><b>Assurance professionnelle :</b> ${f(S.insurance)}</p>` : ''}
    ${S.mediator ? `<p><b>Médiateur de la consommation :</b> ${f(S.mediator)}</p>` : ''}
  </div>
  ${verifyBlock}
</div>`;
    };
    // Données de la facture au format Factur-X / ZUGFeRD (CII, profil EN 16931)
    CD.facturX = function (inv) {
        const d = inv.data || {}, S = d.seller || {}, franchise = S.vat_regime === 'franchise';
        const x = (v) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
        const a = (n) => (Math.round((Number(n) || 0) * 100) / 100).toFixed(2);
        const dt = (s) => String(s || '').slice(0, 10).replace(/-/g, '');
        const cat = franchise ? 'E' : 'S', rate = franchise ? 0 : Number(d.vatRate) || 0;
        const unit = (u) => /^h/i.test(u || '') ? 'HUR' : /^m2|m²/i.test(u || '') ? 'MTK' : /^m3|m³/i.test(u || '') ? 'MTQ' : /^ml$|^m$/i.test(u || '') ? 'MTR' : /^kg/i.test(u || '') ? 'KGM' : /^l$/i.test(u || '') ? 'LTR' : 'C62';
        const siren = String(S.siret || '').replace(/\s/g, '').slice(0, 9);
        const addr = (line, pc, city) => `<ram:PostalTradeAddress>${pc ? `<ram:PostcodeCode>${x(pc)}</ram:PostcodeCode>` : ''}${line ? `<ram:LineOne>${x(line)}</ram:LineOne>` : ''}${city ? `<ram:CityName>${x(city)}</ram:CityName>` : ''}<ram:CountryID>FR</ram:CountryID></ram:PostalTradeAddress>`;
        const lines = (d.lines || []).map((l, i) => `
      <ram:IncludedSupplyChainTradeLineItem>
        <ram:AssociatedDocumentLineDocument><ram:LineID>${i + 1}</ram:LineID></ram:AssociatedDocumentLineDocument>
        <ram:SpecifiedTradeProduct><ram:Name>${x(l.label)}</ram:Name></ram:SpecifiedTradeProduct>
        <ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>${a(l.unitPrice)}</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>
        <ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="${unit(l.unit)}">${Number(l.qty) || 0}</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>
        <ram:SpecifiedLineTradeSettlement>
          <ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>${cat}</ram:CategoryCode><ram:RateApplicablePercent>${rate}</ram:RateApplicablePercent></ram:ApplicableTradeTax>
          <ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>${a((Number(l.qty) || 0) * (Number(l.unitPrice) || 0))}</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation>
        </ram:SpecifiedLineTradeSettlement>
      </ram:IncludedSupplyChainTradeLineItem>`).join('');
        return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>urn:cen.eu:en16931:2017</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${x(inv.number)}</ram:ID>
    <ram:TypeCode>${inv.kind === 'credit' ? '381' : inv.kind === 'deposit' && !(inv.data && inv.data.situation) ? '386' : '380'}</ram:TypeCode>
    <ram:IssueDateTime><udt:DateTimeString format="102">${dt(inv.issue_date)}</udt:DateTimeString></ram:IssueDateTime>
    <ram:IncludedNote><ram:Content>${x(inv.title)}</ram:Content></ram:IncludedNote>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>${lines}
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${x(S.company_name)}</ram:Name>
        ${siren ? `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${x(siren)}</ram:ID></ram:SpecifiedLegalOrganization>` : ''}
        ${addr(S.address, S.postal_code, S.city)}
        ${S.contact_email ? `<ram:URIUniversalCommunication><ram:URIID schemeID="EM">${x(S.contact_email)}</ram:URIID></ram:URIUniversalCommunication>` : ''}
        ${!franchise && S.vat_number ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${x(S.vat_number)}</ram:ID></ram:SpecifiedTaxRegistration>` : ''}
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${x(inv.client_name || 'Client')}</ram:Name>
        ${inv.client_siren ? `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${x(inv.client_siren)}</ram:ID></ram:SpecifiedLegalOrganization>` : ''}
        ${addr(inv.client_address)}
      </ram:BuyerTradeParty>
      ${d.quoteNumber ? `<ram:BuyerOrderReferencedDocument><ram:IssuerAssignedID>${x(d.quoteNumber)}</ram:IssuerAssignedID></ram:BuyerOrderReferencedDocument>` : ''}
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery>${inv.service_date ? `<ram:ActualDeliverySupplyChainEvent><ram:OccurrenceDateTime><udt:DateTimeString format="102">${dt(inv.service_date)}</udt:DateTimeString></ram:OccurrenceDateTime></ram:ActualDeliverySupplyChainEvent>` : ''}</ram:ApplicableHeaderTradeDelivery>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>${a(inv.total_vat)}</ram:CalculatedAmount><ram:TypeCode>VAT</ram:TypeCode>
        ${franchise ? '<ram:ExemptionReason>TVA non applicable, art. 293 B du CGI</ram:ExemptionReason>' : ''}
        <ram:BasisAmount>${a(inv.total_ht)}</ram:BasisAmount><ram:CategoryCode>${cat}</ram:CategoryCode>
        ${franchise ? '<ram:ExemptionReasonCode>VATEX-FR-FRANCHISE</ram:ExemptionReasonCode>' : ''}
        <ram:RateApplicablePercent>${rate}</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>
      ${inv.kind === 'credit' ? '' : `<ram:SpecifiedTradePaymentTerms>${inv.due_date ? `<ram:DueDateDateTime><udt:DateTimeString format="102">${dt(inv.due_date)}</udt:DateTimeString></ram:DueDateDateTime>` : '<ram:Description>Paiement à réception</ram:Description>'}</ram:SpecifiedTradePaymentTerms>`}
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${a(inv.total_ht)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${a(inv.total_ht)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">${a(inv.total_vat)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${a(inv.total_ttc)}</ram:GrandTotalAmount>
        <ram:TotalPrepaidAmount>${a(inv.prepaid)}</ram:TotalPrepaidAmount>
        <ram:DuePayableAmount>${a(CD.invoiceDue(inv))}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>${inv.kind === 'credit' && d.creditOfNumber ? `
      <ram:InvoiceReferencedDocument><ram:IssuerAssignedID>${x(d.creditOfNumber)}</ram:IssuerAssignedID><ram:FormattedIssueDateTime><qdt:DateTimeString format="102">${dt(d.creditOfDate)}</qdt:DateTimeString></ram:FormattedIssueDateTime></ram:InvoiceReferencedDocument>` : ''}
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>
`;
    };

    // ---------- photos (réduites dans le navigateur avant envoi) ----------
    CD.compressImage = function (file, max, quality) {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file), img = new Image();
            img.onload = () => {
                const k = Math.min(1, (max || 1280) / Math.max(img.width, img.height));
                const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
                const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
                URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', quality || 0.8));
            };
            img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
            img.src = url;
        });
    };
    // Zone photos réutilisable : renvoie { get(), clear() }
    CD.photoPicker = function (container, max) {
        let photos = [];
        const list = CD.el('div', { class: 'photos', style: 'margin-top:10px' });
        const add = async (input) => {
            for (const f of Array.from(input.files || [])) {
                if (photos.length >= max) { CD.toast(CD.T('photos.max', { n: max })); break; }
                try { photos.push(await CD.compressImage(f)); } catch (e) { CD.toast(CD.T('photos.bad')); }
            }
            input.value = ''; draw();
        };
        const draw = () => {
            list.innerHTML = '';
            photos.forEach((src, i) => list.append(CD.el('div', { class: 'ph' }, CD.el('img', { src, alt: '' }),
                CD.el('button', { type: 'button', 'aria-label': CD.T('remove'), onclick: () => { photos.splice(i, 1); draw(); } }, CD.icon('x')))));
        };
        const cam = CD.el('label', { class: 'btn btn-l btn-sm upl' }, CD.icon('camera'), CD.T('photos.take'), CD.el('input', { type: 'file', accept: 'image/*', capture: 'environment', onchange: (e) => add(e.target) }));
        const pick = CD.el('label', { class: 'btn btn-l btn-sm upl' }, CD.icon('image'), CD.T('photos.pick'), CD.el('input', { type: 'file', accept: 'image/*', multiple: true, onchange: (e) => add(e.target) }));
        container.append(CD.el('div', { class: 'row' }, cam, pick), list);
        return { get: () => photos.slice(), clear: () => { photos = []; draw(); } };
    };

    // ---------- calcul d'une estimation ----------
    // est : réponse de l'IA ; renvoie les lignes de devis et les totaux
    CD.buildLines = function (est) {
        const L = [];
        if (est.hours > 0) L.push({ kind: 'labor', label: CD.T('line.labor') + (est.trade ? ' – ' + est.trade : ''), qty: est.hours, unit: 'h', unitPrice: est.hourlyRate });
        (est.materials || []).forEach((m) => L.push({ kind: 'material', label: m.label, qty: m.qty, unit: m.unit, unitPrice: m.unitPrice, fromCatalog: !!m.fromCatalog }));
        (est.extras || []).forEach((m) => L.push({ kind: 'extra', label: m.label, qty: m.qty, unit: m.unit, unitPrice: m.unitPrice, fromCatalog: !!m.fromCatalog }));
        if (est.travelCost > 0) L.push({ kind: 'travel', label: CD.T('line.travel'), qty: 1, unit: CD.T('unit.flat'), unitPrice: est.travelCost });
        return L;
    };
    CD.totals = function (lines, vatRate) {
        const ht = Math.round(lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0), 0) * 100) / 100;
        const vat = Math.round(ht * (Number(vatRate) || 0)) / 100;
        const by = (k) => lines.filter((l) => l.kind === k).reduce((s, l) => s + l.qty * l.unitPrice, 0);
        return { ht, vat, ttc: Math.round((ht + vat) * 100) / 100, labor: by('labor'), materials: by('material') + by('extra'), travel: by('travel') };
    };

    // ---------- installation de l'application ----------
    CD.installBanner = function () {
        if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
        if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) return;
        const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const KEY = 'cdInstallHidden';
        try { if (Date.now() - Number(localStorage.getItem(KEY) || 0) < 7 * 864e5) return; } catch (e) {}
        let deferred = null, bar = null;
        const show = () => {
            if (bar || (!deferred && !isIOS)) return;
            bar = CD.el('div', { class: 'pwa-bar' }, CD.el('img', { src: '/icons/icon-192.png', alt: '' }),
                CD.el('div', { class: 't' }, CD.el('b', { text: CD.T('pwa.title') }), CD.el('small', { text: CD.T('pwa.sub') })),
                CD.el('button', { class: 'btn btn-p btn-sm', text: deferred ? CD.T('pwa.install') : CD.T('pwa.how'), onclick: () => {
                    if (!deferred) return iosHelp();
                    deferred.prompt(); deferred.userChoice.finally(() => { bar && bar.remove(); bar = null; }); deferred = null;
                } }),
                CD.el('button', { class: 'x', 'aria-label': '×', text: '×', onclick: () => { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} bar.remove(); bar = null; } }));
            document.body.append(bar); requestAnimationFrame(() => bar.classList.add('on'));
        };
        const iosHelp = () => {
            const m = CD.el('div', { class: 'modal', onclick: (e) => { if (e.target === m) m.remove(); } },
                CD.el('div', { class: 'box' }, CD.el('h3', { text: CD.T('pwa.iosTitle') }),
                    CD.el('ol', {}, CD.el('li', { text: CD.T('pwa.ios1') }), CD.el('li', { text: CD.T('pwa.ios2') }), CD.el('li', { text: CD.T('pwa.ios3') })),
                    CD.el('button', { class: 'btn btn-p btn-block', text: CD.T('ok'), onclick: () => m.remove() })));
            document.body.append(m);
        };
        addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; setTimeout(show, 3000); });
        addEventListener('appinstalled', () => { bar && bar.remove(); });
        if (isIOS) setTimeout(show, 4000);
    };
})();
