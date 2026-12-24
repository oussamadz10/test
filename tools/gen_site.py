#!/usr/bin/env python3
"""Génère les pages publiques de ChronoDevis (accueil + tarifs + mentions) en 4 langues.
Usage : python3 tools/gen_site.py   (écrit dans public/)"""
import html, json, os
ICONS = json.load(open(os.path.join(os.path.dirname(__file__), 'icons.json'), encoding='utf-8'))
def svg(name):
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>'

ROOT = os.path.join(os.path.dirname(__file__), '..', 'public')
SITE = 'https://www.chronodevisia.fr'
V = 19
LANGS = ['fr', 'en', 'es', 'ar']
PATH = {'fr': '/', 'en': '/en/', 'es': '/es/', 'ar': '/ar/'}
OG = {'fr': 'fr_FR', 'en': 'en_GB', 'es': 'es_ES', 'ar': 'ar_AR'}
NAME = {'fr': 'Français', 'en': 'English', 'es': 'Español', 'ar': 'العربية'}

PRICE = {'essentiel': {'month': 19, 'year': 182}, 'pro': {'month': 39, 'year': 374}}

T = {
 'fr': dict(
  title='Logiciel de devis artisan avec IA : devis en 2 min | ChronoDevis',
  desc='Logiciel de devis et factures pour artisans : l\'IA chiffre main d\'œuvre et fournitures à partir d\'un texte ou d\'une photo. Mentions obligatoires intégrées, 7 jours gratuits.',
  nav_feat='Fonctionnalités', nav_price='Tarifs', nav_faq='FAQ', login='Connexion', start='Essai gratuit',
  badge='Pour tous les artisans et toutes les entreprises en France',
  h1='Vos devis en <em>2 minutes</em>, chiffrés par l\'intelligence artificielle',
  lead='Décrivez le chantier ou prenez une photo : ChronoDevis estime la main d\'œuvre, les fournitures et le déplacement, puis prépare un devis à votre nom avec les mentions obligatoires. Plombier, électricien, maçon, peintre… micro-entreprise, SARL ou SAS.',
  cta='Commencer gratuitement – 7 jours', cta_sub='Sans carte bancaire · Sans engagement',
  demo_t='Essayez tout de suite', demo_s='Décrivez des travaux, l\'IA les chiffre en quelques secondes.',
  demo_ph='Ex : repeindre un salon de 25 m², murs et plafond, avec préparation des fissures',
  demo_btn='Estimer', demo_photo='Ajouter une photo',
  f_t='Tout pour chiffrer, envoyer et signer plus vite',
  feats=[('sparkles','Chiffrage par IA','Heures, taux horaire, fournitures avec quantités et prix, déplacement : l\'IA propose, vous ajustez.'),
         ('camera','Analyse de photos','Photographiez l\'équipement ou le chantier : l\'IA identifie le matériel, l\'état et les contraintes.'),
         ('file','Mentions obligatoires intégrées','Numérotation, mentions légales, TVA (20 %, 10 %, 5,5 % ou franchise 293 B), assurance, bon pour accord.'),
         ('link','Votre page client','Un lien à partager : vos clients obtiennent une estimation et vous envoient leur demande directement.'),
         ('wrench','Tous les métiers','Plomberie, électricité, maçonnerie, peinture, menuiserie, couverture, carrelage, paysagisme et plus.'),
         ('building','Toutes les structures','Micro-entreprise, EI, EURL, SARL, SASU, SAS : vos mentions et votre régime de TVA s\'adaptent.'),
         ('phone-app','Sur votre téléphone','Ajoutez ChronoDevis à l\'écran d\'accueil de votre téléphone (Android ou iPhone) et faites vos devis directement sur le chantier.'),
         ('globe','4 langues','Interface en français, anglais, espagnol et arabe. Devis toujours édités en français, avec les mentions prévues par le droit français.')],
  how_t='Comment ça marche', how=[('1','Décrivez ou photographiez','Quelques mots ou une photo du chantier suffisent.'),('2','L\'IA chiffre','Main d\'œuvre, fournitures, déplacement et TVA en quelques secondes.'),('3','Ajustez et envoyez','Modifiez les lignes, éditez le PDF et faites-le signer.')],
  p_t='Des tarifs simples', p_s='7 jours d\'essai gratuit avec toutes les fonctionnalités Pro. Sans carte bancaire.',
  monthly='Mensuel', yearly='Annuel', save='-20 %', per_month='€ / mois', per_year='€ / an', billed_year='soit {m} € / mois, facturé annuellement', tax_note='Prix nets : TVA non applicable, art. 293 B du CGI.',
  ess_n='Essentiel', ess_d='Pour l\'artisan qui démarre.', pro_n='Pro', pro_d='Pour chiffrer plus et convertir vos visiteurs.', popular='',
  ess_f=['40 estimations IA par mois','Devis illimités (PDF) avec mentions obligatoires','Bibliothèque de vos prix','Votre page client','30 demandes clients par mois','Toutes les mentions légales et régimes de TVA'],
  pro_f=['400 estimations IA par mois','Analyse de photos par l\'IA','Dictée vocale des chantiers','Tableau de bord de votre activité','Demandes clients illimitées','Votre logo et vos couleurs','Support prioritaire'],
  choose='Essayer 7 jours gratuits',
  faq_t='Questions fréquentes',
  faq=[('Que se passe-t-il après les 7 jours ?','Rien n\'est prélevé : aucune carte n\'est demandée. Vous choisissez une formule pour continuer, sinon votre compte passe en lecture seule et vos devis restent consultables.'),
       ('Les prix proposés par l\'IA sont-ils fiables ?','L\'IA s\'appuie sur les prix du marché français et sur votre description. C\'est une base de travail : vous pouvez modifier chaque ligne et indiquer votre propre taux horaire.'),
       ('Quelles mentions figurent sur mes devis ?','Numéro, date, durée de validité, identité de l\'entreprise (SIRET, RCS/RM, TVA), assurance, détail des prestations, totaux HT/TVA/TTC, conditions de paiement et zone « bon pour accord ». Elles sont ajoutées automatiquement à partir des informations de votre entreprise : vérifiez-les avant chaque envoi.'),
       ('Puis-je résilier à tout moment ?','Oui, en un clic depuis votre espace. L\'abonnement s\'arrête à la fin de la période payée.'),
       ('Où sont stockées mes données ?','Votre base de données est hébergée dans l\'Union européenne. Certains prestataires (hébergement du site, paiement, calcul des estimations) peuvent traiter des données hors UE dans le cadre prévu par le RGPD : voir la page Confidentialité. Vos données et celles de vos clients ne sont ni revendues ni utilisées à d\'autres fins.')],
  f_legal='Mentions légales', f_cgv='CGV / CGU', f_priv='Confidentialité', f_contact='Contact', rights='Tous droits réservés.',
  est_title='Estimation', est_total='Total estimé HT', est_more='Créez votre compte pour éditer ce devis, ajouter vos mentions et l\'envoyer.', est_cta='Créer mon compte gratuit',
 ),
 'en': dict(
  title='AI quote software for tradespeople in France | ChronoDevis',
  desc='Quote and invoice software for tradespeople in France: AI prices labour and materials from a description or a photo. Required legal mentions built in, 7-day free trial.',
  nav_feat='Features', nav_price='Pricing', nav_faq='FAQ', login='Log in', start='Free trial',
  badge='For every trade and every business in France',
  h1='Your quotes in <em>2 minutes</em>, priced by artificial intelligence',
  lead='Describe the job or take a photo: ChronoDevis estimates labour, materials and travel, then prepares a quote in your name with the required legal mentions. Plumber, electrician, builder, painter… sole trader, SARL or SAS.',
  cta='Start free – 7 days', cta_sub='No credit card · No commitment',
  demo_t='Try it now', demo_s='Describe some work and the AI prices it in seconds.',
  demo_ph='E.g. repaint a 25 m² living room, walls and ceiling, including crack repair',
  demo_btn='Estimate', demo_photo='Add a photo',
  f_t='Everything to price, send and sign faster',
  feats=[('sparkles','AI pricing','Hours, hourly rate, materials with quantities and prices, travel: the AI suggests, you adjust.'),
         ('camera','Photo analysis','Snap the equipment or the site: the AI identifies the hardware, its condition and constraints.'),
         ('file','Legal mentions built in','Numbering, French legal mentions, VAT (20%, 10%, 5.5% or 293 B exemption), insurance, sign-off box.'),
         ('link','Your client page','A link to share: your clients get an estimate and send their request straight to you.'),
         ('wrench','Every trade','Plumbing, electrical, masonry, painting, carpentry, roofing, tiling, landscaping and more.'),
         ('building','Every business type','Micro-entreprise, EI, EURL, SARL, SASU, SAS: your mentions and VAT regime adapt.'),
         ('phone-app','On your phone','Add ChronoDevis to your phone\'s home screen (Android or iPhone) and quote right on site.'),
         ('globe','4 languages','Interface in French, English, Spanish and Arabic. Quotes are always issued in French, with the mentions required by French law.')],
  how_t='How it works', how=[('1','Describe or photograph','A few words or a photo of the job is enough.'),('2','AI prices it','Labour, materials, travel and VAT in seconds.'),('3','Adjust and send','Edit the lines, export the PDF and get it signed.')],
  p_t='Simple pricing', p_s='7-day free trial with all Pro features. No credit card.',
  monthly='Monthly', yearly='Yearly', save='-20%', per_month='€ / month', per_year='€ / year', billed_year='i.e. €{m} / month, billed yearly', tax_note='Net prices: VAT not applicable (art. 293 B of the French tax code).',
  ess_n='Essentiel', ess_d='For tradespeople getting started.', pro_n='Pro', pro_d='Price more and convert your visitors.', popular='',
  ess_f=['40 AI estimates per month','Unlimited quotes (PDF) with required mentions','Your price library','Your client page','30 client requests per month','All legal mentions and VAT regimes'],
  pro_f=['400 AI estimates per month','AI photo analysis','Voice dictation on site','Business dashboard','Unlimited client requests','Your logo and colours','Priority support'],
  choose='Try free for 7 days',
  faq_t='FAQ',
  faq=[('What happens after 7 days?','Nothing is charged: no card is required. Choose a plan to continue; otherwise your account becomes read-only and your quotes stay available.'),
       ('Are the AI prices reliable?','The AI uses French market prices and your description. It\'s a starting point: edit any line and set your own hourly rate.'),
       ('Which mentions appear on my quotes?','Number, date, validity, company identity (SIRET, RCS/RM, VAT), insurance, itemised work, totals excl./incl. VAT, payment terms and a sign-off box. They are added automatically from your business details: check them before each send.'),
       ('Can I cancel anytime?','Yes, in one click from your account. Your plan stops at the end of the paid period.'),
       ('Where is my data stored?','Your database is hosted in the European Union. Some providers (site hosting, payment, estimate calculation) may process data outside the EU under the safeguards of the GDPR: see the Privacy page. Your data and your clients\' data are never sold or used for anything else.')],
  f_legal='Legal notice', f_cgv='Terms', f_priv='Privacy', f_contact='Contact', rights='All rights reserved.',
  est_title='Estimate', est_total='Estimated total excl. VAT', est_more='Create your account to edit this quote, add your details and send it.', est_cta='Create my free account',
 ),
 'es': dict(
  title='Presupuestos de obra en 2 minutos con IA | ChronoDevis',
  desc='Software de presupuestos y facturas para profesionales en Francia: la IA calcula mano de obra y materiales a partir de un texto o una foto. 7 días gratis.',
  nav_feat='Funciones', nav_price='Precios', nav_faq='Preguntas', login='Entrar', start='Prueba gratis',
  badge='Para todos los oficios y todas las empresas en Francia',
  h1='Tus presupuestos en <em>2 minutos</em>, calculados por inteligencia artificial',
  lead='Describe la obra o haz una foto: ChronoDevis estima la mano de obra, los materiales y el desplazamiento, y prepara un presupuesto a tu nombre con las menciones obligatorias. Fontanero, electricista, albañil, pintor… autónomo, SARL o SAS.',
  cta='Empezar gratis – 7 días', cta_sub='Sin tarjeta · Sin compromiso',
  demo_t='Pruébalo ahora', demo_s='Describe un trabajo y la IA lo calcula en segundos.',
  demo_ph='Ej.: pintar un salón de 25 m², paredes y techo, reparando grietas',
  demo_btn='Calcular', demo_photo='Añadir una foto',
  f_t='Todo para presupuestar, enviar y firmar más rápido',
  feats=[('sparkles','Cálculo con IA','Horas, tarifa, materiales con cantidades y precios, desplazamiento: la IA propone, tú ajustas.'),
         ('camera','Análisis de fotos','Fotografía el equipo o la obra: la IA identifica el material, su estado y las dificultades.'),
         ('file','Menciones obligatorias incluidas','Numeración, menciones legales francesas, IVA (20 %, 10 %, 5,5 % o exención 293 B), seguro, firma.'),
         ('link','Tu página de clientes','Un enlace para compartir: tus clientes obtienen una estimación y te envían su solicitud.'),
         ('wrench','Todos los oficios','Fontanería, electricidad, albañilería, pintura, carpintería, tejados, alicatado, jardinería y más.'),
         ('building','Todas las estructuras','Micro-entreprise, EI, EURL, SARL, SASU, SAS: tus menciones y tu régimen de IVA se adaptan.'),
         ('phone-app','En tu teléfono','Añade ChronoDevis a la pantalla de inicio de tu teléfono (Android o iPhone) y presupuesta en la obra.'),
         ('globe','4 idiomas','Interfaz en francés, inglés, español y árabe. Presupuestos siempre en francés, con las menciones previstas por el derecho francés.')],
  how_t='Cómo funciona', how=[('1','Describe o fotografía','Unas palabras o una foto bastan.'),('2','La IA calcula','Mano de obra, materiales, desplazamiento e IVA en segundos.'),('3','Ajusta y envía','Edita las líneas, exporta el PDF y hazlo firmar.')],
  p_t='Precios sencillos', p_s='7 días de prueba gratis con todas las funciones Pro. Sin tarjeta.',
  monthly='Mensual', yearly='Anual', save='-20 %', per_month='€ / mes', per_year='€ / año', billed_year='es decir {m} € / mes, facturado anualmente', tax_note='Precios netos: IVA no aplicable (art. 293 B del código fiscal francés).',
  ess_n='Essentiel', ess_d='Para empezar.', pro_n='Pro', pro_d='Para presupuestar más y convertir visitas.', popular='',
  ess_f=['40 estimaciones IA al mes','Presupuestos ilimitados (PDF) con menciones obligatorias','Biblioteca de tus precios','Tu página de clientes','30 solicitudes de clientes al mes','Todas las menciones legales y regímenes de IVA'],
  pro_f=['400 estimaciones IA al mes','Análisis de fotos con IA','Dictado por voz en la obra','Panel de tu actividad','Solicitudes de clientes ilimitadas','Tu logo y tus colores','Soporte prioritario'],
  choose='Probar 7 días gratis',
  faq_t='Preguntas frecuentes',
  faq=[('¿Qué pasa después de 7 días?','No se cobra nada: no pedimos tarjeta. Elige un plan para continuar; si no, tu cuenta pasa a solo lectura y tus presupuestos siguen disponibles.'),
       ('¿Son fiables los precios de la IA?','La IA usa precios del mercado francés y tu descripción. Es una base: puedes cambiar cada línea e indicar tu propia tarifa.'),
       ('¿Qué menciones aparecen en mis presupuestos?','Número, fecha, validez, identidad de la empresa (SIRET, RCS/RM, IVA), seguro, detalle, totales sin/con IVA, condiciones de pago y firma. Se añaden automáticamente con los datos de tu empresa: revísalos antes de cada envío.'),
       ('¿Puedo cancelar cuando quiera?','Sí, con un clic desde tu cuenta. El plan termina al final del periodo pagado.'),
       ('¿Dónde se guardan mis datos?','Tu base de datos está alojada en la Unión Europea. Algunos proveedores (alojamiento del sitio, pago, cálculo de estimaciones) pueden tratar datos fuera de la UE con las garantías del RGPD: ver la página Privacidad. Tus datos y los de tus clientes nunca se venden ni se usan para otra cosa.')],
  f_legal='Aviso legal', f_cgv='Condiciones', f_priv='Privacidad', f_contact='Contacto', rights='Todos los derechos reservados.',
  est_title='Estimación', est_total='Total estimado sin IVA', est_more='Crea tu cuenta para editar este presupuesto, añadir tus datos y enviarlo.', est_cta='Crear mi cuenta gratis',
 ),
 'ar': dict(
  title='عروض أسعار للحرفيين في دقيقتين بالذكاء الاصطناعي | ChronoDevis',
  desc='برنامج عروض أسعار وفواتير للحرفيين في فرنسا: الذكاء الاصطناعي يحسب اليد العاملة واللوازم من وصف أو صورة. المعلومات الإلزامية مدمجة، 7 أيام مجاناً.',
  nav_feat='المزايا', nav_price='الأسعار', nav_faq='الأسئلة', login='تسجيل الدخول', start='تجربة مجانية',
  badge='لكل الحرف ولكل أشكال المؤسسات في فرنسا',
  h1='عروض أسعارك في <em>دقيقتين</em>، يحسبها الذكاء الاصطناعي',
  lead='صِف الورشة أو التقط صورة: يقدّر ChronoDevis اليد العاملة واللوازم والتنقل، ثم يُعدّ عرض سعر باسمك مع المعلومات الإلزامية. سبّاك، كهربائي، بنّاء، دهّان… مقاول ذاتي أو SARL أو SAS.',
  cta='ابدأ مجاناً – 7 أيام', cta_sub='بدون بطاقة بنكية · بدون التزام',
  demo_t='جرّبه الآن', demo_s='صِف عملاً ما، ويحسب الذكاء الاصطناعي سعره في ثوانٍ.',
  demo_ph='مثال: دهن صالون مساحته 25 م²، الجدران والسقف، مع إصلاح الشقوق',
  demo_btn='احسب', demo_photo='أضف صورة',
  f_t='كل ما تحتاجه لتسعير العروض وإرسالها وتوقيعها أسرع',
  feats=[('sparkles','تسعير بالذكاء الاصطناعي','الساعات، سعر الساعة، اللوازم بكمياتها وأسعارها، التنقل: الذكاء الاصطناعي يقترح وأنت تعدّل.'),
         ('camera','تحليل الصور','صوّر الجهاز أو الورشة: يتعرّف الذكاء الاصطناعي على المعدات وحالتها والصعوبات.'),
         ('file','المعلومات الإلزامية مدمجة','ترقيم، المعلومات القانونية الفرنسية، الضريبة (20٪، 10٪، 5.5٪ أو الإعفاء 293 B)، التأمين، خانة الموافقة.'),
         ('link','صفحتك للزبائن','رابط تشاركه: يحصل زبائنك على تقدير ويرسلون طلبهم إليك مباشرة.'),
         ('wrench','كل الحرف','سباكة، كهرباء، بناء، دهان، نجارة، أسقف، بلاط، حدائق وغيرها.'),
         ('building','كل أشكال المؤسسات','مقاول ذاتي، EI، EURL، SARL، SASU، SAS: معلوماتك القانونية ونظام ضريبتك يتكيّفان.'),
         ('phone-app','على هاتفك','أضف ChronoDevis إلى الشاشة الرئيسية لهاتفك (أندرويد أو آيفون) واصنع عروضك في الورشة مباشرة.'),
         ('globe','4 لغات','الواجهة بالفرنسية والإنجليزية والإسبانية والعربية. عروض الأسعار تصدر دائماً بالفرنسية مع المعلومات التي ينص عليها القانون الفرنسي.')],
  how_t='كيف يعمل', how=[('1','صِف أو صوّر','بضع كلمات أو صورة للورشة تكفي.'),('2','الذكاء الاصطناعي يسعّر','اليد العاملة واللوازم والتنقل والضريبة في ثوانٍ.'),('3','عدّل وأرسل','عدّل البنود، صدّر PDF واجعل الزبون يوقّع.')],
  p_t='أسعار بسيطة', p_s='7 أيام تجربة مجانية بكل مزايا Pro. بدون بطاقة بنكية.',
  monthly='شهري', yearly='سنوي', save='-20٪', per_month='€ / شهرياً', per_year='€ / سنوياً', billed_year='أي {m} € شهرياً، تُدفع سنوياً', tax_note='أسعار صافية: لا تُطبَّق ضريبة القيمة المضافة (المادة 293 B من قانون الضرائب الفرنسي).',
  ess_n='Essentiel', ess_d='للحرفي الذي يبدأ.', pro_n='Pro', pro_d='لتسعير أكثر وتحويل الزوار إلى زبائن.', popular='',
  ess_f=['40 تقديراً بالذكاء الاصطناعي شهرياً','عروض أسعار غير محدودة (PDF) مع المعلومات الإلزامية','مكتبة أسعارك','صفحتك للزبائن','30 طلباً من الزبائن شهرياً','كل المعلومات القانونية وأنظمة الضريبة'],
  pro_f=['400 تقدير بالذكاء الاصطناعي شهرياً','تحليل الصور بالذكاء الاصطناعي','الإملاء الصوتي في الورشة','لوحة أرقام نشاطك','طلبات زبائن غير محدودة','شعارك وألوانك','دعم ذو أولوية'],
  choose='جرّب 7 أيام مجاناً',
  faq_t='أسئلة شائعة',
  faq=[('ماذا يحدث بعد 7 أيام؟','لا يُقتطع أي مبلغ لأننا لا نطلب بطاقة. تختار باقة لتستمر، وإلا يصبح حسابك للقراءة فقط وتبقى عروضك متاحة.'),
       ('هل أسعار الذكاء الاصطناعي موثوقة؟','يعتمد على أسعار السوق الفرنسية ووصفك. هي نقطة انطلاق: يمكنك تعديل كل بند وتحديد سعر ساعتك.'),
       ('ما المعلومات التي تظهر في عروضي؟','رقم، تاريخ، مدة الصلاحية، هوية المؤسسة (SIRET، RCS/RM، الضريبة)، التأمين، تفاصيل الأعمال، المجاميع، شروط الدفع وخانة الموافقة. تُضاف تلقائياً من معلومات مؤسستك: راجعها قبل كل إرسال.'),
       ('هل يمكنني الإلغاء متى شئت؟','نعم، بضغطة واحدة من حسابك. يتوقف الاشتراك في نهاية الفترة المدفوعة.'),
       ('أين تُحفظ بياناتي؟','قاعدة بياناتك مستضافة في الاتحاد الأوروبي. قد يعالج بعض مزوّدي الخدمة (استضافة الموقع، الدفع، حساب التقديرات) بيانات خارج الاتحاد الأوروبي وفق ضمانات RGPD: راجع صفحة الخصوصية. بياناتك وبيانات زبائنك لا تُباع ولا تُستعمل لأي غرض آخر.')],
  f_legal='المعلومات القانونية', f_cgv='الشروط', f_priv='الخصوصية', f_contact='اتصل بنا', rights='جميع الحقوق محفوظة.',
  est_title='التقدير', est_total='المجموع التقديري بدون ضريبة', est_more='أنشئ حسابك لتعديل هذا العرض وإضافة معلوماتك وإرساله.', est_cta='أنشئ حسابي المجاني',
 ),
}

e = html.escape

# Offre de lancement et parrainage (bandeau tarifs)
EXTRA = {
 'fr': dict(launch='Offre de lancement : -50 % sur vos 3 premiers mois (formule mensuelle)', ref_t='Parrainez un artisan : 1 mois offert pour vous deux', ref_s="Chaque abonné reçoit un lien à partager. Quand l'artisan invité s'abonne, vous gagnez chacun un mois gratuit."),
 'en': dict(launch='Launch offer: 50% off your first 3 months (monthly plan)', ref_t='Refer a tradesperson: 1 free month for both of you', ref_s='Every subscriber gets a link to share. When the invited tradesperson subscribes, you each get a free month.'),
 'es': dict(launch='Oferta de lanzamiento: -50 % los 3 primeros meses (plan mensual)', ref_t='Recomienda a un profesional: 1 mes gratis para los dos', ref_s='Cada suscriptor recibe un enlace para compartir. Cuando el invitado se suscribe, cada uno gana un mes gratis.'),
 'ar': dict(launch='عرض الإطلاق: خصم 50٪ على أول 3 أشهر (الاشتراك الشهري)', ref_t='ادعُ حرفياً: شهر مجاني لكليكما', ref_s='كل مشترك يحصل على رابط ليشاركه. عندما يشترك الحرفي المدعو، يربح كل منكما شهراً مجانياً.'),
}

# Avis clients Trustpilot : section masquée tant que TRUSTPILOT_BUSINESS_UNIT_ID n'est pas défini (Vercel).
REV = {
 'fr': ('Avis de nos artisans', 'Avis vérifiés et publiés sur Trustpilot, sans filtre.', 'Voir tous les avis', 'fr-FR'),
 'en': ('What tradespeople say', 'Verified reviews published on Trustpilot, unfiltered.', 'See all reviews', 'en-GB'),
 'es': ('Opiniones de profesionales', 'Opiniones verificadas publicadas en Trustpilot, sin filtros.', 'Ver todas las opiniones', 'es-ES'),
 'ar': ('آراء الحرفيين', 'آراء موثّقة منشورة على Trustpilot دون أي تصفية.', 'عرض كل الآراء', 'fr-FR'),
}

def page(l):
    X = EXTRA[l]
    d = T[l]
    rtl = ' dir="rtl"' if l == 'ar' else ''
    url = SITE + PATH[l]
    alts = '\n'.join(f'<link rel="alternate" hreflang="{x}" href="{SITE}{PATH[x]}">' for x in LANGS) + f'\n<link rel="alternate" hreflang="x-default" href="{SITE}/">'
    app = f'/app/?lang={l}'
    feats = ''.join(f'<div class="card feat"><div class="ic">{svg(i)}</div><h3>{e(a)}</h3><p class="muted small">{e(b)}</p></div>' for i, a, b in d['feats'])
    how = ''.join(f'<div class="card"><div class="pill acc">{n}</div><h3 style="margin-top:10px">{e(a)}</h3><p class="muted small">{e(b)}</p></div>' for n, a, b in d['how'])
    faq = ''.join(f'<details class="faq"><summary>{e(q)}</summary><p class="muted" style="margin:10px 0 0">{e(a)}</p></details>' for q, a in d['faq'])
    def plan(key, best):
        pk = 'ess' if key == 'essentiel' else 'pro'
        feats_ = d[pk + '_f']
        m, y = PRICE[key]['month'], PRICE[key]['year']
        return f'''<div class="card pad-lg price{' best' if best else ''}">
  {f'<span class="pill acc" style="position:absolute;top:-12px;inset-inline-end:20px">{e(d["popular"])}</span>' if best and d['popular'] else ''}
  <h3>{e(d[pk+'_n'])}</h3><p class="muted small">{e(d[pk+'_d'])}</p>
  <div><span class="amt" data-m="{m}" data-y="{y}">{m}</span> <span class="muted small per" data-m="{e(d['per_month'])}" data-y="{e(d['per_year'])}">{e(d['per_month'])}</span></div>
  <div class="xs muted yr hidden">{e(d['billed_year'].replace('{m}', str(round(y/12))))}</div>
  <ul>{''.join(f'<li>{e(x)}</li>' for x in feats_)}</ul>
  <a class="btn {'btn-p' if best else 'btn-d'} btn-block" href="{app}&signup=1&plan={key}">{e(d['choose'])}</a></div>'''
    ld = [{"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "ChronoDevis", "applicationCategory": "BusinessApplication",
           "operatingSystem": "Web, Android, iOS", "inLanguage": l, "url": url, "description": d['desc'],
           "offers": [{"@type": "Offer", "name": "Essentiel", "price": "19.00", "priceCurrency": "EUR"}, {"@type": "Offer", "name": "Pro", "price": "39.00", "priceCurrency": "EUR"}]},
          {"@context": "https://schema.org", "@type": "Organization", "name": "ChronoDevis", "url": SITE + "/", "logo": SITE + "/icons/icon-512.png",
           "email": "contact@chronodevisia.fr", "description": "Logiciel de devis et factures pour artisans du bâtiment (France).",
           "sameAs": ["https://www.facebook.com/profile.php?id=61551553052779", "https://fr.trustpilot.com/review/chronodevisia.fr"]},
          {"@context": "https://schema.org", "@type": "FAQPage", "inLanguage": l,
           "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in d['faq']]}]
    langsel = ''.join(f'<option value="{PATH[x]}"{" selected" if x == l else ""}>{NAME[x]}</option>' for x in LANGS)
    return f'''<!DOCTYPE html>
<html lang="{l}"{rtl}>
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(d['title'])}</title>
<meta name="description" content="{e(d['desc'])}">
<script src="/assets/ref.js?v=1"></script>
<link rel="canonical" href="{url}">
{alts}
<meta name="theme-color" content="#0f172a">
<meta property="og:type" content="website"><meta property="og:site_name" content="ChronoDevis"><meta property="og:locale" content="{OG[l]}">
<meta property="og:title" content="{e(d['title'])}"><meta property="og:description" content="{e(d['desc'])}"><meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/icons/og.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" sizes="48x48" href="/icons/favicon-48.png"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="ChronoDevis">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/app.css?v={V}">
{''.join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in ld)}
<script defer src="/_vercel/insights/script.js"></script>
<script defer src="/assets/consent.js?v=5"></script>
</head>
<body>
<header class="top"><div class="wrap">
  <a class="logo" href="{PATH[l]}"><img src="/icons/icon-192.png" alt="">Chrono<b>Devis</b></a>
  <nav class="nav">
    <a class="lnk" href="#features">{e(d['nav_feat'])}</a><a class="lnk" href="#pricing">{e(d['nav_price'])}</a><a class="lnk" href="#faq">{e(d['nav_faq'])}</a>{'<a class="lnk" href="/blog/">Guides</a>' if l=='fr' else ''}
    <select class="lang" aria-label="Langue">{langsel}</select>
    <a class="btn btn-g btn-sm" href="{app}">{e(d['login'])}</a><a class="btn btn-p btn-sm" href="{app}&signup=1">{e(d['start'])}</a>
  </nav>
</div></header>

<section class="hero"><div class="wrap grid g2" style="align-items:center;gap:40px">
  <div>
    <span class="pill acc"><span class="dot"></span> {e(d['badge'])}</span>
    <h1 style="margin-top:16px">{d['h1']}</h1>
    <p class="lead">{e(d['lead'])}</p>
    <div class="row" style="margin-top:22px"><a class="btn btn-p btn-lg" href="{app}&signup=1">{e(d['cta'])}</a></div>
    <p class="xs muted" style="margin-top:10px">{e(d['cta_sub'])}</p>
  </div>
  <div class="card pad-lg" id="demo">
    <h3>{e(d['demo_t'])}</h3><p class="muted small">{e(d['demo_s'])}</p>
    <textarea class="in" id="demo-text" placeholder="{e(d['demo_ph'])}"></textarea>
    <div id="demo-photo" style="margin:10px 0"></div>
    <button class="btn btn-d btn-block" id="demo-go">{e(d['demo_btn'])}</button>
    <div id="demo-out" style="margin-top:14px"></div>
  </div>
</div></section>

<section class="sec" id="features"><div class="wrap">
  <h2 class="center">{e(d['f_t'])}</h2>
  <div class="grid g4" style="margin-top:28px">{feats}</div>
</div></section>

<section class="sec" style="background:#fff"><div class="wrap">
  <h2 class="center">{e(d['how_t'])}</h2>
  <div class="grid g3" style="margin-top:28px">{how}</div>
</div></section>

<section class="sec" id="pricing"><div class="wrap">
  <h2 class="center">{e(d['p_t'])}</h2><p class="center muted">{e(d['p_s'])}</p>
  <div class="center" style="margin-top:14px"><span class="pill acc launch">{svg('sparkles')} {e(X['launch'])}</span></div>
  <div class="center" style="margin:18px 0 28px"><div class="tog" id="tog"><button class="on" data-i="m">{e(d['monthly'])}</button><button data-i="y">{e(d['yearly'])} <span class="pill ok">{e(d['save'])}</span></button></div></div>
  <div class="grid g2 narrow" style="margin:0 auto">{plan('essentiel', False)}{plan('pro', True)}</div>
  <p class="xs muted center" style="margin-top:14px">{e(d['tax_note'])}</p>
  <div class="card refband narrow"><span class="refic">{svg('gift')}</span><div><strong>{e(X['ref_t'])}</strong><p class="muted small" style="margin:4px 0 0">{e(X['ref_s'])}</p></div></div>
</div></section>

<section class="sec" id="avis" hidden><div class="wrap narrow center">
  <h2>{e(REV[l][0])}</h2><p class="muted">{e(REV[l][1])}</p>
  <a id="tp-sum" class="card" href="https://fr.trustpilot.com/review/chronodevisia.fr" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:14px;margin:22px 0 14px;text-decoration:none;color:inherit;padding:14px 20px"></a>
  <div><a class="btn" href="https://fr.trustpilot.com/review/chronodevisia.fr" target="_blank" rel="noopener">{e(REV[l][2])}</a></div>
</div></section>

<section class="sec" id="faq"><div class="wrap narrow">
  <h2 class="center">{e(d['faq_t'])}</h2><div style="margin-top:24px">{faq}</div>
</div></section>

<footer class="foot"><div class="wrap row between">
  <div>© 2026 ChronoDevis. {e(d['rights'])}</div>
  <div class="row"><a href="/blog/">{'Guides' if l=='fr' else 'Blog (FR)'}</a><a href="/legal.html#mentions">{e(d['f_legal'])}</a><a href="/legal.html#cgv">{e(d['f_cgv'])}</a><a href="/legal.html#confidentialite">{e(d['f_priv'])}</a><a href="/legal.html#contact">{e(d['f_contact'])}</a></div>
</div></footer>

<script src="/assets/i18n.js?v=24"></script>
<script src="/assets/core.js?v=20"></script>
<script type="application/json" id="lp-data">{json.dumps({'signup': app + '&signup=1', 'demo_btn': d['demo_btn'], 'est_cta': d['est_cta'], 'est_more': d['est_more'], 'est_title': d['est_title'], 'est_total': d['est_total']}, ensure_ascii=False).replace('</', '<\\/')}</script>
<script src="/assets/landing.js?v={V}"></script>
</body>
</html>
'''

if __name__ == '__main__':
    for l in LANGS:
        out = os.path.join(ROOT, 'index.html' if l == 'fr' else os.path.join(l, 'index.html'))
        os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, 'w', encoding='utf-8').write(page(l))
    sm = ''.join(f'<url><loc>{SITE}{PATH[l]}</loc>' + ''.join(f'<xhtml:link rel="alternate" hreflang="{x}" href="{SITE}{PATH[x]}"/>' for x in LANGS) + '</url>' for l in LANGS)
    open(os.path.join(ROOT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' + sm + '</urlset>')
    open(os.path.join(ROOT, 'robots.txt'), 'w').write('User-agent: *\nAllow: /\nDisallow: /app/\nDisallow: /api/\nSitemap: ' + SITE + '/sitemap.xml\n')
    print('ok')
