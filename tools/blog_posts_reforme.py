# Guide « facturation électronique » (sources : economie.gouv.fr, service-public.gouv.fr, impots.gouv.fr, décembre 2026)
POSTS3 = [{
    'slug': 'facturation-electronique-artisan-2026-2027',
    'date': '2026-12-16', 'date_fr': '16 décembre 2026', 'serie': 'devis',
    'title': "Facturation électronique 2026-2027 : ce qui change pour les artisans",
    'short': 'Facturation électronique des artisans',
    'desc': "Réception dès septembre 2026, émission en septembre 2027, plateforme agréée, Factur-X, clients particuliers et e-reporting : ce que la réforme change vraiment pour un artisan ou un micro-entrepreneur.",
    'lead': "La réforme de la facturation électronique concerne toutes les entreprises assujetties à la TVA, micro-entreprises comprises. Mais elle ne change pas tout de la même façon selon que vos clients sont des particuliers ou des professionnels. Voici le calendrier, ce que vous devez faire, et ce qui ne change pas.",
    'read': 7,
    'body': """
<h2>Le calendrier : deux dates à retenir</h2>
<ul>
<li><strong>1er septembre 2026 : réception.</strong> Toutes les entreprises, des grands groupes aux micro-entrepreneurs, doivent être capables de <strong>recevoir</strong> des factures électroniques de leurs fournisseurs (grossistes, négoces de matériaux, loueurs…).</li>
<li><strong>1er septembre 2027 : émission pour les PME, TPE et micro-entreprises.</strong> Vos factures adressées à des <strong>entreprises françaises</strong> devront être émises au format électronique. Les grandes entreprises et les ETI y sont soumises depuis le 1er septembre 2026.</li>
</ul>
<p>La franchise en base de TVA ne vous dispense pas de la réforme : vous restez assujetti à la TVA, donc concerné, même si vous ne la facturez pas.</p>

<h2>Une facture électronique, ce n'est pas un PDF envoyé par e-mail</h2>
<p>Au sens de la réforme, une facture électronique contient des <strong>données structurées</strong> lisibles par un logiciel, dans l'un des trois formats reconnus : <strong>Factur-X</strong>, UBL ou CII. Et elle doit transiter par une <strong>plateforme agréée (PA)</strong>, immatriculée par l'administration fiscale (on parlait auparavant de « PDP »). Un simple PDF envoyé par e-mail à un client professionnel ne suffira plus à partir de votre date d'émission.</p>
<p>Le format <strong>Factur-X</strong> est le plus pratique pour un artisan : c'est un PDF que votre client lit normalement, avec à l'intérieur un fichier XML qui contient les mêmes données (montants, TVA, SIRET…) pour les logiciels.</p>

<h2>Vos clients sont des particuliers : ce qui change (peu)</h2>
<p>La facturation électronique obligatoire ne concerne que les échanges <strong>entre entreprises</strong> (B2B). Pour un particulier, votre facture peut rester en <strong>PDF ou sur papier</strong>, comme aujourd'hui.</p>
<p>En revanche, à partir du 1er septembre 2027, vous devrez transmettre à l'administration les <strong>données de vos ventes aux particuliers</strong> (montants, TVA, dates) : c'est l'<strong>e-reporting</strong>. Il passe lui aussi par votre plateforme agréée, qui s'en charge à partir de vos factures.</p>

<h2>Clientèle mixte : le cas le plus fréquent</h2>
<p>Beaucoup d'artisans travaillent à la fois pour des particuliers et pour des professionnels (syndic, agence immobilière, entreprise générale, commerçant…). Vous aurez alors les deux circuits :</p>
<ul>
<li><strong>clients professionnels français</strong> : facture électronique via la plateforme agréée ;</li>
<li><strong>particuliers et clients étrangers</strong> : facture libre (PDF, papier) + e-reporting des données.</li>
</ul>

<h2>Ce que vous devez faire, dans l'ordre</h2>
<ol>
<li><strong>Choisir une plateforme agréée</strong> pour recevoir vos factures fournisseurs (c'est déjà obligatoire). La liste officielle est publiée sur impots.gouv.fr ; certaines proposent une offre gratuite pour les petites entreprises.</li>
<li><strong>Vérifier vos informations</strong> : SIREN/SIRET, raison sociale, adresse, numéro de TVA s'il y en a un. Une erreur bloque l'acheminement des factures.</li>
<li><strong>Collecter le SIREN de vos clients professionnels</strong> : il fait partie des nouvelles mentions obligatoires à partir de votre date d'émission.</li>
<li><strong>Utiliser un logiciel qui produit du Factur-X</strong> et qui sait transmettre vos factures à votre plateforme, ou les déposer vous-même sur celle-ci.</li>
<li><strong>Tester avant septembre 2027</strong> avec un ou deux clients professionnels, pour ne pas découvrir les problèmes le jour J.</li>
</ol>

<h2>Et ChronoDevis dans tout ça ?</h2>
<p>ChronoDevis produit déjà vos factures au format <strong>Factur-X (profil EN 16931)</strong> : un PDF/A-3 avec les données XML intégrées, que vous pouvez déposer sur la plateforme agréée de votre choix. ChronoDevis n'est pas lui-même une plateforme agréée : la transmission officielle se fait par la plateforme que vous aurez choisie. Vos devis, eux, ne sont pas concernés par la réforme.</p>
""",
    'faq': [
        ("Je suis micro-entrepreneur en franchise de TVA : suis-je concerné ?", "Oui. Vous restez assujetti à la TVA, donc vous devez pouvoir recevoir des factures électroniques depuis le 1er septembre 2026, et émettre vos factures aux clients professionnels au format électronique à partir du 1er septembre 2027."),
        ("Mes clients sont uniquement des particuliers : dois-je changer mes factures ?", "Non : vos factures aux particuliers peuvent rester en PDF ou sur papier. À partir du 1er septembre 2027, vous devrez en revanche transmettre les données de ces ventes (e-reporting) via une plateforme agréée."),
        ("Un PDF envoyé par e-mail reste-t-il valable ?", "Pour un client particulier, oui. Pour un client professionnel français, non, à partir de votre date d'obligation d'émission (1er septembre 2027 pour les TPE et micro-entreprises) : la facture doit être au format structuré (Factur-X, UBL ou CII) et passer par une plateforme agréée."),
        ("Qu'est-ce qu'une plateforme agréée ?", "C'est un prestataire immatriculé par l'administration fiscale qui transmet et reçoit les factures électroniques et les données d'e-reporting. La liste à jour est publiée sur impots.gouv.fr. On l'appelait auparavant PDP (plateforme de dématérialisation partenaire)."),
        ("Les devis sont-ils concernés ?", "Non. La réforme porte sur les factures et sur la transmission des données de vente, pas sur les devis."),
    ],
}]
