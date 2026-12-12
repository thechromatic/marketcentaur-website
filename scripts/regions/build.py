#!/usr/bin/env python3
"""Builds /regions.html and one page per key market under /regions/.

Edit the REGIONS list below, then run from the repo root:
    python3 scripts/regions/build.py
    node scripts/nav/apply-nav.mjs
    python3 scripts/seo/og-images.py
New pages also need an llms.txt line (this script adds missing sitemap entries).

Rules: no prices, no individual names, no invented statistics, every dated rule has a source.
Shared page chrome (head, footer, breadcrumbs) comes from scripts/use-cases/build.py.
"""
import importlib.util, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('uc', os.path.join(HERE, '..', 'use-cases', 'build.py'))
uc = importlib.util.module_from_spec(spec); spec.loader.exec_module(uc)
ROOT, SITE, page_head, crumbs, strip, FOOT, NAV = uc.ROOT, uc.SITE, uc.page_head, uc.crumbs, uc.strip, uc.FOOT, uc.NAV_PLACEHOLDER
TODAY = '2026-12-04'

def a(href, text):
    ext = href.startswith('http')
    return f'<a class="textlink" href="{href}"{" rel=\"noopener\"" if ext else ""}>{text}</a>'

# Shared paragraphs for "How we work with you" (honest, no commitments beyond what the site already says).
def working(tz_line, lang_line):
    return [
        ('Time zones', tz_line),
        ('Language', lang_line),
        ('Quotes and payment', 'Every engagement starts with a free 20-minute scoping call and a fixed quote. Your quote shows the payment options for your country: card or PayPal account through the secure PayPal checkout, bank transfer, or UPI in India.'),
        ('Review', 'AI tools do most of the delivery and a person on our team reviews every deliverable before it reaches you. Sources are cited, and opinion is labelled as our view.'),
    ]

# slug, name, places (schema areaServed), card, h1, lead, short (40-60 words), dates [(what, when, source_url, source_name)],
# priorities [(title, text, link, link_text)], working, faq
REGIONS = [
 dict(slug='united-states', in_name='the United States', name='United States', places=[('Country', 'United States')],
  card='AI search visibility, AI front desks and automation for US small and mid-sized businesses.',
  h1='AI-led transformation for businesses in the United States',
  lead='For US small and mid-sized businesses that want to be found in AI answers, answer every enquiry and automate routine work, without hiring a large team.',
  short='We help US businesses get recommended in AI assistants, answer calls and messages around the clock, and automate routine back-office work. Every engagement starts with a free scoping call and a fixed quote, and a person reviews each deliverable. We work remotely, with calls booked in your business hours and written updates in between.',
  dates=[
   ('California: rules for automated decision-making technology (ADMT) used for significant decisions take effect', '1 January 2027', 'https://www.cppa.ca.gov/announcements/2025/20250923.html', 'California Privacy Protection Agency'),
   ('California: attestation and summary of required privacy risk assessments due to the regulator', '1 April 2028', 'https://www.cppa.ca.gov/announcements/2025/20250923.html', 'California Privacy Protection Agency'),
   ('ChatGPT: businesses can claim profiles and add product feeds; business agents first offered to eligible US stores', 'November 2026', '/insights/chatgpt-business-profiles-what-to-check', 'Our summary'),
  ],
  priorities=[
   ('Be recommended by AI assistants', 'Shoppers and buyers ask ChatGPT, Gemini and Perplexity who to use. We test the questions your customers ask, see who gets named and why, and fix what is in your control.', '/services/ai-search-visibility', 'AI Search Visibility'),
   ('Answer every call and message', 'An AI front desk answers after hours, books routine appointments and hands anything sensitive to your staff.', '/services/ai-front-desk', 'AI Front Desk'),
   ('Map where AI makes decisions', 'If software helps decide on hiring, lending, housing or access to services, list where and how before the California ADMT rules apply.', '/practices/ai-governance#ai-policy-use-register', 'AI Policy &amp; Use Register'),
  ],
  working=working('Calls are booked in your business hours, usually your morning for the Eastern and Central time zones. Work between calls runs in writing, so updates are waiting when your day starts.', 'We work in English. Spanish versions of customer-facing content are available through AI Localization with human review.'),
  faq=[('Do you work with US companies?', 'Yes. We work remotely with businesses in any US state. Scope, deliverables and timeline are agreed in writing after a free scoping call.'),
       ('Where is your team based?', 'Our team works from India and serves clients worldwide. For US clients, calls are booked in your business hours and most work runs in writing between calls.'),
       ('Is your governance work legal advice?', 'No. It is practical readiness work: registers, policies, workflows and training. Your own counsel confirms how state and federal rules apply to you.')]),

 dict(slug='united-kingdom', in_name='the United Kingdom', name='United Kingdom', places=[('Country', 'United Kingdom')],
  card='Data reform readiness, AI search visibility and automation for UK businesses.',
  h1='AI-led transformation for businesses in the United Kingdom',
  lead='For UK small and mid-sized businesses adopting AI under the reformed data protection rules, and wanting to be found in search and AI answers.',
  short='We help UK businesses adopt AI with clear rules, get found in search and AI assistants, and automate routine work such as enquiries, reporting and invoicing. Every engagement starts with a free scoping call and a fixed quote. Our working day overlaps UK business hours, and a person reviews every deliverable before it reaches you.',
  dates=[
   ('Most data protection changes in the Data (Use and Access) Act 2025 came into force, amending the UK GDPR', '5 February 2026', 'https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement', 'GOV.UK'),
   ('Information Commissioner functions move to the new Information Commission', '30 September 2026', 'https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement', 'GOV.UK'),
   ('Controllers must have a process for handling data protection complaints (commencement expected, date to be confirmed)', 'Expected 2026–27', 'https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement', 'GOV.UK'),
   ('Mandatory VAT e-invoicing announced', '1 April 2029', 'https://www.forvismazars.com/uk/en/insights/the-chancellors-budget-and-forecast-statements/autumn-budget-summary', 'Forvis Mazars'),
  ],
  priorities=[
   ('Update privacy and AI rules together', 'Check privacy notices, complaint handling and AI-use rules against the reformed UK GDPR in one pass.', '/practices/cyber-privacy#data-privacy-readiness', 'Data Privacy Readiness'),
   ('Be found in search and AI answers', 'Local and specialist firms are increasingly shortlisted by AI assistants. We measure where you stand and fix the gaps.', '/services/ai-search-visibility', 'AI Search Visibility'),
   ('Get invoicing data ready early', 'E-invoicing is still years away in the UK, but clean invoice data and approvals pay off now and make the switch simpler.', '/practices/operations-finance#e-invoicing-readiness-review', 'E-invoicing Readiness Review'),
  ],
  working=working('Your morning is our afternoon, so calls fit comfortably in UK business hours and most questions are answered the same working day.', 'We work in English.'),
  faq=[('Do you work with UK companies?', 'Yes. We work remotely with businesses across England, Scotland, Wales and Northern Ireland, from a free scoping call to a fixed quote and delivery.'),
       ('Where is your team based?', 'Our team works from India and serves clients worldwide. The UK working day overlaps ours for most of the afternoon.'),
       ('Can you help with the Data (Use and Access) Act changes?', 'We prepare the practical side: data maps, notices, complaint workflows and AI-use rules. Your own counsel confirms how the law applies to you.')]),

 dict(slug='european-union', in_name='the European Union', name='European Union', places=[('AdministrativeArea', 'European Union')],
  card='EU AI Act readiness, multilingual content and automation for businesses selling in the EU.',
  h1='AI-led transformation for businesses in the European Union',
  lead='For businesses in the EU, or selling to it, that need AI to be useful and compliant with the EU AI Act, in more than one language.',
  short='We help businesses in the EU, or selling to it, use AI with a clear governance baseline for the EU AI Act, produce content in several languages with human review, and automate routine work. Every engagement starts with a free scoping call and a fixed quote. Our working day overlaps central European hours.',
  dates=[
   ('EU AI Act: outputs of generative AI systems placed on the market before 2 August 2026 must be marked as AI-generated', '2 December 2026', 'https://www.whitecase.com/insight-alert/eu-ai-omnibus-enters-force-amending-ai-act', 'White &amp; Case'),
   ('EU AI Act: obligations for stand-alone high-risk systems (Annex III, for example employment and education)', '2 December 2027', 'https://www.whitecase.com/insight-alert/eu-ai-omnibus-enters-force-amending-ai-act', 'White &amp; Case'),
   ('EU AI Act: obligations for high-risk systems in regulated products (Annex I)', '2 August 2028', 'https://www.whitecase.com/insight-alert/eu-ai-omnibus-enters-force-amending-ai-act', 'White &amp; Case'),
  ],
  priorities=[
   ('Set an AI Act baseline', 'A register of where you use AI, checks on chatbots and generated content, and a list of anything that could be high-risk.', '/practices/ai-governance#ai-governance-eu-ai-act', 'AI Governance &amp; EU AI Act Readiness'),
   ('Publish in your customers’ languages', 'Websites, product content and campaigns adapted for each market, with a human review step for every language.', '/services/ai-localization', 'AI Localization'),
   ('Automate a first workflow', 'Pick one repetitive process, automate it with human approvals, and measure the time it saves.', '/services/ai-automation', 'AI &amp; Workflow Automation'),
  ],
  working=working('Central European mornings are our afternoons, so calls fit within your working day. Updates are written, so nothing depends on a call.', 'We work in English. Customer-facing content can be produced in German, French, Spanish, Italian, Dutch and other languages through AI Localization, with a review step for each language.'),
  faq=[('Does the EU AI Act apply to businesses outside the EU?', 'It can, for example if you run a chatbot for EU users or sell an AI feature to EU customers. Our summary of <a class="textlink" href="/insights/eu-ai-act-what-applies-2-december-2026">what applies and when</a> covers the main dates. Your counsel confirms how it applies to you.'),
       ('Where is your team based?', 'Our team works from India and serves clients worldwide. Personal data is handled as agreed in your scope and our <a class="textlink" href="/privacy-policy">privacy policy</a>.'),
       ('Can you deliver in languages other than English?', 'Deliverables are written in English. Customer-facing content can be produced in other languages through AI Localization, with a review step agreed for each language.')]),

 dict(slug='uae-gcc', in_name='the UAE and the GCC', name='UAE and GCC', places=[('Country', 'United Arab Emirates'), ('Country', 'Saudi Arabia'), ('Country', 'Qatar'), ('Country', 'Kuwait'), ('Country', 'Bahrain'), ('Country', 'Oman')],
  card='E-invoicing readiness, Arabic and English content and AI front desks for UAE and GCC businesses.',
  h1='AI-led transformation for businesses in the UAE and the GCC',
  lead='For businesses in the UAE, Saudi Arabia and the wider GCC preparing for e-invoicing, serving customers in Arabic and English, and automating routine work.',
  short='We help businesses in the UAE and the GCC get invoice data and processes ready for e-invoicing deadlines, answer customers in Arabic and English, and automate routine work. Every engagement starts with a free scoping call and a fixed quote. Gulf working hours overlap ours for almost the whole day.',
  dates=[
   ('UAE: businesses with annual revenue of AED 50 million or more go live with e-invoicing', '1 January 2027', 'https://www.arabianbusiness.com/finance/uae-e-invoicing-rules-key-deadlines', 'Arabian Business'),
   ('UAE: smaller businesses appoint an accredited provider, then go live', '31 March 2027, then 1 July 2027', 'https://www.arabianbusiness.com/finance/uae-e-invoicing-rules-key-deadlines', 'Arabian Business'),
   ('Saudi Arabia: businesses in integration Wave 25 must integrate', '1 February 2027', 'https://www.arabianbusiness.com/finance/saudi-2027-e-invoicing-deadline', 'Arabian Business'),
  ],
  priorities=[
   ('Get ready for e-invoicing', 'A dated list of the deadlines for each entity, a gap list for invoice data, and a cut-over plan with your accredited provider.', '/use-cases/e-invoicing-deadlines-finance-teams', 'E-invoicing deadlines use case'),
   ('Answer customers in Arabic and English', 'An AI front desk on WhatsApp, web chat or phone, with clear handoff to your staff.', '/services/ai-front-desk', 'AI Front Desk'),
   ('Bilingual content and pages', 'Website and campaign content in Arabic and English, with a review step for each language.', '/services/ai-localization', 'AI Localization'),
  ],
  working=working('Gulf working hours overlap ours for almost the whole day, so calls and questions are handled within your working day.', 'We work in English. Arabic content is produced through AI Localization with a review step agreed for each project.'),
  faq=[('Are you an accredited e-invoicing provider?', 'No. We prepare your processes, data and testing, and work alongside the accredited provider or ERP partner you choose.'),
       ('Where is your team based?', 'Our team works from India and serves clients worldwide. Gulf working hours overlap ours for most of the day.'),
       ('Do you work outside the UAE?', 'Yes. We work with businesses across the GCC, including Saudi Arabia, Qatar, Kuwait, Bahrain and Oman, all remotely.')]),

 dict(slug='singapore', name='Singapore', places=[('Country', 'Singapore')],
  card='Responsible AI agents, automation and AI search visibility for Singapore businesses.',
  h1='AI-led transformation for businesses in Singapore',
  lead='For Singapore SMEs and regional teams putting AI agents and automation to work, with clear human checkpoints.',
  short='We help Singapore businesses put AI agents and automation to work with clear limits and human approval points, get found in search and AI assistants, and give teams practical AI training. Every engagement starts with a free scoping call and a fixed quote. Our working day overlaps Singapore hours for most of the day.',
  dates=[
   ('Model AI Governance Framework for Agentic AI launched by IMDA: guidance on bounding risks, human accountability, technical controls and user transparency', '22 January 2026', 'https://www.mddi.gov.sg/newsroom/singapore-launches-new-model-ai-governance-framework-for-agentic-ai--/', 'Ministry of Digital Development and Information'),
  ],
  priorities=[
   ('Deploy AI agents with checkpoints', 'Start with a bounded use case, limit what the agent can access, and define where a person must approve, in line with the agentic AI framework.', '/practices/automation-ai-agents', 'Automation &amp; AI Agents'),
   ('Train teams on real tasks', 'Workshops built around your team’s actual work, with a prompt library and an AI-use policy.', '/academy', 'Academy workshops'),
   ('Be found across the region', 'See how AI assistants describe you to buyers in Singapore and beyond, and fix the gaps you control.', '/services/ai-search-visibility', 'AI Search Visibility'),
  ],
  working=working('Singapore is two and a half hours ahead of us, so most of the working day overlaps and calls are easy to book.', 'We work in English. Content in Chinese, Malay and other regional languages is available through AI Localization with human review.'),
  faq=[('Is the agentic AI framework mandatory?', 'It is published as guidance for organisations deploying AI agents. We use it as a practical checklist; your own advisers confirm any legal duties.'),
       ('Where is your team based?', 'Our team works from India and serves clients worldwide. Singapore hours overlap ours for most of the day.'),
       ('Can you work with regional teams?', 'Yes. We work remotely with teams across Southeast Asia, with deliverables written in English.')]),

 dict(slug='australia-new-zealand', name='Australia and New Zealand', short_name='Australia &amp; NZ', places=[('Country', 'Australia'), ('Country', 'New Zealand')],
  card='Privacy-ready automation, AI front desks and AI search visibility for Australian and New Zealand businesses.',
  h1='AI-led transformation for businesses in Australia and New Zealand',
  lead='For Australian and New Zealand businesses using automation and AI under new privacy transparency rules.',
  short='We help Australian and New Zealand businesses automate routine work, answer enquiries around the clock and be found in AI answers, while meeting the new privacy transparency rules for automated decisions and indirect collection. Every engagement starts with a free scoping call and a fixed quote. Calls are booked in your afternoon.',
  dates=[
   ('Australia: privacy policies must explain where personal information is used in automated decisions that could significantly affect individuals', '10 December 2026', 'https://www.whitecase.com/insight-alert/australian-privacy-update-automated-decision-making-transparency-requirement', 'White &amp; Case'),
   ('New Zealand: IPP 3A requires agencies to notify people when their personal information is collected from someone else', 'In force since 1 May 2026', 'https://www.justice.govt.nz/about/news-and-media/news/new-privacy-information-principle-in/', 'NZ Ministry of Justice'),
  ],
  priorities=[
   ('List your automated decisions', 'Find where software helps decide on customers or staff, and draft the privacy policy wording the new rule asks for, for your counsel to confirm.', '/practices/ai-governance#ai-policy-use-register', 'AI Policy &amp; Use Register'),
   ('Answer enquiries after hours', 'An AI front desk for trades, clinics and services that books jobs and hands urgent calls to a person.', '/services/ai-front-desk', 'AI Front Desk'),
   ('Automate a first workflow', 'Pick one repetitive process, automate it with human approvals, and measure the time it saves.', '/services/ai-automation', 'AI &amp; Workflow Automation'),
  ],
  working=working('Our morning is your afternoon, so calls are usually booked in your afternoon and written updates arrive before your next working day.', 'We work in English.'),
  faq=[('Does the Australian automated decision rule apply to small businesses?', 'It applies to APP entities under the Privacy Act. Many small businesses are exempt, but not all. Your counsel can confirm whether it applies to you.'),
       ('Where is your team based?', 'Our team works from India and serves clients worldwide. Australian and New Zealand afternoons overlap our working day.'),
       ('Is this legal advice?', 'No. It is practical readiness work: decision maps, draft policy wording and workflows. Your own counsel confirms how the law applies to you.')]),
 dict(slug='canada', name='Canada', places=[('Country', 'Canada')],
  card='Privacy-ready automation, bilingual content and AI search visibility for Canadian businesses.',
  h1='AI-led transformation for businesses in Canada',
  lead='For Canadian small and mid-sized businesses that want to automate routine work, serve customers in English and French, and be found in AI answers.',
  short='We help Canadian businesses automate routine work with human checkpoints, publish English and French content, and get named when buyers ask AI assistants for recommendations, while keeping privacy duties such as Quebec’s Law 25 in view. Every engagement starts with a free scoping call and a fixed quote. Calls are booked in your morning.',
  dates=[
   ('Quebec: the Law 25 right to data portability applies, so businesses must be able to return personal information a person provided in a structured, commonly used format', 'In force since 22 September 2024', 'https://www.blakes.com/insights/new-data-portability-right-in-force-in-quebec/', 'Blakes'),
  ],
  priorities=[
   ('Map the personal data you hold', 'Know where customer and staff data sits so you can answer access and portability requests and update your privacy notice.', '/practices/cyber-privacy#data-privacy-readiness', 'Data Privacy Readiness'),
   ('Serve customers in English and French', 'Websites, product pages and customer messages adapted into Canadian French with a human review step.', '/services/ai-localization', 'AI Localization'),
   ('Be recommended by AI assistants', 'Test the questions Canadian buyers ask ChatGPT, Gemini and Perplexity, see who gets named, and fix what you control.', '/services/ai-search-visibility', 'AI Search Visibility'),
  ],
  working=working('Our evening overlaps your morning, so calls are usually booked early in your day and written updates are ready when you start work.', 'We work in English. French versions of customer-facing content are available through AI Localization with human review.'),
  faq=[('Do you work with Canadian companies outside Quebec?', 'Yes. We work remotely with businesses in every province and territory. Scope, deliverables and timeline are agreed in writing after a free scoping call.'),
       ('Where is your team based?', 'Our team works remotely and serves clients worldwide. For Canadian clients, calls are booked in your morning and most work runs in writing between calls.'),
       ('Is your privacy work legal advice?', 'No. It is practical readiness work: data maps, request processes and draft notices. Your own counsel confirms how federal and provincial rules apply to you.')]),

 dict(slug='latin-america', in_name='Latin America', name='Latin America', places=[('Country', 'Brazil'), ('Country', 'Mexico'), ('Country', 'Colombia'), ('Country', 'Chile'), ('Country', 'Argentina'), ('Country', 'Peru')],
  card='Spanish and Portuguese content, WhatsApp-ready customer service and LGPD-aware automation for Latin American businesses.',
  h1='AI-led transformation for businesses in Latin America',
  lead='For businesses in Brazil, Mexico, Colombia, Chile and across the region that sell in Spanish and Portuguese and want AI to handle more of the routine work.',
  short='We help Latin American businesses answer customers faster on chat and messaging, publish Spanish and Portuguese content that AI assistants can find, and automate routine work with human checkpoints. In Brazil we keep LGPD duties in view. Every engagement starts with a free scoping call and a fixed quote, booked in your morning.',
  dates=[
   ('Brazil: AI bill PL 2338/2023 approved by the Senate and under review in the Chamber of Deputies; the ANPD would coordinate the proposed national AI governance system', 'Status as of February 2026', 'https://cms.law/en/int/expert-guides/ai-regulation-scanner/brazil', 'CMS'),
  ],
  priorities=[
   ('Answer every customer message', 'A website and messaging assistant that answers common questions in Spanish or Portuguese and hands anything sensitive to your team.', '/practices/conversational-ai#website-chat-assistant', 'Website Chat Assistant'),
   ('Be found in your language', 'See how AI assistants answer buyers searching in Spanish or Portuguese, and fix the gaps you control.', '/practices/search-web-ecommerce#local-language-ai-visibility-audit', 'Local-Language AI Visibility Audit'),
   ('Keep personal data in order', 'Map customer data, review notices and set up request handling with the LGPD and other national laws in mind.', '/practices/cyber-privacy#data-privacy-readiness', 'Data Privacy Readiness'),
  ],
  working=working('Our evening overlaps your morning, so calls are usually booked early in your day and written updates are waiting when you start work.', 'We work in English. Spanish and Portuguese content, including our localized pages for Latin America and Brazil, is produced with AI Localization and human review.'),
  faq=[('Which countries in Latin America do you work with?', 'Any. Our work is remote, so businesses in Brazil, Mexico, Colombia, Chile, Argentina, Peru and the rest of the region are all in scope.'),
       ('Can deliverables be in Spanish or Portuguese?', 'Customer-facing content can be. Working documents are in English by default; tell us in the scoping call if you need them translated.'),
       ('Is your LGPD work legal advice?', 'No. It is practical readiness work: data maps, notices and request processes. Your own counsel confirms how the law applies to you.')]),

 dict(slug='africa', in_name='Africa', name='Africa', places=[('Country', 'Nigeria'), ('Country', 'Kenya'), ('Country', 'South Africa'), ('Country', 'Ghana'), ('Country', 'Egypt'), ('Country', 'Morocco')],
  card='Data protection readiness, mobile-first customer service and AI search visibility for African businesses.',
  h1='AI-led transformation for businesses in Africa',
  lead='For businesses in Nigeria, Kenya, South Africa, Egypt and across Africa that want AI to answer customers, automate routine work and meet data protection duties.',
  short='We help African businesses answer customers on chat and messaging, automate routine work with human checkpoints, get found in AI answers, and prepare for data protection duties such as Nigeria’s GAID. Every engagement starts with a free scoping call and a fixed quote. Most African working hours overlap ours for much of the day.',
  dates=[
   ('Nigeria: the NDPA General Application and Implementation Directive (GAID) takes effect, covering DPO certification, compliance audit returns, impact assessments and checks before deploying AI', 'In force since 19 September 2025', 'https://www.afriwise.com/blog/www-afriwise-com-blog-the-nigeria-data-protection-act-general-application-and-implementation-directive-2025-becomes-effective-today', 'Afriwise'),
  ],
  priorities=[
   ('Get data protection in order', 'Map personal data, review notices and prepare the records and assessments regulators ask for, for Nigeria’s NDPA, South Africa’s POPIA, Kenya’s Data Protection Act and others.', '/practices/cyber-privacy#data-privacy-readiness', 'Data Privacy Readiness'),
   ('Answer customers on chat', 'A website and messaging assistant that answers routine questions and hands anything sensitive to a person.', '/practices/conversational-ai#website-chat-assistant', 'Website Chat Assistant'),
   ('Automate a first workflow', 'Pick one repetitive process, automate it with human approvals, and measure the time it saves.', '/services/ai-automation', 'AI &amp; Workflow Automation'),
  ],
  working=working('Lagos is four and a half hours behind us, Johannesburg three and a half and Nairobi two and a half, so most of the working day overlaps and calls are easy to book.', 'We work in English. French, Arabic, Portuguese and other languages for customer-facing content are available through AI Localization with human review.'),
  faq=[('Which African countries do you work with?', 'Any. Our work is remote, so businesses anywhere on the continent are in scope.'),
       ('Do you help before deploying AI under Nigeria’s GAID?', 'Yes, with practical readiness work: listing the AI tools you plan to use, the personal data involved and the assessment the directive expects. Your own counsel confirms what applies.'),
       ('Is this legal advice?', 'No. It is practical readiness work. Your own counsel confirms how each country’s law applies to you.')]),

 dict(slug='india-south-asia', in_name='India and South Asia', name='India and South Asia', places=[('Country', 'India'), ('Country', 'Sri Lanka'), ('Country', 'Bangladesh'), ('Country', 'Nepal')],
  card='DPDP readiness, e-invoicing preparation and multilingual content for businesses in India and South Asia.',
  h1='AI-led transformation for businesses in India and South Asia',
  lead='For businesses in India, Sri Lanka, Bangladesh and Nepal preparing for new data protection and e-invoicing duties, and serving customers in several languages.',
  short='We help businesses in India and South Asia prepare for India’s DPDP duties and e-invoicing changes, publish content in English and regional languages that AI assistants can find, and automate routine work with human checkpoints. Every engagement starts with a free scoping call and a fixed quote.',
  dates=[
   ('India: e-invoicing extended to exports, reverse-charge supplies and imports of services', '1 January 2027', 'https://www.caclubindia.com/news/cgst-rules-2026-amended-e-invoicing-scope-expanded-from-1st-january-2027-26904.asp', 'CAclubindia'),
   ('India: main DPDP duties on notice, consent, security, breach reporting and data principal rights begin', '13 May 2027', 'https://www.azbpartners.com/bank/update-indias-digital-personal-data-protection-framework-comes-into-effect/', 'AZB &amp; Partners'),
  ],
  priorities=[
   ('Finish DPDP readiness', 'A data map, notices, consent and vendor review, worked through month by month before May 2027.', '/use-cases/dpdp-readiness-small-businesses', 'DPDP readiness'),
   ('Prepare billing for e-invoicing', 'Check which entities and supplies the new scope covers and get billing data ready.', '/use-cases/e-invoicing-deadlines-finance-teams', 'E-invoicing readiness'),
   ('Be found in every language you sell in', 'See how AI assistants answer buyers in English, Hindi, Bengali and other languages, and fix the gaps you control.', '/practices/search-web-ecommerce#local-language-ai-visibility-audit', 'Local-Language AI Visibility Audit'),
  ],
  working=working('We work in Indian Standard Time, so calls across South Asia are easy to book in your working day.', 'We work in English. Hindi, Bengali, Urdu, Tamil and other languages for customer-facing content are available through AI Localization with human review.'),
  faq=[('Does DPDP apply to businesses outside India?', 'It can, if you process personal data in connection with offering goods or services to people in India. Your counsel can confirm.'),
       ('Do you work across South Asia?', 'Yes. Our work is remote, so businesses in Sri Lanka, Bangladesh, Nepal and elsewhere in the region are in scope.'),
       ('Is this legal or tax advice?', 'No. It is practical readiness work. Your own counsel and tax adviser confirm how the rules apply to you.')]),
]

CSS = '''.reg-dates td:nth-child(2){white-space:nowrap}
.reg-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:18px}
.reg-grid .card h3{margin:0 0 6px;font-size:17px}.reg-grid .card p{margin:0 0 10px;color:var(--muted);font-size:14.5px;line-height:1.6}
.reg-work{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:18px}
.reg-work .card h3{margin:0 0 6px;font-size:16px}.reg-work .card p{margin:0;color:var(--muted);font-size:14.5px;line-height:1.6}
@media(max-width:900px){.reg-grid{grid-template-columns:1fr}.reg-work{grid-template-columns:1fr}}'''

def place(t, n): return {'@type': t, 'name': n}

def keep_nav(out, path):
    if os.path.exists(path):
        m = re.search(r'<!-- mc-nav.*?<!-- /mc-nav -->', open(path, encoding='utf-8').read(), re.S)
        if m: out = out.replace(NAV, m.group(0))
    return out

def build_page(r):
    url = f"/regions/{r['slug']}"
    words = len(strip(r['short']).split())
    assert 40 <= words <= 60, (r['slug'], 'short answer words', words)
    title = f"AI Consulting for {r.get('short_name', r['name'])} Businesses | MarketCentaur"
    desc = r['lead'].replace('"', '&quot;')
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebPage', '@id': f'{SITE}{url}', 'name': strip(r['h1']), 'description': strip(r['lead']), 'url': f'{SITE}{url}',
         'dateModified': TODAY, 'inLanguage': 'en', 'isPartOf': {'@id': f'{SITE}/regions#collection'}},
        {'@type': 'Service', '@id': f'{SITE}{url}#service', 'name': f"AI-led transformation for {r['name']} businesses", 'serviceType': 'AI consulting and managed AI services',
         'provider': {'@id': f'{SITE}/#organization'}, 'areaServed': [place(t, n) for t, n in r['places']], 'availableLanguage': 'en', 'url': f'{SITE}{url}'},
        {'@type': 'FAQPage', '@id': f'{SITE}{url}#faq', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': strip(ans)}} for q, ans in r['faq']]},
        crumbs([('Home', '/'), ('Regions', '/regions'), (r['name'], url)])]}
    for _, _, link, _ in r['priorities']:
        f = link.split('#')[0].lstrip('/')
        assert os.path.exists(os.path.join(ROOT, f + '.html')), (r['slug'], link)
    rows = ''.join(f'<tr><td>{w}</td><td>{d}</td><td>{a(s, n)}</td></tr>' for w, d, s, n in r['dates'])
    pri = ''.join(f'<article class="card"><h3>{t}</h3><p>{d}</p>{a(l, lt + " →")}</article>' for t, d, l, lt in r['priorities'])
    work = ''.join(f'<article class="card"><h3>{t}</h3><p>{d}</p></article>' for t, d in r['working'])
    faq = ''.join(f'<details class="more"><summary>{q}</summary><p>{ans}</p></details>' for q, ans in r['faq'])
    others = ' · '.join(a(f"/regions/{o['slug']}", o['name']) for o in REGIONS if o is not r)
    body = f'''
<main id="main">
<div class="wrap">
  <header class="hero" style="padding-bottom:28px">
    <div class="eyebrow">Regions · {r['name']}</div>
    <h1>{r['h1']}</h1>
    <p class="lead">{r['lead']}</p>
  </header>
  <div class="short-answer"><div class="tag">Short answer</div><p>{r['short']}</p></div>

  <section aria-labelledby="dates-heading">
    <div class="sectionhead"><div class="eyebrow">What is changing</div><h2 id="dates-heading">Dates worth planning around</h2><p>As reported by the sources linked, checked on {TODAY}. Rules and dates can change; your own advisers confirm what applies to you.</p></div>
    <div class="table-wrap"><table class="uc-table reg-dates">
      <thead><tr><th scope="col">What changes</th><th scope="col">Date</th><th scope="col">Source</th></tr></thead>
      <tbody>{rows}</tbody>
    </table></div>
  </section>

  <section aria-labelledby="pri-heading">
    <div class="sectionhead"><div class="eyebrow">Where to start</div><h2 id="pri-heading">Three useful starting points</h2></div>
    <div class="reg-grid">{pri}</div>
  </section>

  <section aria-labelledby="work-heading">
    <div class="sectionhead"><div class="eyebrow">Working together</div><h2 id="work-heading">How we work with teams in {r.get('in_name', r['name'])}</h2></div>
    <div class="reg-work">{work}</div>
  </section>

  <section id="faq" aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">Questions</div><h2 id="faq-heading">Frequently asked questions</h2></div>
    <div class="faq-list">{faq}</div>
  </section>

  <section aria-labelledby="cta-heading" style="border-top:0;padding-top:10px">
    <div class="cta">
      <div><h2 id="cta-heading">Start with a free check</h2><p>Free 20-minute scoping call, booked in your time zone, then a written scope and a fixed quote before any work starts. Or try the free <a class="textlink" href="/ai-visibility-check">AI visibility check</a> first.</p></div>
      <a class="btn primary" href="/contact">Book a scoping call</a>
    </div>
  </section>
  <p class="muted small" style="margin-top:18px">For individuals in {r.get('in_name', r['name'])}: {a('/studio', 'MarketCentaur Studio')} delivers done-for-you AI services online. Other regions: {others}. <a class="textlink" href="/regions">← All regions</a></p>
</div>
</main>

'''
    out = page_head(url, title, desc, f"regions-{r['slug']}", ld, CSS) + body + FOOT
    os.makedirs(os.path.join(ROOT, 'regions'), exist_ok=True)
    path = os.path.join(ROOT, url.lstrip('/') + '.html')
    open(path, 'w', encoding='utf-8').write(keep_nav(out, path))
    return url

def build_hub():
    url = '/regions'
    desc = 'We serve businesses worldwide, remotely. Guides for North and Latin America, Europe, the Gulf, Africa and Asia-Pacific: key dates, where to start, time zones.'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'CollectionPage', '@id': f'{SITE}/regions#collection', 'name': 'Regions we serve', 'description': desc, 'url': f'{SITE}{url}',
         'publisher': {'@id': f'{SITE}/#organization'}, 'hasPart': [{'@id': f"{SITE}/regions/{r['slug']}"} for r in REGIONS]},
        {'@type': 'FAQPage', '@id': f'{SITE}{url}#faq', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': strip(ans)}} for q, ans in HUB_FAQ]},
        crumbs([('Home', '/'), ('Regions', url)])]}
    cards = ''.join(f'''<a class="card" href="/regions/{r['slug']}"><div class="tag">Region</div><h3>{r['name']}</h3><p>{r['card']}</p><span class="textlink bottom">Read the guide →</span></a>''' for r in REGIONS)
    work = ''.join(f'<article class="card"><h3>{t}</h3><p>{d}</p></article>' for t, d in working(
        'We book calls in your business hours and keep work moving in writing between calls, so a time-zone gap means updates are ready when your day starts.',
        'We work in English. Customer-facing content can be produced in many other languages through AI Localization, with a review step agreed for each language.'))
    faq = ''.join(f'<details class="more"><summary>{q}</summary><p>{ans}</p></details>' for q, ans in HUB_FAQ)
    body = f'''
<main id="main">
<div class="wrap">
  <header class="hero" style="padding-bottom:28px">
    <div class="eyebrow">Regions</div>
    <h1>AI-led transformation for businesses anywhere.</h1>
    <p class="lead">We work remotely with organizations of every size, in every industry and market. These guides cover the regions we hear from most: the dates worth planning around, where to start, and how we work across time zones.</p>
  </header>
  <div class="short-answer"><div class="tag">Short answer</div><p>MarketCentaur works with businesses worldwide, fully remotely. Every engagement starts with a free 20-minute scoping call in your time zone and a fixed quote. Your quote shows the currency and payment options for your country, including card or PayPal account through the secure PayPal checkout and bank transfer, and a person reviews every deliverable.</p></div>
  <section aria-labelledby="list-heading" style="border-top:0">
    <div class="sectionhead"><div class="eyebrow">Region guides</div><h2 id="list-heading">Choose your region</h2></div>
    <div class="grid g3">{cards}</div>
    <p class="muted small" style="margin-top:14px">Not listed? The same services apply in every country; {a('/contact', 'tell us where you are')}, or see our {a('/languages', 'localized pages in 12 languages')}.</p>
    <p class="muted small" style="margin-top:8px">Ordering for yourself or your family? {a('/studio', 'MarketCentaur Studio')} delivers done-for-you AI services to individuals in any country, fully online.</p>
  </section>
  <section aria-labelledby="work-heading">
    <div class="sectionhead"><div class="eyebrow">Working together</div><h2 id="work-heading">How we work across borders</h2></div>
    <div class="reg-work">{work}</div>
  </section>
  <section id="faq" aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">Questions</div><h2 id="faq-heading">Frequently asked questions</h2></div>
    <div class="faq-list">{faq}</div>
  </section>
  <section aria-labelledby="cta-heading" style="border-top:0;padding-top:10px">
    <div class="cta">
      <div><h2 id="cta-heading">Wherever you are</h2><p>Free 20-minute scoping call, booked in your time zone, then a written scope and a fixed quote before any work starts.</p></div>
      <a class="btn primary" href="/contact">Book a scoping call</a>
    </div>
  </section>
</div>
</main>

'''
    out = page_head(url, 'Regions We Serve: AI Consulting Worldwide | MarketCentaur', desc, 'regions', ld, CSS) + body + FOOT
    path = os.path.join(ROOT, 'regions.html')
    open(path, 'w', encoding='utf-8').write(keep_nav(out, path))
    return url

HUB_FAQ = [
    ('Which countries do you work with?', 'Any. Our work is fully remote and suits any market, from North and Latin America to Europe, the Middle East, Africa and Asia-Pacific. Calls are booked in your business hours.'),
    ('How do international clients pay?', 'Your quote lists the payment options for your country: card or PayPal account through the secure PayPal checkout from almost any country, or bank transfer, plus local methods where available, such as UPI in India.'),
    ('Can you work in my language?', 'Deliverables are written in English. Customer-facing content such as websites, campaigns and product pages can be produced in other languages through AI Localization, with a review step for each language.'),
]

def update_sitemap(urls):
    p = os.path.join(ROOT, 'sitemap.xml'); s = open(p, encoding='utf-8').read()
    add = ''.join(f'  <url><loc>{SITE}{u}</loc><lastmod>{TODAY}</lastmod></url>\n' for u in urls if f'<loc>{SITE}{u}</loc>' not in s)
    if add: s = s.replace('</urlset>', add + '</urlset>'); open(p, 'w', encoding='utf-8').write(s)

if __name__ == '__main__':
    urls = [build_hub()] + [build_page(r) for r in REGIONS]
    update_sitemap(urls)
    print(f'built {len(urls)} pages')
