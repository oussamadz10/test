# -*- coding: utf-8 -*-
"""Série « Devis par métier » : un exemple de devis chiffré et les points propres à chaque métier.
Les montants sont des exemples indicatifs (prix variables selon la région, l'accès et les fournitures)."""

DATE, DATE_FR = '2026-12-22', '22 décembre 2026'

def table(rows, total_ht, tva_label, tva, ttc):
    tr = ''.join(f'<tr><td>{a}</td><td class="n">{b}</td><td class="n">{c}</td><td class="n">{d}</td></tr>' for a, b, c, d in rows)
    return ('<div class="tbl"><table><thead><tr><th>Désignation</th><th class="n">Qté</th><th class="n">Prix unitaire HT</th><th class="n">Total HT</th></tr></thead>'
            f'<tbody>{tr}</tbody><tfoot><tr><td colspan="3">Total HT</td><td class="n">{total_ht}</td></tr>'
            f'<tr><td colspan="3">{tva_label}</td><td class="n">{tva}</td></tr><tr><th colspan="3">Total TTC</th><th class="n">{ttc}</th></tr></tfoot></table></div>'
            '<p class="meta">Exemple indicatif : les prix varient selon la région, l\'accès au chantier et les fournitures choisies.</p>')

COMMON_RULES = '''
<h2>Ce que tout devis d'artisan doit contenir</h2>
<ul>
<li>Vos coordonnées complètes : nom ou dénomination, adresse, SIRET, statut (EI, micro-entreprise, SARL…).</li>
<li>Les coordonnées du client et l'adresse du chantier.</li>
<li>La date du devis, sa durée de validité et la date prévue de début des travaux.</li>
<li>Le détail ligne par ligne : quantités, unités, prix unitaires HT, et la distinction entre fournitures et main-d'œuvre.</li>
<li>Le taux de TVA appliqué (ou la mention de franchise « TVA non applicable, art. 293 B du CGI »), les totaux HT et TTC.</li>
<li>Les conditions de paiement (acompte, solde) et, si elle est obligatoire pour vos travaux, votre assurance décennale : assureur et zone couverte.</li>
<li>La mention manuscrite ou la signature électronique « Bon pour accord » du client.</li>
</ul>
<p>Pour les prestations de dépannage, de réparation ou d'entretien au domicile d'un particulier, le devis détaillé est obligatoire <strong>quel que soit le montant</strong> depuis le 1er avril 2017 (arrêté du 24 janvier 2017). La liste complète est dans notre guide <a href="/blog/mentions-obligatoires-devis-artisan/">Les mentions obligatoires du devis d'artisan</a>.</p>
'''

POSTS4 = [
{
 'slug': 'devis-plombier-exemple',
 'date': DATE, 'date_fr': DATE_FR, 'serie': 'metiers',
 'title': 'Devis plombier : exemple chiffré, mentions et erreurs à éviter',
 'short': 'Devis plombier',
 'desc': "Exemple de devis de plombier pour un chauffe-eau 200 L : détail des lignes, TVA, mentions obligatoires et erreurs qui font perdre des chantiers.",
 'lead': "Un devis de plomberie doit être assez précis pour rassurer le client et vous protéger si le chantier se complique. Voici un exemple complet, ligne par ligne, puis ce qu'il ne faut pas oublier.",
 'read': 5,
 'body': '''
<h2>Exemple : remplacement d'un chauffe-eau électrique 200 L</h2>
<p>Chantier type : maison de plus de 2 ans, chauffe-eau vertical dans un cellier, groupe de sécurité à changer, ancien appareil à évacuer. Taux de TVA réduit à 10 % pour des travaux d'amélioration ou d'entretien dans un logement achevé depuis plus de 2 ans.</p>
''' + table([
    ('Chauffe-eau électrique 200 L vertical (fourniture)', '1 u', '470,00 €', '470,00 €'),
    ('Groupe de sécurité 3/4" et siphon', '1 u', '35,00 €', '35,00 €'),
    ('Raccords, flexibles inox et petites fournitures', '1 lot', '30,00 €', '30,00 €'),
    ("Main-d'œuvre : vidange, dépose, pose, mise en eau et en service", '4 h', '55,00 €', '220,00 €'),
    ("Évacuation de l'ancien appareil en déchetterie", '1 forfait', '30,00 €', '30,00 €'),
    ('Déplacement', '1 forfait', '35,00 €', '35,00 €'),
], '820,00 €', 'TVA 10 %', '82,00 €', '902,00 €') + '''
<h2>Les points propres à la plomberie</h2>
<ul>
<li><strong>Séparez fournitures et main-d'œuvre</strong> : le client compare souvent votre prix d'appareil avec celui d'une grande surface. En les séparant, vous montrez la valeur de votre travail.</li>
<li><strong>Prévoyez les imprévus</strong> : vanne d'arrêt grippée, raccord ancien à adapter… Écrivez qu'ils feront l'objet d'un avenant chiffré avant exécution, plutôt que de les inclure au hasard.</li>
<li><strong>Précisez la référence et la garantie de l'appareil</strong> : volume, type de résistance, garantie constructeur de la cuve.</li>
<li><strong>Indiquez l'évacuation de l'ancien appareil</strong> : c'est une question que le client pose presque toujours.</li>
</ul>
''' + COMMON_RULES,
 'faq': [
  ("Un plombier doit-il faire un devis pour une petite réparation ?", "Oui. Pour le dépannage, la réparation ou l'entretien au domicile d'un particulier, un devis détaillé est obligatoire quel que soit le montant depuis le 1er avril 2017 (arrêté du 24 janvier 2017)."),
  ("Quelle TVA pour remplacer un chauffe-eau ?", "Dans un logement achevé depuis plus de 2 ans, les travaux d'amélioration et d'entretien bénéficient en général du taux de 10 %, fourniture et pose comprises, sous les conditions prévues par l'administration fiscale. En micro-entreprise en franchise, aucune TVA n'est facturée."),
  ("Le devis de plomberie peut-il être payant ?", "Oui, à condition d'en informer le client avant de l'établir. Beaucoup d'artisans le rendent gratuit et le déduisent de la facture si le devis est accepté."),
 ],
},
{
 'slug': 'devis-electricien-exemple',
 'date': DATE, 'date_fr': DATE_FR, 'serie': 'metiers',
 'title': 'Devis électricien : exemple chiffré pour une mise aux normes de tableau',
 'short': 'Devis électricien',
 'desc': "Exemple de devis d'électricien pour un tableau électrique : lignes détaillées, TVA, Consuel, mentions obligatoires et conseils pour rassurer le client.",
 'lead': "En électricité, le client ne voit pas ce qu'il achète : il voit un tableau et une facture. Un devis précis, qui explique ce qui sera mis en sécurité, fait souvent la différence face à un concurrent moins cher.",
 'read': 5,
 'body': '''
<h2>Exemple : remplacement d'un tableau électrique (appartement de 60 m²)</h2>
<p>Chantier type : logement de plus de 2 ans, ancien tableau à fusibles, 8 circuits à reprendre. TVA réduite à 10 % pour des travaux d'amélioration dans un logement achevé depuis plus de 2 ans.</p>
''' + table([
    ('Tableau électrique 2 rangées équipé (coffret, peignes, borniers)', '1 u', '180,00 €', '180,00 €'),
    ('Interrupteurs différentiels 40 A 30 mA (type AC et type A)', '2 u', '55,00 €', '110,00 €'),
    ('Disjoncteurs divisionnaires', '8 u', '9,00 €', '72,00 €'),
    ("Main-d'œuvre : dépose, pose, raccordement, repérage des circuits, essais", '6 h', '55,00 €', '330,00 €'),
    ('Déplacement', '1 forfait', '35,00 €', '35,00 €'),
], '727,00 €', 'TVA 10 %', '72,70 €', '799,70 €') + '''
<h2>Les points propres à l'électricité</h2>
<ul>
<li><strong>Décrivez la sécurité apportée</strong> : protection différentielle 30 mA, un disjoncteur par circuit, repérage. C'est ce que le client comprend et ce qu'il paie.</li>
<li><strong>Annoncez ce qui n'est pas compris</strong> : reprise de la terre, remplacement de prises ou de câbles anciens. Mieux vaut une ligne « en option » qu'un litige.</li>
<li><strong>Consuel</strong> : pour une installation neuve ou une rénovation totale qui nécessite une remise sous tension, une attestation de conformité visée par le Consuel est demandée. Indiquez sur le devis si vous la prenez en charge.</li>
<li><strong>Coupure de courant</strong> : précisez sa durée prévue, surtout pour un client qui télétravaille ou un commerce.</li>
</ul>
''' + COMMON_RULES,
 'faq': [
  ("Faut-il un Consuel pour changer un tableau électrique ?", "Pas toujours. L'attestation de conformité visée par le Consuel est exigée pour une installation neuve ou une rénovation totale nécessitant une remise sous tension. Pour un simple remplacement de tableau sur une installation existante, elle n'est en général pas exigée, mais vous pouvez fournir un rapport d'essais."),
  ("Quelle TVA pour une mise aux normes électrique ?", "Dans un logement achevé depuis plus de 2 ans, les travaux d'amélioration relèvent en général du taux de 10 %. En micro-entreprise en franchise de TVA, aucune TVA n'est facturée."),
  ("Un électricien doit-il avoir une assurance décennale ?", "Oui pour les travaux de construction ou d'installation qui relèvent de la garantie décennale ; vos coordonnées d'assurance doivent alors figurer sur le devis et la facture."),
 ],
},
{
 'slug': 'devis-peintre-exemple',
 'date': DATE, 'date_fr': DATE_FR, 'serie': 'metiers',
 'title': 'Devis peintre en bâtiment : exemple au m² et mentions obligatoires',
 'short': 'Devis peintre',
 'desc': "Exemple de devis de peinture pour un salon de 25 m² : calcul des surfaces, préparation, nombre de couches, TVA et mentions obligatoires.",
 'lead': "Un devis de peinture se joue sur deux choses : des surfaces justes et une préparation bien décrite. C'est là que le client compare, et là que naissent la plupart des litiges.",
 'read': 5,
 'body': '''
<h2>Exemple : salon de 25 m², murs et plafond</h2>
<p>Chantier type : hauteur sous plafond 2,50 m, murs en bon état avec quelques trous à reboucher, 1 porte et 1 fenêtre déduites. Surface de murs retenue : 45 m² ; plafond : 25 m². TVA 10 % dans un logement achevé depuis plus de 2 ans.</p>
''' + table([
    ('Protection des sols et des meubles, bâchage', '1 forfait', '60,00 €', '60,00 €'),
    ('Préparation des murs : rebouchage, ponçage, dépoussiérage', '45 m²', '6,00 €', '270,00 €'),
    ("Murs : 1 couche d'impression + 2 couches d'acrylique blanc mat", '45 m²', '14,00 €', '630,00 €'),
    ("Plafond : 1 couche d'impression + 2 couches de peinture mate", '25 m²', '16,00 €', '400,00 €'),
    ('Nettoyage de fin de chantier', '1 forfait', '40,00 €', '40,00 €'),
], '1 400,00 €', 'TVA 10 %', '140,00 €', '1 540,00 €') + '''
<h2>Les points propres à la peinture</h2>
<ul>
<li><strong>Indiquez comment vous mesurez</strong> : surfaces réelles, ouvertures déduites ou non. C'est la première question d'un client qui compare deux devis.</li>
<li><strong>Détaillez la préparation</strong> : rebouchage, ponçage, sous-couche. Un devis « peinture murs 2 couches » sans préparation sera toujours moins cher… et moins bien fait.</li>
<li><strong>Nommez la peinture</strong> : type (acrylique, glycéro), finition (mat, satin), et si possible la marque ou la gamme.</li>
<li><strong>Prévoyez l'état du support</strong> : fissures importantes, papier peint à décoller ou humidité font l'objet d'une ligne séparée ou d'un avenant.</li>
</ul>
''' + COMMON_RULES,
 'faq': [
  ("Comment calculer la surface pour un devis de peinture ?", "Murs : périmètre de la pièce × hauteur, puis on déduit en général les grandes ouvertures (portes, fenêtres). Plafond : longueur × largeur. Indiquez votre méthode sur le devis pour éviter les contestations."),
  ("Un peintre doit-il avoir une assurance décennale ?", "Pas toujours : la peinture purement décorative ne relève en général pas de la garantie décennale, mais une RC professionnelle reste fortement recommandée. Certains travaux (imperméabilisation de façade, par exemple) peuvent en relever."),
  ("Peut-on faire un devis de peinture au forfait ?", "Oui, mais un détail au m² rassure davantage le client et facilite les avenants si la surface change."),
 ],
},
{
 'slug': 'devis-macon-exemple',
 'date': DATE, 'date_fr': DATE_FR, 'serie': 'metiers',
 'title': 'Devis maçon : exemple chiffré pour un muret et points de vigilance',
 'short': 'Devis maçon',
 'desc': "Exemple de devis de maçon pour un muret de 12 m : fondation, parpaings, enduit, évacuation des terres, TVA, décennale et mentions obligatoires.",
 'lead': "En maçonnerie, les mauvaises surprises viennent presque toujours du sol et de l'accès. Un bon devis les anticipe noir sur blanc, ce qui protège à la fois le client et l'artisan.",
 'read': 5,
 'body': '''
<h2>Exemple : muret de clôture de 12 m de long sur 1 m de haut</h2>
<p>Chantier type : terrain plat accessible, muret en parpaings de 20 cm sur semelle de fondation, enduit sur les deux faces. Travaux sur une maison de plus de 2 ans : la TVA dépend de la nature des travaux ; une clôture peut relever du taux normal de 20 %, à vérifier selon votre situation.</p>
''' + table([
    ('Implantation et terrassement de la fondation, évacuation des terres', '12 ml', '25,00 €', '300,00 €'),
    ('Semelle de fondation béton armé (40 × 20 cm)', '12 ml', '45,00 €', '540,00 €'),
    ('Élévation en parpaings de 20 cm, chaînages compris', '12 m²', '65,00 €', '780,00 €'),
    ('Chaperon béton', '12 ml', '22,00 €', '264,00 €'),
    ('Enduit deux faces, finition grattée', '24 m²', '28,00 €', '672,00 €'),
], '2 556,00 €', 'TVA 20 %', '511,20 €', '3 067,20 €') + '''
<h2>Les points propres à la maçonnerie</h2>
<ul>
<li><strong>Le sol</strong> : précisez le type de terrain prévu et ce qui se passe si vous trouvez du rocher, des réseaux enterrés ou un sol instable (avenant chiffré).</li>
<li><strong>L'accès</strong> : un chantier où la brouette remplace la mini-pelle coûte plus cher. Écrivez vos hypothèses.</li>
<li><strong>L'évacuation des terres et des gravats</strong> : quantité, benne, déchetterie. C'est souvent la ligne oubliée.</li>
<li><strong>Les démarches</strong> : une clôture peut nécessiter une déclaration préalable en mairie. Précisez qui s'en charge.</li>
<li><strong>L'assurance décennale</strong> : obligatoire pour les travaux de maçonnerie qui relèvent de la garantie décennale ; ses coordonnées doivent figurer sur le devis.</li>
</ul>
''' + COMMON_RULES,
 'faq': [
  ("Quelle TVA pour un muret de clôture ?", "Cela dépend de la nature exacte des travaux et du logement. Les taux réduits concernent les travaux sur le logement lui-même ; une clôture relève souvent du taux normal de 20 %. En cas de doute, vérifiez auprès de votre comptable ou du service des impôts."),
  ("Le maçon doit-il indiquer son assurance décennale sur le devis ?", "Oui. Lorsque l'assurance décennale est obligatoire pour les travaux, le devis et la facture doivent mentionner l'assureur, les coordonnées et la couverture géographique du contrat."),
  ("Que faire si le terrain réserve une surprise pendant le chantier ?", "Arrêtez la partie concernée, expliquez le problème au client et faites-lui signer un avenant chiffré avant de continuer. Notre guide sur les travaux supplémentaires détaille la méthode."),
 ],
},
]

BREF4 = {
 'devis-plombier-exemple': [
  "Séparez fournitures, main-d'œuvre, évacuation et déplacement : le client voit ce qu'il paie.",
  "Exemple : remplacement d'un chauffe-eau 200 L à 820 € HT, soit 902 € TTC avec une TVA de 10 % (logement de plus de 2 ans).",
  "Dépannage, réparation ou entretien chez un particulier : devis détaillé obligatoire quel que soit le montant depuis le 1er avril 2017.",
  "Prévoyez les imprévus par un avenant chiffré plutôt que de les inclure au hasard.",
 ],
 'devis-electricien-exemple': [
  "Décrivez la sécurité apportée (différentiels 30 mA, un disjoncteur par circuit) : c'est ce que le client comprend.",
  "Exemple : remplacement d'un tableau 2 rangées, 8 circuits, à 727 € HT, soit 799,70 € TTC avec une TVA de 10 %.",
  "L'attestation Consuel est exigée pour une installation neuve ou une rénovation totale avec remise sous tension.",
  "Indiquez ce qui n'est pas compris (terre, prises, câbles anciens) en ligne optionnelle.",
 ],
 'devis-peintre-exemple': [
  "Indiquez la méthode de mesure des surfaces (ouvertures déduites ou non).",
  "Détaillez la préparation : rebouchage, ponçage, sous-couche. C'est là que les devis diffèrent vraiment.",
  "Exemple : salon de 25 m², murs (45 m²) et plafond, à 1 400 € HT, soit 1 540 € TTC avec une TVA de 10 %.",
  "La peinture purement décorative ne relève en général pas de la décennale ; une RC Pro reste recommandée.",
 ],
 'devis-macon-exemple': [
  "Écrivez vos hypothèses sur le sol et l'accès : ce sont les deux causes de dépassement les plus fréquentes.",
  "Exemple : muret de 12 m × 1 m sur semelle, enduit deux faces, à 2 556 € HT, soit 3 067,20 € TTC avec une TVA de 20 %.",
  "N'oubliez pas l'évacuation des terres et des gravats, et précisez qui fait la déclaration en mairie.",
  "L'assurance décennale doit figurer sur le devis lorsqu'elle est obligatoire pour les travaux.",
 ],
}
