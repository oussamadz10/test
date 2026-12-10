// GET /api/verify?code=XXXXXXXXXX – page publique de vérification d'un devis (QR code imprimé sur le document).
// Renvoie uniquement ce qui permet de comparer avec le papier ; le nom du client est masqué.
'use strict';
const S = require('../lib/server');
const mask = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + '.').join(' ');

// Facture ou avoir : montant, statut et IBAN officiel, pour déjouer les factures falsifiées (fraude au RIB)
const compact = (s) => String(s || '').replace(/\s/g, '').toUpperCase();
async function invoice(res, code) {
    const i = (await S.sb('/rest/v1/invoices?verify_code=eq.' + code + '&select=number,kind,status,issue_date,due_date,title,total_ttc,prepaid,client_name,client_address,user_id,data,paid_at&limit=1') || [])[0];
    if (!i) return S.send(res, 404, { found: false });
    const p = await S.getProfile(i.user_id);
    if (!p) return S.send(res, 404, { found: false });
    const acc = S.access(p), d = i.data || {}, docIban = compact((d.seller || {}).iban), cur = compact(p.iban);
    const recent = p.iban_changed_at && Date.now() - new Date(p.iban_changed_at).getTime() < 30 * 864e5;
    res.setHeader('Cache-Control', 'no-store');
    return S.send(res, 200, {
        found: true, code, type: 'invoice',
        invoice: { number: i.number, kind: i.kind, status: i.status, issueDate: i.issue_date, dueDate: i.due_date, title: i.title, totalTtc: Number(i.total_ttc), due: Math.round((Number(i.total_ttc) - Number(i.prepaid || 0)) * 100) / 100,
            client: mask(i.client_name), city: ((String(i.client_address || '').match(/\b\d{5}\s+[^,\n]+/) || [])[0] || '').trim(), paidAt: i.paid_at, creditOf: d.creditOfNumber || '', replaces: d.replaces || '' },
        iban: { document: docIban, current: cur, same: !!docIban && docIban === cur, recentChange: !!recent, pending: !!p.iban_pending },
        company: { name: p.company_name || '', siret: p.siret || '', city: p.city || '', verified: !!p.siret_verified, officialName: p.siret_verified ? p.siret_name : null, phone: p.phone || '' },
        account: acc.plan === 'essentiel' || acc.plan === 'pro' ? 'paid' : acc.plan === 'trial' ? 'trial' : 'inactive'
    });
}

module.exports = async (req, res) => {
    if (req.method !== 'GET') return S.send(res, 405, { error: 'Méthode non autorisée' });
    try {
        if (await S.rateLimited(req, 60, 3600e3)) return S.send(res, 429, { error: 'Trop de requêtes.' });
        const code = String(new URL(req.url, 'http://x').searchParams.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (code.length !== 10) return S.send(res, 404, { found: false });
        const q = (await S.sb('/rest/v1/quotes?verify_code=eq.' + code + '&select=number,title,status,total_ht,total_ttc,created_at,updated_at,client_name,client_address,user_id,signed_at,signed_name,signed_hash,declined_at&limit=1') || [])[0];
        if (!q) return invoice(res, code);
        const p = await S.getProfile(q.user_id);
        if (!p) return S.send(res, 404, { found: false });
        const acc = S.access(p);
        res.setHeader('Cache-Control', 'no-store');
        return S.send(res, 200, {
            found: true, code,
            quote: { number: q.number, title: q.title, status: q.status, totalHt: Number(q.total_ht), totalTtc: Number(q.total_ttc), createdAt: q.created_at, updatedAt: q.updated_at, client: mask(q.client_name), city: ((String(q.client_address || '').match(/\b\d{5}\s+[^,\n]+/) || [])[0] || '').trim(), signedAt: q.signed_at, signedBy: q.signed_at ? mask(q.signed_name) : '', hash: q.signed_hash || '', declinedAt: q.declined_at },
            company: { name: p.company_name || '', siret: p.siret || '', city: p.city || '', verified: !!p.siret_verified, officialName: p.siret_verified ? p.siret_name : null },
            account: acc.plan === 'essentiel' || acc.plan === 'pro' ? 'paid' : acc.plan === 'trial' ? 'trial' : 'inactive'
        });
    } catch (e) { console.error('[verify] ' + e.message); return S.send(res, 500, { error: 'Vérification indisponible.' }); }
};
