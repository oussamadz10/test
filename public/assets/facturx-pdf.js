/* ChronoDevis – facture PDF/A-3 avec les données Factur-X (EN 16931) intégrées.
 * Généré par tools/build_facturx.py à partir de tools/facturx-pdf.src.js : ne pas modifier le fichier publié.
 * Sécurité :
 *  - tout le texte passe par enc() puis est écrit en hexadécimal dans le flux PDF : aucune donnée
 *    saisie (nom, libellé…) ne peut injecter d'opérateur ou d'objet PDF ;
 *  - les bibliothèques et polices sont servies par le site lui-même et vérifiées par empreinte (SRI) ;
 *  - le logo est redessiné dans un canvas puis réencodé en JPEG : le fichier d'origine n'est jamais copié tel quel ;
 *  - aucun JavaScript, formulaire, lien ou action n'est ajouté au PDF.
 */
(function () {
    'use strict';
    const MET = {"R":{"widths":[318,401,460,838,636,950,780,275,390,390,500,838,318,361,318,337,636,636,636,636,636,636,636,636,636,636,337,337,838,838,838,531,1000,684,686,698,770,632,575,775,752,295,295,656,557,863,748,787,603,787,695,635,611,732,684,989,685,611,685,390,337,390,838,500,500,613,635,550,635,615,352,635,634,278,278,579,278,974,634,612,635,635,411,521,392,634,592,818,592,592,525,636,337,636,838,0,636,0,318,352,518,1000,500,500,500,1342,635,400,1070,0,685,0,0,318,318,518,518,590,500,1000,500,1000,521,400,1023,0,525,611,318,401,636,636,636,636,337,500,500,1000,471,612,838,361,1000,500,500,838,401,401,500,636,636,318,500,401,471,612,969,969,969,531,684,684,684,684,684,684,974,698,632,632,632,632,295,295,295,295,775,748,787,787,787,787,787,838,787,732,732,732,732,611,605,630,613,613,613,613,613,613,982,550,615,615,615,615,278,278,278,278,612,634,612,612,612,612,612,838,612,634,634,634,634,592,635,592],"bbox":[-411,-261,1287,946],"ascent":928,"descent":-236,"capHeight":729,"stemV":80},"B":{"widths":[348,456,521,838,696,1002,872,306,457,457,523,838,380,415,380,365,696,696,696,696,696,696,696,696,696,696,400,400,838,838,838,580,1000,774,762,734,830,683,683,821,837,372,372,775,637,995,837,850,733,850,770,720,682,812,774,1103,771,724,725,457,365,457,838,500,500,675,716,593,716,678,435,716,712,343,343,665,343,1042,712,687,716,716,493,595,478,712,652,924,645,652,582,712,365,712,838,0,696,0,380,435,657,1000,500,500,500,1440,720,412,1167,0,725,0,0,380,380,657,657,639,500,1000,500,1000,595,412,1094,0,582,724,348,456,696,696,636,696,365,500,500,1000,564,646,838,415,1000,500,500,838,438,438,500,736,636,380,500,438,564,646,1035,1035,1035,580,774,774,774,774,774,774,1085,734,683,683,683,683,372,372,372,372,838,837,850,850,850,850,850,838,850,812,812,812,812,724,738,719,675,675,675,675,675,675,1048,593,678,678,678,678,343,343,343,343,687,712,687,687,687,687,687,838,687,712,712,712,712,652,716,652],"bbox":[-435,-236,1417,931],"ascent":928,"descent":-236,"capHeight":729,"stemV":120}};
    const SRI = {"lib":{"url":"/assets/vendor/pdf-lib-1.17.1.min.js","hash":"sha384-weMABwrltA6jWR8DDe9Jp5blk+tZQh7ugpCsF3JwSA53WZM9/14PjS5LAJNHNjAI"},"R":{"url":"/assets/fonts/cd-sans-R.ttf","hash":"sha384-HRRIkmxf8oABZVmi8d086pZVwFa5xjeix9JuftFqeQcUptOzbldTI0YuPSIMtLqG"},"B":{"url":"/assets/fonts/cd-sans-B.ttf","hash":"sha384-VaF2OppxYfzLQ6Ismcyt5nyHfjlRG4FqPrSKi6KCMAQ0XsIM6Tu/H+U79A634BEA"},"icc":{"url":"/assets/fonts/srgb.icc","hash":"sha384-9DUyZHYjlXwP2DU+aTO4DdOKE/Yy5gAsziJwoPD/TTZ3dgJelSdI1HuKq7SdPAmN"}};
    const W = 595.28, H = 841.89, ML = 42, MR = 42, CW = W - ML - MR, BOTTOM = 64;
    const KIND_TITLE = { invoice: 'FACTURE', deposit: "FACTURE D'ACOMPTE", balance: 'FACTURE DE SOLDE', credit: 'AVOIR', quote: 'DEVIS' };
    const kindTitle = (inv) => (inv.kind === 'deposit' && inv.data && inv.data.situation ? 'FACTURE DE SITUATION' : KIND_TITLE[inv.kind] || 'FACTURE');

    // ---------- texte : Unicode -> WinAnsi (Windows-1252) ----------
    const CP = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F, 0x2212: 0x2D, 0x2010: 0x2D, 0x2011: 0x2D };
    function clean(s) { return String(s == null ? '' : s).normalize('NFC').replace(/[     ]/g, ' ').replace(/[\u0000-\u001F\u007F-\u009F]+/g, ' '); }
    function enc(s) {
        const out = [];
        for (const ch of clean(s)) {
            const c = ch.codePointAt(0);
            out.push(c >= 32 && c < 127 ? c : c >= 160 && c <= 255 ? c : CP[c] || 63); // 63 = « ? » pour un caractère non imprimable
        }
        return out;
    }
    const hex = (codes) => codes.map((c) => (c < 16 ? '0' : '') + c.toString(16)).join('');
    const tw = (codes, f, size) => codes.reduce((s, c) => s + (MET[f].widths[c - 32] || 0), 0) * size / 1000;
    const width = (s, f, size) => tw(enc(s), f, size);
    const num = (v) => (Math.round(v * 100) / 100).toFixed(2).replace(/\.?0+$/, '') || '0';
    function rgb(c) { const h = c.replace('#', ''); return [0, 2, 4].map((i) => num(parseInt(h.substr(i, 2), 16) / 255)).join(' '); }

    // Découpe en lignes. segs : [{ t: texte, b: gras }]
    function wrap(segs, maxW, size) {
        if (typeof segs === 'string') segs = [{ t: segs }];
        const words = [];
        segs.forEach((sg) => clean(sg.t).split(/ +/).forEach((w, i, a) => { if (w) words.push({ t: w, b: !!sg.b }); else if (i < a.length - 1 && words.length) { /* espace multiple */ } }));
        const lines = []; let cur = [], curW = 0;
        const sp = (b) => width(' ', b ? 'B' : 'R', size);
        for (let wd of words) {
            let ww = width(wd.t, wd.b ? 'B' : 'R', size);
            while (ww > maxW) { // mot trop long (IBAN, URL…) : coupure forcée
                let k = wd.t.length; while (k > 1 && width(wd.t.slice(0, k), wd.b ? 'B' : 'R', size) > maxW - (cur.length ? curW + sp(wd.b) : 0)) k--;
                if (k <= 1 && cur.length) { lines.push(cur); cur = []; curW = 0; continue; }
                cur.push({ t: wd.t.slice(0, k), b: wd.b }); lines.push(cur); cur = []; curW = 0;
                wd = { t: wd.t.slice(k), b: wd.b }; ww = width(wd.t, wd.b ? 'B' : 'R', size);
            }
            const add = (cur.length ? sp(wd.b) : 0) + ww;
            if (cur.length && curW + add > maxW) { lines.push(cur); cur = [wd]; curW = ww; } else { cur.push(wd); curW += add; }
        }
        if (cur.length) lines.push(cur);
        return lines;
    }

    // ---------- page ----------
    function Page() { this.o = []; this.img = false; }
    Page.prototype.rect = function (x, y, w, h, fill, stroke, lw) {
        const o = ['q'];
        if (fill) o.push(rgb(fill) + ' rg');
        if (stroke) o.push(rgb(stroke) + ' RG', num(lw || 0.6) + ' w');
        o.push(`${num(x)} ${num(H - y - h)} ${num(w)} ${num(h)} re ${fill && stroke ? 'B' : fill ? 'f' : 'S'}`, 'Q');
        this.o.push(o.join(' '));
    };
    Page.prototype.line = function (x1, y1, x2, y2, color, lw) {
        this.o.push(`q ${rgb(color || '#e5e7eb')} RG ${num(lw || 0.6)} w ${num(x1)} ${num(H - y1)} m ${num(x2)} ${num(H - y2)} l S Q`);
    };
    // y = ligne de base, mesurée depuis le haut de la page
    Page.prototype.text = function (x, y, s, o) {
        o = o || {}; const size = o.size || 9, f = o.bold ? 'B' : 'R', c = enc(s), w = tw(c, f, size);
        if (!c.length) return 0;
        const tx = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
        this.o.push(`BT /F${f === 'B' ? 2 : 1} ${num(size)} Tf ${rgb(o.color || '#111827')} rg ${num(tx)} ${num(H - y)} Td <${hex(c)}> Tj ET`);
        return w;
    };
    // Lignes produites par wrap() ; renvoie le y suivant
    Page.prototype.lines = function (x, y, lines, o) {
        o = o || {}; const size = o.size || 9, lh = o.lh || size * 1.3;
        lines.forEach((ln) => {
            let cx = x;
            if (o.align === 'right') cx = x - ln.reduce((s, w, i) => s + width((i ? ' ' : '') + w.t, w.b ? 'B' : 'R', size), 0);
            ln.forEach((w, i) => { cx += this.text(cx, y, (i ? ' ' : '') + w.t, { size, bold: w.b, color: o.color }); });
            y += lh;
        });
        return y;
    };
    Page.prototype.watermark = function (s) {
        const c = enc(s), size = 40, w = tw(c, 'B', size), a = Math.atan2(H, W), cs = Math.cos(a), sn = Math.sin(a);
        const cx = W / 2 - (w / 2) * cs, cy = H / 2 - (w / 2) * sn;
        this.o.push(`BT /F2 ${size} Tf ${rgb('#f6d5d5')} rg ${num(cs)} ${num(sn)} ${num(-sn)} ${num(cs)} ${num(cx)} ${num(cy)} Tm <${hex(c)}> Tj ET`);
    };
    Page.prototype.qr = function (m, x, y, size) {
        const n = m.length, q = 2, k = size / (n + 2 * q), o = ['q 1 1 1 rg', `${num(x)} ${num(H - y - size)} ${num(size)} ${num(size)} re f`, '0 0 0 rg'];
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) o.push(`${num(x + (c + q) * k)} ${num(H - y - (r + q + 1) * k)} ${num(k + 0.02)} ${num(k + 0.02)} re`);
        o.push('f Q'); this.o.push(o.join('\n'));
    };

    // ---------- formats ----------
    function eur(v, neg) {
        const n = Math.round((Number(v) || 0) * 100) / 100, [i, d] = Math.abs(n).toFixed(2).split('.');
        return ((neg || n < 0) && n !== 0 ? '- ' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + d + ' €';
    }
    const qty = (v) => { const n = Number(v) || 0; return String(Math.round(n * 1000) / 1000).replace('.', ','); };
    const day = (x) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(x || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
    const dayTs = (x) => { const d = new Date(x); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR'); };

    // ---------- chargement des ressources (même origine + empreinte SRI) ----------
    let libP = null;
    function loadLib() {
        if (window.PDFLib) return Promise.resolve(window.PDFLib);
        return libP || (libP = new Promise((ok, ko) => {
            const s = document.createElement('script');
            s.src = SRI.lib.url; s.integrity = SRI.lib.hash; s.crossOrigin = 'anonymous';
            s.onload = () => (window.PDFLib ? ok(window.PDFLib) : ko(new Error('pdf-lib')));
            s.onerror = () => { libP = null; ko(new Error('Chargement du module PDF impossible.')); };
            document.head.append(s);
        }));
    }
    const bin = (k) => fetch(SRI[k].url, { integrity: SRI[k].hash, credentials: 'same-origin' }).then((r) => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }).then((b) => new Uint8Array(b));

    // Logo : redessiné sur fond blanc puis réencodé en JPEG (pas de transparence, pas de métadonnées)
    function logoJpeg(src) {
        return new Promise((ok) => {
            if (!src || !/^(data:image\/(png|jpe?g|webp);base64,|https:\/\/)/i.test(src)) return ok(null);
            const img = new Image(); let done = false;
            const end = (v) => { if (!done) { done = true; ok(v); } };
            setTimeout(() => end(null), 5000);
            if (/^https:/i.test(src)) img.crossOrigin = 'anonymous';
            img.onerror = () => end(null);
            img.onload = () => {
                try {
                    const k = Math.min(1, 600 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
                    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
                    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
                    const b64 = c.toDataURL('image/jpeg', 0.9).split(',')[1], raw = atob(b64), u = new Uint8Array(raw.length);
                    for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
                    end({ bytes: u, w: c.width, h: c.height });
                } catch (e) { end(null); } // image distante sans CORS : on s'en passe
            };
            img.src = src;
        });
    }

    // ---------- XMP (PDF/A-3 B + extension Factur-X) ----------
    const xe = (v) => clean(v).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
    function xmp(m) {
        const prop = (n, d) => `<rdf:li rdf:parseType="Resource"><pdfaProperty:name>${n}</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>${d}</pdfaProperty:description></rdf:li>`;
        return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>3</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:format>application/pdf</dc:format><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xe(m.title)}</rdf:li></rdf:Alt></dc:title>${m.author ? `<dc:creator><rdf:Seq><rdf:li>${xe(m.author)}</rdf:li></rdf:Seq></dc:creator>` : ''}</rdf:Description>
<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><xmp:CreatorTool>${xe(m.creator)}</xmp:CreatorTool><xmp:CreateDate>${m.date}</xmp:CreateDate><xmp:ModifyDate>${m.date}</xmp:ModifyDate><xmp:MetadataDate>${m.date}</xmp:MetadataDate></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><pdf:Producer>${xe(m.producer)}</pdf:Producer></rdf:Description>
${m.fx === false ? '' : `<rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#"><fx:DocumentType>INVOICE</fx:DocumentType><fx:DocumentFileName>factur-x.xml</fx:DocumentFileName><fx:Version>1.0</fx:Version><fx:ConformanceLevel>EN 16931</fx:ConformanceLevel></rdf:Description>`}
${m.fx === false ? '' : `<rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#"><pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource"><pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema><pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI><pdfaSchema:prefix>fx</pdfaSchema:prefix><pdfaSchema:property><rdf:Seq>${prop('DocumentFileName', 'name of the embedded XML invoice file')}${prop('DocumentType', 'INVOICE')}${prop('Version', 'The actual version of the Factur-X XML schema')}${prop('ConformanceLevel', 'The conformance level of the embedded Factur-X data')}</rdf:Seq></pdfaSchema:property></rdf:li></rdf:Bag></pdfaExtension:schemas></rdf:Description>`}
</rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>`;
    }

    // ---------- mise en page de la facture (même contenu que CD.invoiceDoc) ----------
    function layout(inv, opts, logo, qrM) {
        const d = inv.data || {}, S = d.seller || {}, lines = d.lines || [], franchise = S.vat_regime === 'franchise';
        const credit = inv.kind === 'credit', quote = inv.kind === 'quote', due = quote ? 0 : CD.invoiceDue(inv), neg = credit;
        const pages = []; let p, y;
        const newPage = () => { p = new Page(); if (opts.mark) p.watermark(opts.mark); pages.push(p); y = 44; if (opts.mark) { p.text(W / 2, 28, opts.mark === 'ENTREPRISE NON VÉRIFIÉE' ? 'Entreprise non vérifiée – identité non contrôlée par ChronoDevis' : 'Document de démonstration – sans valeur commerciale', { size: 8, bold: true, color: '#b91c1c', align: 'center' }); } };
        const need = (h) => { if (y + h > H - BOTTOM) newPage(); };
        newPage();

        // En-tête : vendeur à gauche, titre à droite
        const LW = CW * 0.56; let ly = y;
        if (logo) { const k = Math.min(160 / logo.w, 48 / logo.h); p.image = true; p.o.push(`q ${num(logo.w * k)} 0 0 ${num(logo.h * k)} ${num(ML)} ${num(H - ly - logo.h * k)} cm /Im1 Do Q`); ly += logo.h * k + 8; }
        ly = p.lines(ML, ly + 11, wrap([{ t: S.company_name || '', b: true }], LW, 13), { size: 13 }) - 1;
        const addr = [S.address, [S.postal_code, S.city].filter(Boolean).join(' ')].filter(Boolean);
        const sl = [CD.FORM_LABEL[S.legal_form] && CD.FORM_LABEL[S.legal_form] !== '—' ? CD.FORM_LABEL[S.legal_form] : '', ...addr, [S.phone, S.contact_email].filter(Boolean).join(' · ')].filter(Boolean);
        sl.forEach((t) => { ly = p.lines(ML, ly, wrap(t, LW, 9), { size: 9 }); });
        const ids = [S.siret ? 'SIRET ' + S.siret : '', S.rcs_rm || '', !franchise && S.vat_number ? 'TVA ' + S.vat_number : ''].filter(Boolean).join(' · ');
        if (ids) ly = p.lines(ML, ly, wrap(ids, LW, 8), { size: 8, color: '#4b5563' });
        const RX = W - MR, RW = CW - LW - 14; let ry = y + 16;
        ry = p.lines(RX, ry, wrap([{ t: kindTitle(inv), b: true }], RW, 17), { size: 17, align: 'right' }) + 2;
        const right = [[{ t: 'N° ' }, { t: inv.number || '', b: true }], [{ t: (quote ? 'Date : ' : "Date d'émission : ") + day(inv.issue_date) }]];
        if (quote) { right.push([{ t: "Valable jusqu'au : " + day(inv.valid_until) }]); if (inv.start_date) right.push([{ t: 'Début prévu : ' + day(inv.start_date) }]); }
        if (inv.service_date) right.push([{ t: 'Date des travaux : ' + day(inv.service_date) }]);
        if (!credit && !quote) right.push([{ t: 'Échéance : ' }, { t: inv.due_date ? day(inv.due_date) : 'à réception', b: true }]);
        if (d.quoteNumber) right.push([{ t: 'Devis de référence : ' + d.quoteNumber }]);
        if (d.replaces) right.push([{ t: 'Annule et remplace la facture n° ' + d.replaces }]);
        right.forEach((sg) => { ry = p.lines(RX, ry, wrap(sg, RW, 9), { size: 9, align: 'right' }); });
        y = Math.max(ly, ry) + 10;

        const stamp = (t, color) => { const w = width(t, 'B', 11) + 20; need(26); p.rect(ML, y, w, 22, null, color, 1.4); p.text(ML + 10, y + 15, t, { size: 11, bold: true, color }); y += 32; };
        if (inv.status === 'paid') stamp('PAYÉE le ' + dayTs(inv.paid_at) + (inv.payment_method ? ' – ' + inv.payment_method : ''), '#15803d');
        if (inv.status === 'cancelled') stamp('ANNULÉE PAR AVOIR', '#b91c1c');
        if (credit) {
            const t = wrap([{ t: `Avoir établi en annulation totale de la facture n° ${d.creditOfNumber || ''} du ${day(d.creditOfDate)}.`, b: true }, { t: 'Le montant ci-dessous vient en déduction de cette facture.' }], CW - 20, 9);
            const h = t.length * 11.7 + 14; need(h); p.rect(ML, y, CW, h, '#f9fafb', '#e5e7eb'); p.lines(ML + 10, y + 16, t, { size: 9 }); y += h + 10;
        }

        // Objet / client
        const BW = (CW - 12) / 2;
        const obj = [...wrap([{ t: 'Objet', b: true }], BW - 20, 9), ...wrap(inv.title || '', BW - 20, 9)];
        const objGrey = wrap(quote ? (d.summary || '') : 'Opération : prestation de services', BW - 20, 8.5);
        const cli = [...wrap([{ t: 'Client', b: true }], BW - 20, 9), ...wrap(inv.client_name || '—', BW - 20, 9), ...wrap(inv.client_address || '', BW - 20, 9)];
        if (inv.client_siren) cli.push(...wrap('SIREN ' + inv.client_siren, BW - 20, 9));
        const cc = [inv.client_phone, inv.client_email].filter(Boolean).join(' · '); if (cc) cli.push(...wrap(cc, BW - 20, 9));
        const bh = Math.max(obj.length * 11.7 + objGrey.length * 11, cli.length * 11.7) + 16;
        need(bh); p.rect(ML, y, BW, bh, null, '#d1d5db'); p.rect(ML + BW + 12, y, BW, bh, null, '#d1d5db');
        p.lines(ML + 10, p.lines(ML + 10, y + 16, obj, { size: 9 }) + 1, objGrey, { size: 8.5, color: '#4b5563', lh: 11 });
        p.lines(ML + BW + 22, y + 16, cli, { size: 9 });
        y += bh + 14;

        // Tableau des lignes
        const cQ = 70, cP = 85, cT = 85, cD = CW - cQ - cP - cT, xs = [ML, ML + cD, ML + cD + cQ, ML + cD + cQ + cP, ML + CW];
        const head = () => { p.rect(ML, y, CW, 18, '#f3f4f6'); p.text(ML + 6, y + 12.5, 'Désignation', { size: 8.5, bold: true }); ['Quantité', 'Prix unitaire HT', 'Total HT'].forEach((t, i) => p.text(xs[i + 2] - 6, y + 12.5, t, { size: 8.5, bold: true, align: 'right' })); y += 18; };
        need(40); head();
        lines.forEach((l) => {
            const lab = wrap(l.label || '', cD - 12, 9), qu = wrap(qty(l.qty) + (l.unit ? ' ' + l.unit : ''), cQ - 8, 9);
            const h = Math.max(lab.length, qu.length) * 11.7 + 8;
            if (y + h > H - BOTTOM) { newPage(); head(); }
            p.lines(ML + 6, y + 12.5, lab, { size: 9 });
            p.lines(xs[2] - 6, y + 12.5, qu, { size: 9, align: 'right' });
            p.text(xs[3] - 6, y + 12.5, eur(l.unitPrice), { size: 9, align: 'right' });
            p.text(xs[4] - 6, y + 12.5, eur((Number(l.qty) || 0) * (Number(l.unitPrice) || 0)), { size: 9, align: 'right' });
            y += h; p.line(ML, y, ML + CW, y);
        });
        y += 12;

        // Totaux
        const TW = 250, TX = ML + CW - TW, rows = [['Total HT', eur(inv.total_ht, neg)]];
        if (franchise) rows.push(['TVA non applicable, art. 293 B du CGI', '', 'small']);
        else rows.push(['TVA ' + String(Number(d.vatRate) || 0).replace('.', ',') + ' %', eur(inv.total_vat, neg)]);
        const ded = d.deductions || [];
        rows.push([credit ? "Montant de l'avoir" : franchise ? (quote ? 'Net à payer' : 'Total') : 'Total TTC', eur(inv.total_ttc, neg), ded.length ? '' : 'g']);
        ded.forEach((x) => rows.push(['Acompte ' + (x.number || ''), eur(x.ttc, true)]));
        if (ded.length) rows.push([credit ? 'Avoir net' : 'Reste à payer', eur(due, neg), 'g']);
        need(rows.length * 18 + 6);
        rows.forEach((r) => {
            if (r[2] === 'g') p.rect(TX, y, TW, 20, '#f3f4f6');
            p.text(TX + 8, y + 13.5, r[0], { size: r[2] === 'small' ? 8 : 9.5, bold: r[2] === 'g' });
            if (r[1]) p.text(TX + TW - 8, y + 13.5, r[1], { size: 9.5, bold: r[2] === 'g', align: 'right' });
            y += 20;
        });
        y += 14;

        // Mentions
        const paras = [];
        if (quote) {
            (d.steps || []).forEach((st, i) => paras.push([{ t: (i ? '' : "Détail de l'intervention : ") , b: true }, { t: (i + 1) + '. ' + st }]));
            paras.push([{ t: 'Conditions de paiement :', b: true }, { t: S.payment_terms || 'paiement à réception' }]);
            paras.push([{ t: "Devis gratuit. En cas de retard de paiement, pénalités au taux d'intérêt légal majoré de 10 points ; pour les clients professionnels, indemnité forfaitaire de 40 € pour frais de recouvrement (art. L441-10 du Code de commerce)." }]);
        } else if (!credit) {
            paras.push([{ t: 'Conditions de paiement :', b: true }, { t: (S.payment_terms || 'paiement à réception') + (inv.due_date ? ' – au plus tard le ' + day(inv.due_date) : '') + '.' + (S.iban ? ' Virement : IBAN ' + S.iban + '.' : '') + " Pas d'escompte pour paiement anticipé." }]);
            paras.push([{ t: "En cas de retard de paiement, pénalités au taux d'intérêt légal majoré de 10 points ; pour les clients professionnels, indemnité forfaitaire de 40 € pour frais de recouvrement (art. L441-10 et D441-5 du Code de commerce)." }]);
        }
        if (quote && !franchise && (Number(d.vatRate) === 10 || Number(d.vatRate) === 5.5)) paras.push([{ t: "Taux réduit de TVA applicable sous réserve de la remise par le client de l'attestation simplifiée prévue à l'article 279-0 bis du CGI (travaux dans un logement achevé depuis plus de 2 ans)." }]);
        else if (!franchise && (Number(d.vatRate) === 10 || Number(d.vatRate) === 5.5)) paras.push([{ t: "Taux réduit de TVA appliqué sur la base de l'attestation remise par le client (art. 279-0 bis du CGI)." }]);
        if (S.insurance) paras.push([{ t: 'Assurance professionnelle :', b: true }, { t: S.insurance }]);
        if (S.mediator) paras.push([{ t: 'Médiateur de la consommation :', b: true }, { t: S.mediator }]);
        paras.forEach((sg) => { const t = wrap(sg, CW, 8.5); need(t.length * 11); y = p.lines(ML, y, t, { size: 8.5, color: '#374151', lh: 11 }) + 4; });

        // Devis : zone « Bon pour accord »
        if (quote) {
            const SW = (CW - 12) / 2; y += 6;
            const cl = inv.signed_at
                ? wrap([{ t: 'Bon pour accord', b: true }, { t: "– devis reçu avant l'exécution des travaux. Signé électroniquement par" }, { t: inv.signed_name || '', b: true }, { t: 'le ' + new Date(inv.signed_at).toLocaleString('fr-FR') + '.' }], SW - 20, 8.5)
                : wrap([{ t: 'Le client', b: true }, { t: '– date et signature précédées de la mention « Bon pour accord »' }], SW - 20, 8.5);
            const h = Math.max(70, cl.length * 11 + 20); need(h);
            p.rect(ML, y, SW, h, null, '#d1d5db'); p.rect(ML + SW + 12, y, SW, h, null, '#d1d5db');
            p.lines(ML + 10, y + 16, wrap([{ t: "L'entreprise", b: true }], SW - 20, 8.5), { size: 8.5, lh: 11 });
            p.lines(ML + SW + 22, y + 16, cl, { size: 8.5, lh: 11 }); y += h + 8;
        }

        // Bloc de vérification (QR vers /v/…)
        if (qrM) {
            const vcode = inv.verify_code.slice(0, 5) + '-' + inv.verify_code.slice(5);
            const t = quote
                ? wrap([{ t: "Vérifiez l'authenticité de ce devis", b: true }, { t: `Scannez le QR code ou rendez-vous sur ${location.host}/v avec le code` }, { t: vcode + '.', b: true }], CW - 100, 8.5)
                : wrap([{ t: `Vérifiez cette ${credit ? 'pièce' : 'facture'} et l'IBAN avant de payer`, b: true }, { t: `Scannez le QR code ou rendez-vous sur ${location.host}/v avec le code` }, { t: vcode + '.', b: true }, { t: "Si l'IBAN affiché en ligne est différent de celui de ce document, ne payez pas et appelez l'entreprise." }], CW - 100, 8.5);
            const h = Math.max(84, t.length * 11 + 16); y += 4; need(h);
            p.rect(ML, y, CW, h, null, '#d1d5db'); p.qr(qrM, ML + 8, y + (h - 70) / 2, 70);
            p.lines(ML + 88, y + (h - t.length * 11) / 2 + 8, t, { size: 8.5, lh: 11 }); y += h;
        }

        // Pied de page
        pages.forEach((pg, i) => {
            pg.line(ML, H - 40, W - MR, H - 40, '#e5e7eb');
            pg.text(ML, H - 28, [S.company_name, kindTitle(inv) + ' ' + (inv.number || '')].filter(Boolean).join(' – '), { size: 7.5, color: '#6b7280' });
            pg.text(W - MR, H - 28, `${quote ? '' : 'Factur-X EN 16931 · '}page ${i + 1}/${pages.length}`, { size: 7.5, color: '#6b7280', align: 'right' });
        });
        return pages;
    }

    // ---------- assemblage PDF/A-3 ----------
    async function build(inv, opts) {
        opts = opts || {};
        const [L, fR, fB, icc] = await Promise.all([loadLib(), bin('R'), bin('B'), bin('icc')]);
        const { PDFDocument, PDFName, PDFString, PDFHexString } = L;
        const S = (inv.data || {}).seller || {};
        const logo = await logoJpeg(S.logo_url);
        const qrM = inv.verify_code && /^[A-Za-z0-9]{6,40}$/.test(inv.verify_code) && window.QR && window.QR.matrix ? window.QR.matrix(location.origin + '/v/' + inv.verify_code) : null;
        const pages = layout(inv, opts, logo, qrM);

        const pdf = await PDFDocument.create({ updateMetadata: false }), ctx = pdf.context, cat = pdf.catalog;
        const now = new Date(Math.floor(Date.now() / 1000) * 1000);
        const font = (f, bytes, nm) => {
            const m = MET[f];
            const file = ctx.register(ctx.flateStream(bytes, { Length1: bytes.length }));
            const desc = ctx.register(ctx.obj({ Type: 'FontDescriptor', FontName: nm, Flags: 32, FontBBox: m.bbox, ItalicAngle: 0, Ascent: m.ascent, Descent: m.descent, CapHeight: m.capHeight, StemV: m.stemV, FontFile2: file }));
            return ctx.register(ctx.obj({ Type: 'Font', Subtype: 'TrueType', BaseFont: nm, FirstChar: 32, LastChar: 255, Widths: m.widths, FontDescriptor: desc, Encoding: 'WinAnsiEncoding' }));
        };
        const F1 = font('R', fR, 'CDSANR+DejaVuSans'), F2 = font('B', fB, 'CDSANB+DejaVuSans-Bold');
        let im = null;
        if (logo) im = (await pdf.embedJpg(logo.bytes)).ref;
        pages.forEach((pg) => {
            const page = pdf.addPage([W, H]);
            const res = { Font: { F1, F2 } };
            if (pg.image && im) res.XObject = { Im1: im };
            page.node.set(PDFName.of('Resources'), ctx.obj(res));
            page.node.set(PDFName.of('Contents'), ctx.register(ctx.flateStream(pg.o.join('\n'))));
        });

        // Métadonnées (identiques dans Info et XMP)
        const kind = kindTitle(inv), title = clean(`${kind.charAt(0) + kind.slice(1).toLowerCase()} ${inv.number || ''}`).trim();
        const quote = inv.kind === 'quote';
        const author = clean(S.company_name || '').trim(), creator = 'ChronoDevis', producer = quote ? 'ChronoDevis (pdf-lib 1.17.1)' : 'ChronoDevis Factur-X (pdf-lib 1.17.1)';
        pdf.setTitle(title, { showInWindowTitleBar: true }); if (author) pdf.setAuthor(author);
        pdf.setCreator(creator); pdf.setProducer(producer); pdf.setCreationDate(now); pdf.setModificationDate(now);
        const meta = ctx.register(ctx.stream(new TextEncoder().encode(xmp({ fx: !quote, title, author, creator, producer, date: now.toISOString().replace('.000Z', 'Z') })), { Type: 'Metadata', Subtype: 'XML' }));
        cat.set(PDFName.of('Metadata'), meta);
        cat.set(PDFName.of('Lang'), PDFString.of('fr-FR'));

        // Profil couleur sRGB (OutputIntent PDF/A)
        const prof = ctx.register(ctx.flateStream(icc, { N: 3 }));
        cat.set(PDFName.of('OutputIntents'), ctx.obj([{ Type: 'OutputIntent', S: 'GTS_PDFA1', OutputConditionIdentifier: PDFString.of('sRGB IEC61966-2.1'), Info: PDFString.of('sRGB IEC61966-2.1'), RegistryName: PDFString.of('http://www.color.org'), DestOutputProfile: prof }]));

        // Pièce jointe factur-x.xml (relation « Alternative » : mêmes données que le PDF) ; pas pour un devis
        if (!quote) {
        const xml = new TextEncoder().encode(CD.facturX(inv));
        const ef = ctx.register(ctx.flateStream(xml, { Type: 'EmbeddedFile', Subtype: 'text/xml', Params: { Size: xml.length, ModDate: PDFString.fromDate(now) } }));
        const fs = ctx.register(ctx.obj({ Type: 'Filespec', F: PDFString.of('factur-x.xml'), UF: PDFHexString.fromText('factur-x.xml'), Desc: PDFString.of('Factur-X EN 16931'), AFRelationship: 'Alternative', EF: { F: ef, UF: ef } }));
        cat.set(PDFName.of('Names'), ctx.obj({ EmbeddedFiles: { Names: [PDFString.of('factur-x.xml'), fs] } }));
        cat.set(PDFName.of('AF'), ctx.register(ctx.obj([fs])));
        }

        // Identifiant de fichier (obligatoire en PDF/A)
        const idb = crypto.getRandomValues(new Uint8Array(16)), id = Array.from(idb, (b) => (b < 16 ? '0' : '') + b.toString(16)).join('');
        ctx.trailerInfo.ID = ctx.obj([PDFHexString.of(id), PDFHexString.of(id)]);
        return pdf.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false });
    }

    CD.facturXPdf = build;
    // Devis en PDF (même moteur, sans données Factur-X) : sert là où l'impression du navigateur n'existe pas (app iPhone)
    CD.quotePdf = function (q, P, opts) {
        const d = q.data || {}, lines = d.lines || [], franchise = P.vat_regime === 'franchise', rate = franchise ? 0 : Number(d.vatRate) || 0;
        const t = CD.totals(lines, rate), created = new Date(q.created_at || Date.now());
        const iso = (x) => { const z = new Date(x); return isNaN(z) ? '' : new Date(z.getTime() - z.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
        return build({
            kind: 'quote', number: q.number, issue_date: iso(created), valid_until: iso(created.getTime() + (d.validityDays || 30) * 864e5), start_date: d.startDate ? iso(d.startDate) : '',
            title: q.title, client_name: q.client_name, client_address: q.client_address, client_phone: q.client_phone, client_email: q.client_email,
            total_ht: t.ht, total_vat: t.vat, total_ttc: franchise ? t.ht : t.ttc, verify_code: q.verify_code, signed_at: q.signed_at, signed_name: q.signed_name,
            data: { seller: CD.sellerSnapshot(P), lines, vatRate: rate, summary: d.summary, steps: d.steps }
        }, opts);
    };
    CD.quotePdfName = (q) => ('Devis_' + String(q.number || '')).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 80) + '.pdf';
    CD.facturXPdfName = (inv) => (String((KIND_TITLE[inv.kind] === 'AVOIR' ? 'Avoir_' : 'Facture_') + (inv.number || '')).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[._-]+/, '').slice(0, 80) || 'facture') + '.pdf';
})();
