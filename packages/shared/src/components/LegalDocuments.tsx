import React, { useEffect } from 'react';
import { FileText, Scale, ShieldCheck, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider';
import type { Language } from '../types';

export type LegalDocType = 'privacy' | 'terms';

interface LegalSection {
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

interface LegalDocBundle {
  privacyTitle: string;
  privacySubtitle: string;
  termsTitle: string;
  termsSubtitle: string;
  effectiveDateLabel: string;
  effectiveDateValue: string;
  switchToTerms: string;
  switchToPrivacy: string;
  consentPrefix: string;
  andWord: string;
  applyConsentNotice: string;
  footerRights: string;
  privacySections: LegalSection[];
  termsSections: LegalSection[];
}

const LEGAL_COPY: Record<Language, LegalDocBundle> = {
  ar: {
    privacyTitle: 'سياسة الخصوصية وحماية البيانات',
    privacySubtitle:
      'توضّح هذه السياسة كيفية جمع ومعالجة وحماية البيانات الشخصية والسير الذاتية في منصة SmartHR Studio عبر الموقع الإلكتروني وتطبيق سطح المكتب.',
    termsTitle: 'شروط وأحكام الاستخدام وإخلاء المسؤولية',
    termsSubtitle:
      'تحكم هذه الشروط استخدامك لمنصة SmartHR Studio وخدماتها السحابية وأدوات التقييم المساندة بالذكاء الاصطناعي للشركات والأفراد.',
    effectiveDateLabel: 'تاريخ النفاذ والتحديث الأخير',
    effectiveDateValue: 'ديسمبر 2026',
    switchToTerms: 'شروط الاستخدام',
    switchToPrivacy: 'سياسة الخصوصية',
    consentPrefix: 'بالمتابعة أو إنشاء الحساب فإنك توافق على',
    andWord: 'و',
    applyConsentNotice:
      'بإرسال طلب التوظيف، تقرّ بصحة البيانات المرفقة وتوافق على مشاركة سيرتك الذاتية مع الجهة المعلنة ومعالجتها وفق',
    footerRights: 'جميع الحقوق محفوظة لمنصة SmartHR Studio.',
    privacySections: [
      {
        title: '1. نطاق السياسة وصفة الأطراف القانونية',
        paragraphs: [
          'تعمل منصة SmartHR Studio كمزوّد بنية تقنية وأداة برمجية مساندة لإدارة طلبات التوظيف وتقييم السير الذاتية ومراجعة الأداء. عند استخدام حسابات الشركات لبوابات التوظيف الخاصة بها، تكون الشركة المعلِنة هي "المتحكّم في البيانات" (Data Controller) والمسؤولة قانونياً عن مشروعية جمع بيانات المرشحين وقرارات التوظيف الخاصة بها، بينما تعمل المنصة بصفتها "معالج بيانات تقني" (Data Processor) لتنفيذ العمليات بطلب من المستخدم.',
          'أما في حسابات الأفراد (التقييم الذاتي للسيرة الذاتية وتصفح الوظائف)، فتُعالج البيانات بناءً على طلب المستخدم المباشر وموافقته الصريحة عند رفع الملفات أو التقديم على الوظائف.',
        ],
      },
      {
        title: '2. البيانات التي نجمعها ونعالجها',
        paragraphs: ['نقتصر في جمع البيانات على الحد الأدنى اللازم لتشغيل الخدمة بأمان وكفاءة:'],
        bullets: [
          'بيانات الحساب والمصادقة: الاسم، البريد الإلكتروني، نوع الحساب (شركة أو فرد)، واسم الشركة والقطاع لحسابات الأعمال، وتُدار كلمات المرور مشفّرة عبر خدمة المصادقة السحابية دون تخزينها نصياً.',
          'بيانات طلبات التوظيف والسير الذاتية: الاسم، البريد الإلكتروني، رقم الهاتف الاختياري، الرسالة التعريفية، ملف السيرة الذاتية بصيغة PDF (بحد أقصى 10 ميجابايت)، والنص المستخرج منه لغرض الفرز والتقييم.',
          'بيانات الموارد البشرية للشركات: سجلات الموظفين، الأقسام، وتقييمات الأداء الدورية التي يدخلها مسؤولو الشركة داخل مساحتهم المعزولة.',
          'سجلات الأمان ومنع الإساءة: تجزئة مشفّرة غير قابلة للعكس (SHA-256) لعنوان الشبكة مع الطابع الزمني لفرض حدود المعدّل ومنع الهجمات الآلية والرسائل المزعجة.',
        ],
      },
      {
        title: '3. المعالجة بالذكاء الاصطناعي والطبيعة الاسترشادية',
        paragraphs: [
          'عند طلب تحليل سيرة ذاتية أو توليد أسئلة مقابلة أو توصيات أداء، يُرسل النص ذو الصلة عبر بوابة سحابية مؤمّنة على الخادم (Server-Side AI Gateway) إلى نماذج معالجة اللغة لتوليد ملخصات وتقديرات معيارية.',
          'لا تُستخدم مفاتيح الذكاء الاصطناعي داخل المتصفح، وتُعزل مدخلات المرشحين لمنع التلاعب بالتعليمات. جميع نتائج ومؤشرات الذكاء الاصطناعي هي مخرجات استرشادية آلية مساندة فقط، ولا تُعد قراراً آلياً ملزماً بالقبول أو الرفض أو الفصل.',
        ],
      },
      {
        title: '4. أمن المعلومات وعزل البيانات (Multi-Tenant Isolation)',
        paragraphs: [
          'تُطبّق المنصة ضوابط أمنية صارمة تشمل تشفير الاتصالات عبر HTTPS/TLS، وسياسات أمن الصفوف في قاعدة البيانات (Row-Level Security) لعزل بيانات كل شركة عن غيرها تماماً، وحفظ ملفات السير الذاتية في مخزن سحابي خاص غير عام لا يُفتح إلا بروابط موقّتة قصيرة الصلاحية للمخولين فقط.',
          'ومع التزامنا بأفضل الممارسات الأمنية التقنية، يقرّ المستخدم بأن النقل والتخزين عبر الإنترنت لا يمكن ضمان خلوّهما من المخاطر بنسبة مطلقة، وتلتزم الأطراف بالحفاظ على سرية بيانات الدخول الخاصة بها.',
        ],
      },
      {
        title: '5. التخزين المحلي والاحتفاظ بالبيانات وحقوق أصحاب البيانات (PDPL / KVKK / GDPR)',
        paragraphs: [
          'تستخدم المنصة التخزين المحلي في المتصفح أو التطبيق لحفظ تفضيلات اللغة والمظهر وجلسة الدخول الآمنة وبيانات الوضع التجريبي المحلي فقط، ولا نستخدم ملفات تتبّع إعلانية أو نبيع بيانات المستخدمين لأي طرف ثالث.',
          'بما يتوافق مع مبادئ حماية البيانات الشخصية (بما في ذلك نظام حماية البيانات الشخصية السعودي PDPL، وقانون حماية البيانات التركي KVKK رقم 6698، واللائحة الأوروبية GDPR)، يملك صاحب البيانات حق الاطلاع على بياناته، وطلب تصحيحها، وحذف تقييماته الذاتية، وسحب موافقته في أي وقت. كما تتحمل الشركات المعلِنة مسؤولية الاستجابة لطلبات حذف أو تعديل بيانات المرشحين المحفوظة داخل مساحتها.',
        ],
      },
      {
        title: '6. الحد العمري ومزودو البنية السحابية الخارجية',
        paragraphs: [
          'المنصة مخصّصة للاستخدام المهني لمن بلغ سن الثامنة عشرة (18) عاماً فأكثر، ولا نجمع بيانات القُصّر عن قصد. تعتمد المنصة في الاستضافة والتخزين والمعالجة على مزودي خدمات سحابية موثوقين (مثل Supabase وNetlify وGoogle Gemini API)، وتخضع عملياتهم الفنية لسياسات الأمان والامتثال الخاصة بهم.',
        ],
      },
    ],
    termsSections: [
      {
        title: '1. قبول الشروط وأهلية الاستخدام',
        paragraphs: [
          'يُعد وصولك إلى منصة SmartHR Studio أو تحميل تطبيق سطح المكتب أو إنشاء حساب أو إرسال سيرة ذاتية عبر روابط التقديم إقراراً منك بقراءة هذه الشروط وسياسة الخصوصية والموافقة الكاملة عليها. إذا كنت تستخدم المنصة نيابةً عن شركة أو جهة عمل، فإنك تقرّ بامتلاكك الصلاحية النظامية لتمثيلها وإلزامها بهذه الشروط.',
        ],
      },
      {
        title: '2. إخلاء المسؤولية عن مخرجات الذكاء الاصطناعي وقرارات التوظيف',
        paragraphs: [
          'توفّر المنصة أدوات فرز وتقييم رقمي وتوصيات مدعومة بالذكاء الاصطناعي كوسيلة مساعدة لتنظيم العمل فقط. قد تحتوي المخرجات الآلية على تقديرات تقريبية أو أوجه قصور أو اختلاف في التفسير بحسب صياغة السيرة الذاتية والوصف الوظيفي.',
        ],
        bullets: [
          'تقع المسؤولية الكاملة والحصرية في مراجعة المرشحين والتحقق من مؤهلاتهم واتخاذ قرارات التوظيف أو الاستبعاد أو تقييم الأداء على عاتق الشركة أو صاحب العمل البشري وحده.',
          'لا تضمن المنصة للمتقدمين الحصول على مقابلة عمل أو قبول وظيفي، ولا تتحمل أي مسؤولية قانونية أو تعويضية عن أي قرار توظيفي تتخذه الشركات المستخدِمة للمنصة.',
        ],
      },
      {
        title: '3. التزامات الشركات والمرشحين والاستخدام المقبول',
        paragraphs: ['يلتزم جميع مستخدمي المنصة بالضوابط النظامية والأخلاقية التالية:'],
        bullets: [
          'تلتزم الشركات باستخدام بيانات المرشحين وسيرهم الذاتية حصراً لأغراض التوظيف المشروعة، وعدم إفشائها أو بيعها أو استخدامها لأي غرض غير مصرح به، والامتثال لأنظمة العمل وحماية البيانات المعمول بها.',
          'يلتزم المتقدمون والأفراد بتقديم معلومات صحيحة ودقيقة، وبأن الملفات المرفوعة مملوكة لهم أو مصرح لهم برفعها وخالية من أي برمجيات ضارة أو محتوى غير مشروع.',
          'يُحظر تماماً محاولة اختراق المنصة، أو فحص الثغرات غير المصرح به، أو التحايل على حدود المعدّل (Rate Limits)، أو إغراق الخوادم بالطلبات الآلية، أو انتحال صفة الغير.',
        ],
      },
      {
        title: '4. حقوق الملكية الفكرية',
        paragraphs: [
          'جميع حقوق الملكية الفكرية المتعلقة بتصميم المنصة، الشيفرة المصدرية، الشعارات، الواجهات، والخوارزميات محفوظة لمنصة SmartHR Studio. وتبقى ملكية محتوى السير الذاتية وبيانات الشركات لأصحابها، مع منح المنصة ترخيصاً تقنياً محدوداً لمعالجتها وعرضها بالقدر اللازم لتشغيل الخدمة.',
        ],
      },
      {
        title: '5. تقديم الخدمة "كما هي" وحدود المسؤولية القانونية',
        paragraphs: [
          'تُقدَّم المنصة والبرمجيات المرتبطة بها "كما هي" (AS IS) و"حسب التوفر" (AS AVAILABLE) دون أي ضمانات صريحة أو ضمنية بعدم الانقطاع أو الخلو التام من الأخطاء البرمجية أو توقف مزودي الخدمات السحابية الخارجيين.',
          'إلى أقصى حد يسمح به النظام المعمول به، تخلي إدارة ومطورو SmartHR Studio مسؤوليتهم عن أي أضرار غير مباشرة أو عرضية أو تبعية، أو فوات أرباح أو فرص وظيفية، أو فقدان بيانات ناتج عن سوء الاستخدام أو عن قرارات مبنية على مخرجات المنصة.',
        ],
      },
      {
        title: '6. التعويض وإبراء الذمة (Indemnification) والقوة القاهرة',
        paragraphs: [
          'يوافق كل مستخدم وشركة على تعويض منصة SmartHR Studio ومطوريها وإبراء ذمتهم من أي مطالبات أو دعاوى أو غرامات أو أضرار تنشأ عن مخالفته لهذه الشروط، أو عن بيانات غير مشروعة قام برفعها، أو عن أي نزاعات عمالية أو قرارات توظيف اتخذها اعتماداً على المنصة.',
          'لا تتحمل المنصة أي مسؤولية عن أي تأخير أو تعذّر في الخدمة ناتج عن ظروف القوة القاهرة أو أعطال الإنترنت أو انقطاع مزودي الخدمات السحابية أو نماذج الذكاء الاصطناعي الخارجية. كما لا تُعد أي مخرجات أو نصوص داخل المنصة استشارة قانونية أو عمالية رسمية.',
        ],
      },
      {
        title: '7. استقلالية البنود وتعليق الحسابات وتعديل الشروط',
        paragraphs: [
          'تحتفظ المنصة بحق تقييد أو إيقاف أي حساب أو حجب أي طلبات يثبت مخالفتها لهذه الشروط أو إضرارها بأمن واستقرار الخدمة. وإذا تبيّن بطلان أو عدم نفاذ أي بند من هذه الشروط بموجب نظام معيّن، تبقى بقية البنود سارية ونافذة بالكامل. ويجوز تحديث هذه الشروط وسياسة الخصوصية عند تطوير المميزات، ويُعد استمرار الاستخدام بعد النشر موافقةً على النسخة المحدّثة.',
        ],
      },
    ],
  },
  en: {
    privacyTitle: 'Privacy Policy & Data Protection',
    privacySubtitle:
      'This policy explains how SmartHR Studio collects, processes, isolates, and safeguards personal data and resumes across our Web Portal and Desktop App.',
    termsTitle: 'Terms of Use & Legal Disclaimer',
    termsSubtitle:
      'These terms govern your access to and use of SmartHR Studio, its cloud workspaces, direct application portals, and AI-assisted HR tools.',
    effectiveDateLabel: 'Effective & Last Updated',
    effectiveDateValue: 'December 2026',
    switchToTerms: 'Terms of Use',
    switchToPrivacy: 'Privacy Policy',
    consentPrefix: 'By continuing or creating an account, you agree to our',
    andWord: 'and',
    applyConsentNotice:
      'By submitting this application, you confirm the accuracy of your information and consent to sharing your CV with the hiring company under our',
    footerRights: 'All rights reserved — SmartHR Studio.',
    privacySections: [
      {
        title: '1. Scope & Roles (Data Controller vs. Processor)',
        paragraphs: [
          'SmartHR Studio provides recruitment workflow, resume screening, and performance evaluation software. When a company uses its workspace and public apply links, that hiring organization acts as the independent Data Controller responsible for the lawful collection of candidate data and its hiring decisions, while SmartHR Studio acts strictly as a technical Data Processor.',
          'For Individual Portal users (self ATS resume evaluation and job browsing), personal data and uploaded resumes are processed directly at your request and with your explicit consent.',
        ],
      },
      {
        title: '2. Information We Collect',
        paragraphs: ['We collect only the minimum data necessary to operate and secure the service:'],
        bullets: [
          'Account & Profile Data: Full name, email address, account role (company or individual), and company name/industry for business workspaces. Passwords are encrypted and managed by Supabase Auth.',
          'Job Application & Resume Data: Candidate name, email, optional phone number, cover note, uploaded PDF resume (up to 10 MB), and extracted resume text.',
          'Company HR Records: Employee directory entries, departments, and periodic performance reviews managed inside your isolated company workspace.',
          'Security & Abuse-Prevention Logs: Non-reversible SHA-256 IP hashes and request timestamps used strictly for rate limiting and anti-bot protection.',
        ],
      },
      {
        title: '3. AI-Assisted Processing & Advisory Nature',
        paragraphs: [
          'When an authorized user requests CV scoring, bullet rewriting, interview questions, or performance coaching, relevant text is transmitted over an encrypted server-side AI gateway to generate structured insights.',
          'AI API keys are never exposed in client code, and untrusted inputs are sanitized against prompt injection. All AI scores and summaries are strictly non-binding, advisory assistive outputs and do not constitute automated hiring or employment decisions.',
        ],
      },
      {
        title: '4. Data Security & Multi-Tenant Isolation',
        paragraphs: [
          'We enforce HTTPS/TLS encryption in transit, PostgreSQL Row-Level Security (RLS) to isolate each company workspace, and private cloud storage for PDF resumes accessible only via short-lived signed URLs to authorized company members.',
          'While we apply industry-standard safeguards, no internet transmission or electronic storage method can be guaranteed 100% immune from risk, and users are responsible for safeguarding their account credentials.',
        ],
      },
      {
        title: '5. Local Storage, Retention & Data Subject Rights (GDPR / KVKK / PDPL)',
        paragraphs: [
          'SmartHR Studio uses browser/app local storage solely for language/theme preferences, authenticated sessions, and optional offline demo mode state. We never use third-party advertising trackers or sell personal data.',
          'In alignment with international data-protection principles (including GDPR, Turkish KVKK Law No. 6698, and PDPL), data subjects have the right to access, rectify, delete their saved self-evaluations, and withdraw consent. Hiring companies remain independently responsible for fulfilling candidate deletion or access requests within their own workspace.',
        ],
      },
      {
        title: '6. Age Eligibility (18+) & Third-Party Sub-Processors',
        paragraphs: [
          'SmartHR Studio is intended strictly for professional use by individuals aged 18 and older; we do not knowingly collect data from minors. Core hosting, authentication, and AI inference rely on established cloud sub-processors (including Supabase, Netlify, and Google Gemini API), governed by their respective security and availability standards.',
        ],
      },
    ],
    termsSections: [
      {
        title: '1. Acceptance of Terms & Eligibility',
        paragraphs: [
          'By accessing SmartHR Studio, downloading the desktop application, registering an account, or submitting a job application, you acknowledge that you have read, understood, and agreed to these Terms of Use and our Privacy Policy. If acting on behalf of an organization, you represent that you have authority to bind that entity.',
        ],
      },
      {
        title: '2. AI Output Disclaimer & Hiring Responsibility',
        paragraphs: [
          'SmartHR Studio provides AI-generated ATS scores, summaries, interview questions, and coaching tips solely as decision-support aids. Automated outputs may be incomplete or sensitive to resume formatting.',
        ],
        bullets: [
          'Hiring companies and human managers retain sole, exclusive responsibility for reviewing candidates, verifying qualifications, complying with equal-opportunity employment laws, and making all hiring or personnel decisions.',
          'SmartHR Studio does not guarantee job placement, interviews, or candidate suitability, and bears zero liability for hiring, rejection, or employment actions taken by workspace owners.',
        ],
      },
      {
        title: '3. User Obligations & Acceptable Use',
        paragraphs: ['All companies, recruiters, and applicants agree to the following obligations:'],
        bullets: [
          'Companies must use candidate resumes and personal data exclusively for legitimate recruitment purposes, maintain confidentiality, and comply with applicable labor and privacy laws.',
          'Applicants warrant that submitted resumes and contact details are accurate, owned by them, lawful, and free of malware or harmful payloads.',
          'You must not attempt unauthorized access, security probing, rate-limit circumvention, automated scraping/flooding, or impersonation of another person or organization.',
        ],
      },
      {
        title: '4. Intellectual Property',
        paragraphs: [
          'The SmartHR Studio platform, source code, interface design, branding, and workflows remain the intellectual property of SmartHR Studio. Users retain ownership of their uploaded resumes and company records, granting SmartHR Studio a limited license solely to host and process that content to deliver the service.',
        ],
      },
      {
        title: '5. "As-Is" Service & Limitation of Liability',
        paragraphs: [
          'The platform and desktop software are provided on an "AS IS" and "AS AVAILABLE" basis without warranties of uninterrupted availability, fitness for a particular purpose, or error-free operation.',
          'To the fullest extent permitted by applicable law, SmartHR Studio and its creators shall not be liable for any indirect, incidental, consequential, or special damages, loss of data, loss of employment opportunity, or business interruption arising out of use of the platform.',
        ],
      },
      {
        title: '6. Indemnification, Force Majeure & No Legal Advice',
        paragraphs: [
          'You agree to indemnify, defend, and hold harmless SmartHR Studio and its creators from any third-party claims, regulatory fines, employment disputes, or damages arising out of your breach of these Terms, unlawful content you upload, or hiring decisions made by your organization.',
          'SmartHR Studio shall not be liable for delays or service interruptions caused by Force Majeure events or third-party cloud/AI provider outages. Nothing on this platform constitutes formal legal, employment, or compliance advice.',
        ],
      },
      {
        title: '7. Severability, Account Suspension & Updates',
        paragraphs: [
          'We reserve the right to suspend or restrict accounts or block submissions that violate these Terms or threaten platform security. If any clause is held unenforceable under applicable law, all remaining clauses remain in full force and effect. Continued use after updates constitutes acceptance of the revised Terms.',
        ],
      },
    ],
  },
  tr: {
    privacyTitle: 'Gizlilik Politikası ve Veri Koruma',
    privacySubtitle:
      'Bu politika, SmartHR Studio web portalı ve masaüstü uygulamasında kişisel verilerin ve özgeçmişlerin nasıl toplandığını, işlendiğini ve korunduğunu açıklar.',
    termsTitle: 'Kullanım Koşulları ve Yasal Uyarı',
    termsSubtitle:
      'Bu koşullar, SmartHR Studio platformuna, doğrudan başvuru bağlantılarına ve yapay zeka destekli İK araçlarına erişiminizi ve kullanımınızı düzenler.',
    effectiveDateLabel: 'Yürürlük ve Son Güncelleme',
    effectiveDateValue: 'Aralık 2026',
    switchToTerms: 'Kullanım Koşulları',
    switchToPrivacy: 'Gizlilik Politikası',
    consentPrefix: 'Devam ederek veya hesap oluşturarak şunları kabul etmiş olursunuz:',
    andWord: 've',
    applyConsentNotice:
      'Bu başvuruyu göndererek bilgilerinizin doğruluğunu onaylar ve özgeçmişinizin ilgili şirketle paylaşılmasını şu kapsamda kabul edersiniz:',
    footerRights: 'Tüm hakları saklıdır — SmartHR Studio.',
    privacySections: [
      {
        title: '1. Kapsam ve Tarafların Rolü (Veri Sorumlusu / Veri İşleyen)',
        paragraphs: [
          'SmartHR Studio, işe alım süreçleri, CV tarama ve performans değerlendirme yazılımı sunar. Şirket hesapları kendi başvuru bağlantılarını kullandığında ilgili şirket bağımsız "Veri Sorumlusu" (Data Controller) sıfatıyla aday verilerinin hukuka uygun işlenmesinden ve işe alım kararlarından sorumludur; SmartHR Studio ise yalnızca teknik "Veri İşleyen" olarak hareket eder.',
          'Bireysel hesap kullanıcıları için (kendi CV analizi ve iş ilanlarına başvuru) veriler doğrudan kullanıcının talebi ve açık onayı doğrultusunda işlenir.',
        ],
      },
      {
        title: '2. Toplanan ve İşlenen Veriler',
        paragraphs: ['Hizmeti güvenli şekilde sunmak için yalnızca gerekli asgari verileri toplarız:'],
        bullets: [
          'Hesap Bilgileri: Ad-soyad, e-posta adresi, hesap türü (şirket veya bireysel) ve şirket adı/sektörü. Parolalar şifrelenmiş olarak kimlik doğrulama altyapısında korunur.',
          'Başvuru ve Özgeçmiş Verileri: Aday adı, e-posta, isteğe bağlı telefon, ön yazı, yüklenen PDF özgeçmiş (en fazla 10 MB) ve analiz için çıkarılan metin.',
          'Şirket İK Kayıtları: İzole şirket çalışma alanında tutulan çalışan kayıtları, departmanlar ve performans değerlendirmeleri.',
          'Güvenlik Kayıtları: Hız sınırlandırma (rate limiting) ve bot koruması amacıyla kullanılan geri döndürülemez SHA-256 IP özetleri ve zaman damgaları.',
        ],
      },
      {
        title: '3. Yapay Zeka Destekli İşleme ve Tavsiye Niteliği',
        paragraphs: [
          'Yetkili kullanıcı CV puanlama, mülakat soruları veya performans önerisi talep ettiğinde ilgili metin güvenli sunucu tarafı ağ geçidi üzerinden dil modellerine iletilir.',
          'API anahtarları istemci tarafında asla paylaşılmaz. Yapay zeka tarafından üretilen tüm puanlar ve özetler yalnızca yardımcı ve tavsiye niteliğindedir; bağlayıcı otomatik işe alım kararı teşkil etmez.',
        ],
      },
      {
        title: '4. Veri Güvenliği ve Çok Kiracılı İzolasyon',
        paragraphs: [
          'Aktarım sırasında HTTPS/TLS şifrelemesi, şirket verilerini birbirinden tamamen ayıran Satır Düzeyinde Güvenlik (RLS) ve PDF özgeçmişler için yalnızca kısa süreli imzalı bağlantılarla erişilebilen özel depolama uygulanır.',
        ],
      },
      {
        title: '5. Yerel Depolama, Saklama ve İlgili Kişi Hakları (KVKK / GDPR)',
        paragraphs: [
          'Tarayıcı/uygulama yerel depolaması yalnızca dil/tema tercihleri, güvenli oturum ve çevrimdışı demo verileri için kullanılır; reklam takip çerezleri kullanılmaz ve veriler üçüncü taraflara satılmaz.',
          '6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) m. 11 ve GDPR ilkeleri doğrultusunda kullanıcılar verilerine erişme, düzeltme, silme ve açık rızalarını geri çekme hakkına sahiptir. Şirket çalışma alanındaki aday başvurularına ilişkin silme ve bilgi taleplerinin karşılanması ilgili şirketin sorumluluğundadır.',
        ],
      },
      {
        title: '6. Yaş Sınırı (18+) ve Üçüncü Taraf Altyapı Sağlayıcıları',
        paragraphs: [
          'Platform yalnızca 18 yaş ve üzeri bireylerin profesyonel kullanımına yöneliktir. Barındırma, kimlik doğrulama ve yapay zeka çıkarımı için güvenilir bulut sağlayıcıları (Supabase, Netlify, Google Gemini API) kullanılmaktadır.',
        ],
      },
    ],
    termsSections: [
      {
        title: '1. Koşulların Kabulü',
        paragraphs: [
          'SmartHR Studio web portalına erişerek, masaüstü uygulamasını indirerek, hesap oluşturarak veya iş başvurusu göndererek bu Kullanım Koşullarını ve Gizlilik Politikasını okuduğunuzu ve kabul ettiğinizi beyan edersiniz.',
        ],
      },
      {
        title: '2. Yapay Zeka Çıktıları Sorumluluk Reddi ve İşe Alım Kararları',
        paragraphs: [
          'Platformda sunulan ATS puanları, özetler, mülakat soruları ve performans önerileri yalnızca karar destek aracıdır.',
        ],
        bullets: [
          'Adayların değerlendirilmesi, niteliklerin doğrulanması, iş hukuku ve eşitlik ilkelerine uyum ile nihai işe alım veya değerlendirme kararları tamamen ilgili şirketin ve insan yöneticilerin sorumluluğundadır.',
          'SmartHR Studio adaylara mülakat veya işe kabul garantisi vermez ve şirketlerin aldığı kararlardan hiçbir hukuki sorumluluk kabul etmez.',
        ],
      },
      {
        title: '3. Kullanıcı Yükümlülükleri ve Kabul Edilebilir Kullanım',
        paragraphs: ['Tüm kullanıcılar aşağıdaki kurallara uymayı kabul eder:'],
        bullets: [
          'Şirketler aday özgeçmişlerini yalnızca meşru işe alım amacıyla kullanmalı, gizliliğini korumalı ve yürürlükteki veri koruma mevzuatına uymalıdır.',
          'Adaylar sundukları bilgilerin doğru olduğunu ve yükledikleri PDF dosyalarının zararlı yazılım içermediğini beyan eder.',
          'Yetkisiz erişim girişimi, güvenlik istismarı, hız sınırlarını aşma çabası veya otomatik bot saldırıları kesinlikle yasaktır.',
        ],
      },
      {
        title: '4. Fikri Mülkiyet Hakları',
        paragraphs: [
          'Platformun kaynak kodu, arayüz tasarımı ve markası SmartHR Studio’ya aittir. Yüklenen özgeçmişlerin ve şirket verilerinin mülkiyeti sahiplerinde kalır; yalnızca hizmetin sunulması için sınırlı işleme izni verilir.',
        ],
      },
      {
        title: '5. "Olduğu Gibi" Hizmet ve Sorumluluğun Sınırlandırılması',
        paragraphs: [
          'Platform ve masaüstü uygulaması kesintisiz veya hatasız çalışma garantisi olmaksızın "OLDUĞU GİBİ" (AS IS) sunulmaktadır. Yürürlükteki hukukun izin verdiği azami ölçüde SmartHR Studio; dolaylı zararlardan, veri veya iş fırsatı kaybından ya da platform çıktılarına dayanarak alınan kararlardan sorumlu tutulamaz.',
        ],
      },
      {
        title: '6. Tazminat (İbra), Mücbir Sebep ve Hukuki Danışmanlık Reddi',
        paragraphs: [
          'Kullanıcılar ve şirketler; bu koşulların ihlalinden, hukuka aykırı veri yüklemelerinden veya işe alım kararlarından doğabilecek her türlü üçüncü taraf talebi, idari ceza ve zarara karşı SmartHR Studio’yu ve geliştiricilerini tazmin etmeyi ve ibra etmeyi kabul eder.',
          'Mücbir sebep halleri veya harici bulut/yapay zeka servis kesintilerinden kaynaklanan aksaklıklardan platform sorumlu tutulamaz. Platform çıktıları resmi hukuki veya İK danışmanlığı niteliği taşımaz.',
        ],
      },
      {
        title: '7. Bölünebilirlik, Hesap Askıya Alma ve Güncellemeler',
        paragraphs: [
          'Güvenliği tehdit eden veya koşulları ihlal eden hesaplar kısıtlanabilir ya da askıya alınabilir. Herhangi bir hükmün geçersiz sayılması diğer hükümlerin geçerliliğini etkilemez. Güncellemeler sonrası kullanımın sürdürülmesi yeni metnin kabulü anlamına gelir.',
        ],
      },
    ],
  },
};

export function getLegalLabels(lang: Language) {
  return LEGAL_COPY[lang] || LEGAL_COPY.en;
}

export const LegalDocumentContent: React.FC<{
  docType: LegalDocType;
  onSwitchDoc?: (next: LegalDocType) => void;
}> = ({ docType, onSwitchDoc }) => {
  const { lang } = useI18n();
  const copy = getLegalLabels(lang);
  const isPrivacy = docType === 'privacy';
  const sections = isPrivacy ? copy.privacySections : copy.termsSections;

  return (
    <div className="space-y-6 text-start">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="space-y-2 max-w-2xl">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold"
            style={{
              backgroundColor: 'var(--brand-primary-soft)',
              color: 'var(--brand-primary)',
            }}
          >
            {isPrivacy ? <ShieldCheck className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
            <span>
              {copy.effectiveDateLabel}: {copy.effectiveDateValue}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {isPrivacy ? copy.privacyTitle : copy.termsTitle}
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {isPrivacy ? copy.privacySubtitle : copy.termsSubtitle}
          </p>
        </div>

        {onSwitchDoc && (
          <div
            className="inline-flex p-1 rounded-xl border shrink-0"
            style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => onSwitchDoc('privacy')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5"
              style={{
                backgroundColor: isPrivacy ? 'var(--bg-surface)' : 'transparent',
                color: isPrivacy ? 'var(--brand-primary)' : 'var(--text-secondary)',
              }}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{copy.switchToPrivacy}</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchDoc('terms')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5"
              style={{
                backgroundColor: !isPrivacy ? 'var(--bg-surface)' : 'transparent',
                color: !isPrivacy ? 'var(--brand-primary)' : 'var(--text-secondary)',
              }}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{copy.switchToTerms}</span>
            </button>
          </div>
        )}
      </div>

      <div className="space-y-5">
        {sections.map((sec) => (
          <section
            key={sec.title}
            className="p-5 rounded-2xl border space-y-2.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              {sec.title}
            </h2>
            {sec.paragraphs.map((p, idx) => (
              <p key={idx} className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {p}
              </p>
            ))}
            {sec.bullets && sec.bullets.length > 0 && (
              <ul className="space-y-1.5 ps-5 list-disc text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {sec.bullets.map((b, idx) => (
                  <li key={idx}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};

export const LegalModal: React.FC<{
  docType: LegalDocType | null;
  onClose: () => void;
  onSwitchDoc: (next: LegalDocType) => void;
}> = ({ docType, onClose, onSwitchDoc }) => {
  const { t } = useI18n();

  useEffect(() => {
    if (!docType) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docType, onClose]);

  if (!docType) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      style={{
        background: 'var(--glass-modal-overlay)',
        backdropFilter: 'blur(22px) saturate(180%)',
        WebkitBackdropFilter: 'blur(22px) saturate(180%)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hr-glass-modal hr-animate-in w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div
          className="px-6 py-4 border-b flex items-center justify-end"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="hr-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>{t.common.close}</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          <LegalDocumentContent docType={docType} onSwitchDoc={onSwitchDoc} />
        </div>
      </div>
    </div>
  );
};
