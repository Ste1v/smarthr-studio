import type { Application, Employee, Job, Language, PerformanceReview } from '@smarthr/shared';

export interface ScoreTierInfo {
  label: string;
  bg: string;
  color: string;
}

export function getScoreTier(score: number | null, lang: Language): ScoreTierInfo | null {
  if (score === null) return null;

  if (score >= 85) {
    return {
      label: lang === 'ar' ? 'ممتاز' : lang === 'tr' ? 'Mükemmel' : 'Top Match',
      bg: 'var(--status-success-bg)',
      color: 'var(--status-success-text)',
    };
  }
  if (score >= 70) {
    return {
      label: lang === 'ar' ? 'مناسب جداً' : lang === 'tr' ? 'Çok Uygun' : 'Strong Fit',
      bg: 'var(--brand-primary-soft)',
      color: 'var(--brand-accent)',
    };
  }
  if (score >= 50) {
    return {
      label: lang === 'ar' ? 'متوسط' : lang === 'tr' ? 'Orta' : 'Moderate',
      bg: 'var(--status-warning-bg)',
      color: 'var(--status-warning-text)',
    };
  }
  return {
    label: lang === 'ar' ? 'ضعيف' : lang === 'tr' ? 'Düşük' : 'Low Fit',
    bg: 'var(--status-danger-bg)',
    color: 'var(--status-danger-text)',
  };
}

export type MessageTemplateKind = 'invite' | 'reject' | 'offer';

export function buildCandidateMessageTemplate(params: {
  kind: MessageTemplateKind;
  candidateName: string;
  jobTitle: string;
  companyName: string;
  lang: Language;
}): { subject: string; body: string } {
  const { kind, candidateName, jobTitle, companyName, lang } = params;

  if (lang === 'ar') {
    if (kind === 'invite') {
      return {
        subject: `دعوة لمقابلة عمل — ${jobTitle} | ${companyName}`,
        body: `مرحباً ${candidateName}،\n\nشكراً لتقديمك على وظيفة (${jobTitle}) لدى ${companyName}. لقد أعجبنا بخلفيتك المهنية ونود دعوتك لإجراء مقابلة عمل لمناقشة تفاصيل الدور والخطوات القادمة.\n\nيرجى الرد بأفضل الأوقات المناسبة لك خلال الأيام القادمة.\n\nمع أطيب التحيات،\nفريق التوظيف — ${companyName}`,
      };
    }
    if (kind === 'offer') {
      return {
        subject: `عرض وظيفي — ${jobTitle} | ${companyName}`,
        body: `مرحباً ${candidateName}،\n\nيسعدنا إبلاغك باختيارك للانضمام إلى فريق ${companyName} في وظيفة (${jobTitle})! سنقوم بمشاركة تفاصيل العرض الرسمي وخطوات المباشرة قريباً.\n\nألف مبروك ونتطلع للعمل معك،\nفريق الموارد البشرية — ${companyName}`,
      };
    }
    return {
      subject: `تحديث بخصوص طلبك لوظيفة ${jobTitle} — ${companyName}`,
      body: `مرحباً ${candidateName}،\n\nنشكرك جزيل الشكر على وقتك واهتمامك بالتقديم على وظيفة (${jobTitle}) لدى ${companyName}. بعد مراجعة دقيقة لجميع الطلبات، قررنا المضي قدماً مع مرشحين آخرين تتطابق خبراتهم بشكل أقرب مع متطلبات المرحلة الحالية.\n\nسنحتفظ بسيرتك الذاتية للفرص المستقبلية المناسبة، ونتمنى لك كل التوفيق.\n\nمع خالص التقدير،\nفريق التوظيف — ${companyName}`,
    };
  }

  if (lang === 'tr') {
    if (kind === 'invite') {
      return {
        subject: `Mülakat Daveti — ${jobTitle} | ${companyName}`,
        body: `Merhaba ${candidateName},\n\n${companyName} bünyesindeki ${jobTitle} pozisyonuna başvurunuz için teşekkür ederiz. Profilinizi inceledik ve sizinle bir mülakat gerçekleştirmekten mutluluk duyarız.\n\nÖnümüzdeki günler için uygun olduğunuz zaman aralıklarını paylaşabilir misiniz?\n\nSaygılarımızla,\nİşe Alım Ekibi — ${companyName}`,
      };
    }
    if (kind === 'offer') {
      return {
        subject: `İş Teklifi — ${jobTitle} | ${companyName}`,
        body: `Merhaba ${candidateName},\n\n${companyName} ekibine ${jobTitle} pozisyonunda katılmanız için sizi seçtiğimizi paylaşmaktan büyük mutluluk duyuyoruz! Resmi teklif detaylarını kısa süre içinde ileteceğiz.\n\nTebrikler,\nİnsan Kaynakları — ${companyName}`,
      };
    }
    return {
      subject: `${jobTitle} Başvurunuz Hakkında — ${companyName}`,
      body: `Merhaba ${candidateName},\n\n${companyName} ${jobTitle} pozisyonuna gösterdiğiniz ilgi için teşekkür ederiz. Değerlendirmemiz sonucunda bu aşamada farklı profillerle ilerleme kararı aldık.\n\nGelecekteki uygun pozisyonlar için özgeçmişinizi saklayacağız. Kariyerinizde başarılar dileriz.\n\nSaygılarımızla,\nİşe Alım Ekibi — ${companyName}`,
    };
  }

  if (kind === 'invite') {
    return {
      subject: `Interview Invitation — ${jobTitle} | ${companyName}`,
      body: `Hi ${candidateName},\n\nThank you for applying for the ${jobTitle} role at ${companyName}. We were impressed by your background and would love to invite you for an interview.\n\nPlease reply with your availability over the next few days.\n\nBest regards,\nHiring Team — ${companyName}`,
    };
  }
  if (kind === 'offer') {
    return {
      subject: `Job Offer — ${jobTitle} | ${companyName}`,
      body: `Hi ${candidateName},\n\nWe are thrilled to extend an offer for you to join ${companyName} as our ${jobTitle}! We will follow up shortly with the formal offer package and onboarding details.\n\nWelcome aboard,\nHR Team — ${companyName}`,
    };
  }
  return {
    subject: `Update on your ${jobTitle} application — ${companyName}`,
    body: `Hi ${candidateName},\n\nThank you for taking the time to apply for the ${jobTitle} position at ${companyName}. After careful review, we have decided to move forward with other candidates whose background more closely matches our current needs.\n\nWe will keep your profile on file for future opportunities and wish you the best in your career.\n\nWarm regards,\nHiring Team — ${companyName}`,
  };
}

function escapeCsvCell(val: unknown): string {
  let str = String(val ?? '').replace(/\r?\n/g, ' ');
  // Neutralize Excel formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes(';')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportApplicationsToCsv(
  apps: Application[],
  jobs: Job[],
  lang: Language
): void {
  const headers =
    lang === 'ar'
      ? [
          'الترتيب',
          'المرشح',
          'البريد الإلكتروني',
          'الوظيفة',
          'الدرجة (%)',
          'التصنيف',
          'المهارات (/40)',
          'الخبرة (/25)',
          'الإنجازات (/15)',
          'المؤهل (/10)',
          'التنسيق (/10)',
          'الحالة',
          'ملخص الذكاء الاصطناعي',
          'نقاط القوة',
          'الفجوات',
          'ملاحظات فريق التوظيف',
        ]
      : [
          'Rank',
          'Candidate',
          'Email',
          'Job',
          'Score (%)',
          'Tier',
          'Skills (/40)',
          'Experience (/25)',
          'Impact (/15)',
          'Education (/10)',
          'Formatting (/10)',
          'Status',
          'AI Summary',
          'Strengths',
          'Weaknesses',
          'Recruiter Notes',
        ];

  const rows = apps.map((app, idx) => {
    const jobTitle =
      app.jobs?.title || jobs.find((j) => j.id === app.job_id)?.title || '-';
    const tier = getScoreTier(app.ai_score, lang)?.label || '-';
    const r = app.ai_rubric;
    return [
      idx + 1,
      app.candidate_name,
      app.candidate_email,
      jobTitle,
      app.ai_score ?? '-',
      tier,
      r?.skills ?? '-',
      r?.experience ?? '-',
      r?.impact ?? '-',
      r?.education ?? '-',
      r?.formatting ?? '-',
      app.status,
      app.ai_summary || '',
      (app.ai_strengths || []).join(' | '),
      (app.ai_weaknesses || []).join(' | '),
      app.recruiter_notes || '',
    ].map(escapeCsvCell);
  });

  // Prepend UTF-8 BOM so Excel opens Arabic/Turkish cleanly
  const csvContent =
    '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `smarthr-screening-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportEmployeesToCsv(
  employees: Employee[],
  reviews: PerformanceReview[],
  lang: Language,
  departmentLabel?: string
): void {
  const latestReviewByEmp = new Map<string, PerformanceReview>();
  reviews.forEach((r) => {
    if (!latestReviewByEmp.has(r.employee_id)) {
      latestReviewByEmp.set(r.employee_id, r);
    }
  });

  const headers =
    lang === 'ar'
      ? [
          '#',
          'الاسم الكامل',
          'البريد الإلكتروني',
          'المسمى الوظيفي',
          'القسم',
          'الحالة',
          'تاريخ الانضمام',
          'آخر تقييم (/5)',
          'KPI (/5)',
          'الالتزام (/5)',
          'العمل الجماعي (/5)',
          'المبادرة (/5)',
          'ملاحظات التقييم',
        ]
      : [
          '#',
          'Full Name',
          'Email',
          'Role Title',
          'Department',
          'Status',
          'Hired Date',
          'Latest Score (/5)',
          'KPI (/5)',
          'Commitment (/5)',
          'Teamwork (/5)',
          'Initiative (/5)',
          'Review Notes',
        ];

  const rows = employees.map((emp, idx) => {
    const rev = latestReviewByEmp.get(emp.id);
    return [
      idx + 1,
      emp.full_name,
      emp.email,
      emp.role_title,
      emp.department,
      emp.status,
      new Date(emp.hired_at).toLocaleDateString(),
      rev ? rev.overall_score : '-',
      rev ? rev.kpi_score : '-',
      rev ? rev.commitment_score : '-',
      rev ? rev.teamwork_score : '-',
      rev ? rev.initiative_score : '-',
      rev?.notes || '',
    ].map(escapeCsvCell);
  });

  const csvContent =
    '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const slug = departmentLabel ? `-${departmentLabel.replace(/\s+/g, '-').toLowerCase()}` : '';
  link.download = `smarthr-employees${slug}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
