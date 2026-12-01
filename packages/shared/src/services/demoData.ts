import type { Application, Company, Employee, Job, Language, PerformanceReview } from '../types';

export function buildDemoSeedData(companyId: string, lang: Language = 'en') {
  const now = new Date().toISOString();
  const isAr = lang === 'ar';
  const isTr = lang === 'tr';

  const jobs: Omit<Job, 'id' | 'created_at' | 'companies'>[] = [
    {
      company_id: companyId,
      title: 'Senior Frontend Engineer (React & TypeScript)',
      department: 'Engineering',
      location: 'Remote / Istanbul',
      employment_type: 'Full-time',
      description:
        'Lead our core web and desktop React architecture, craft accessible design systems, and collaborate closely with product and AI engineers.',
      requirements:
        '5+ years React, TypeScript, Tailwind CSS, Vite, performance optimization, REST/GraphQL APIs, strong UI polish.',
      is_active: true,
    },
    {
      company_id: companyId,
      title: 'Product Designer (Design Systems)',
      department: 'Design',
      location: 'Hybrid / Dubai',
      employment_type: 'Full-time',
      description:
        'Own our macOS-inspired visual language, design end-to-end HR workflows, and partner with engineering on token-driven components.',
      requirements:
        '4+ years Figma, design systems, prototyping, B2B SaaS UX, RTL/LTR multilingual typography experience.',
      is_active: true,
    },
    {
      company_id: companyId,
      title: 'People Operations & Talent Partner',
      department: 'Human Resources',
      location: 'Remote / London',
      employment_type: 'Full-time',
      description:
        'Scale hiring pipelines, coordinate structured interviews, and run quarterly employee performance & engagement cycles.',
      requirements:
        '3+ years technical recruiting, ATS administration, HR analytics, stakeholder communication, onboarding design.',
      is_active: true,
    },
  ];

  const applications = [
    {
      jobIndex: 0,
      candidate_name: 'Elif Kaya',
      candidate_email: 'elif.kaya@example.com',
      candidate_phone: '+90 532 555 0142',
      cv_filename: 'Elif_Kaya_Senior_Frontend.pdf',
      cv_text: `ELIF KAYA — Senior Frontend Engineer
6+ years building high-scale SaaS platforms with React, TypeScript, Vite, and Tailwind CSS.
Experience:
- Lead Frontend Engineer at CloudPulse (2022–Present): Architected multi-theme token system, cut bundle size by 38%, mentored 5 engineers, shipped Electron desktop companion app.
- Frontend Engineer at FinTrack (2019–2022): Built real-time financial dashboards using React, Recharts, and Supabase.
Skills: React, TypeScript, Tailwind CSS, Vite, Electron, Supabase, Accessibility (WCAG), Testing Library, CI/CD.`,
      cover_note: 'Excited about SmartHR Studio’s design-first approach to HR tooling.',
      status: 'shortlisted' as const,
      ai_score: 94,
      ai_summary: isAr
        ? 'توافق تقني ممتاز مع خبرة عميقة في React وTypeScript وVite وElectron، بالإضافة إلى قيادة واضحة لبناء أنظمة التصميم.'
        : isTr
          ? 'React, TypeScript, Vite ve Electron konularında derin deneyim ile güçlü tasarım sistemi liderliği sayesinde yüksek teknik uyum.'
          : 'Exceptional technical alignment with deep React, TypeScript, Vite, and Electron experience plus proven design-system leadership.',
      ai_strengths: isAr
        ? [
            'خبرة تتجاوز 6 سنوات مطابقة تماماً لتقنيات React وTypeScript وTailwind وVite',
            'خبرة عملية مثبتة في تطبيقات Electron لسطح المكتب وهيكلة الألوان متعددة السمات',
            'أثر رقمي واضح (تقليص حجم الحزمة بنسبة 38% وتوجيه 5 مهندسين)',
          ]
        : isTr
          ? [
              'React, TypeScript, Tailwind ve Vite yığınıyla birebir örtüşen 6+ yıl deneyim',
              'Kanıtlanmış Electron masaüstü ve çoklu tema token mimarisi deneyimi',
              'Ölçülebilir etki (paket boyutunda %38 azalma, 5 mühendise mentorluk)',
            ]
          : [
              '6+ years directly matching React, TypeScript, Tailwind, and Vite stack',
              'Proven Electron desktop & multi-theme token architecture experience',
              'Strong quantified impact (38% bundle reduction, mentored 5 engineers)',
            ],
      ai_weaknesses: isAr
        ? ['خبرة GraphQL غير مذكورة صراحةً في السيرة الذاتية']
        : isTr
          ? ['Özgeçmişte GraphQL deneyimi açıkça belirtilmemiş']
          : ['GraphQL experience not explicitly listed on resume'],
    },
    {
      jobIndex: 0,
      candidate_name: 'Omar Al-Mansoor',
      candidate_email: 'omar.mansoor@example.com',
      candidate_phone: '+971 50 555 0198',
      cv_filename: 'Omar_AlMansoor_CV.pdf',
      cv_text: `OMAR AL-MANSOOR — Full-Stack JavaScript Developer
4 years experience across React, Next.js, Node.js, and PostgreSQL.
Experience:
- Software Engineer at GulfCommerce (2022–Present): Developed bilingual Arabic/English RTL checkout flows, integrated Stripe and REST APIs.
- Junior Web Developer at StudioNine (2020–2022): Built responsive marketing sites and internal admin panels in React and CSS.
Skills: React, Next.js, JavaScript, TypeScript, PostgreSQL, RTL UI, GitHub Actions.`,
      cover_note: 'Passionate about multilingual RTL/LTR web applications.',
      status: 'new' as const,
      ai_score: null,
      ai_summary: null,
      ai_strengths: [] as string[],
      ai_weaknesses: [] as string[],
    },
    {
      jobIndex: 1,
      candidate_name: 'Selin Demir',
      candidate_email: 'selin.demir@example.com',
      candidate_phone: '+90 533 555 0177',
      cv_filename: 'Selin_Demir_Product_Designer.pdf',
      cv_text: `SELIN DEMIR — Senior Product Designer
5 years designing B2B SaaS products and token-based design systems in Figma.
Experience:
- Product Designer at MetricFlow (2021–Present): Designed analytics dashboards and multilingual TR/EN/AR design tokens adopted by 12 engineers.
- UI/UX Designer at CraftLabs (2019–2021): Conducted 40+ usability tests, improved onboarding activation by 27%.
Skills: Figma, Design Systems, CSS Variables, Prototyping, User Research, RTL Typography.`,
      cover_note: 'I specialize in calm, uncluttered B2B interfaces.',
      status: 'reviewed' as const,
      ai_score: 91,
      ai_summary: isAr
        ? 'ملف أعمال قوي في أنظمة التصميم مع خبرة نادرة في تنسيق اللغات الثلاث (العربية/التركية/الإنجليزية) ونتائج ملموسة في تجربة المستخدم.'
        : isTr
          ? 'Nadir bulunan çok dilli TR/EN/AR tipografi deneyimi ve ölçülebilir onboarding başarılarıyla güçlü tasarım sistemleri portföyü.'
          : 'Strong design-systems portfolio with rare multilingual TR/EN/AR typography experience and measurable onboarding wins.',
      ai_strengths: isAr
        ? [
            '5 سنوات خبرة في منتجات SaaS وأنظمة التصميم المبنية على Figma',
            'خبرة مباشرة في تخطيط واجهات RTL/LTR للغات العربية والتركية والإنجليزية',
            'نتائج UX موثقة بالأرقام (زيادة تفعيل المستخدمين بنسبة +27%)',
          ]
        : isTr
          ? [
              'B2B SaaS ve Figma token tabanlı tasarım sistemlerinde 5 yıl deneyim',
              'Doğrudan TR/EN/AR RTL tipografi uzmanlığı',
              'Verilerle kanıtlanmış UX sonuçları (+%27 onboarding aktivasyonu)',
            ]
          : [
              '5 years B2B SaaS and Figma token-based design systems',
              'Direct TR/EN/AR RTL typography expertise',
              'Data-backed UX outcomes (+27% onboarding activation)',
            ],
      ai_weaknesses: isAr
        ? ['يمكن إبراز خبرة أنماط تطبيقات سطح المكتب وmacOS بشكل أكبر']
        : isTr
          ? ['Masaüstü/macOS uygulama desenleri daha fazla vurgulanabilir']
          : ['Could highlight desktop/macOS native app patterns more'],
    },
    {
      jobIndex: 2,
      candidate_name: 'Daniel Brooks',
      candidate_email: 'daniel.brooks@example.com',
      candidate_phone: '+44 7700 900412',
      cv_filename: 'Daniel_Brooks_PeopleOps.pdf',
      cv_text: `DANIEL BROOKS — People Operations Specialist
4 years in tech recruiting, structured hiring, and quarterly performance cycles.
Experience:
- Talent Partner at NorthStar Tech (2022–Present): Reduced time-to-hire from 48 to 26 days across engineering and product roles. Rolled out quarterly KPI & competency reviews for 90 employees.
- HR Coordinator at BrightWorks (2020–2022): Managed ATS pipelines, onboarding checklists, and HR reporting.
Skills: Technical Recruiting, ATS Management, Performance Reviews, HR Analytics, Employee Onboarding.`,
      cover_note: 'Looking forward to helping scale a high-performing team.',
      status: 'new' as const,
      ai_score: null,
      ai_summary: null,
      ai_strengths: [] as string[],
      ai_weaknesses: [] as string[],
    },
  ];

  const employees = [
    {
      company_id: companyId,
      application_id: null,
      full_name: 'Mert Yılmaz',
      email: 'mert.yilmaz@company.com',
      role_title: 'Lead Backend Engineer',
      department: 'Engineering',
      hired_at: now,
      status: 'active' as const,
      review: {
        period_label: 'Q1 2026',
        kpi_score: 5,
        commitment_score: 5,
        teamwork_score: 4,
        initiative_score: 5,
        notes: 'Delivered Supabase RLS migration ahead of schedule and mentored two junior engineers.',
      },
    },
    {
      company_id: companyId,
      application_id: null,
      full_name: 'Layla Hassan',
      email: 'layla.hassan@company.com',
      role_title: 'Senior Product Manager',
      department: 'Product',
      hired_at: now,
      status: 'active' as const,
      review: {
        period_label: 'Q1 2026',
        kpi_score: 4,
        commitment_score: 5,
        teamwork_score: 5,
        initiative_score: 4,
        notes: 'Strong cross-functional alignment across engineering, design, and customer success.',
      },
    },
    {
      company_id: companyId,
      application_id: null,
      full_name: 'Lucas Meyer',
      email: 'lucas.meyer@company.com',
      role_title: 'Customer Success Specialist',
      department: 'Operations',
      hired_at: now,
      status: 'active' as const,
      review: {
        period_label: 'Q1 2026',
        kpi_score: 4,
        commitment_score: 4,
        teamwork_score: 4,
        initiative_score: 3,
        notes: 'Consistent client satisfaction scores; ready to take ownership of onboarding playbooks.',
      },
    },
  ];

  return { jobs, applications, employees };
}

export const PUBLIC_DEMO_COMPANY: Company = {
  id: 'demo-company-001',
  name: 'NovaTech Labs',
  slug: 'novatech-labs',
  industry: 'Software & AI',
  website: 'https://novatech.example.com',
  created_at: new Date().toISOString(),
};

export const PUBLIC_DEMO_JOBS: Job[] = buildDemoSeedData(PUBLIC_DEMO_COMPANY.id).jobs.map((job, idx) => ({
  ...job,
  id: `demo-job-00${idx + 1}`,
  created_at: new Date(Date.now() - idx * 86400000 * 2).toISOString(),
  companies: {
    id: PUBLIC_DEMO_COMPANY.id,
    name: PUBLIC_DEMO_COMPANY.name,
    slug: PUBLIC_DEMO_COMPANY.slug,
    industry: PUBLIC_DEMO_COMPANY.industry,
  },
}));

export function buildLocalDemoSnapshot(companyId: string, lang: Language = 'en'): {
  jobs: Job[];
  applications: Application[];
  employees: Employee[];
  reviews: PerformanceReview[];
} {
  const seed = buildDemoSeedData(companyId, lang);
  const now = new Date().toISOString();

  const jobs: Job[] = seed.jobs.map((j, idx) => ({
    ...j,
    id: `job-${Date.now()}-${idx}`,
    created_at: now,
  }));

  const applications: Application[] = seed.applications.map((a, idx) => ({
    id: `app-${Date.now()}-${idx}`,
    company_id: companyId,
    job_id: jobs[a.jobIndex]?.id ?? null,
    candidate_name: a.candidate_name,
    candidate_email: a.candidate_email,
    candidate_phone: a.candidate_phone,
    cv_filename: a.cv_filename,
    cv_text: a.cv_text,
    cover_note: a.cover_note,
    status: a.status,
    ai_score: a.ai_score,
    ai_summary: a.ai_summary,
    ai_strengths: a.ai_strengths,
    ai_weaknesses: a.ai_weaknesses,
    ai_analyzed_at: a.ai_score !== null ? now : null,
    created_at: new Date(Date.now() - idx * 3600000 * 5).toISOString(),
    jobs: jobs[a.jobIndex]
      ? { id: jobs[a.jobIndex].id, title: jobs[a.jobIndex].title, department: jobs[a.jobIndex].department }
      : null,
  }));

  const employees: Employee[] = [];
  const reviews: PerformanceReview[] = [];

  seed.employees.forEach((e, idx) => {
    const empId = `emp-${Date.now()}-${idx}`;
    employees.push({
      id: empId,
      company_id: companyId,
      application_id: null,
      full_name: e.full_name,
      email: e.email,
      role_title: e.role_title,
      department: e.department,
      hired_at: e.hired_at,
      status: e.status,
      created_at: now,
    });
    const avg = Number(
      (
        (e.review.kpi_score +
          e.review.commitment_score +
          e.review.teamwork_score +
          e.review.initiative_score) /
        4
      ).toFixed(2)
    );
    reviews.push({
      id: `rev-${Date.now()}-${idx}`,
      company_id: companyId,
      employee_id: empId,
      period_label: e.review.period_label,
      kpi_score: e.review.kpi_score,
      commitment_score: e.review.commitment_score,
      teamwork_score: e.review.teamwork_score,
      initiative_score: e.review.initiative_score,
      overall_score: avg,
      notes: e.review.notes,
      ai_recommendation: null,
      created_at: now,
    });
  });

  return { jobs, applications, employees, reviews };
}
