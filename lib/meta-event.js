// Relais serveur des évènements Meta (API Conversions), servi à POST /api/meta-event via api/config.js
// (Vercel Hobby : 12 fonctions maximum, on n'en ajoute donc pas une 13e).
// Appelé par mpx.js UNIQUEMENT après accord aux cookies, avec le même event_id que le pixel
// (Meta dédoublonne). Aucune donnée personnelle : ni e-mail, ni nom ; seulement l'IP et le
// navigateur de la requête, et les identifiants Meta _fbp / _fbc déjà déposés avec accord.
// Sans META_CAPI_TOKEN (Gestionnaire d'évènements > Paramètres > API Conversions) : ne fait rien.
'use strict';
const S = require('./server');

const PIXEL_ID = '1490746736527354';
const ALLOWED = { PageView: 1, CompleteRegistration: 1, Lead: 1, StartTrial: 1, Subscribe: 1 };
const ORIGIN = /^https:\/\/(www\.)?chronodevisia\.fr$/;

module.exports = async (req, res) => {
    if (req.method !== 'POST') return S.send(res, 405, { error: 'Méthode non autorisée' });
    const token = S.env('META_CAPI_TOKEN');
    if (!token) return S.send(res, 200, { ok: false, reason: 'off' });
    const origin = String(req.headers.origin || '');
    if (origin && !ORIGIN.test(origin)) return S.send(res, 403, { error: 'Origine refusée' });
    try {
        if (await S.rateLimited(req, 30, 60 * 1000)) return S.send(res, 429, { error: 'Trop de requêtes' });
        const b = await S.readJson(req);
        const ev = String(b.ev || '');
        const eid = String(b.eid || '');
        if (!ALLOWED[ev] || !/^[A-Za-z]{4,30}\.[a-z0-9]{2,30}$/.test(eid)) return S.send(res, 400, { error: 'Évènement invalide' });

        let url = '';
        try { const u = new URL(String(b.dl || '')); if (ORIGIN.test(u.origin)) url = u.origin + u.pathname; } catch (e) {}
        const ud = { client_ip_address: S.clientIp(req), client_user_agent: S.str(req.headers['user-agent'], 400) };
        if (/^fb\.1\.\d{10,16}\.\d{1,20}$/.test(String(b.fbp || ''))) ud.fbp = b.fbp;
        if (/^fb\.1\.\d{10,16}\.[A-Za-z0-9_-]{10,500}$/.test(String(b.fbc || ''))) ud.fbc = b.fbc;
        if (ud.client_ip_address === 'unknown') delete ud.client_ip_address;

        const cd = {};
        if (b.cd && typeof b.cd === 'object') Object.keys(b.cd).slice(0, 5).forEach((k) => {
            if (/^[a-z_]{1,30}$/.test(k) && (typeof b.cd[k] === 'string' || typeof b.cd[k] === 'number')) cd[k] = S.str(b.cd[k], 100);
        });

        const event = {
            event_name: ev, event_time: Math.floor(Date.now() / 1000), event_id: eid,
            action_source: 'website', user_data: ud
        };
        if (url) event.event_source_url = url;
        if (Object.keys(cd).length) event.custom_data = cd;
        const payload = { data: [event] };
        if (S.env('META_TEST_EVENT_CODE')) payload.test_event_code = S.env('META_TEST_EVENT_CODE');

        const r = await fetch('https://graph.facebook.com/v21.0/' + PIXEL_ID + '/events?access_token=' + encodeURIComponent(token), {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
        });
        if (!r.ok) { console.error('[meta-event] ' + r.status + ' ' + (await r.text()).slice(0, 300)); return S.send(res, 200, { ok: false }); }
        return S.send(res, 200, { ok: true });
    } catch (e) { console.error('[meta-event] ' + e.message); return S.send(res, 200, { ok: false }); }
};
