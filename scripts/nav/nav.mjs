// Single source of truth for the site header.
// Used by scripts/nav/apply-nav.mjs (static pages + Insights templates) and scripts/build-catalog.mjs.
// To change the menu: edit MENU below, then run `node scripts/nav/apply-nav.mjs` from the repo root.

export const CTA = { label: 'Book a scoping call', href: '/contact' };
// Studio (B2C) visitors get a Studio call to action instead of the B2B scoping call.
export const STUDIO_CTA = { label: 'Choose a Studio service', href: '/studio#services' };
export const STUDIO_OFFER_CTA = { label: 'Send a brief', href: '#brief' };

// Each top-level item: id, label, href (overview page), optional panel of columns.
// Column: { title, links: [[label, href, note?]], more?: [label, href] }
export const MENU = [
  {
    id: 'studio', label: 'For you', href: '/studio',
    panel: [
      { title: 'Popular with individuals', links: [
        ['Occasion videos', '/studio/occasion-videos', 'Invites, birthdays, anniversaries, tributes'],
        ['Career makeover', '/studio/career-makeover', 'CV, cover letter and LinkedIn'],
        ['Speeches and vows', '/studio/speeches-and-vows', 'Wedding, birthday and farewell words'],
        ['Trip plans', '/studio/trip-plans', 'Day-by-day itinerary for your dates'],
        ['Study abroad applications', '/studio/study-abroad-applications', 'Shortlists, SOPs and checklists'],
        ['Kids\' storybooks', '/studio/kids-storybooks', 'Your child as the hero'],
      ], more: ['All 21 Studio services', '/studio#services'] },
      { title: 'Find help for', links: [
        ['Weddings and celebrations', '/studio/for/weddings-and-celebrations'],
        ['Job seekers and career changers', '/studio/for/job-seekers'],
        ['Students and parents', '/studio/for/students-and-parents'],
        ['Families and home', '/studio/for/families-and-home'],
        ['Creators and side businesses', '/studio/for/creators-and-side-businesses'],
        ['Moving or living abroad', '/studio/for/moving-abroad'],
        ['Freelancers and gig workers', '/studio/for/freelancers-and-gig-workers'],
      ] },
      { title: 'Start here', links: [
        ['Profile glow-up', '/studio/profile-glow-up', 'Dating, LinkedIn and creator bios'],
        ['AI concierge', '/studio/ai-concierge', 'Everyday tasks handled for you'],
        ['Bundles: order together', '/bundles#you', 'Popular combinations, one brief and one quote'],
        ['Local businesses and freelancers', '/local-business', 'Simple AI help for small operators'],
        ['Not sure? Tell us what you need', '/contact', 'We reply with the right service'],
      ] },
    ],
  },
  {
    id: 'services', label: 'For business', href: '/services',
    panel: [
      { title: 'Start with a sprint', links: [
        ['Website Conversion Sprint', '/services#conversion-sprint', 'More inquiries from the traffic you have'],
        ['B2B Account Intelligence Sprint', '/services#account-sprint', 'Ranked accounts, contacts and angles'],
        ['AI Workflow Automation Sprint', '/services#automation-sprint', 'Remove weekly manual admin'],
        ['Growth Intelligence Retainer', '/services#retainer', 'Ongoing signals and support'],
      ], more: ['Compare the sprints', '/services#sprints'] },
      { title: 'Done-for-you AI', links: [
        ['AI Search Visibility', '/services/ai-search-visibility', 'Be found and cited in AI answers'],
        ['AI Front Desk', '/services/ai-front-desk', 'Calls, WhatsApp and chat, after hours too'],
        ['AI Content & Video Studio', '/services/ai-content-studio', 'Content produced and reviewed for you'],
        ['AI Localization', '/services/ai-localization', 'Your site and content in more languages'],
        ['AI Training & Workshops', '/services/ai-training', 'Teach your team to use AI well'],
      ] },
      { title: 'Explore everything', links: [
        ['All 17 practices', '/practices/'],
        ['Bundles', '/bundles'],
        ['Full service catalog', '/services#catalog'],
        ['Market & competitor intelligence', '/services/market-competitor-intelligence'],
        ['Ongoing support', '/recurring-services'],
        ['Academy workshops', '/academy'],
        ['Labs', '/labs'],
        ['Consumer-facing businesses', '/consumer-businesses'],
        ['Local businesses, freelancers & gig workers', '/local-business'],
        ['White-label desk for agencies', '/white-label'],
        ['Partner program', '/partners'],
      ] },
    ],
  },
  {
    id: 'industries', label: 'Industries', href: '/industries',
    panel: [
      { title: 'Local & consumer', links: [
        ['Restaurants & cafés', '/industries/restaurants-cafes'],
        ['Salons, spas & beauty', '/industries/beauty-salons-spas'],
        ['Independent retail & shops', '/industries/retail-shops'],
        ['Clinics & wellness', '/industries/healthcare-wellness'],
        ['Hospitality & tourism', '/industries/hospitality-tourism'],
        ['Real estate', '/industries/real-estate'],
        ['Trades & field services', '/industries/trades-field-services'],
        ['Multi-location businesses', '/industries/multi-location-businesses'],
        ['Education & training', '/industries/education-training'],
        ['Ecommerce', '/industries/ecommerce'],
        ['Consumer brands', '/industries/consumer-brands'],
      ], more: ['All consumer-facing businesses', '/consumer-businesses'] },
      { title: 'B2B & industrial', links: [
        ['Manufacturing & export', '/industries/manufacturing-distribution'],
        ['Logistics & supply chain', '/industries/logistics-supply-chain'],
        ['Construction & engineering', '/industries/construction-engineering-architecture'],
        ['Energy & sustainability', '/industries/energy-environment'],
        ['Telecom & infrastructure', '/industries/telecom-infrastructure'],
        ['Automotive & mobility', '/industries/automotive-mobility'],
        ['Agriculture & food', '/industries/agriculture-food'],
      ] },
      { title: 'Professional & public', links: [
        ['Professional services', '/industries/professional-services'],
        ['SaaS & IT', '/industries/saas-technology'],
        ['Accounting & financial', '/industries/financial-services'],
        ['Legal services', '/industries/legal-services'],
        ['Media & entertainment', '/industries/media-entertainment'],
        ['Government & public sector', '/industries/government-public-sector'],
        ['Nonprofits', '/industries/nonprofits'],
      ], more: ['All industries', '/industries'] },
    ],
  },
  {
    id: 'resources', label: 'Resources', href: '/samples',
    panel: [
      { title: 'See the work', links: [
        ['Sample reports', '/samples', 'One full sample for each sprint'],
        ['Use cases', '/use-cases', '22 problems we solve, by sector'],
        ['Regions we serve', '/regions', 'US, UK, EU, GCC, Singapore, ANZ'],
        ['In your language', '/languages', 'Español, हिन्दी, العربية, 中文 and more'],
        ['Sample intelligence brief', '/sample-intelligence-brief', 'A sourced market brief'],
        ['How we work', '/how-it-works', 'Scope, method and review'],
        ['Editorial standards', '/editorial-standards', 'How we source and check facts'],
        ['Sector Briefings', '/briefings', 'Signals for your sector by email'],
        ['FAQs', '/faq'],
      ] },
      { title: 'Free tools', links: [
        ['Free AI opportunity review', '/#free-audit', 'Three places AI could help you'],
        ['Free website check', '/website-enquiry-readiness', 'Why visitors are not inquiring'],
        ['AI visibility check', '/ai-visibility-check', 'Do AI assistants mention you?'],
        ['AI Readiness Score', '/ai-readiness-score', 'Where AI fits in your business'],
        ['Growth checks', '/growth-check', 'Local, ecommerce and modernization'],
        ['Free toolkit', '/toolkit', 'Six templates to download'],
        ['Automation payback calculator', '/automation-payback-calculator', 'Is a task worth automating?'],
        ['Tools we use', '/tools-we-use', 'The AI tools behind our work'],
      ] },
    ],
  },
  { id: 'insights', label: 'Insights', href: '/insights/' },
  { id: 'about', label: 'About', href: '/about' },
];

// Which top-level item a URL path belongs to (for aria-current).
export function sectionFor(urlPath) {
  const p = urlPath.replace(/index\.html$/, '');
  if (/^\/(studio|local-business)/.test(p)) return 'studio';
  if (/^\/(services(\.html|\/|$)|practices\/|recurring-services|labs|partners|academy|white-label)/.test(p)) return 'services';
  if (/^\/(industries|consumer-businesses)/.test(p)) return 'industries';
  if (/^\/(use-cases|samples|sample-intelligence-brief|how-it-works|editorial-standards|briefings|faq|ai-visibility-check|ai-readiness-score|growth-check|website-enquiry-readiness|toolkit|tools-we-use|automation-payback-calculator)/.test(p)) return 'resources';
  if (/^\/insights\//.test(p)) return 'insights';
  if (/^\/(about|contact)/.test(p)) return 'about';
  return '';
}

const esc = (s) => s.replace(/&/g, '&amp;');

function renderPanel(item) {
  const cols = item.panel.map((col) => {
    const links = col.links.map(([label, href, note]) =>
      `<li><a href="${href}">${esc(label)}${note ? `<span>${esc(note)}</span>` : ''}</a></li>`).join('');
    const more = col.more ? `<a class="mc-more" href="${col.more[1]}">${esc(col.more[0])} →</a>` : '';
    return `<div class="mc-col"><p class="mc-col-title">${esc(col.title)}</p><ul>${links}</ul>${more}</div>`;
  }).join('');
  return `<div class="mc-panel mc-cols-${item.panel.length}" id="mc-panel-${item.id}">${cols}</div>`;
}

export function renderNav(urlPath = '/') {
  const current = sectionFor(urlPath);
  const p = urlPath.replace(/\.html$/, '');
  const isOffer = /^\/studio\/(?!for\/)[a-z0-9-]+$/.test(p);
  const cta = current === 'studio' && /^\/studio/.test(p) ? (isOffer ? STUDIO_OFFER_CTA : STUDIO_CTA) : CTA;
  const items = MENU.map((item) => {
    const cur = item.id === current ? ' aria-current="true"' : '';
    if (!item.panel) return `<li class="mc-item"><a class="mc-top" href="${item.href}"${cur}>${item.label}</a></li>`;
    return `<li class="mc-item mc-has-panel"><a class="mc-top" href="${item.href}"${cur}>${item.label}</a>` +
      `<button class="mc-caret" type="button" aria-expanded="false" aria-controls="mc-panel-${item.id}" aria-label="Show ${item.label} menu"></button>` +
      renderPanel(item) + `</li>`;
  }).join('');
  return `<nav class="mc-nav" aria-label="Main navigation">` +
    `<a class="mc-logo" href="/" aria-label="MarketCentaur home"><img src="/assets/marketcentaur-logo-transparent.png" alt="MarketCentaur" width="608" height="308"></a>` +
    `<button class="mc-search-btn" type="button" aria-haspopup="dialog" aria-label="Find a service"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="mc-search-label">Find a service</span></button>` +
    `<button class="mc-burger" type="button" aria-expanded="false" aria-controls="mc-menu" aria-label="Open menu"><span aria-hidden="true"></span></button>` +
    `<div class="mc-menu" id="mc-menu"><ul class="mc-items">${items}</ul>` +
    `<a class="mc-cta" href="${cta.href}">${cta.label}</a></div>` +
    `</nav>`;
}
