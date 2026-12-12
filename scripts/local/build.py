#!/usr/bin/env python3
"""Builds /local-business (AI help for local shops, small businesses, freelancers and gig workers),
/languages and one landing page per language at /<code>/ (es, hi, ar, fr, pt, zh, bn, ru, ur, id).

Edit the data below, then run from the repo root:
    python3 scripts/local/build.py
    node scripts/nav/apply-nav.mjs
    python3 scripts/seo/og-images.py
    node scripts/seo/audit.mjs

Language pages are written by Claude (AI-assisted translation) and say so on the page. They form one
hreflang cluster with the English home page (x-default). index.html gets the same hreflang block
between <!-- hreflang:start --> and <!-- hreflang:end -->. To add a language, add an entry to LANGS.
Rules: no business prices (Studio package prices live on /studio pages only), no individual names, no invented statistics.
"""
import importlib.util, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('reg', os.path.join(HERE, '..', 'regions', 'build.py'))
reg = importlib.util.module_from_spec(spec); spec.loader.exec_module(reg)
ROOT, SITE, page_head, crumbs, strip, FOOT, a, keep_nav = reg.ROOT, reg.SITE, reg.page_head, reg.crumbs, reg.strip, reg.FOOT, reg.a, reg.keep_nav
TODAY = '2026-12-04'

def write(url, out, file):
    path = os.path.join(ROOT, file)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(keep_nav(out, path))
    return url

def exists(href):
    p = href.split('#')[0].split('?')[0].strip('/')
    return p == '' or os.path.exists(os.path.join(ROOT, p + '.html')) or os.path.exists(os.path.join(ROOT, p, 'index.html'))

# ---------------------------------------------------------------- /local-business
LB_SHORT = ('MarketCentaur helps local and small businesses get found in Google and AI assistants in their customers\' languages, '
            'answer every call and message, and automate routine admin. Freelancers and gig workers get profiles, proposals and an '
            'earnings and records kit through MarketCentaur Studio. Every job starts with a quote, and a person reviews the work.')

PATHS = [
 ('Local shops and services', 'Shops, cafes, restaurants, salons, clinics, tutors and trades serving one town or neighbourhood.',
  [('/practices/#local-business-pack', 'Local Business Pack'), ('/services/ai-front-desk', 'AI Front Desk: calls and WhatsApp'),
   ('/services/small-business-local-growth', 'Local, retail and ecommerce growth'), ('/use-cases/missed-calls-trades', 'Use case: missed calls in the trades'),
   ('/studio/starter-kits?edition=Local%20shop%20edition#brief', 'Starter kit, local shop edition')]),
 ('Small businesses', 'Teams of two to fifty people that want more enquiries and less manual admin, without hiring.',
  [('/services#automation-sprint', 'AI Workflow Automation Sprint'), ('/services#conversion-sprint', 'Website Conversion Sprint'),
   ('/services/ai-search-visibility', 'AI Search Visibility'), ('/services/ai-training', 'AI Training and Workshops'),
   ('/use-cases/dpdp-readiness-small-businesses', 'Use case: data protection readiness')]),
 ('Freelancers', 'Designers, writers, developers, marketers, editors, virtual assistants and consultants who find clients online.',
  [('/studio/freelancer-client-kit', 'Freelancer client-winning kit'), ('/studio/starter-kits?edition=Freelancer%20edition#brief', 'Portfolio page and brand kit'),
   ('/studio/ai-coaching?edition=Freelancer%20and%20gig%20worker%20edition#brief', 'AI coaching for freelancers'), ('/studio/career-makeover', 'CV and LinkedIn makeover')]),
 ('Gig workers', 'Drivers, riders, home-service professionals and anyone earning from more than one app or client.',
  [('/studio/gig-worker-money-kit', 'Gig earnings and records kit'), ('/studio/ai-coaching?edition=Freelancer%20and%20gig%20worker%20edition#brief', 'AI coaching for admin'),
   ('/studio/family-digital-safety', 'Phone and account safety'), ('/studio/for/freelancers-and-gig-workers', 'All picks for freelancers and gig workers')]),
]

LOCALIZED = [
 ('Your customers\' languages', 'Google profile, WhatsApp replies, menus, service pages and posts in the languages your customers search and speak, checked with the '
  + a('/practices/search-web-ecommerce#local-language-ai-visibility-audit', 'Local-Language AI Visibility Audit') + '.'),
 ('Your local search', 'Accurate listings on Google, Apple and Bing maps, a claimed ChatGPT business profile where available, and review replies that sound like you.'),
 ('Your market\'s rules', 'Privacy, invoicing and AI rules differ by country. Our ' + a('/regions', 'region guides') + ' list the dates that matter, and quotes follow your local norms.'),
 ('Your hours and payments', 'Calls are booked in your time zone. Your quote shows the currency and payment options available where you are.'),
]

LB_FAQ = [
 ('Is AI worth it for a business my size?', 'Often the first useful step is small: answering missed calls, keeping a Google profile current or cutting one weekly admin task. We start with a free check or a short call and suggest one manageable improvement.'),
 ('Do you work with sole traders and one-person businesses?', 'Yes. Sole traders can order through ' + a('/studio', 'MarketCentaur Studio') + ' with a short brief, or book a scoping call for business services.'),
 ('Can you work in my language?', 'Customer-facing content such as profiles, messages, menus and web pages can be made in the languages your customers use. Our own site is available in ' + a('/languages', 'fourteen more languages') + '.'),
 ('Where are your prices?', 'Personal services in ' + a('/studio', 'MarketCentaur Studio') + ' show fixed package prices in US dollars on each service page. Business work gets a fixed quote after a free scoping call.'),
]

def build_local():
    url = '/local-business'
    words = len(LB_SHORT.split()); assert 40 <= words <= 60, words
    title = 'AI for Local Businesses, Freelancers and Gig Workers | MarketCentaur'
    desc = 'AI help for local shops, small businesses, freelancers and gig workers: local and AI search in your languages, AI front desks, profiles, proposals and records.'
    for _, _, links in PATHS:
        for h, _ in links: assert exists(h), h
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebPage', '@id': f'{SITE}{url}', 'name': 'AI help for local shops, small businesses, freelancers and gig workers', 'description': desc,
         'url': f'{SITE}{url}', 'dateModified': TODAY, 'inLanguage': 'en'},
        {'@type': 'Service', '@id': f'{SITE}{url}#service', 'name': 'AI services for local and small businesses, freelancers and gig workers',
         'serviceType': 'AI consulting and done-for-you AI services', 'provider': {'@id': f'{SITE}/#organization'}, 'areaServed': 'Worldwide',
         'audience': [{'@type': 'BusinessAudience', 'name': 'Local and small businesses'}, {'@type': 'Audience', 'audienceType': 'Freelancers and gig workers'}], 'url': f'{SITE}{url}'},
        {'@type': 'FAQPage', '@id': f'{SITE}{url}#faq', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': strip(ans)}} for q, ans in LB_FAQ]},
        crumbs([('Home', '/'), ('Local businesses, freelancers and gig workers', url)])]}
    paths = ''.join(f'<article class="card"><div class="tag">For you if</div><h3>{t}</h3><p>{d}</p><ul class="uc-list">' + ''.join(f'<li>{a(h, lt)}</li>' for h, lt in links) + '</ul></article>' for t, d, links in PATHS)
    loc = ''.join(f'<article class="card"><h3>{t}</h3><p>{d}</p></article>' for t, d in LOCALIZED)
    faq = ''.join(f'<details class="more"><summary>{q}</summary><p>{ans}</p></details>' for q, ans in LB_FAQ)
    body = f'''
<main id="main">
<div class="wrap">
  <header class="hero" style="padding-bottom:28px">
    <div class="eyebrow">Local businesses · Small businesses · Freelancers · Gig workers</div>
    <h1>AI help for local shops, small businesses, freelancers and gig workers</h1>
    <p class="lead">Practical, right-sized AI work for people and businesses without a big team: be found by nearby customers, answer every enquiry, win better clients and spend less time on admin.</p>
  </header>
  <div class="short-answer"><div class="tag">Short answer</div><p>{LB_SHORT}</p></div>

  <section aria-labelledby="paths-heading" style="border-top:0">
    <div class="sectionhead"><div class="eyebrow">Choose your path</div><h2 id="paths-heading">Where to start, by who you are</h2></div>
    <div class="reg-work">{paths}</div>
  </section>

  <section aria-labelledby="loc-heading">
    <div class="sectionhead"><div class="eyebrow">Localized</div><h2 id="loc-heading">Made for your town, market and language</h2><p>Every service above is shaped to where you work and who your customers are. We agree the languages, places and rules on the call or in your brief.</p></div>
    <div class="reg-work">{loc}</div>
  </section>

  <section aria-labelledby="free-heading">
    <div class="sectionhead"><div class="eyebrow">Free</div><h2 id="free-heading">Free checks to start with</h2></div>
    <div class="uc-links">
      <a href="/ai-visibility-check"><span>Free tool</span>Do AI assistants mention your business?</a>
      <a href="/growth-check"><span>Free tool</span>Local growth check</a>
      <a href="/website-enquiry-readiness"><span>Free tool</span>Why visitors aren't enquiring</a>
      <a href="/toolkit"><span>Free download</span>Six AI templates</a>
    </div>
    <p style="margin-top:16px">Running a restaurant, salon, shop, clinic, studio or online store with a team? <a class="textlink" href="/consumer-businesses">See services for consumer-facing businesses →</a></p>
  </section>

  <section id="faq" aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">Questions</div><h2 id="faq-heading">Frequently asked questions</h2></div>
    <div class="faq-list">{faq}</div>
  </section>

  <section aria-labelledby="cta-heading" style="border-top:0;padding-top:10px">
    <div class="cta">
      <div><h2 id="cta-heading">Tell us what you want to fix</h2><p>Businesses: a free 20-minute scoping call in your time zone, then a fixed quote. Freelancers and gig workers: send a short brief and get a quote by email.</p></div>
      <a class="btn primary" href="/contact?service=local-business-pack">Book a scoping call</a>
    </div>
  </section>
  <p class="muted small" style="margin-top:18px">Read a summary in your language: {' · '.join(f'<a class="textlink" href="/{l["code"]}/" hreflang="{l["hreflang"]}" lang="{l["hreflang"]}">{l["native"]}</a>' for l in LANGS)}.</p>
</div>
</main>

'''
    out = page_head(url, title, desc, 'local-business', ld, reg.CSS) + body + FOOT
    return write(url, out, 'local-business.html')

# ---------------------------------------------------------------- language pages
# Each entry: code (URL folder), hreflang, native and English name, rtl, then the translated strings.
# Translated with AI assistance from the English master in this file; the pages say so.
LANGS = [
 dict(code='es', hreflang='es', native='Español', english='Spanish', rtl=False,
  title='MarketCentaur en español: servicios de IA para empresas y personas',
  desc='Ayudamos a negocios locales, pequeñas empresas, freelancers y familias a usar la IA. Cotización cerrada y cada trabajo revisado por una persona.',
  eyebrow='MarketCentaur en español',
  h1='Transformación con IA para cualquier negocio, y servicios de IA hechos para ti',
  lead='Ayudamos a negocios locales, pymes, emprendedores, freelancers y familias a usar la IA: aparecer en internet, responder a cada cliente, reducir el trabajo repetitivo y terminar proyectos personales. La IA hace la mayor parte del trabajo y una persona de nuestro equipo lo revisa.',
  short_label='Respuesta corta',
  short='MarketCentaur es un equipo de servicios de IA que trabaja en línea con clientes de todo el mundo. Las empresas empiezan con una llamada gratuita y una cotización cerrada. Las personas envían un breve formulario a MarketCentaur Studio y reciben una cotización por correo. Una persona revisa cada entrega antes de que llegue a ti.',
  cards_title='¿Qué necesitas?',
  cards=[('Negocios locales y pequeñas empresas', 'Aparece en Google y en los asistentes de IA en el idioma de tus clientes, responde llamadas y mensajes de WhatsApp y consigue más reseñas.', 'Para negocios locales'),
         ('Para personas y familias', 'Videos para fechas especiales, currículum, planes de estudio, informes de investigación y clases de IA, hechos para ti.', 'Ver MarketCentaur Studio'),
         ('Freelancers y trabajadores de plataformas', 'Perfiles en plataformas, propuestas, casos de portafolio y un kit para controlar ingresos y gastos.', 'Ver opciones'),
         ('Herramientas gratuitas', 'Comprueba gratis si los asistentes de IA mencionan tu negocio.', 'Probar gratis')],
  steps_title='Cómo funciona',
  steps=[('Cuéntanos qué necesitas', 'Usa el formulario de contacto o un brief de Studio. Puedes escribirnos en español.'),
         ('Recibe una cotización cerrada', 'Respondemos por correo con el alcance, la fecha de entrega y las formas de pago de tu país.'),
         ('Recibe un trabajo revisado', 'La IA hace la mayor parte del trabajo y una persona lo revisa todo antes de la entrega.')],
  note='Esta página se ha traducido con ayuda de IA. La mayor parte de nuestro sitio está en inglés, y la versión en inglés es la de referencia. Podemos preparar contenido para tus clientes en español.',
  faq_title='Preguntas frecuentes',
  faq=[('¿Puedo escribirles en español?', 'Sí. Escríbenos en español. Respondemos en español siempre que podemos, o en inglés, y te lo indicamos.'),
       ('¿Trabajan en mi país?', 'Sí. Trabajamos en línea con clientes de todo el mundo. Tu cotización muestra la moneda y las formas de pago disponibles en tu país.')],
  cta_title='Empecemos', cta_text='Escríbenos en español y te respondemos con un siguiente paso concreto.', btn='Contactar', btn2='Ver Studio', other='Otros idiomas'),

 dict(code='hi', hreflang='hi', native='हिन्दी', english='Hindi', rtl=False,
  title='MarketCentaur हिन्दी में: व्यवसायों और लोगों के लिए AI सेवाएँ',
  desc='हम स्थानीय व्यवसायों, छोटी कंपनियों, फ्रीलांसरों और परिवारों को AI अपनाने में मदद करते हैं। तय कोटेशन, हर काम की जाँच एक व्यक्ति करता है।',
  eyebrow='MarketCentaur हिन्दी में',
  h1='हर व्यवसाय के लिए AI से बदलाव, और आपके लिए तैयार AI सेवाएँ',
  lead='हम स्थानीय दुकानों, छोटे व्यवसायों, फ्रीलांसरों और परिवारों को AI का सही इस्तेमाल करने में मदद करते हैं: ऑनलाइन दिखना, हर ग्राहक को जवाब देना, रोज़ का दोहराव वाला काम कम करना और निजी काम पूरे करना। ज़्यादातर काम AI करता है और हमारी टीम का एक व्यक्ति उसे जाँचता है।',
  short_label='संक्षेप में',
  short='MarketCentaur एक AI सेवा टीम है जो दुनिया भर के ग्राहकों के साथ ऑनलाइन काम करती है। व्यवसाय एक मुफ़्त कॉल और तय कोटेशन से शुरू करते हैं। आम लोग MarketCentaur Studio में छोटा सा ब्रीफ़ भेजते हैं और ईमेल पर कोटेशन पाते हैं। हर काम आप तक पहुँचने से पहले एक व्यक्ति जाँचता है।',
  cards_title='आपको क्या चाहिए?',
  cards=[('स्थानीय और छोटे व्यवसाय', 'अपने ग्राहकों की भाषा में Google और AI असिस्टेंट में दिखें, कॉल और WhatsApp संदेशों का जवाब दें और रिव्यू बढ़ाएँ।', 'स्थानीय व्यवसायों के लिए'),
         ('आपके और आपके परिवार के लिए', 'खास मौकों के वीडियो, CV, पढ़ाई की योजना, रिसर्च रिपोर्ट और AI सीखने की क्लास, आपके लिए तैयार।', 'MarketCentaur Studio देखें'),
         ('फ्रीलांसर और गिग वर्कर', 'प्लेटफ़ॉर्म प्रोफ़ाइल, प्रपोज़ल, पोर्टफ़ोलियो केस स्टडी और कमाई-खर्च का हिसाब रखने का किट।', 'विकल्प देखें'),
         ('मुफ़्त टूल', 'मुफ़्त में देखें कि AI असिस्टेंट आपके व्यवसाय का नाम लेते हैं या नहीं।', 'मुफ़्त आज़माएँ')],
  steps_title='यह कैसे काम करता है',
  steps=[('बताइए आपको क्या चाहिए', 'संपर्क फ़ॉर्म या Studio ब्रीफ़ भरें। आप हिन्दी में लिख सकते हैं।'),
         ('तय कोटेशन पाइए', 'हम ईमेल पर काम का दायरा, डिलीवरी की तारीख और आपके देश के भुगतान विकल्प भेजते हैं।'),
         ('जाँचा हुआ काम पाइए', 'ज़्यादातर काम AI करता है और डिलीवरी से पहले एक व्यक्ति सब कुछ जाँचता है।')],
  note='यह पेज AI की मदद से अनुवाद किया गया है। हमारी ज़्यादातर वेबसाइट अंग्रेज़ी में है, और अंग्रेज़ी संस्करण ही मूल है। आपके ग्राहकों के लिए हिन्दी में कंटेंट हम बना सकते हैं।',
  faq_title='अक्सर पूछे जाने वाले सवाल',
  faq=[('क्या मैं आपको हिन्दी में लिख सकता हूँ?', 'हाँ। हिन्दी में लिखिए। हम जहाँ तक हो सके हिन्दी में जवाब देते हैं, नहीं तो अंग्रेज़ी में, और यह बता देते हैं।'),
       ('क्या आप मेरे देश में काम करते हैं?', 'हाँ। हम दुनिया भर के ग्राहकों के साथ ऑनलाइन काम करते हैं। आपके कोटेशन में आपके देश की मुद्रा और भुगतान विकल्प लिखे होते हैं।')],
  cta_title='शुरू करें', cta_text='हमें हिन्दी में लिखिए, हम एक साफ़ अगला कदम बताकर जवाब देंगे।', btn='संपर्क करें', btn2='Studio देखें', other='दूसरी भाषाएँ'),

 dict(code='ar', hreflang='ar', native='العربية', english='Arabic', rtl=True,
  title='MarketCentaur بالعربية: خدمات الذكاء الاصطناعي للشركات والأفراد',
  desc='نساعد الأعمال المحلية والشركات الصغيرة والمستقلين والعائلات على استخدام الذكاء الاصطناعي. عرض سعر ثابت، ويراجع شخص كل عمل.',
  eyebrow='MarketCentaur بالعربية',
  h1='تحوّل بالذكاء الاصطناعي لكل نشاط تجاري، وخدمات ذكاء اصطناعي جاهزة لك',
  lead='نساعد المتاجر المحلية والشركات الصغيرة والمستقلين والعائلات على استخدام الذكاء الاصطناعي: الظهور على الإنترنت، والرد على كل عميل، وتقليل الأعمال المتكررة، وإنجاز المشاريع الشخصية. يقوم الذكاء الاصطناعي بمعظم العمل ويراجعه شخص من فريقنا.',
  short_label='باختصار',
  short='MarketCentaur فريق خدمات ذكاء اصطناعي يعمل عبر الإنترنت مع عملاء حول العالم. تبدأ الشركات بمكالمة مجانية وعرض سعر ثابت. ويرسل الأفراد طلبًا قصيرًا إلى MarketCentaur Studio ويتلقون عرض السعر بالبريد الإلكتروني. ويراجع شخص من فريقنا كل عمل قبل أن يصل إليك.',
  cards_title='ماذا تحتاج؟',
  cards=[('الأعمال المحلية والشركات الصغيرة', 'اظهر في Google ومساعدات الذكاء الاصطناعي بلغة عملائك، ورُدّ على المكالمات ورسائل WhatsApp، وزِد التقييمات.', 'للأعمال المحلية'),
         ('للأفراد والعائلات', 'فيديوهات المناسبات، والسير الذاتية، وخطط الدراسة، وتقارير البحث، ودروس الذكاء الاصطناعي، مصنوعة لك.', 'اكتشف MarketCentaur Studio'),
         ('المستقلون والعاملون عبر التطبيقات', 'ملفات تعريف على المنصات، وعروض للمشاريع، ودراسات حالة لأعمالك، ومجموعة لتتبّع الدخل والمصروفات.', 'عرض الخيارات'),
         ('أدوات مجانية', 'تحقّق مجانًا مما إذا كانت مساعدات الذكاء الاصطناعي تذكر نشاطك التجاري.', 'جرّبها مجانًا')],
  steps_title='كيف نعمل',
  steps=[('أخبرنا بما تحتاجه', 'استخدم نموذج التواصل أو طلب Studio. يمكنك الكتابة بالعربية.'),
         ('احصل على عرض سعر ثابت', 'نرد بالبريد الإلكتروني بنطاق العمل وموعد التسليم وطرق الدفع المتاحة في بلدك.'),
         ('استلم عملًا تمت مراجعته', 'يقوم الذكاء الاصطناعي بمعظم العمل، ويراجع شخص كل شيء قبل التسليم.')],
  note='تُرجمت هذه الصفحة بمساعدة الذكاء الاصطناعي. معظم موقعنا باللغة الإنجليزية، والنسخة الإنجليزية هي المرجع. يمكننا إعداد محتوى لعملائك باللغة العربية.',
  faq_title='أسئلة شائعة',
  faq=[('هل يمكنني مراسلتكم بالعربية؟', 'نعم. اكتب لنا بالعربية. نرد بالعربية متى استطعنا، أو بالإنجليزية، ونوضح لك ذلك.'),
       ('هل تعملون في بلدي؟', 'نعم. نعمل عبر الإنترنت مع عملاء حول العالم. يوضح عرض السعر العملة وطرق الدفع المتاحة في بلدك.')],
  cta_title='لنبدأ', cta_text='اكتب لنا بالعربية وسنرد عليك بخطوة تالية واضحة.', btn='تواصل معنا', btn2='اكتشف Studio', other='لغات أخرى'),

 dict(code='fr', hreflang='fr', native='Français', english='French', rtl=False,
  title='MarketCentaur en français : services d’IA pour entreprises et particuliers',
  desc='Nous aidons commerces de proximité, petites entreprises, freelances et familles à utiliser l’IA. Devis ferme, travail relu par une personne.',
  eyebrow='MarketCentaur en français',
  h1='La transformation par l’IA pour toutes les entreprises, et des services d’IA faits pour vous',
  lead='Nous aidons les commerces de proximité, les petites entreprises, les freelances et les familles à utiliser l’IA : être trouvé en ligne, répondre à chaque client, réduire les tâches répétitives et mener à bien des projets personnels. L’IA fait l’essentiel du travail et une personne de notre équipe le relit.',
  short_label='En bref',
  short='MarketCentaur est une équipe de services d’IA qui travaille en ligne avec des clients du monde entier. Les entreprises commencent par un appel gratuit et un devis ferme. Les particuliers envoient un court brief à MarketCentaur Studio et reçoivent un devis par e-mail. Une personne relit chaque livrable avant qu’il vous parvienne.',
  cards_title='De quoi avez-vous besoin ?',
  cards=[('Commerces de proximité et petites entreprises', 'Soyez visible sur Google et dans les assistants IA dans la langue de vos clients, répondez aux appels et aux messages WhatsApp, et obtenez plus d’avis.', 'Pour les commerces de proximité'),
         ('Pour les particuliers et les familles', 'Vidéos pour les grandes occasions, CV, plans de révision, rapports de recherche et cours d’IA, faits pour vous.', 'Découvrir MarketCentaur Studio'),
         ('Freelances et travailleurs des plateformes', 'Profils sur les plateformes, propositions, études de cas pour votre portfolio et un kit pour suivre revenus et dépenses.', 'Voir les options'),
         ('Outils gratuits', 'Vérifiez gratuitement si les assistants IA mentionnent votre entreprise.', 'Essayer gratuitement')],
  steps_title='Comment ça marche',
  steps=[('Dites-nous ce qu’il vous faut', 'Utilisez le formulaire de contact ou un brief Studio. Vous pouvez écrire en français.'),
         ('Recevez un devis ferme', 'Nous répondons par e-mail avec le périmètre, la date de livraison et les moyens de paiement de votre pays.'),
         ('Recevez un travail relu', 'L’IA fait l’essentiel du travail et une personne relit tout avant la livraison.')],
  note='Cette page a été traduite avec l’aide de l’IA. La plus grande partie de notre site est en anglais, et la version anglaise fait foi. Nous pouvons produire en français les contenus destinés à vos clients.',
  faq_title='Questions fréquentes',
  faq=[('Puis-je vous écrire en français ?', 'Oui. Écrivez-nous en français. Nous répondons en français dès que possible, sinon en anglais, et nous vous le précisons.'),
       ('Travaillez-vous dans mon pays ?', 'Oui. Nous travaillons en ligne avec des clients du monde entier. Votre devis indique la devise et les moyens de paiement disponibles dans votre pays.')],
  cta_title='Commençons', cta_text='Écrivez-nous en français et nous vous répondrons avec une prochaine étape concrète.', btn='Nous contacter', btn2='Voir Studio', other='Autres langues'),

 dict(code='pt', hreflang='pt', native='Português', english='Portuguese', rtl=False,
  title='MarketCentaur em português: serviços de IA para empresas e pessoas',
  desc='Ajudamos negócios locais, pequenas empresas, freelancers e famílias a usar IA. Orçamento fechado, trabalho revisado por uma pessoa.',
  eyebrow='MarketCentaur em português',
  h1='Transformação com IA para qualquer negócio, e serviços de IA feitos para você',
  lead='Ajudamos negócios locais, pequenas empresas, freelancers e famílias a usar a IA: ser encontrado na internet, responder a cada cliente, reduzir o trabalho repetitivo e concluir projetos pessoais. A IA faz a maior parte do trabalho e uma pessoa da nossa equipe revisa.',
  short_label='Resposta curta',
  short='A MarketCentaur é uma equipe de serviços de IA que trabalha on-line com clientes do mundo todo. Empresas começam com uma chamada gratuita e um orçamento fechado. Pessoas enviam um briefing curto ao MarketCentaur Studio e recebem o orçamento por e-mail. Uma pessoa revisa cada entrega antes de ela chegar até você.',
  cards_title='Do que você precisa?',
  cards=[('Negócios locais e pequenas empresas', 'Apareça no Google e nos assistentes de IA no idioma dos seus clientes, responda ligações e mensagens de WhatsApp e consiga mais avaliações.', 'Para negócios locais'),
         ('Para pessoas e famílias', 'Vídeos para ocasiões especiais, currículos, planos de estudo, relatórios de pesquisa e aulas de IA, feitos para você.', 'Conhecer o MarketCentaur Studio'),
         ('Freelancers e trabalhadores de aplicativos', 'Perfis nas plataformas, propostas, estudos de caso para o portfólio e um kit para controlar ganhos e despesas.', 'Ver opções'),
         ('Ferramentas gratuitas', 'Verifique de graça se os assistentes de IA mencionam o seu negócio.', 'Testar grátis')],
  steps_title='Como funciona',
  steps=[('Conte o que você precisa', 'Use o formulário de contato ou um briefing do Studio. Você pode escrever em português.'),
         ('Receba um orçamento fechado', 'Respondemos por e-mail com o escopo, a data de entrega e as formas de pagamento do seu país.'),
         ('Receba um trabalho revisado', 'A IA faz a maior parte do trabalho e uma pessoa revisa tudo antes da entrega.')],
  note='Esta página foi traduzida com a ajuda de IA. A maior parte do nosso site está em inglês, e a versão em inglês é a referência. Podemos produzir em português o conteúdo para os seus clientes.',
  faq_title='Perguntas frequentes',
  faq=[('Posso escrever para vocês em português?', 'Sim. Escreva em português. Respondemos em português sempre que possível, ou em inglês, e avisamos você.'),
       ('Vocês atendem no meu país?', 'Sim. Trabalhamos on-line com clientes do mundo todo. O seu orçamento mostra a moeda e as formas de pagamento disponíveis no seu país.')],
  cta_title='Vamos começar', cta_text='Escreva para nós em português e responderemos com um próximo passo concreto.', btn='Fale conosco', btn2='Ver o Studio', other='Outros idiomas'),

 dict(code='zh', hreflang='zh-Hans', native='简体中文', english='Chinese (Simplified)', rtl=False,
  title='MarketCentaur 中文：面向企业和个人的 AI 服务',
  desc='我们帮助本地商家、小企业、自由职业者和家庭用好 AI。固定报价，每项交付都经人工审核。',
  eyebrow='MarketCentaur 中文页面',
  h1='为每一家企业提供 AI 转型，也为你提供省心的 AI 服务',
  lead='我们帮助本地商家、小企业、自由职业者和家庭用好 AI：让客户在网上找到你、回复每一位客户、减少重复工作、完成个人项目。大部分工作由 AI 完成，再由我们团队的成员审核。',
  short_label='简要回答',
  short='MarketCentaur 是一支在线为全球客户提供服务的 AI 团队。企业客户从一次免费沟通电话和一份固定报价开始；个人客户向 MarketCentaur Studio 提交一份简短需求，通过电子邮件收到报价。每一项交付在送到你手中之前，都会由团队成员审核。',
  cards_title='你需要什么？',
  cards=[('本地商家和小企业', '用客户使用的语言出现在 Google 和 AI 助手中，接听电话、回复 WhatsApp 消息，获得更多评价。', '查看本地商家服务'),
         ('个人和家庭', '纪念日视频、简历、学习计划、调研报告和 AI 课程，为你量身制作。', '了解 MarketCentaur Studio'),
         ('自由职业者和零工', '平台个人资料、项目提案、作品集案例，以及记录收入和支出的工具包。', '查看选项'),
         ('免费工具', '免费检查 AI 助手是否会提到你的企业。', '免费试用')],
  steps_title='合作流程',
  steps=[('告诉我们你的需求', '填写联系表单或 Studio 需求表。你可以用中文填写。'),
         ('收到固定报价', '我们通过电子邮件回复工作范围、交付日期以及你所在国家可用的付款方式。'),
         ('收到经过审核的成果', '大部分工作由 AI 完成，交付前由团队成员全部审核。')],
  note='本页面借助 AI 翻译。我们网站的大部分内容为英文，以英文版本为准。我们可以为你的客户制作中文内容。',
  faq_title='常见问题',
  faq=[('我可以用中文联系你们吗？', '可以。请用中文给我们写信。我们会尽量用中文回复，否则用英文回复，并会告诉你。'),
       ('你们在我的国家提供服务吗？', '是的。我们在线为全球客户提供服务。你的报价会列出你所在国家可用的币种和付款方式。')],
  cta_title='开始合作', cta_text='用中文给我们写信，我们会回复一个明确的下一步。', btn='联系我们', btn2='查看 Studio', other='其他语言'),

 dict(code='bn', hreflang='bn', native='বাংলা', english='Bengali', rtl=False,
  title='MarketCentaur বাংলায়: ব্যবসা ও মানুষের জন্য AI পরিষেবা',
  desc='আমরা স্থানীয় ব্যবসা, ছোট প্রতিষ্ঠান, ফ্রিল্যান্সার ও পরিবারকে AI ব্যবহারে সাহায্য করি। নির্দিষ্ট কোটেশন, প্রতিটি কাজ একজন মানুষ যাচাই করেন।',
  eyebrow='MarketCentaur বাংলায়',
  h1='প্রতিটি ব্যবসার জন্য AI দিয়ে রূপান্তর, আর আপনার জন্য তৈরি AI পরিষেবা',
  lead='আমরা স্থানীয় দোকান, ছোট ব্যবসা, ফ্রিল্যান্সার ও পরিবারকে AI কাজে লাগাতে সাহায্য করি: অনলাইনে খুঁজে পাওয়া, প্রতিটি গ্রাহককে উত্তর দেওয়া, একঘেয়ে কাজ কমানো এবং ব্যক্তিগত কাজ শেষ করা। বেশিরভাগ কাজ AI করে এবং আমাদের দলের একজন তা যাচাই করেন।',
  short_label='সংক্ষেপে',
  short='MarketCentaur একটি AI পরিষেবা দল, যা সারা বিশ্বের গ্রাহকদের সঙ্গে অনলাইনে কাজ করে। ব্যবসাগুলি একটি বিনামূল্যের কল এবং নির্দিষ্ট কোটেশন দিয়ে শুরু করে। ব্যক্তিরা MarketCentaur Studio-তে একটি ছোট ব্রিফ পাঠান এবং ইমেলে কোটেশন পান। প্রতিটি কাজ আপনার কাছে পৌঁছানোর আগে একজন মানুষ যাচাই করেন।',
  cards_title='আপনার কী দরকার?',
  cards=[('স্থানীয় ও ছোট ব্যবসা', 'আপনার গ্রাহকদের ভাষায় Google ও AI সহকারীতে দেখা দিন, কল ও WhatsApp বার্তার উত্তর দিন এবং আরও রিভিউ পান।', 'স্থানীয় ব্যবসার জন্য'),
         ('ব্যক্তি ও পরিবারের জন্য', 'বিশেষ উপলক্ষের ভিডিও, সিভি, পড়াশোনার পরিকল্পনা, গবেষণা রিপোর্ট ও AI শেখার ক্লাস, আপনার জন্য তৈরি।', 'MarketCentaur Studio দেখুন'),
         ('ফ্রিল্যান্সার ও গিগ কর্মী', 'প্ল্যাটফর্ম প্রোফাইল, প্রস্তাব, পোর্টফোলিও কেস স্টাডি এবং আয়-ব্যয়ের হিসাব রাখার কিট।', 'বিকল্পগুলি দেখুন'),
         ('বিনামূল্যের টুল', 'AI সহকারীরা আপনার ব্যবসার নাম বলে কি না, বিনামূল্যে দেখে নিন।', 'বিনামূল্যে চেষ্টা করুন')],
  steps_title='কীভাবে কাজ করে',
  steps=[('আপনার প্রয়োজন জানান', 'যোগাযোগ ফর্ম বা Studio ব্রিফ পূরণ করুন। আপনি বাংলায় লিখতে পারেন।'),
         ('নির্দিষ্ট কোটেশন পান', 'আমরা ইমেলে কাজের পরিধি, ডেলিভারির তারিখ এবং আপনার দেশের পেমেন্ট বিকল্প জানাই।'),
         ('যাচাই করা কাজ পান', 'বেশিরভাগ কাজ AI করে এবং ডেলিভারির আগে একজন মানুষ সবকিছু যাচাই করেন।')],
  note='এই পৃষ্ঠাটি AI-এর সাহায্যে অনুবাদ করা হয়েছে। আমাদের ওয়েবসাইটের বেশিরভাগ অংশ ইংরেজিতে, এবং ইংরেজি সংস্করণটিই মূল। আপনার গ্রাহকদের জন্য বাংলায় কনটেন্ট আমরা তৈরি করতে পারি।',
  faq_title='সাধারণ প্রশ্ন',
  faq=[('আমি কি আপনাদের বাংলায় লিখতে পারি?', 'হ্যাঁ। বাংলায় লিখুন। আমরা যতটা সম্ভব বাংলায় উত্তর দিই, না হলে ইংরেজিতে, এবং তা জানিয়ে দিই।'),
       ('আপনারা কি আমার দেশে কাজ করেন?', 'হ্যাঁ। আমরা সারা বিশ্বের গ্রাহকদের সঙ্গে অনলাইনে কাজ করি। আপনার কোটেশনে আপনার দেশের মুদ্রা ও পেমেন্ট বিকল্প লেখা থাকে।')],
  cta_title='শুরু করুন', cta_text='আমাদের বাংলায় লিখুন, আমরা একটি স্পষ্ট পরবর্তী ধাপ জানিয়ে উত্তর দেব।', btn='যোগাযোগ করুন', btn2='Studio দেখুন', other='অন্যান্য ভাষা'),

 dict(code='ru', hreflang='ru', native='Русский', english='Russian', rtl=False,
  title='MarketCentaur на русском: ИИ-услуги для бизнеса и частных лиц',
  desc='Помогаем местному и малому бизнесу, фрилансерам и семьям использовать ИИ. Фиксированная цена после брифа, каждую работу проверяет человек.',
  eyebrow='MarketCentaur на русском',
  h1='Трансформация с помощью ИИ для любого бизнеса и готовые ИИ-услуги для вас',
  lead='Мы помогаем местным магазинам, малому бизнесу, фрилансерам и семьям использовать ИИ: быть заметными в интернете, отвечать каждому клиенту, сокращать рутину и доводить личные проекты до конца. Основную часть работы выполняет ИИ, а человек из нашей команды её проверяет.',
  short_label='Коротко',
  short='MarketCentaur — команда ИИ-услуг, которая работает онлайн с клиентами по всему миру. Компании начинают с бесплатного звонка и фиксированного предложения. Частные лица отправляют короткий бриф в MarketCentaur Studio и получают предложение по электронной почте. Человек из нашей команды проверяет каждую работу до того, как она попадёт к вам.',
  cards_title='Что вам нужно?',
  cards=[('Местный и малый бизнес', 'Будьте заметны в Google и ИИ-ассистентах на языке ваших клиентов, отвечайте на звонки и сообщения в WhatsApp, собирайте больше отзывов.', 'Для местного бизнеса'),
         ('Для частных лиц и семей', 'Видео к праздникам, резюме, учебные планы, исследовательские отчёты и уроки по ИИ, сделанные для вас.', 'Открыть MarketCentaur Studio'),
         ('Фрилансеры и работники платформ', 'Профили на платформах, отклики на проекты, кейсы для портфолио и набор для учёта доходов и расходов.', 'Посмотреть варианты'),
         ('Бесплатные инструменты', 'Бесплатно проверьте, упоминают ли ИИ-ассистенты ваш бизнес.', 'Попробовать бесплатно')],
  steps_title='Как это работает',
  steps=[('Расскажите, что нужно', 'Заполните форму обратной связи или бриф Studio. Можно писать по-русски.'),
         ('Получите фиксированное предложение', 'Мы ответим по почте: объём работ, срок сдачи и способы оплаты для вашей страны.'),
         ('Получите проверенный результат', 'Основную часть работы делает ИИ, а человек проверяет всё перед сдачей.')],
  note='Эта страница переведена с помощью ИИ. Большая часть нашего сайта на английском, и английская версия является основной. Материалы для ваших клиентов мы можем подготовить на русском.',
  faq_title='Частые вопросы',
  faq=[('Можно написать вам по-русски?', 'Да. Пишите по-русски. Мы отвечаем по-русски, когда можем, иначе по-английски, и предупреждаем об этом.'),
       ('Вы работаете в моей стране?', 'Да. Мы работаем онлайн с клиентами по всему миру. В предложении указаны валюта и способы оплаты, доступные в вашей стране.')],
  cta_title='Начнём', cta_text='Напишите нам по-русски, и мы ответим с конкретным следующим шагом.', btn='Связаться', btn2='Открыть Studio', other='Другие языки'),

 dict(code='ur', hreflang='ur', native='اردو', english='Urdu', rtl=True,
  title='MarketCentaur اردو میں: کاروبار اور افراد کے لیے AI خدمات',
  desc='ہم مقامی کاروبار، چھوٹی کمپنیوں، فری لانسرز اور خاندانوں کو AI استعمال کرنے میں مدد دیتے ہیں۔ طے شدہ کوٹیشن، ہر کام ایک شخص جانچتا ہے۔',
  eyebrow='MarketCentaur اردو میں',
  h1='ہر کاروبار کے لیے AI کے ذریعے تبدیلی، اور آپ کے لیے تیار AI خدمات',
  lead='ہم مقامی دکانوں، چھوٹے کاروبار، فری لانسرز اور خاندانوں کو AI کے درست استعمال میں مدد دیتے ہیں: آن لائن نظر آنا، ہر گاہک کو جواب دینا، روزمرہ کا دہرایا جانے والا کام کم کرنا اور ذاتی کام مکمل کرنا۔ زیادہ تر کام AI کرتا ہے اور ہماری ٹیم کا ایک فرد اسے جانچتا ہے۔',
  short_label='مختصر جواب',
  short='MarketCentaur ایک AI خدمات ٹیم ہے جو دنیا بھر کے کلائنٹس کے ساتھ آن لائن کام کرتی ہے۔ کاروبار ایک مفت کال اور طے شدہ کوٹیشن سے آغاز کرتے ہیں۔ افراد MarketCentaur Studio کو ایک مختصر بریف بھیجتے ہیں اور ای میل پر کوٹیشن حاصل کرتے ہیں۔ ہر کام آپ تک پہنچنے سے پہلے ایک شخص جانچتا ہے۔',
  cards_title='آپ کو کیا چاہیے؟',
  cards=[('مقامی اور چھوٹے کاروبار', 'اپنے گاہکوں کی زبان میں Google اور AI اسسٹنٹس میں نظر آئیں، کالز اور WhatsApp پیغامات کا جواب دیں اور زیادہ ریویوز حاصل کریں۔', 'مقامی کاروبار کے لیے'),
         ('افراد اور خاندانوں کے لیے', 'خاص مواقع کی ویڈیوز، سی وی، پڑھائی کے منصوبے، تحقیقی رپورٹس اور AI سیکھنے کی کلاسیں، آپ کے لیے تیار۔', 'MarketCentaur Studio دیکھیں'),
         ('فری لانسرز اور گِگ ورکرز', 'پلیٹ فارم پروفائلز، پروپوزلز، پورٹ فولیو کیس اسٹڈیز اور آمدنی و اخراجات کا حساب رکھنے کی کٹ۔', 'آپشنز دیکھیں'),
         ('مفت ٹولز', 'مفت میں دیکھیں کہ AI اسسٹنٹس آپ کے کاروبار کا ذکر کرتے ہیں یا نہیں۔', 'مفت آزمائیں')],
  steps_title='یہ کیسے کام کرتا ہے',
  steps=[('بتائیں آپ کو کیا چاہیے', 'رابطہ فارم یا Studio بریف پُر کریں۔ آپ اردو میں لکھ سکتے ہیں۔'),
         ('طے شدہ کوٹیشن حاصل کریں', 'ہم ای میل پر کام کا دائرہ، ڈیلیوری کی تاریخ اور آپ کے ملک کے ادائیگی کے طریقے بتاتے ہیں۔'),
         ('جانچا ہوا کام حاصل کریں', 'زیادہ تر کام AI کرتا ہے اور ڈیلیوری سے پہلے ایک شخص سب کچھ جانچتا ہے۔')],
  note='یہ صفحہ AI کی مدد سے ترجمہ کیا گیا ہے۔ ہماری ویب سائٹ کا زیادہ تر حصہ انگریزی میں ہے، اور انگریزی ورژن ہی اصل ہے۔ ہم آپ کے گاہکوں کے لیے اردو میں مواد تیار کر سکتے ہیں۔',
  faq_title='عام سوالات',
  faq=[('کیا میں آپ کو اردو میں لکھ سکتا ہوں؟', 'جی ہاں۔ اردو میں لکھیں۔ ہم جہاں تک ممکن ہو اردو میں جواب دیتے ہیں، ورنہ انگریزی میں، اور یہ بتا دیتے ہیں۔'),
       ('کیا آپ میرے ملک میں کام کرتے ہیں؟', 'جی ہاں۔ ہم دنیا بھر کے کلائنٹس کے ساتھ آن لائن کام کرتے ہیں۔ آپ کی کوٹیشن میں آپ کے ملک کی کرنسی اور ادائیگی کے طریقے درج ہوتے ہیں۔')],
  cta_title='آغاز کریں', cta_text='ہمیں اردو میں لکھیں، ہم ایک واضح اگلا قدم بتا کر جواب دیں گے۔', btn='رابطہ کریں', btn2='Studio دیکھیں', other='دوسری زبانیں'),

 dict(code='id', hreflang='id', native='Bahasa Indonesia', english='Indonesian', rtl=False,
  title='MarketCentaur dalam Bahasa Indonesia: layanan AI untuk bisnis dan individu',
  desc='Kami membantu usaha lokal, UMKM, freelancer, dan keluarga memakai AI. Penawaran harga tetap, setiap hasil diperiksa oleh orang.',
  eyebrow='MarketCentaur dalam Bahasa Indonesia',
  h1='Transformasi dengan AI untuk setiap bisnis, dan layanan AI yang dikerjakan untuk Anda',
  lead='Kami membantu toko lokal, usaha kecil, freelancer, dan keluarga memakai AI: mudah ditemukan secara online, membalas setiap pelanggan, mengurangi pekerjaan berulang, dan menyelesaikan proyek pribadi. Sebagian besar pekerjaan dilakukan AI dan diperiksa oleh anggota tim kami.',
  short_label='Jawaban singkat',
  short='MarketCentaur adalah tim layanan AI yang bekerja secara online dengan klien di seluruh dunia. Bisnis memulai dengan panggilan gratis dan penawaran harga tetap. Individu mengirim brief singkat ke MarketCentaur Studio dan menerima penawaran lewat email. Setiap hasil kerja diperiksa oleh anggota tim sebelum sampai kepada Anda.',
  cards_title='Apa yang Anda butuhkan?',
  cards=[('Usaha lokal dan UMKM', 'Tampil di Google dan asisten AI dalam bahasa pelanggan Anda, jawab telepon dan pesan WhatsApp, dan dapatkan lebih banyak ulasan.', 'Untuk usaha lokal'),
         ('Untuk individu dan keluarga', 'Video untuk momen spesial, CV, rencana belajar, laporan riset, dan kelas AI, dibuat untuk Anda.', 'Lihat MarketCentaur Studio'),
         ('Freelancer dan pekerja gig', 'Profil di platform, proposal, studi kasus portofolio, dan kit pencatat pendapatan dan pengeluaran.', 'Lihat pilihan'),
         ('Alat gratis', 'Cek gratis apakah asisten AI menyebut bisnis Anda.', 'Coba gratis')],
  steps_title='Cara kerjanya',
  steps=[('Ceritakan kebutuhan Anda', 'Isi formulir kontak atau brief Studio. Anda boleh menulis dalam Bahasa Indonesia.'),
         ('Terima penawaran harga tetap', 'Kami membalas lewat email dengan ruang lingkup, tanggal penyerahan, dan metode pembayaran untuk negara Anda.'),
         ('Terima hasil yang sudah diperiksa', 'AI mengerjakan sebagian besar pekerjaan dan seseorang memeriksa semuanya sebelum diserahkan.')],
  note='Halaman ini diterjemahkan dengan bantuan AI. Sebagian besar situs kami berbahasa Inggris, dan versi bahasa Inggris menjadi acuan. Kami dapat membuat konten untuk pelanggan Anda dalam Bahasa Indonesia.',
  faq_title='Pertanyaan umum',
  faq=[('Bolehkah saya menulis dalam Bahasa Indonesia?', 'Boleh. Tulis dalam Bahasa Indonesia. Kami membalas dalam Bahasa Indonesia jika memungkinkan, atau dalam bahasa Inggris, dan kami beri tahu.'),
       ('Apakah Anda melayani negara saya?', 'Ya. Kami bekerja online dengan klien di seluruh dunia. Penawaran Anda mencantumkan mata uang dan metode pembayaran yang tersedia di negara Anda.')],
  cta_title='Mari mulai', cta_text='Tulis kepada kami dalam Bahasa Indonesia dan kami akan membalas dengan langkah berikutnya yang jelas.', btn='Hubungi kami', btn2='Lihat Studio', other='Bahasa lain'),
]

I18N_DIR = os.path.join(ROOT, 'content', 'i18n')
I18N = {f[:-5]: json.load(open(os.path.join(I18N_DIR, f), encoding='utf-8')) for f in sorted(os.listdir(I18N_DIR)) if f.endswith('.json') and f not in ('countries.json', 'machine.json')}
EXTRA = [('de', 'de', 'Deutsch', 'German'), ('ja', 'ja', '日本語', 'Japanese'),
         ('es-es', 'es-ES', 'Español (España)', 'Spanish (Spain)'), ('pt-pt', 'pt-PT', 'Português (Portugal)', 'Portuguese (Portugal)'),
         ('it', 'it', 'Italiano', 'Italian')]
for code, hl, native, english in EXTRA:
    LANGS.append(dict(code=code, hreflang=hl, native=native, english=english, rtl=False, **I18N[code]['landing']))
for l in LANGS:
    if l['code'] == 'es': l['english'] = 'Spanish (Latin America)'
    if l['code'] == 'pt': l['native'], l['english'] = 'Português (Brasil)', 'Portuguese (Brazil)'
    l['base'] = l['code'].split('-')[0]          # es-es uses the /es/ Studio and local pages
LOCALIZED_LANGS = [l for l in LANGS if 'studio' in I18N.get(l['code'], {})]

# ---------------------------------------------------------------- countries (demand ranking, see content/i18n/countries.json)
COUNTRY = json.load(open(os.path.join(I18N_DIR, 'countries.json'), encoding='utf-8'))
LANG_STATUS = COUNTRY['languages']
for l in LANGS: assert l['code'] in LANG_STATUS, ('add the language to countries.json', l['code'])

def score(c): return round(sum(c[k] * w for k, w in COUNTRY['weights'].items()), 2)

def tier(c):
    if c.get('hold') or not c.get('page'): return None
    s = score(c)
    for t in ('1', '2', '3'):
        if s >= COUNTRY['cutoffs'][t]: return int(t)
    return None

COUNTRIES = sorted(COUNTRY['countries'], key=lambda c: -score(c))
ACTIVE = [c for c in COUNTRIES if tier(c)]
COUNTRY_HL = {}   # language folder -> extra language-country hreflang codes
for c in ACTIVE:
    pairs = ([(c['hreflang'], c['page'])] if c.get('hreflang') else []) + [tuple(x) for x in c.get('extra_hreflang', [])]
    for hl, page in pairs:
        COUNTRY_HL.setdefault(page.strip('/'), []).append(hl)
# Languages that get the localized brief form (active, with a Studio page)
BRIEF_LANGS = [l for l in LOCALIZED_LANGS if LANG_STATUS[l['code']] == 'active' and 'brief' in I18N[l['code']]]

def cluster(en_url, suffix, langs, en=True):
    """hreflang block for one page and its translations. en=False: no English equivalent, x-default still points to en_url."""
    lines = ([f'<link rel="alternate" hreflang="en" href="{SITE}{en_url}">'] if en else []) + \
            [f'<link rel="alternate" hreflang="{hl}" href="{SITE}/{l["code"]}/{suffix}">' for l in langs for hl in [l["hreflang"]] + COUNTRY_HL.get(l["code"], [])] + \
            ([f'<link rel="alternate" hreflang="x-default" href="{SITE}{en_url}">'] if en else [])
    return '<!-- hreflang:start -->\n' + '\n'.join(lines) + '\n<!-- hreflang:end -->'

def hreflang_block():
    return cluster('/', '', LANGS)

LANG_CSS = reg.CSS + '''
.lang-page{font-family:Manrope,system-ui,-apple-system,"Segoe UI","Noto Sans","Noto Sans Devanagari","Noto Sans Bengali","Noto Naskh Arabic","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif}
.lang-page[dir=rtl] .short-answer,.lang-page[dir=rtl] .card,.lang-page[dir=rtl] .hero{text-align:right}
.lang-page .cards4{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:18px}
.lang-page .steps3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:18px}
.lang-page .card h3{margin:0 0 6px;font-size:17px}.lang-page .card p{margin:0 0 10px;color:var(--muted);font-size:15px;line-height:1.7}
.lang-list a{margin:0 10px 8px 0;display:inline-block}
.lang-sub{margin:22px 0 0}.lang-sub a[aria-current]{border-color:var(--accent);color:var(--accent)}
@media(max-width:900px){.lang-page .cards4,.lang-page .steps3{grid-template-columns:1fr}}'''

def build_lang(l):
    url = f'/{l["code"]}/'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebPage', '@id': f'{SITE}{url}', 'name': l['h1'], 'description': l['desc'], 'url': f'{SITE}{url}', 'inLanguage': l['hreflang'],
         'dateModified': TODAY, 'isPartOf': {'@id': f'{SITE}/#website'}, 'about': {'@id': f'{SITE}/#organization'}},
        {'@type': 'FAQPage', '@id': f'{SITE}{url}#faq', 'inLanguage': l['hreflang'], 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': ans}} for q, ans in l['faq']]},
        crumbs([('MarketCentaur', '/'), (l['native'], url)])]}
    cards = ''.join(f'<article class="card"><h3>{t}</h3><p>{d}</p><a class="textlink bottom" href="{h}">{lt} →</a></article>' for (t, d, lt), h in zip(l['cards'], [f"/{l['base']}/local-business", f"/{l['base']}/studio", '/studio/for/freelancers-and-gig-workers', '/ai-visibility-check']))
    steps = ''.join(f'<article class="card"><div class="tag">{i}</div><h3>{t}</h3><p>{d}</p></article>' for i, (t, d) in enumerate(l['steps'], 1))
    faq = ''.join(f'<details class="more"><summary>{q}</summary><p>{ans}</p></details>' for q, ans in l['faq'])
    others = ''.join(f'<a class="textlink" href="/{o["code"]}/" hreflang="{o["hreflang"]}" lang="{o["hreflang"]}">{o["native"]}</a>' for o in LANGS if o is not l)
    dirattr = ' dir="rtl"' if l['rtl'] else ''
    body = f'''
<main id="main" class="lang-page" lang="{l['hreflang']}"{dirattr}>
<div class="wrap">
  {subnav(l, '') if 'nav' in I18N.get(l['code'], {}) else ''}
  <header class="hero" style="padding-bottom:28px">
    <div class="eyebrow">{l['eyebrow']}</div>
    <h1>{l['h1']}</h1>
    <p class="lead">{l['lead']}</p>
  </header>
  <div class="short-answer"><div class="tag">{l['short_label']}</div><p>{l['short']}</p></div>
  <section aria-labelledby="need-heading" style="border-top:0">
    <div class="sectionhead"><h2 id="need-heading">{l['cards_title']}</h2></div>
    <div class="cards4">{cards}</div>
  </section>
  <section aria-labelledby="how-heading">
    <div class="sectionhead"><h2 id="how-heading">{l['steps_title']}</h2></div>
    <div class="steps3">{steps}</div>
    <p class="muted small" style="margin-top:14px">{l['note']} <a class="textlink" href="/" hreflang="en" lang="en">English</a></p>
  </section>
  <section id="faq" aria-labelledby="faq-heading">
    <div class="sectionhead"><h2 id="faq-heading">{l['faq_title']}</h2></div>
    <div class="faq-list">{faq}</div>
  </section>
  <section aria-labelledby="cta-heading" style="border-top:0;padding-top:10px">
    <div class="cta">
      <div><h2 id="cta-heading">{l['cta_title']}</h2><p>{l['cta_text']}</p></div>
      <div class="actions"><a class="btn primary" href="/contact?lang={l['code']}">{l['btn']}</a> <a class="btn" href="/studio">{l['btn2']}</a></div>
    </div>
  </section>
  <p class="muted small lang-list" style="margin-top:18px">{l['other']}: <a class="textlink" href="/" hreflang="en" lang="en">English</a> {others} · <a class="textlink" href="/languages" lang="en">All languages</a></p>
</div>
</main>

'''
    out = page_head(url, l['title'], l['desc'].replace('"', '&quot;'), 'languages', ld, LANG_CSS) + body + FOOT
    out = out.replace('<html lang="en-US">', f'<html lang="{l["hreflang"]}"{dirattr}>', 1)
    out = out.replace(f'<link rel="canonical" href="{SITE}{url}">', f'<link rel="canonical" href="{SITE}{url}">\n{hreflang_block()}', 1)
    # nav and footer stay English and left-to-right; only <main> is right-to-left
    if l['rtl']: out = out.replace(f'<html lang="{l["hreflang"]}" dir="rtl">', f'<html lang="{l["hreflang"]}">', 1)
    return write(url, out, f'{l["code"]}/index.html')

LANG_FAQ = [
 ('Why these languages?', 'They are the most widely spoken languages after English, by total speakers, as listed by Ethnologue and summarised by ' + a('https://www.britannica.com/topic/languages-by-total-number-of-speakers-2228881', 'Britannica') + ': Mandarin Chinese, Hindi, Spanish, French, Arabic, Bengali, Portuguese, Russian, Urdu and Indonesian. We added German and Japanese because they are among the most used languages for website content, after English and Spanish, according to ' + a('https://w3techs.com/technologies/history_overview/content_language', 'W3Techs') + '. Since December 2026 we choose where to go deeper by demand for our services in each country: market size, whether buyers can pay us easily, how much small businesses and consumer services there still do by hand, and how many buyers abroad (freelancers paid in US dollars, families buying for relatives back home) shop in that language. That added Italian, as Italy is one of PayPal\'s five largest markets by users (' + a('https://www.oberlo.com/statistics/paypal-users-by-country', 'Oberlo') + ').'),
 ('Why local phrasing instead of word-for-word translation?', 'Each page is written the way people in that market talk about the same things: a cotización in Latin America and a presupuesto in Spain, MEI in Brazil, autónomos in Spain, UMKM and ojol drivers in Indonesia, 確定申告 in Japan and ITR in India. Spanish and Portuguese have separate pages for Spain and Portugal. Arabic pages use Modern Standard Arabic, which is how businesses write across the Arab world.'),
 ('Who translated these pages?', 'Each page was translated with AI assistance from our English text. The English site is the reference; if anything reads oddly, tell us and we will fix it.'),
 ('Can you make content for my customers in these languages?', 'Yes. Customer-facing content such as web pages, profiles, messages and campaigns can be produced in these and other languages through ' + a('/services/ai-localization', 'AI Localization') + ', with a review step agreed for each language.'),
]

REGION_ORDER = ['North America', 'Latin America', 'Europe', 'Middle East and Africa', 'South Asia', 'Asia-Pacific']

def country_section():
    """Countries we target now, grouped by region, each with the page that serves it best."""
    groups = ''
    for r in REGION_ORDER:
        cs = [c for c in ACTIVE if c['region'] == r]
        if not cs: continue
        items = ''.join(f'<li><a class="textlink" href="{c["page"]}">{c["name"]}</a></li>' for c in sorted(cs, key=lambda c: c['name']))
        groups += f'<article class="card"><h3>{r}</h3><ul class="uc-list">{items}</ul></article>'
    return (f'<section id="countries" aria-labelledby="countries-heading"><div class="sectionhead"><div class="eyebrow">Countries</div>'
            f'<h2 id="countries-heading">Choose your country</h2><p>The {len(ACTIVE)} countries where we see the most demand and opportunity for our services, each linked to the page in its language or its region guide. '
            'Studio prices are the same everywhere, in US dollars, and every quote lists the payment options available to you. Clients in other countries are welcome too.</p></div>'
            f'<div class="grid g3">{groups}</div></section>')

def build_languages():
    url = '/languages'
    desc = f'MarketCentaur in {len(LANGS)} language versions, from German, Japanese, French and Italian to Spanish and Portuguese, plus a guide to the countries we serve.'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'CollectionPage', '@id': f'{SITE}{url}#collection', 'name': 'MarketCentaur in your language', 'description': desc, 'url': f'{SITE}{url}',
         'hasPart': [{'@id': f'{SITE}/{l["code"]}/'} for l in LANGS]},
        {'@type': 'FAQPage', '@id': f'{SITE}{url}#faq', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': strip(ans)}} for q, ans in LANG_FAQ]},
        crumbs([('Home', '/'), ('Languages', url)])]}
    cards = ''.join(f'<a class="card" href="/{l["code"]}/" hreflang="{l["hreflang"]}"><div class="tag">{l["english"]}</div><h3 lang="{l["hreflang"]}"{" dir=\"rtl\"" if l["rtl"] else ""}>{l["native"]}</h3><p lang="{l["hreflang"]}"{" dir=\"rtl\"" if l["rtl"] else ""}>{l["eyebrow"]}</p></a>' for l in LANGS)
    MT_LANGS = [m for m in json.load(open(os.path.join(I18N_DIR, 'machine.json'), encoding='utf-8'))['languages']
                if m['folder'] not in {l['code'] for l in LANGS} and os.path.exists(os.path.join(ROOT, m['folder'], 'index.html'))]
    cards += ''.join(f'<a class="card" href="/{m["folder"]}/" hreflang="{m["hreflang"]}"><div class="tag">{m["english"]}</div><h3 lang="{m["hreflang"]}">{m["native"]}</h3><p>Translated automatically from English.</p></a>' for m in MT_LANGS)
    faq = ''.join(f'<details class="more"><summary>{q}</summary><p>{ans}</p></details>' for q, ans in LANG_FAQ)
    body = f'''
<main id="main">
<div class="wrap">
  <header class="hero" style="padding-bottom:28px">
    <div class="eyebrow">Languages</div>
    <h1>MarketCentaur in your language</h1>
    <p class="lead">What we do, our Studio services and our help for local businesses, freelancers and gig workers, in the most widely spoken and written languages after English. You can write to us in any of them.</p>
  </header>
  <div class="short-answer"><div class="tag">Short answer</div><p>Our main site is in English. In {len(LANGS)} other language versions we have a home page, and in most of them all our Studio services, a Studio brief form and our page for local businesses, freelancers and gig workers, written with AI assistance in the phrasing people use locally, with separate versions for Spain and Portugal. Write to us in your language and we reply in it where we can, or in English.</p></div>
  <section aria-labelledby="list-heading" style="border-top:0">
    <div class="sectionhead"><h2 id="list-heading">Choose a language</h2></div>
    <div class="grid g3 lang-cards">{cards}</div>
  </section>
  {country_section()}
  <section id="faq" aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">Questions</div><h2 id="faq-heading">Frequently asked questions</h2></div>
    <div class="faq-list">{faq}</div>
  </section>
</div>
</main>

'''
    out = page_head(url, f'MarketCentaur in Your Language and Country: {len(LANGS)} Versions | MarketCentaur', desc, 'languages', ld, reg.CSS) + body + FOOT
    return write(url, out, 'languages.html')

def update_home():
    p = os.path.join(ROOT, 'index.html'); s = open(p, encoding='utf-8').read()
    block = hreflang_block()
    if '<!-- hreflang:start -->' in s:
        s = re.sub(r'<!-- hreflang:start -->.*?<!-- hreflang:end -->', block, s, flags=re.S)
    else:
        s = s.replace(f'<link rel="canonical" href="{SITE}/">', f'<link rel="canonical" href="{SITE}/">\n{block}', 1)
    # Language links now live in the footer's language menu (scripts/nav/footer.mjs); drop the old strip.
    s = re.sub(r'<!-- langs:start -->.*?<!-- langs:end -->\n?', '', s, flags=re.S)
    open(p, 'w', encoding='utf-8').write(s)

def update_sitemap(urls):
    p = os.path.join(ROOT, 'sitemap.xml'); s = open(p, encoding='utf-8').read()
    add = ''.join(f'  <url><loc>{SITE}{u}</loc><lastmod>{TODAY}</lastmod></url>\n' for u in urls if f'<loc>{SITE}{u}</loc>' not in s)
    if add: s = s.replace('</urlset>', add + '</urlset>'); open(p, 'w', encoding='utf-8').write(s)

def update_llms():
    p = os.path.join(ROOT, 'llms.txt'); s = open(p, encoding='utf-8').read()
    block = ('<!-- local:start -->\n## Local businesses, freelancers and languages\n\n'
             f'- [AI for local businesses, freelancers and gig workers]({SITE}/local-business): {LB_SHORT}\n'
             f'- [MarketCentaur in your language]({SITE}/languages): pages written with AI assistance in '
             + ', '.join(f'[{l["english"]}]({SITE}/{l["code"]}/)' for l in LANGS) + '. Each language also has a Studio page (/<code>/studio) and a local-business page (/<code>/local-business), written with local phrasing, and ' + ', '.join(l['english'] for l in BRIEF_LANGS) + ' have a Studio brief form in that language (/<code>/studio/brief). Clients can write in these languages.\n'
             f'- [Countries we serve]({SITE}/languages#countries): ' + '; '.join(f'{c["name"]} ({SITE}{c["page"]})' for c in ACTIVE) + '. Studio prices are the same worldwide, in US dollars.\n<!-- local:end -->')
    if '<!-- local:start -->' in s: s = re.sub(r'<!-- local:start -->.*?<!-- local:end -->', block, s, flags=re.S)
    else: s = s.rstrip('\n') + '\n\n' + block + '\n'
    open(p, 'w', encoding='utf-8').write(s)

def subnav(l, here):
    t = I18N[l['code']]['nav']
    items = [('', t['home']), ('studio', t['studio']), ('local-business', t['local'])]
    return f'<nav class="pills lang-sub" aria-label="{l["native"]}">' + ''.join(
        f'<a href="/{l["code"]}/{u}"' + (' aria-current="page"' if u == here else '') + f'>{n}</a>' for u, n in items) + '</nav>'

def lang_shell(l, url, en_url, suffix, title, desc, ld, body):
    out = page_head(url, title, desc.replace('"', '&quot;'), 'languages', ld, LANG_CSS) + body + FOOT
    out = out.replace('<html lang="en-US">', f'<html lang="{l["hreflang"]}">', 1)
    return out.replace(f'<link rel="canonical" href="{SITE}{url}">', f'<link rel="canonical" href="{SITE}{url}">\n{cluster(en_url, suffix, LOCALIZED_LANGS)}', 1)

def page_ld(l, url, name, desc, faq):
    return {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebPage', '@id': f'{SITE}{url}', 'name': name, 'description': desc, 'url': f'{SITE}{url}', 'inLanguage': l['hreflang'],
         'dateModified': TODAY, 'isPartOf': {'@id': f'{SITE}/#website'}, 'about': {'@id': f'{SITE}/#organization'}},
        {'@type': 'FAQPage', '@id': f'{SITE}{url}#faq', 'inLanguage': l['hreflang'], 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': ans}} for q, ans in faq]},
        crumbs([('MarketCentaur', '/'), (l['native'], f'/{l["code"]}/'), (name, url)])]}

def lang_main(l, inner):
    dirattr = ' dir="rtl"' if l['rtl'] else ''
    return f'\n<main id="main" class="lang-page" lang="{l["hreflang"]}"{dirattr}>\n<div class="wrap">\n{inner}\n</div>\n</main>\n\n'

def details(faq):
    return ''.join(f'<details class="more"><summary>{q}</summary><p>{ans}</p></details>' for q, ans in faq)

def build_lang_studio(l):
    t = I18N[l['code']]['studio']; url = f'/{l["code"]}/studio'
    offers = json.load(open(os.path.join(ROOT, 'content', 'studio', 'offers.json'), encoding='utf-8'))['offers']
    missing = [o['id'] for o in offers if o['id'] not in t['offers']]
    assert not missing, (l['code'], 'untranslated Studio offers', missing)
    brands = json.load(open(os.path.join(ROOT, 'content', 'names.json'), encoding='utf-8'))['studio']  # brand names stay in English
    brand = lambda i: f'<span class="mc-brand" lang="en">{brands[i]}</span> ' if brands.get(i) else ''
    b = I18N[l['code']].get('brief') if l in BRIEF_LANGS else None
    def card(o):
        oid = o['id']; head = f'<article class="card"><h3>{brand(oid)}{t["offers"][oid][0]}</h3><p>{t["offers"][oid][1]}</p>'
        if not b:
            return head + f'<a class="textlink bottom" href="/studio/{oid}?lang={l["code"]}#brief">{t["cta"]} →</a></article>'
        return (head + f'<p class="from">{b["from"].format(p=from_price(oid))}</p><div class="bottom card-links"><a class="btn" href="/{l["code"]}/studio/brief?offer={oid}#brief">{t["cta"]}</a>'
                + (f'<a class="textlink" href="/{l["code"]}/studio/{oid}">{I18N[l["code"]]["offer_page"]["packages"]} →</a></div></article>' if oid in OFFER_I18N.get(l['code'], {}) else f'<a class="textlink" href="/studio/{oid}#packages" hreflang="en">{b["see_details"]} →</a></div></article>'))
    cards = ''.join(card(o) for o in offers)
    otitle = re.sub(r'\d+', str(len(offers)), t['offers_title'], count=1)
    steps = [list(x) for x in t['how']]
    if b: steps[0][1] = b['how1']
    how = ''.join(f'<article class="card"><div class="tag">{i}</div><h3>{a_}</h3><p>{b_}</p></article>' for i, (a_, b_) in enumerate(steps, 1))
    inner = (subnav(l, 'studio') +
             f'<header class="hero" style="padding-bottom:28px"><div class="eyebrow">MarketCentaur Studio</div><h1>{t["h1"]}</h1><p class="lead">{t["lead"]}</p></header>'
             f'<div class="short-answer"><div class="tag">{l["short_label"]}</div><p>{t["short"]}</p></div>'
             f'<section aria-labelledby="offers-heading" style="border-top:0"><div class="sectionhead"><h2 id="offers-heading">{otitle}</h2></div><div class="grid g3">{cards}</div></section>'
             f'<section aria-labelledby="how-heading"><div class="sectionhead"><h2 id="how-heading">{t["how_title"]}</h2></div><div class="steps3">{how}</div>'
             f'<p class="muted small" style="margin-top:14px">{l["note"]} <a class="textlink" href="/studio" hreflang="en" lang="en">English</a></p></section>'
             f'<section id="faq" aria-labelledby="faq-heading"><div class="sectionhead"><h2 id="faq-heading">{t["faq_title"]}</h2></div><div class="faq-list">{details(t["faq"])}</div></section>')
    out = lang_shell(l, url, '/studio', 'studio', t['title'], t['desc'], page_ld(l, url, t['h1'], t['desc'], t['faq']), lang_main(l, inner))
    return write(url, out, f'{l["code"]}/studio.html')

PRICES = json.load(open(os.path.join(ROOT, 'content', 'studio', 'prices.json'), encoding='utf-8'))

def from_price(oid):
    """Lowest one-off package price in US dollars (prices.json is the only source of Studio prices)."""
    one_off = [v[0] for v in PRICES['offers'][oid].values() if 'monthly' not in v[2:]]
    return f'{PRICES["currency"]["symbol"]}{min(one_off):,}'

BRIEF_CSS = LANG_CSS + """
.leadform select{width:100%;padding:12px 14px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--text);font:inherit;font-size:14px}
.leadform label.small{font-weight:700;margin-top:6px}
.leadform .check{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:var(--muted);line-height:1.5}.leadform .check input{width:auto;margin-top:3px}
.leadform .row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.brief{background:var(--surface2);border:1px solid var(--line);border-radius:18px;padding:30px;display:grid;grid-template-columns:.9fr 1.1fr;gap:30px;align-items:start}
.brief p{color:var(--muted)}
.sent{display:none;padding:18px 20px;border:1px solid var(--accent);border-radius:12px;font-size:15px;line-height:1.6}
.lang-page[dir=rtl] .brief,.lang-page[dir=rtl] .leadform{text-align:right}
@media (max-width:820px){.brief{grid-template-columns:1fr;padding:22px}.leadform .row2{grid-template-columns:1fr}}
"""
LANG_CSS += """
.lang-page .from{font-size:14px;font-weight:800;color:var(--accent);margin:0 0 10px}
.lang-page .card-links{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin-top:auto}
"""

def build_lang_brief(l):
    """One localized Studio brief form per language. Visible text is in the visitor's language; option values,
    data-label names and hidden fields stay in English, so the email, the leads sheet and the Make quote scenario read
    every brief the same way as the English forms (offer_id, studio_package, country, message)."""
    code = l['code']; t = I18N[code]['studio']; b = I18N[code]['brief']; url = f'/{code}/studio/brief'
    offers = json.load(open(os.path.join(ROOT, 'content', 'studio', 'offers.json'), encoding='utf-8'))['offers']
    tiers = json.load(open(os.path.join(ROOT, 'content', 'studio', 'packages.json'), encoding='utf-8'))['tiers']
    esc = lambda x: x.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')
    opt_offers = ''.join(f'<option value="{o["id"]}" data-name="{esc(o["name"])}">{esc(t["offers"][o["id"]][0])} ({from_price(o["id"])}+)</option>' for o in offers)
    opt_pkgs = ''.join(f'<option value="{p}">{p}</option>' for p in tiers) + f'<option value="Not sure, please suggest">{b["not_sure"]}</option>'
    countries = sorted([c for c in COUNTRY['countries'] if c['cc'] not in ('RU',)], key=lambda c: c['name'])
    opt_c = ''.join(f'<option value="{c["name"]}" data-cc="{c["cc"]}">{c["name"]}</option>' for c in countries) + f'<option value="Other">{b["other_country"]}</option>'
    form = f"""<form class="leadform" data-mc-form="studio-brief-{code}" data-mc-studio data-mc-inline action="https://formsubmit.co/hello@marketcentaur.com" method="POST">
        <input type="hidden" name="_subject" value="Studio brief ({l['english']})">
        <input type="hidden" name="request_type" value="Studio order">
        <input type="hidden" name="offer" value="">
        <input type="hidden" name="service" value="">
        <input type="hidden" name="service_category" value="Studio">
        <input type="hidden" name="site_language" value="{code}" data-label="Site language">
        <input type="hidden" name="order_ref" value="">
        <input type="hidden" name="message" value="">
        <input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off">
        <label class="small" for="b-offer">{b['offer']} *</label><select id="b-offer" name="offer_id" data-label="Service" required><option value="">{b['choose']}</option>{opt_offers}</select>
        <label class="small" for="b-pkg">{b['package']} *</label><select id="b-pkg" name="studio_package" data-label="Package" required><option value="">{b['choose']}</option>{opt_pkgs}</select>
        <p class="fine">{b['package_help']}</p>
        <label class="small" for="b-details">{b['details']} *</label><textarea id="b-details" name="details" rows="5" data-label="Brief" placeholder="{esc(b['details_ph'])}" required></textarea>
        <div class="row2"><div><label class="small" for="b-when">{b['deadline']}</label><input id="b-when" type="date" name="deadline" data-label="Needed by"></div>
        <div><label class="small" for="b-lang">{b['language']}</label><input id="b-lang" type="text" name="work_language" data-label="Language of the work" value="{l['native']}"></div></div>
        <div class="row2"><div><label class="small" for="b-name">{b['name']} *</label><input id="b-name" type="text" name="name" required autocomplete="name"></div>
        <div><label class="small" for="b-email">{b['email']} *</label><input id="b-email" type="email" name="email" required autocomplete="email" placeholder="{esc(b['email_ph'])}"></div></div>
        <div class="row2"><div><label class="small" for="b-wa">{b['wa']}</label><input id="b-wa" type="tel" name="whatsapp" autocomplete="tel" placeholder="{esc(b['wa_ph'])}"></div>
        <div><label class="small" for="b-country">{b['country']} *</label><select id="b-country" name="country" required data-localize-regions="{l['hreflang']}"><option value="">{b['choose']}</option>{opt_c}</select></div></div>
        <label class="check"><input type="checkbox" name="consent" value="yes" required><span>{b['consent']} <a class="textlink" href="/terms-of-service#studio" hreflang="en">{b['terms']}</a>, <a class="textlink" href="/refund-policy" hreflang="en">{b['refund']}</a>, <a class="textlink" href="/privacy-policy" hreflang="en">{b['privacy']}</a>. *</span></label>
        <button class="btn primary" type="submit">{b['submit']}</button>
        <p class="fine">{b['fine']}</p>
      </form>
      <div class="sent" role="status"><strong>{b['sent']}</strong><br>{b['sent_ref']} <strong class="ref"></strong>. {b['sent_next']}</div>"""
    faq = [(q, ans) for q, ans in b['faq']]
    inner = (subnav(l, 'studio') +
             f'<header class="hero" style="padding-bottom:20px"><div class="eyebrow">MarketCentaur Studio</div><h1>{b["h1"]}</h1><p class="lead">{b["lead"]}</p></header>'
             f'<section id="brief" aria-labelledby="brief-heading" style="border-top:0"><div class="brief"><div><h2 id="brief-heading" style="font-size:26px;margin:0 0 10px">{b["side_title"]}</h2>'
             f'<p>{b["side"]}</p><p><a class="textlink" href="/{code}/studio">{b["back"]} →</a></p>'
             f'<p class="muted small">{l["note"]}</p></div><div>{form}</div></div></section>'
             f'<section id="faq" aria-labelledby="faq-heading"><div class="sectionhead"><h2 id="faq-heading">{t["faq_title"]}</h2></div><div class="faq-list">{details(faq)}</div></section>')
    ld = page_ld(l, url, b['h1'], b['desc'], faq)
    out = page_head(url, b['title'], b['desc'].replace('"', '&quot;'), 'languages', ld, BRIEF_CSS) + lang_main(l, inner) + FOOT
    out = out.replace('<html lang="en-US">', f'<html lang="{l["hreflang"]}">', 1)
    out = out.replace(f'<link rel="canonical" href="{SITE}{url}">', f'<link rel="canonical" href="{SITE}{url}">\n{cluster("/studio", "studio/brief", BRIEF_LANGS, en=False)}', 1)
    if '/assets/studio.js' not in out:
        out = out.replace('</body>', '<script src="/assets/studio.js" defer></script>\n<script src="/assets/forms.js" defer></script>\n</body>', 1)
    return write(url, out, f'{code}/studio/brief.html')

OFFER_DIR = os.path.join(I18N_DIR, 'offers')
OFFER_I18N = {f[:-5]: json.load(open(os.path.join(OFFER_DIR, f), encoding='utf-8')) for f in sorted(os.listdir(OFFER_DIR)) if f.endswith('.json')} if os.path.isdir(OFFER_DIR) else {}

def offer_langs(oid):
    """Languages (in LANGS order) with a localized page for this Studio offer."""
    return [l for l in BRIEF_LANGS if oid in OFFER_I18N.get(l['code'], {})]

def build_lang_offer(l, o):
    """Localized Studio offer page /<lang>/studio/<offer>: what you get, packages with USD prices from prices.json,
    and a button to the localized brief with the offer and package preselected."""
    code, oid = l['code'], o['id']; t = OFFER_I18N[code][oid]; st = I18N[code]['studio']; b = I18N[code]['brief']; op = I18N[code]['offer_page']
    url = f'/{code}/studio/{oid}'
    tiers = json.load(open(os.path.join(ROOT, 'content', 'studio', 'packages.json'), encoding='utf-8'))['tiers']
    brands = json.load(open(os.path.join(ROOT, 'content', 'names.json'), encoding='utf-8'))['studio']
    name = st['offers'][oid][0]; brand = brands.get(oid, '')
    price = lambda tier: PRICES['offers'][oid][tier]
    def fmt(tier):
        v = price(tier); s_ = f'{PRICES["currency"]["symbol"]}{v[0]:,}'
        return s_ + ('/mo' if 'monthly' in v[2:] else '')
    brief = lambda tier='': f'/{code}/studio/brief?offer={oid}' + (f'&package={tier}' if tier else '') + '#brief'
    li = lambda xs: '<ul class="list">' + ''.join(f'<li>{x}</li>' for x in xs) + '</ul>'
    pk = ''.join(f'<article class="card{" mid" if i == 1 else ""}"><div class="tag">{op["pick"] if i == 1 else op["pkg"]}</div><h3 lang="en">{tier}</h3>'
                 f'<p class="price">{fmt(tier)}</p><p class="best">{t["packages"][tier]["bestFor"]}</p>{li(t["packages"][tier]["includes"])}'
                 f'<p class="when">{op["delivery"].format(d=t["packages"][tier]["delivery"])}</p><a class="btn bottom" href="{brief(tier)}">{op["choose"].format(p=tier)}</a></article>'
                 for i, tier in enumerate(tiers))
    faq = [tuple(x) for x in b['faq']]
    desc = st['offers'][oid][1]
    inner = (subnav(l, 'studio') +
             f'<header class="hero" style="padding-bottom:24px"><div class="eyebrow"><span lang="en">{brand or "MarketCentaur Studio"}</span> · {name}</div><h1>{t["headline"]}</h1><p class="lead">{t["lead"]}</p>'
             f'<div class="actions" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:18px"><a class="btn primary" href="{brief()}">{st["cta"]}</a><a class="btn" href="#packages">{op["packages"]}</a></div></header>'
             f'<div class="short-answer"><div class="tag">{l["short_label"]}</div><p>{desc} {b["from"].format(p=from_price(oid))}. {op["cta_text"]}</p></div>'
             f'<section aria-labelledby="gets-heading" style="border-top:0"><div class="grid g2"><article class="card"><h2 id="gets-heading" style="font-size:22px">{op["gets"]}</h2>{li(t["gets"])}</article>'
             f'<article class="card"><h2 style="font-size:22px">{op["good"]}</h2>{li(t["goodFor"])}</article></div></section>'
             f'<section id="packages" aria-labelledby="pk-heading"><div class="sectionhead"><h2 id="pk-heading">{op["packages"]}</h2><p>{op["packages_text"]}</p></div><div class="grid g3 pkgs">{pk}</div>'
             f'<p class="pricenote">{op["price_note"]}</p></section>'
             f'<section aria-labelledby="needs-heading"><div class="sectionhead"><h2 id="needs-heading">{op["needs"]}</h2><p>{t["needs"]}</p></div></section>'
             f'<section aria-labelledby="cta-heading" style="border-top:0;padding-top:10px"><div class="cta"><div><h2 id="cta-heading">{op["cta_title"]}</h2><p>{op["cta_text"]}</p></div><a class="btn primary" href="{brief()}">{st["cta"]}</a></div>'
             f'<p class="muted small" style="margin-top:14px">{l["note"]} <a class="textlink" href="/studio/{oid}" hreflang="en" lang="en">English</a></p></section>'
             f'<section id="faq" aria-labelledby="faq-heading"><div class="sectionhead"><h2 id="faq-heading">{st["faq_title"]}</h2></div><div class="faq-list">{details(faq)}</div></section>')
    ld = page_ld(l, url, t['headline'], desc, faq)
    ld['@graph'].insert(1, {'@type': 'Service', '@id': f'{SITE}{url}#service', 'name': f'{brand} {name}'.strip(), 'inLanguage': l['hreflang'], 'provider': {'@id': f'{SITE}/#organization'},
                            'areaServed': 'Worldwide', 'url': f'{SITE}{url}',
                            'offers': [{'@type': 'Offer', 'name': tier, 'price': price(tier)[0], 'priceCurrency': 'USD', 'url': f'{SITE}{url}#packages'} for tier in tiers]})
    title = f'{name} | MarketCentaur Studio'
    out = page_head(url, title, desc.replace('"', '&quot;'), 'languages', ld, OFFER_CSS) + lang_main(l, inner) + FOOT
    out = out.replace('<html lang="en-US">', f'<html lang="{l["hreflang"]}">', 1)
    out = out.replace(f'<link rel="canonical" href="{SITE}{url}">', f'<link rel="canonical" href="{SITE}{url}">\n{cluster("/studio/" + oid, "studio/" + oid, offer_langs(oid))}', 1)
    return write(url, out, f'{code}/studio/{oid}.html')

def add_offer_clusters():
    """English Studio offer pages get the same hreflang block (build-studio.mjs keeps it on rebuild)."""
    for oid in sorted({k for d in OFFER_I18N.values() for k in d if not k.startswith('_')}):
        langs = offer_langs(oid)
        if not langs: continue
        p = os.path.join(ROOT, 'studio', oid + '.html'); s = open(p, encoding='utf-8').read()
        block = cluster(f'/studio/{oid}', f'studio/{oid}', langs)
        if '<!-- hreflang:start -->' in s: s = re.sub(r'<!-- hreflang:start -->.*?<!-- hreflang:end -->', block, s, flags=re.S)
        else: s = s.replace(f'<link rel="canonical" href="{SITE}/studio/{oid}">', f'<link rel="canonical" href="{SITE}/studio/{oid}">\n{block}', 1)
        open(p, 'w', encoding='utf-8').write(s)

OFFER_CSS = LANG_CSS + """
.lang-page .pkgs .card h3{margin-bottom:4px}.lang-page .pkgs .best{color:var(--muted);font-size:14px;margin:0 0 12px}.lang-page .pkgs .when{font-size:13px;color:var(--accent);font-weight:700;margin:4px 0 14px}
.lang-page .pkgs .card.mid{border-color:var(--accent)}.lang-page .pkgs .price{font-size:30px;font-weight:800;margin:2px 0 0;color:var(--text)}
.lang-page .pricenote{font-size:14px;color:var(--muted);max-width:860px;margin-top:20px;line-height:1.6}
"""

def update_redirects():
    """Country short links: <sub>.marketcentaur.com is sent by one Cloudflare redirect rule to /c/<sub>; these lines
    send /c/<sub> to the page that serves that country (language page or region guide). Unknown codes go home."""
    p = os.path.join(ROOT, '_redirects'); s = open(p, encoding='utf-8').read()
    lines = [f'/c/{c["sub"]} {c["page"]} 301' for c in ACTIVE if c.get('sub')]
    lines += [f'/c/{k} {v} 301' for k, v in COUNTRY['aliases'].items()]
    lines += ['/c/* / 302']
    block = '# countries:start (generated by scripts/local/build.py from content/i18n/countries.json)\n' + '\n'.join(lines) + '\n# countries:end'
    if '# countries:start' in s: s = re.sub(r'# countries:start.*?# countries:end', block, s, flags=re.S)
    else: s = s.rstrip('\n') + '\n' + block + '\n'
    open(p, 'w', encoding='utf-8').write(s)

CONSUMER_BUNDLES = [('Full House', '/bundles/full-house'), ('Fully Booked', '/bundles/fully-booked'), ('Shop Window', '/bundles/shop-window')]
LOCAL_LINKS = ['/practices/#local-business-pack', '/services', '/studio/freelancer-client-kit', '/studio/gig-worker-money-kit']

def build_lang_local(l):
    t = I18N[l['code']]['local']; url = f'/{l["code"]}/local-business'
    paths = ''.join(f'<article class="card"><h3>{a_}</h3><p>{b_}</p><a class="textlink bottom" href="{h}">{t["more"]} →</a></article>' for (a_, b_), h in zip(t['paths'], LOCAL_LINKS))
    loc = ''.join(f'<article class="card"><h3>{a_}</h3><p>{b_}</p></article>' for a_, b_ in t['loc'])
    consumer = ''
    if 'consumer' in t:  # consumer-facing businesses (hub and bundles are English pages)
        c = t['consumer']
        bundles = ''.join(f'<article class="card"><h3 lang="en">{n}</h3><p>{d}</p><a class="textlink bottom" href="{h}" hreflang="en">{t["more"]} →</a></article>'
                          for (n, h), d in zip(CONSUMER_BUNDLES, c['bundles']))
        consumer = (f'<section aria-labelledby="consumer-heading"><div class="sectionhead"><h2 id="consumer-heading">{c["title"]}</h2><p>{c["text"]}</p></div>'
                    f'<div class="grid g3">{bundles}</div><p style="margin-top:18px"><a class="btn" href="/consumer-businesses" hreflang="en">{c["btn"]} →</a></p></section>')
    inner = (subnav(l, 'local-business') +
             f'<header class="hero" style="padding-bottom:28px"><div class="eyebrow">{I18N[l["code"]]["nav"]["local"]}</div><h1>{t["h1"]}</h1><p class="lead">{t["lead"]}</p></header>'
             f'<div class="short-answer"><div class="tag">{l["short_label"]}</div><p>{t["short"]}</p></div>'
             f'<section aria-labelledby="paths-heading" style="border-top:0"><div class="sectionhead"><h2 id="paths-heading">{t["paths_title"]}</h2></div><div class="cards4">{paths}</div></section>' + consumer +
             f'<section aria-labelledby="loc-heading"><div class="sectionhead"><h2 id="loc-heading">{t["loc_title"]}</h2></div><div class="cards4">{loc}</div>'
             f'<p class="muted small" style="margin-top:14px">{l["note"]} <a class="textlink" href="/local-business" hreflang="en" lang="en">English</a></p></section>'
             f'<section id="faq" aria-labelledby="faq-heading"><div class="sectionhead"><h2 id="faq-heading">{l["faq_title"]}</h2></div><div class="faq-list">{details(t["faq"])}</div></section>'
             f'<section aria-labelledby="cta-heading" style="border-top:0;padding-top:10px"><div class="cta"><div><h2 id="cta-heading">{t["cta_title"]}</h2><p>{t["cta_text"]}</p></div>'
             f'<a class="btn primary" href="/contact?lang={l["code"]}&amp;service=local-business-pack">{t["btn"]}</a></div></section>')
    out = lang_shell(l, url, '/local-business', 'local-business', t['title'], t['desc'], page_ld(l, url, t['h1'], t['desc'], t['faq']), lang_main(l, inner))
    return write(url, out, f'{l["code"]}/local-business.html')

def add_cluster(file, en_url, suffix):
    p = os.path.join(ROOT, file); s = open(p, encoding='utf-8').read()
    block = cluster(en_url, suffix, LOCALIZED_LANGS)
    if '<!-- hreflang:start -->' in s: s = re.sub(r'<!-- hreflang:start -->.*?<!-- hreflang:end -->', block, s, flags=re.S)
    else: s = s.replace(f'<link rel="canonical" href="{SITE}{en_url}">', f'<link rel="canonical" href="{SITE}{en_url}">\n{block}', 1)
    open(p, 'w', encoding='utf-8').write(s)

if __name__ == '__main__':
    urls = [build_local(), build_languages()] + [build_lang(l) for l in LANGS]
    urls += [build_lang_studio(l) for l in LOCALIZED_LANGS] + [build_lang_local(l) for l in LOCALIZED_LANGS]
    urls += [build_lang_brief(l) for l in BRIEF_LANGS]
    offers_all = json.load(open(os.path.join(ROOT, 'content', 'studio', 'offers.json'), encoding='utf-8'))['offers']
    urls += [build_lang_offer(l, o) for o in offers_all for l in offer_langs(o['id'])]
    add_offer_clusters()
    update_redirects()
    add_cluster('local-business.html', '/local-business', 'local-business')
    add_cluster('studio.html', '/studio', 'studio')  # build-studio.mjs keeps this block on rebuild
    update_home(); update_sitemap(urls); update_llms()
    print(f'built {len(urls)} pages')
