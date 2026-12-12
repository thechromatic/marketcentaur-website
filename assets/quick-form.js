/*
 * MarketCentaur quick-path helpers (loaded on every page by assets/events.js).
 *
 * Goal: the fewest clicks and fields between landing and a sent enquiry.
 *  1. Quick form: pages without a lead form (practices, services, industries, use cases, Insights,
 *     regions, samples, language pages, the Studio hub, /app, /consumer-businesses ...) get a short
 *     inline form (name + email, the rest optional) at the end of the main content. It goes through
 *     assets/forms.js like every other form, so Web3Forms, the Make leads webhook and the
 *     lead_channel / landing_page / referrer / campaign fields all stay the same.
 *  2. Links to /contact inside the page body scroll to that inline form instead of opening the long
 *     contact form, and carry ?service= across.
 *  3. Sticky mobile CTA: one primary button at the bottom of the screen on phones, pointing at the
 *     page's form (#brief on Studio offer pages). Hidden while the form is on screen.
 *  4. Prefill: name, email, phone, company, website and country from URL parameters, or from what the
 *     visitor typed in another form earlier in this browser session (sessionStorage, this tab only).
 *     Studio country lists are preselected from the visitor's time zone when empty.
 *  5. Shorter Studio briefs: only name, email, country, package and consent stay required; every other
 *     question moves into an optional "Add details now" panel. The brief summary (including the
 *     "Package: <name>" line the Make quote scenario reads) is unchanged: assets/studio.js builds it.
 *  6. Bundle enquiries: company and message become optional.
 * Owned by the weekly UX and conversion audit: change copy in STR below.
 */
(function () {
  "use strict";
  if (window.mcQuickLoaded) return;
  window.mcQuickLoaded = true;

  var INBOX = "hello@marketcentaur.com";
  var path = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "/");
  var langMatch = path.match(/^\/(ar|bn|de|es-es|es|fr|hi|id|it|ja|pt-pt|pt|ru|ur|zh)(\/|$)/);
  var lang = langMatch ? langMatch[1].split("-")[0] : "en";
  var rest = langMatch ? path.slice(langMatch[0].length - 1) || "/" : path;
  var section = (rest.split("/")[1] || "home");

  // Pages that keep their own flow (or must stay free of selling).
  var SKIP = /^\/(contact|contact-success|privacy-policy|terms-of-service|refund-policy|affiliate-disclosure|editorial-standards|unsubscribe|404|press|toolkit|briefings)(\/|$)/;
  var studioCtx = /^(studio|app|free-kits)$/.test(section);

  // ---------- copy (English plus the site's language folders) ----------
  var STR = {
    en: { eb: "Quick quote", hb: "Get a fixed quote", hs: "Tell us what you need",
      lb: "Two fields and you're done. We reply within one business day with next steps and a free 20-minute scoping call. No obligation.",
      ls: "Two fields and you're done. We reply within one business day with the right package and a quote with secure payment options. You pay nothing now.",
      name: "Your name", email: "Email", need: "What do you need? (optional)", needPh: "A line or two is enough",
      more: "Add phone, company or website (optional)", phone: "WhatsApp or phone", company: "Company", site: "Website",
      sb: "Get my fixed quote", ss: "Get my quote", fine: "We use your details only to reply.", privacy: "Privacy policy",
      alt: "Prefer email? Write to", okT: "Thanks, it's in.",
      okB: "We'll reply by email within one business day. If you don't see it, check your spam folder.",
      okS: "We'll reply by email within one business day with the right package and your quote. If you don't see it, check your spam folder.",
      email1: "Email us", sending: "Sending…" },
    es: { eb: "Presupuesto rápido", hb: "Pide un presupuesto cerrado", hs: "Cuéntanos qué necesitas",
      lb: "Solo dos campos. Respondemos en un día hábil con los siguientes pasos y una llamada gratuita de 20 minutos. Sin compromiso.",
      ls: "Solo dos campos. Respondemos en un día hábil con el paquete adecuado y un presupuesto con pago seguro. No pagas nada ahora.",
      name: "Tu nombre", email: "Correo electrónico", need: "¿Qué necesitas? (opcional)", needPh: "Una o dos líneas bastan",
      more: "Añadir teléfono, empresa o web (opcional)", phone: "WhatsApp o teléfono", company: "Empresa", site: "Sitio web",
      sb: "Quiero mi presupuesto", ss: "Quiero mi presupuesto", fine: "Usamos tus datos solo para responderte.", privacy: "Política de privacidad",
      alt: "¿Prefieres el correo? Escribe a", okT: "Gracias, lo hemos recibido.",
      okB: "Te responderemos por correo en un día hábil. Si no lo ves, revisa la carpeta de spam.", email1: "Correo" },
    pt: { eb: "Orçamento rápido", hb: "Peça um orçamento fechado", hs: "Diga-nos do que precisa",
      lb: "Só dois campos. Respondemos em um dia útil com os próximos passos e uma chamada gratuita de 20 minutos. Sem compromisso.",
      ls: "Só dois campos. Respondemos em um dia útil com o pacote certo e um orçamento com pagamento seguro. Não paga nada agora.",
      name: "O seu nome", email: "E-mail", need: "Do que precisa? (opcional)", needPh: "Uma ou duas linhas chegam",
      more: "Adicionar telefone, empresa ou site (opcional)", phone: "WhatsApp ou telefone", company: "Empresa", site: "Site",
      sb: "Quero o meu orçamento", ss: "Quero o meu orçamento", fine: "Usamos os seus dados apenas para responder.", privacy: "Política de privacidade",
      alt: "Prefere e-mail? Escreva para", okT: "Obrigado, recebemos.",
      okB: "Respondemos por e-mail em um dia útil. Se não o vir, verifique a pasta de spam.", email1: "E-mail" },
    fr: { eb: "Devis rapide", hb: "Obtenez un devis ferme", hs: "Dites-nous ce qu'il vous faut",
      lb: "Deux champs suffisent. Nous répondons sous un jour ouvré avec la suite et un appel de cadrage gratuit de 20 minutes. Sans engagement.",
      ls: "Deux champs suffisent. Nous répondons sous un jour ouvré avec la bonne formule et un devis avec paiement sécurisé. Rien à payer maintenant.",
      name: "Votre nom", email: "E-mail", need: "De quoi avez-vous besoin ? (facultatif)", needPh: "Une ou deux lignes suffisent",
      more: "Ajouter téléphone, entreprise ou site (facultatif)", phone: "WhatsApp ou téléphone", company: "Entreprise", site: "Site web",
      sb: "Recevoir mon devis", ss: "Recevoir mon devis", fine: "Nous utilisons vos données uniquement pour vous répondre.", privacy: "Politique de confidentialité",
      alt: "Vous préférez l'e-mail ? Écrivez à", okT: "Merci, c'est bien reçu.",
      okB: "Nous vous répondons par e-mail sous un jour ouvré. Pensez à vérifier vos spams.", email1: "E-mail" },
    de: { eb: "Schnelles Angebot", hb: "Festpreis-Angebot anfordern", hs: "Sagen Sie uns, was Sie brauchen",
      lb: "Nur zwei Felder. Wir antworten innerhalb eines Werktags mit den nächsten Schritten und einem kostenlosen 20-Minuten-Gespräch. Unverbindlich.",
      ls: "Nur zwei Felder. Wir antworten innerhalb eines Werktags mit dem passenden Paket und einem Angebot mit sicherer Zahlung. Sie zahlen jetzt nichts.",
      name: "Ihr Name", email: "E-Mail", need: "Was brauchen Sie? (optional)", needPh: "Ein, zwei Zeilen genügen",
      more: "Telefon, Firma oder Website hinzufügen (optional)", phone: "WhatsApp oder Telefon", company: "Firma", site: "Website",
      sb: "Angebot anfordern", ss: "Angebot anfordern", fine: "Wir nutzen Ihre Angaben nur für die Antwort.", privacy: "Datenschutz",
      alt: "Lieber per E-Mail? Schreiben Sie an", okT: "Danke, ist angekommen.",
      okB: "Wir antworten innerhalb eines Werktags per E-Mail. Bitte prüfen Sie auch den Spam-Ordner.", email1: "E-Mail" },
    it: { eb: "Preventivo rapido", hb: "Chiedi un preventivo a prezzo fisso", hs: "Dicci di cosa hai bisogno",
      lb: "Bastano due campi. Rispondiamo entro un giorno lavorativo con i prossimi passi e una chiamata gratuita di 20 minuti. Senza impegno.",
      ls: "Bastano due campi. Rispondiamo entro un giorno lavorativo con il pacchetto giusto e un preventivo con pagamento sicuro. Ora non paghi nulla.",
      name: "Il tuo nome", email: "Email", need: "Di cosa hai bisogno? (facoltativo)", needPh: "Bastano una o due righe",
      more: "Aggiungi telefono, azienda o sito (facoltativo)", phone: "WhatsApp o telefono", company: "Azienda", site: "Sito web",
      sb: "Voglio il preventivo", ss: "Voglio il preventivo", fine: "Usiamo i tuoi dati solo per risponderti.", privacy: "Privacy",
      alt: "Preferisci l'email? Scrivi a", okT: "Grazie, ricevuto.",
      okB: "Ti rispondiamo via email entro un giorno lavorativo. Controlla anche lo spam.", email1: "Email" },
    hi: { eb: "तुरंत कोटेशन", hb: "तय कीमत का कोटेशन पाएँ", hs: "बताइए आपको क्या चाहिए",
      lb: "बस दो फ़ील्ड। हम एक कार्यदिवस में अगले कदम और 20 मिनट की मुफ़्त कॉल के साथ जवाब देते हैं। कोई बाध्यता नहीं।",
      ls: "बस दो फ़ील्ड। हम एक कार्यदिवस में सही पैकेज और सुरक्षित भुगतान वाले कोटेशन के साथ जवाब देते हैं। अभी कुछ नहीं देना है।",
      name: "आपका नाम", email: "ईमेल", need: "आपको क्या चाहिए? (वैकल्पिक)", needPh: "एक-दो पंक्तियाँ काफ़ी हैं",
      more: "फ़ोन, कंपनी या वेबसाइट जोड़ें (वैकल्पिक)", phone: "WhatsApp या फ़ोन", company: "कंपनी", site: "वेबसाइट",
      sb: "मेरा कोटेशन पाएँ", ss: "मेरा कोटेशन पाएँ", fine: "आपकी जानकारी सिर्फ़ जवाब देने के लिए है।", privacy: "गोपनीयता नीति",
      alt: "ईमेल पसंद है? लिखें", okT: "धन्यवाद, मिल गया।",
      okB: "हम एक कार्यदिवस में ईमेल से जवाब देंगे। न दिखे तो स्पैम फ़ोल्डर देखें।", email1: "ईमेल" },
    bn: { eb: "দ্রুত কোটেশন", hb: "নির্দিষ্ট দামের কোটেশন নিন", hs: "আপনার কী দরকার জানান",
      lb: "মাত্র দুটি ঘর। এক কর্মদিবসের মধ্যে পরের ধাপ আর ২০ মিনিটের বিনামূল্যের কল নিয়ে উত্তর দিই। কোনো বাধ্যবাধকতা নেই।",
      ls: "মাত্র দুটি ঘর। এক কর্মদিবসের মধ্যে সঠিক প্যাকেজ আর নিরাপদ পেমেন্টসহ কোটেশন পাঠাই। এখন কিছু দিতে হবে না।",
      name: "আপনার নাম", email: "ইমেল", need: "আপনার কী দরকার? (ঐচ্ছিক)", needPh: "এক-দুই লাইনই যথেষ্ট",
      more: "ফোন, কোম্পানি বা ওয়েবসাইট যোগ করুন (ঐচ্ছিক)", phone: "WhatsApp বা ফোন", company: "কোম্পানি", site: "ওয়েবসাইট",
      sb: "আমার কোটেশন চাই", ss: "আমার কোটেশন চাই", fine: "আপনার তথ্য শুধু উত্তর দিতে ব্যবহার করি।", privacy: "গোপনীয়তা নীতি",
      alt: "ইমেল পছন্দ? লিখুন", okT: "ধন্যবাদ, পেয়েছি।",
      okB: "এক কর্মদিবসের মধ্যে ইমেলে উত্তর দেব। না পেলে স্প্যাম ফোল্ডার দেখুন।", email1: "ইমেল" },
    ur: { eb: "فوری کوٹیشن", hb: "مقررہ قیمت کی کوٹیشن لیں", hs: "بتائیں آپ کو کیا چاہیے",
      lb: "صرف دو خانے۔ ہم ایک کاروباری دن میں اگلے قدم اور 20 منٹ کی مفت کال کے ساتھ جواب دیتے ہیں۔ کوئی پابندی نہیں۔",
      ls: "صرف دو خانے۔ ہم ایک کاروباری دن میں صحیح پیکج اور محفوظ ادائیگی والی کوٹیشن بھیجتے ہیں۔ ابھی کچھ ادا نہیں کرنا۔",
      name: "آپ کا نام", email: "ای میل", need: "آپ کو کیا چاہیے؟ (اختیاری)", needPh: "ایک دو سطریں کافی ہیں",
      more: "فون، کمپنی یا ویب سائٹ شامل کریں (اختیاری)", phone: "WhatsApp یا فون", company: "کمپنی", site: "ویب سائٹ",
      sb: "میری کوٹیشن", ss: "میری کوٹیشن", fine: "آپ کی معلومات صرف جواب دینے کے لیے ہیں۔", privacy: "رازداری کی پالیسی",
      alt: "ای میل بہتر ہے؟ لکھیں", okT: "شکریہ، موصول ہو گیا۔",
      okB: "ہم ایک کاروباری دن میں ای میل سے جواب دیں گے۔ نظر نہ آئے تو اسپام فولڈر دیکھیں۔", email1: "ای میل" },
    ar: { eb: "عرض سعر سريع", hb: "احصل على عرض سعر ثابت", hs: "أخبرنا بما تحتاجه",
      lb: "حقلان فقط. نرد خلال يوم عمل واحد بالخطوات التالية ومكالمة مجانية مدتها 20 دقيقة. دون أي التزام.",
      ls: "حقلان فقط. نرد خلال يوم عمل واحد بالباقة المناسبة وعرض سعر مع دفع آمن. لا تدفع شيئًا الآن.",
      name: "اسمك", email: "البريد الإلكتروني", need: "ما الذي تحتاجه؟ (اختياري)", needPh: "سطر أو سطران يكفيان",
      more: "أضف الهاتف أو الشركة أو الموقع (اختياري)", phone: "واتساب أو هاتف", company: "الشركة", site: "الموقع",
      sb: "أرسل لي عرض السعر", ss: "أرسل لي عرض السعر", fine: "نستخدم بياناتك للرد عليك فقط.", privacy: "سياسة الخصوصية",
      alt: "تفضل البريد؟ راسلنا على", okT: "شكرًا، وصلنا طلبك.",
      okB: "سنرد عبر البريد خلال يوم عمل واحد. إن لم تجده فتحقق من مجلد الرسائل غير المرغوب فيها.", email1: "البريد" },
    ru: { eb: "Быстрый расчёт", hb: "Получите фиксированную цену", hs: "Расскажите, что вам нужно",
      lb: "Всего два поля. Ответим в течение рабочего дня: следующие шаги и бесплатный 20-минутный звонок. Без обязательств.",
      ls: "Всего два поля. Ответим в течение рабочего дня: подходящий пакет и расчёт с безопасной оплатой. Сейчас платить не нужно.",
      name: "Ваше имя", email: "Эл. почта", need: "Что вам нужно? (необязательно)", needPh: "Достаточно пары строк",
      more: "Добавить телефон, компанию или сайт (необязательно)", phone: "WhatsApp или телефон", company: "Компания", site: "Сайт",
      sb: "Получить расчёт", ss: "Получить расчёт", fine: "Мы используем ваши данные только для ответа.", privacy: "Политика конфиденциальности",
      alt: "Удобнее почтой? Пишите на", okT: "Спасибо, получили.",
      okB: "Ответим по почте в течение рабочего дня. Если письма нет, проверьте папку «Спам».", email1: "Почта" },
    id: { eb: "Penawaran cepat", hb: "Dapatkan penawaran harga tetap", hs: "Ceritakan kebutuhan Anda",
      lb: "Cukup dua kolom. Kami membalas dalam satu hari kerja dengan langkah berikutnya dan panggilan gratis 20 menit. Tanpa kewajiban.",
      ls: "Cukup dua kolom. Kami membalas dalam satu hari kerja dengan paket yang tepat dan penawaran dengan pembayaran aman. Tidak ada pembayaran sekarang.",
      name: "Nama Anda", email: "Email", need: "Apa yang Anda butuhkan? (opsional)", needPh: "Satu atau dua baris sudah cukup",
      more: "Tambah telepon, perusahaan atau situs (opsional)", phone: "WhatsApp atau telepon", company: "Perusahaan", site: "Situs web",
      sb: "Minta penawaran", ss: "Minta penawaran", fine: "Data Anda hanya dipakai untuk membalas.", privacy: "Kebijakan privasi",
      alt: "Lebih suka email? Tulis ke", okT: "Terima kasih, sudah kami terima.",
      okB: "Kami membalas lewat email dalam satu hari kerja. Jika tidak terlihat, cek folder spam.", email1: "Email" },
    ja: { eb: "かんたん見積もり", hb: "固定価格の見積もりを受け取る", hs: "ご希望をお聞かせください",
      lb: "入力は2項目だけ。1営業日以内に、次のステップと無料の20分相談のご案内をお送りします。義務はありません。",
      ls: "入力は2項目だけ。1営業日以内に、最適なパッケージと安全なお支払い方法付きの見積もりをお送りします。今お支払いは不要です。",
      name: "お名前", email: "メールアドレス", need: "ご希望の内容（任意）", needPh: "1〜2行で十分です",
      more: "電話・会社名・ウェブサイトを追加（任意）", phone: "WhatsApp または電話", company: "会社名", site: "ウェブサイト",
      sb: "見積もりを受け取る", ss: "見積もりを受け取る", fine: "ご入力内容は返信のためだけに使います。", privacy: "プライバシーポリシー",
      alt: "メールがよろしければ", okT: "ありがとうございます。受け付けました。",
      okB: "1営業日以内にメールでご返信します。届かない場合は迷惑メールフォルダもご確認ください。", email1: "メール" },
    zh: { eb: "快速报价", hb: "获取固定价格报价", hs: "告诉我们您的需求",
      lb: "只需填写两项。我们会在一个工作日内回复后续步骤，并安排 20 分钟免费沟通。没有任何义务。",
      ls: "只需填写两项。我们会在一个工作日内回复合适的套餐和含安全付款方式的报价。现在无需付款。",
      name: "您的姓名", email: "电子邮箱", need: "您需要什么？（选填）", needPh: "一两句话就够了",
      more: "添加电话、公司或网站（选填）", phone: "WhatsApp 或电话", company: "公司", site: "网站",
      sb: "获取我的报价", ss: "获取我的报价", fine: "您的信息仅用于回复您。", privacy: "隐私政策",
      alt: "更喜欢邮件？请写信至", okT: "谢谢，我们已收到。",
      okB: "我们会在一个工作日内通过邮件回复。如未收到，请查看垃圾邮件文件夹。", email1: "邮件" }
  };
  var T = STR[lang] || STR.en;
  function t(k) { return T[k] || STR.en[k]; }

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---------- styles ----------
  var css =
    ".mcq{padding:56px 0;border-top:1px solid var(--line,#1B3368)}" +
    ".mcq-in{display:grid;grid-template-columns:1fr 1.1fr;gap:32px;align-items:start;padding:28px;border:1px solid #19D3FF55;border-radius:16px;background:linear-gradient(180deg,#071A45,#05143A)}" +
    ".mcq h2{font-size:28px;line-height:1.2;margin:6px 0 10px}.mcq p{color:var(--muted,#A9B6D3);line-height:1.65;margin:0 0 10px}" +
    ".mcq .mcq-eb{font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#19D3FF}" +
    ".mcq a{color:#19D3FF}.mcq form{display:grid;gap:10px;margin:0}" +
    ".mcq label{display:block;font-size:13px;font-weight:700;margin:0 0 4px;color:var(--text,#f5f7fa)}" +
    ".mcq input,.mcq textarea{width:100%;box-sizing:border-box;padding:12px 13px;border-radius:10px;border:1px solid var(--line,#1B3368);background:#020C24;color:var(--text,#f5f7fa);font:inherit;font-size:16px}" +
    ".mcq input:focus,.mcq textarea:focus{outline:2px solid #19D3FF;outline-offset:1px}" +
    ".mcq .mcq-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}" +
    ".mcq details summary,.mc-more summary{cursor:pointer;color:#19D3FF;font-size:14px;font-weight:700;padding:4px 0}" +
    ".mcq details[open]>div{display:grid;gap:10px;margin-top:8px}" +
    ".mcq button{justify-self:start;padding:13px 20px;border-radius:10px;border:0;background:#19D3FF;color:#020C24;font:inherit;font-weight:800;font-size:15px;cursor:pointer}" +
    ".mcq button[disabled]{opacity:.7}.mcq .mcq-fine{font-size:12.5px;margin:0}" +
    ".mcq-ok{padding:18px;border:1px solid #82d0ab;border-radius:12px;background:rgba(130,208,171,.08)}.mcq-ok strong{display:block;margin-bottom:6px}" +
    ".mc-more{margin:6px 0 10px;padding:10px 14px;border:1px dashed var(--line,#1B3368);border-radius:12px}" +
    ".mc-more[open]{padding-bottom:14px}.mc-more summary small{display:block;color:var(--muted,#A9B6D3);font-weight:500}" +
    ".mc-next{margin:12px 0 0;padding-left:20px;line-height:1.7}" +
    ".mcsb{display:none}" +
    "@media (max-width:820px){" +
    ".mcq-in{grid-template-columns:1fr;gap:16px;padding:20px}.mcq .mcq-row{grid-template-columns:1fr}.mcq h2{font-size:24px}" +
    ".mcsb{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:70;gap:8px;align-items:center;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:rgba(2,12,36,.96);border-top:1px solid #19D3FF55;transform:translateY(110%);transition:transform .2s ease}" +
    ".mcsb.on{transform:none}.mcsb a{display:flex;align-items:center;justify-content:center;border-radius:10px;font-weight:800;font-size:15px;text-decoration:none;min-height:46px}" +
    ".mcsb .mcsb-go{flex:1;background:#19D3FF;color:#020C24}.mcsb .mcsb-mail{padding:0 14px;border:1px solid var(--line,#1B3368);color:var(--text,#f5f7fa)}" +
    "body.mcsb-on .mca-btn{bottom:80px}body.mcsb-on .mca-panel{bottom:138px}body.mcsb-on .mcc{bottom:84px}body.mcsb-on{padding-bottom:70px}" +
    "}";
  document.head.appendChild(el("style", { id: "mc-quick-css" }, css));

  // ---------- helpers ----------
  function leadForms() {
    return Array.prototype.filter.call(document.querySelectorAll("form"), function (f) {
      if (f.closest(".mca-panel, .mcs")) return false;
      return f.hasAttribute("data-mc-form") || f.id === "contactForm" || /formsubmit\.co/.test(f.getAttribute("action") || "");
    });
  }
  function isMainLead(f) {
    var name = f.getAttribute("data-mc-form") || "";
    return !/^(free-kit|briefings|newsletter|toolkit)/.test(name);
  }
  function pageTitle() {
    var h = document.querySelector("main h1, h1");
    var s = document.title ? document.title.split(/\s[|·–—]\s/)[0] : (h ? h.textContent : "");
    return s.replace(/\s+/g, " ").trim().slice(0, 90);
  }
  function inView(node) {
    var r = node.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0;
  }

  // ---------- 1. quick form ----------
  var forms = leadForms();
  var primary = document.getElementById("brief") || null;
  if (!primary) {
    var main = forms.filter(isMainLead)[0] || (section === "free-kits" ? forms[0] : null);
    if (main) primary = main.closest("section") || main;
  }
  var quick = null;
  if (!primary && !SKIP.test(rest) && document.body) {
    quick = buildQuick();
    primary = quick;
  }

  function buildQuick() {
    var title = pageTitle();
    var slug = rest.replace(/^\/+|\/+$/g, "").replace(/\//g, "-") || "home";
    var params = new URLSearchParams(location.search);
    var svc = params.get("service") || slug;
    var sec = el("section", { id: "quick-quote", class: "mcq", "aria-labelledby": "mcq-h" });
    var biz = !studioCtx;
    sec.innerHTML =
      '<div class="mcq-in"><div>' +
      '<div class="mcq-eb">' + esc(t("eb")) + '</div><h2 id="mcq-h">' + esc(biz ? t("hb") : t("hs")) + "</h2>" +
      "<p>" + esc(biz ? t("lb") : t("ls")) + "</p>" +
      '<p>' + esc(t("alt")) + ' <a href="mailto:' + INBOX + '">' + INBOX + "</a></p></div>" +
      '<div><form class="mcq-form" data-mc-form="quick-' + esc(section) + '" data-mc-inline action="https://formsubmit.co/' + INBOX + '" method="POST">' +
      '<input type="hidden" name="_subject" value="Quick enquiry: ' + esc(title) + '">' +
      '<input type="hidden" name="request_type" value="' + (biz ? "Quick quote request" : "Studio quick enquiry") + '">' +
      '<input type="hidden" name="service" value="' + esc(svc) + '">' +
      '<input type="hidden" name="service_category" value="' + (biz ? "Business" : "Studio") + '">' +
      '<input type="hidden" name="page_title" value="' + esc(title) + '">' +
      '<input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="mcq-row"><div><label for="mcq-name">' + esc(t("name")) + ' *</label><input id="mcq-name" name="name" required autocomplete="name"></div>' +
      '<div><label for="mcq-email">' + esc(t("email")) + ' *</label><input id="mcq-email" type="email" name="email" required autocomplete="email" inputmode="email"></div></div>' +
      '<div><label for="mcq-msg">' + esc(t("need")) + '</label><textarea id="mcq-msg" name="message" rows="2" placeholder="' + esc(t("needPh")) + '"></textarea></div>' +
      '<details><summary>' + esc(t("more")) + '</summary><div>' +
      '<div><label for="mcq-phone">' + esc(t("phone")) + '</label><input id="mcq-phone" type="tel" name="whatsapp" autocomplete="tel" placeholder="+1 555 010 0000"></div>' +
      (biz ? '<div class="mcq-row"><div><label for="mcq-co">' + esc(t("company")) + '</label><input id="mcq-co" name="company" autocomplete="organization"></div>' +
        '<div><label for="mcq-web">' + esc(t("site")) + '</label><input id="mcq-web" name="website" inputmode="url" autocomplete="url"></div></div>' : "") +
      "</div></details>" +
      '<button type="submit">' + esc(biz ? t("sb") : t("ss")) + "</button>" +
      '<p class="mcq-fine">' + esc(t("fine")) + ' <a href="/privacy-policy">' + esc(t("privacy")) + "</a></p>" +
      "</form>" +
      '<div class="mcq-ok" role="status" hidden><strong>' + esc(t("okT")) + "</strong>" + esc(biz ? t("okB") : t("okS") ) + "</div></div></div>";
    var main = document.querySelector("main");
    var wrap = el("div", { class: "wrap" });
    wrap.appendChild(sec);
    if (main) main.appendChild(main.classList.contains("wrap") ? sec : wrap);
    else {
      var footer = document.querySelector("footer");
      var anchor = footer ? (footer.closest(".wrap") || footer) : null;
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrap, anchor); else document.body.appendChild(wrap);
    }
    var form = sec.querySelector("form");
    // Empty message gets a readable line so the email and the leads sheet show the context.
    form.addEventListener("submit", function () {
      var m = form.querySelector("[name=message]");
      if (m && !m.value.trim()) m.value = "Quick enquiry from: " + title + " (" + location.pathname + ")";
    }, true);
    form.addEventListener("mc:sent", function () {
      form.hidden = true;
      var ok = sec.querySelector(".mcq-ok");
      ok.hidden = false;
      ok.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    ensureFormsJs();
    return sec;
  }

  function ensureFormsJs() {
    if (document.querySelector('script[src*="/assets/forms.js"]')) return;
    var s = document.createElement("script");
    s.src = "/assets/forms.js"; s.defer = true;
    document.head.appendChild(s);
  }

  // ---------- 2. body links to /contact scroll to the quick form ----------
  if (quick) {
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="/contact"]') : null;
      if (!a || a.closest("nav, body > header, .mc-header, footer, .mc-nav, .mcs, .mca-panel")) return;
      var href = a.getAttribute("href");
      if (!/^\/contact(\?|#|$)/.test(href)) return;
      e.preventDefault();
      var svc = new URLSearchParams(href.split("?")[1] || "").get("service");
      if (svc) quick.querySelector("[name=service]").value = svc;
      quick.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(function () { var n = quick.querySelector("#mcq-name"); if (n && !n.value) n.focus({ preventScroll: true }); }, 500);
    });
  }

  // ---------- 3. sticky mobile CTA ----------
  if (primary && !SKIP.test(rest)) {
    if (!primary.id) primary.id = "mc-primary-form";
    var isBrief = primary.id === "brief";
    var label = isBrief ? t("ss") : (quick ? (studioCtx ? t("ss") : t("sb")) : null);
    if (!label) {
      var btn = primary.querySelector("button[type=submit], button:not([type])");
      label = btn ? btn.textContent.trim().slice(0, 32) : t("sb");
    }
    var bar = el("div", { class: "mcsb", id: "mc-sticky", "aria-hidden": "true" });
    bar.innerHTML = '<a class="mcsb-go btn" href="#' + primary.id + '" tabindex="-1">' + esc(label) + '</a>' +
      '<a class="mcsb-mail" href="mailto:' + INBOX + '" tabindex="-1">' + esc(t("email1")) + "</a>";
    document.body.appendChild(bar);
    bar.querySelector(".mcsb-go").addEventListener("click", function (e) {
      e.preventDefault();
      primary.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(function () {
        var f = primary.querySelector("input:not([type=hidden]):not([name=_honey]), select, textarea");
        if (f && !f.value) f.focus({ preventScroll: true });
      }, 500);
    });
    var ticking = false;
    function update() {
      ticking = false;
      var show = window.scrollY > 320 && !inView(primary) && !document.querySelector(".mcs:not([hidden])");
      bar.classList.toggle("on", show);
      bar.setAttribute("aria-hidden", show ? "false" : "true");
      Array.prototype.forEach.call(bar.querySelectorAll("a"), function (a) { a.tabIndex = show ? 0 : -1; });
      document.body.classList.toggle("mcsb-on", show);
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // ---------- 4. prefill ----------
  var KEYS = { name: ["name"], email: ["email"], whatsapp: ["whatsapp", "phone"], phone: ["phone", "whatsapp"], company: ["company"], website: ["website"], country: ["country"] };
  var STORE = "mc-prefill";
  function stored() { try { return JSON.parse(sessionStorage.getItem(STORE) || "{}"); } catch (e) { return {}; } }
  function save(k, v) { try { var s = stored(); s[k] = v; sessionStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {} }
  var q = new URLSearchParams(location.search);
  var mem = stored();
  function setField(f, v) {
    if (!f || f.value || !v) return;
    if (f.tagName === "SELECT") {
      Array.prototype.forEach.call(f.options, function (o) { if (!f.value && (o.value === v || o.text === v)) f.value = o.value; });
    } else f.value = String(v).slice(0, 200);
  }
  function tzCountry() {
    var tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; }
    if (/^Australia\//.test(tz)) return "Australia";
    if (/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton)/.test(tz)) return "Canada";
    if (/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky)|Pacific\/Honolulu)/.test(tz)) return "United States";
    return { "Europe/Berlin": "Germany", "Asia/Kolkata": "India", "Asia/Calcutta": "India", "Pacific/Auckland": "New Zealand",
      "Asia/Riyadh": "Saudi Arabia", "Asia/Singapore": "Singapore", "Asia/Dubai": "United Arab Emirates", "Europe/London": "United Kingdom" }[tz] || "";
  }
  leadForms().concat(quick ? [quick.querySelector("form")] : []).forEach(function (form) {
    Object.keys(KEYS).forEach(function (k) {
      var f = form.querySelector('[name="' + k + '"]');
      if (!f || f.type === "hidden") return;
      var v = "";
      KEYS[k].some(function (p) { v = q.get(p) || ""; return v; });
      setField(f, v || mem[k] || (k === "whatsapp" && mem.phone) || "");
      if (k === "country" && !f.value) setField(f, tzCountry());
      else if (f.value && v) save(k, f.value);
      f.addEventListener("change", function () { if (f.value) save(k, f.value); });
    });
  });

  // ---------- 5. shorter Studio briefs ----------
  var KEEP = { name: 1, email: 1, country: 1, studio_package: 1, consent: 1 };
  var LESS = {
    en: ["Add details now (optional)", "Speeds up your quote. You can also reply to the quote email with them."]
  };
  Array.prototype.forEach.call(document.querySelectorAll("form[data-mc-studio]"), function (form) {
    var pkg = form.querySelector("[name=studio_package]");
    var country = form.querySelector("[name=country]");
    var consent = form.querySelector("input[name=consent]");
    var nameIn = form.querySelector("input[name=name]");
    if (!pkg || !country || !consent || !nameIn || form.querySelector(".mc-more")) return;
    function unit(ctrl) {
      if (ctrl.tagName === "FIELDSET") return [ctrl];
      var cell = ctrl.parentNode;
      if (cell !== form && cell.parentNode && cell.parentNode.classList && cell.parentNode.classList.contains("row2")) return [cell];
      var lab = ctrl.id ? form.querySelector('label[for="' + ctrl.id + '"]') : null;
      return lab && lab.parentNode === ctrl.parentNode ? [lab, ctrl] : [ctrl];
    }
    var moved = [];
    var seen = [];
    Array.prototype.forEach.call(form.querySelectorAll("input, select, textarea, fieldset"), function (c) {
      if (c.type === "hidden" || c.name === "_honey" || KEEP[c.name]) return;
      if (c.closest("fieldset") && c.tagName !== "FIELDSET") return;
      if (c.type === "checkbox" && c.closest("label.check") && !c.closest("fieldset")) return;
      var u = unit(c);
      if (seen.indexOf(u[0]) >= 0) return;
      seen.push(u[0]);
      moved.push(u);
    });
    if (!moved.length) return;
    // New compact rows: name + email, then country + package.
    var nameRow = unit(nameIn)[0].parentNode;
    var row = el("div", { class: "row2" });
    row.appendChild(unit(country)[0].tagName === "DIV" ? unit(country)[0] : wrapUnit(unit(country)));
    if (pkg.type !== "hidden") row.appendChild(unit(pkg)[0].tagName === "DIV" ? unit(pkg)[0] : wrapUnit(unit(pkg)));
    nameRow.parentNode.insertBefore(row, nameRow.nextSibling);
    var more = el("details", { class: "mc-more" });
    var words = LESS[lang] || LESS.en;
    more.appendChild(el("summary", null, esc(words[0]) + "<small>" + esc(words[1]) + "</small>"));
    var box = el("div");
    moved.forEach(function (u) {
      u.forEach(function (n) {
        box.appendChild(n);
        Array.prototype.forEach.call(n.querySelectorAll ? n.querySelectorAll("[required]") : [], function (r) { r.removeAttribute("required"); });
        if (n.removeAttribute) { n.removeAttribute("required"); n.removeAttribute("data-required"); }
        if (n.tagName === "LABEL" && / \*$/.test(n.textContent)) n.textContent = n.textContent.replace(/ \*$/, "");
        Array.prototype.forEach.call(n.querySelectorAll ? n.querySelectorAll("label.small") : [], function (l) {
          if (/ \*$/.test(l.textContent)) l.textContent = l.textContent.replace(/ \*$/, "");
        });
      });
    });
    box.style.cssText = "display:grid;gap:4px;margin-top:10px";
    more.appendChild(box);
    var consentLabel = consent.closest("label") || consent;
    consentLabel.parentNode.insertBefore(more, consentLabel);
    // Remove rows left empty by the move.
    Array.prototype.forEach.call(form.querySelectorAll(".row2"), function (r) { if (!r.children.length) r.remove(); });
    Array.prototype.forEach.call(box.querySelectorAll(".row2"), function (r) { r.classList.remove("row2"); });
  });
  function wrapUnit(u) { var d = el("div"); u.forEach(function (n) { d.appendChild(n); }); return d; }

  // Studio thank-you box: say what happens next.
  Array.prototype.forEach.call(document.querySelectorAll("form[data-mc-studio] ~ .sent, form[data-mc-studio] + .sent"), function (box) {
    if (box.querySelector(".mc-next") || lang !== "en") return;
    var list = el("ol", { class: "mc-next" },
      "<li>Your quote arrives by email with secure payment options (check your spam folder too).</li>" +
      "<li>Pay by card or PayPal from the link in the quote, or reply to ask a question.</li>" +
      "<li>We start work and send your first draft for review. A redo of the first draft is free.</li>");
    var mark = null;
    Array.prototype.forEach.call(box.childNodes, function (n) { if (!mark && n.nodeType === 8 && /bundles:start/.test(n.nodeValue)) mark = n; });
    box.insertBefore(list, mark);
  });

  // ---------- 6. bundle enquiries: fewer required fields ----------
  Array.prototype.forEach.call(document.querySelectorAll('form[data-mc-form^="bundle-"]'), function (form) {
    ["company", "message", "team_size", "website"].forEach(function (n) {
      var f = form.querySelector('[name="' + n + '"]');
      if (!f || !f.required) return;
      f.required = false;
      var lab = f.id ? form.querySelector('label[for="' + f.id + '"]') : null;
      if (lab) lab.textContent = lab.textContent.replace(/\s*\*\s*$/, "") + " (optional)";
    });
  });
})();
