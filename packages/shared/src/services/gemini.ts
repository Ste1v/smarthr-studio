import type {
  ATRubricBreakdown,
  CVAnalysisResult,
  CVRewriteResult,
  IndividualEvaluationResult,
  InterviewQuestionItem,
  Language,
} from '../types';
import { getSupabaseClient } from './supabase';

async function invokeAiGateway<T>(
  action:
    | 'analyze_cv'
    | 'performance_advice'
    | 'evaluate_individual_cv'
    | 'interview_questions'
    | 'rewrite_cv_bullets',
  payload: Record<string, unknown>
): Promise<T> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('NO_SUPABASE_SESSION');
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session?.access_token) {
    throw new Error('NO_SUPABASE_SESSION');
  }

  const { data, error } = await supabase.functions.invoke<T & { error?: string }>('ai-gateway', {
    body: { action, ...payload },
  });

  if (error) {
    let serverMsg = error.message || 'Cloud AI service error';
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        const body = (await ctx.json()) as { error?: string; message?: string };
        if (body?.error === 'AI_KEY_NOT_CONFIGURED') {
          throw new Error(
            'Cloud AI key (GEMINI_API_KEY) is not configured yet in Supabase Edge Function Secrets.'
          );
        }
        if (body?.error || body?.message) {
          serverMsg = String(body.error || body.message);
        }
      }
    } catch (inner) {
      if (inner instanceof Error && inner.message.includes('GEMINI_API_KEY')) {
        throw inner;
      }
    }
    throw new Error(serverMsg);
  }

  if (data && typeof data === 'object' && 'error' in data && data.error) {
    if (data.error === 'AI_KEY_NOT_CONFIGURED') {
      throw new Error(
        'Cloud AI key (GEMINI_API_KEY) is not configured yet in Supabase Edge Function Secrets.'
      );
    }
    throw new Error(String(data.error));
  }

  if (!data) {
    throw new Error('Empty response from Cloud AI gateway');
  }

  return data;
}

function computeKeywordOverlap(cvText: string, jobText: string): { score: number; matched: string[]; missing: string[] } {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'your', 'about', 'into',
    'years', 'experience', 'work', 'team', 'role', 'strong', 'skills', 'ability', 'using', 'more',
  ]);
  const tokenize = (text: string) =>
    Array.from(
      new Set(
        text
          .toLowerCase()
          .replace(/[^a-z0-9+#.\s]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 3 && !stopWords.has(w))
      )
    );

  const cvTokens = new Set(tokenize(cvText));
  const jobTokens = tokenize(jobText);

  if (jobTokens.length === 0) {
    const base = Math.min(92, Math.max(58, Math.round(55 + Math.min(cvText.length / 45, 35))));
    return { score: base, matched: Array.from(cvTokens).slice(0, 4), missing: [] };
  }

  const matched = jobTokens.filter((t) => cvTokens.has(t));
  const missing = jobTokens.filter((t) => !cvTokens.has(t));
  const ratio = matched.length / Math.max(1, Math.min(jobTokens.length, 16));
  const score = Math.min(96, Math.max(42, Math.round(45 + ratio * 50)));
  return { score, matched: matched.slice(0, 5), missing: missing.slice(0, 4) };
}

export function deriveDemoRubric(score: number, evidence?: string): ATRubricBreakdown {
  const skills = Math.min(40, Math.max(12, Math.round(score * 0.41)));
  const experience = Math.min(25, Math.max(8, Math.round(score * 0.25)));
  const impact = Math.min(15, Math.max(4, Math.round(score * 0.14)));
  const education = Math.min(10, Math.max(4, Math.round(score * 0.10)));
  const formatting = Math.min(10, Math.max(5, Math.max(0, score - (skills + experience + impact + education))));
  return { skills, experience, impact, education, formatting, evidence };
}

export async function analyzeCandidateCV(params: {
  cvText: string;
  jobTitle: string;
  jobDescription: string;
  jobRequirements?: string;
  language: Language;
}): Promise<CVAnalysisResult> {
  const { cvText, jobTitle, jobDescription, jobRequirements = '', language } = params;

  try {
    const data = await invokeAiGateway<CVAnalysisResult>('analyze_cv', {
      cvText,
      jobTitle,
      jobDescription,
      jobRequirements,
      language,
    });
    const score = Math.max(0, Math.min(100, Math.round(Number(data.score) || 0)));
    return {
      score,
      rubric: data.rubric || deriveDemoRubric(score),
      summary: data.summary || '',
      strengths: Array.isArray(data.strengths) ? data.strengths.slice(0, 5) : [],
      weaknesses: Array.isArray(data.weaknesses) ? data.weaknesses.slice(0, 5) : [],
    };
  } catch (err) {
    if (!(err instanceof Error) || err.message !== 'NO_SUPABASE_SESSION') {
      throw err;
    }

    const { score, matched, missing } = computeKeywordOverlap(
      cvText,
      `${jobTitle} ${jobDescription} ${jobRequirements}`
    );

    if (language === 'tr') {
      return {
        score,
        rubric: deriveDemoRubric(
          score,
          matched.length > 0 ? `Örtüşen yetkinlikler: ${matched.join(', ')}` : undefined
        ),
        summary: `Yerel demo ön analizi tamamlandı (${jobTitle} için %${score} uyum). Canlı bulut AI analizi için hesabınızla giriş yapın.`,
        strengths: [
          matched.length > 0
            ? `İlanla örtüşen anahtar yetkinlikler: ${matched.join(', ')}`
            : 'Yapılandırılmış ve okunaklı özgeçmiş içeriği',
          'Pozisyonun temel sorumluluklarıyla uyumlu deneyim sinyalleri',
        ],
        weaknesses: [
          missing.length > 0
            ? `İlanda geçen bazı kavramlar CV'de belirgin değil: ${missing.join(', ')}`
            : 'Ölçülebilir başarı metrikleri (KPI / rakamlar) daha net vurgulanabilir',
        ],
        isDemoFallback: true,
      };
    }

    if (language === 'ar') {
      return {
        score,
        rubric: deriveDemoRubric(
          score,
          matched.length > 0 ? `أبرز المهارات المرصودة: ${matched.join('، ')}` : undefined
        ),
        summary: `تم التحليل التجريبي المحلي (تطابق ${score}% لوظيفة ${jobTitle}). سجّل الدخول بحسابك لتفعيل الذكاء الاصطناعي السحابي الآمن.`,
        strengths: [
          matched.length > 0
            ? `مهارات متطابقة مع الوصف الوظيفي: ${matched.join('، ')}`
            : 'سيرة ذاتية منظمة وواضحة القراءة',
          'إشارات خبرة متوافقة مع متطلبات الدور الوظيفي',
        ],
        weaknesses: [
          missing.length > 0
            ? `بعض الكلمات المفتاحية غير بارزة في السيرة الذاتية: ${missing.join('، ')}`
            : 'يمكن إبراز الإنجازات الرقمية ونتائج الأعمال بشكل أوضح',
        ],
        isDemoFallback: true,
      };
    }

    return {
      score,
      rubric: deriveDemoRubric(
        score,
        matched.length > 0 ? `Matched core keywords: ${matched.join(', ')}` : undefined
      ),
      summary: `Local demo preview completed (${score}% match for ${jobTitle}). Sign in to use secure Cloud AI screening via Supabase Edge Functions.`,
      strengths: [
        matched.length > 0
          ? `Relevant role keywords detected: ${matched.join(', ')}`
          : 'Clear, structured resume presentation',
        'Demonstrates relevant background aligned with core role responsibilities',
      ],
      weaknesses: [
        missing.length > 0
          ? `Missing or under-emphasized role keywords: ${missing.join(', ')}`
          : 'Could include more quantified business impact metrics',
      ],
      isDemoFallback: true,
    };
  }
}

export async function generateInterviewQuestions(params: {
  cvText: string;
  jobTitle: string;
  weaknesses: string[];
  language: Language;
}): Promise<InterviewQuestionItem[]> {
  const { cvText, jobTitle, weaknesses, language } = params;

  try {
    const data = await invokeAiGateway<{ questions: InterviewQuestionItem[] }>(
      'interview_questions',
      { cvText, jobTitle, weaknesses, language }
    );
    return Array.isArray(data.questions) ? data.questions.slice(0, 5) : [];
  } catch (err) {
    if (!(err instanceof Error) || err.message !== 'NO_SUPABASE_SESSION') {
      throw err;
    }

    if (language === 'ar') {
      return [
        {
          question: `حدثنا عن أصعب مشروع قدته في مجال ${jobTitle}، وما هي النتائج الرقمية التي حققتها؟`,
          focus: 'التحقق من الأثر الرقمي والخبرة العملية الفعلية',
        },
        {
          question: weaknesses[0]
            ? `لاحظنا فجوة محتملة تتعلق بـ (${weaknesses[0]}). كيف تعاملت مع تحديات مشابهة سابقاً؟`
            : 'ما المهارة التقنية التي تطوّرها حالياً لتكون أكثر جاهزية لهذا الدور؟',
          focus: 'معالجة الفجوات المرصودة في السيرة الذاتية',
        },
        {
          question: 'كيف تتعامل مع تعارض الأولويات أو ضغط مواعيد التسليم داخل الفريق؟',
          focus: 'الالتزام وإدارة الأولويات والعمل الجماعي',
        },
        {
          question: 'صف موقفاً أخذت فيه مبادرة لتحسين عملية أو حل مشكلة قبل أن يُطلب منك ذلك.',
          focus: 'المبادرة وحل المشكلات',
        },
        {
          question: `لو انضممت إلينا في وظيفة ${jobTitle}، ما أول 3 خطوات ستقوم بها في أول 30 يوماً؟`,
          focus: 'التفكير الاستراتيجي وسرعة الاندماج',
        },
      ];
    }

    if (language === 'tr') {
      return [
        {
          question: `${jobTitle} alanında yönettiğiniz en zorlu projeyi ve elde ettiğiniz ölçülebilir sonuçları paylaşır mısınız?`,
          focus: 'Gerçek saha deneyimi ve ölçülebilir etki doğrulaması',
        },
        {
          question: weaknesses[0]
            ? `CV analizinde (${weaknesses[0]}) konusunda bir gelişim alanı görüldü. Bu alandaki deneyiminizi nasıl güçlendirirsiniz?`
            : 'Bu rol için şu anda en çok geliştirmeye odaklandığınız yetkinlik nedir?',
          focus: 'Tespit edilen boşlukların değerlendirilmesi',
        },
        {
          question: 'Sıkı teslim tarihleri ve değişen öncelikler altında ekibinizle nasıl uyum sağlarsınız?',
          focus: 'Takım çalışması ve öncelik yönetimi',
        },
        {
          question: 'Sizden istenmeden bir süreci iyileştirmek için inisiyatif aldığınız bir örneği anlatır mısınız?',
          focus: 'İnisiyatif ve problem çözme',
        },
        {
          question: `${jobTitle} pozisyonuna başlasanız ilk 30 gününüzde hangi 3 adıma odaklanırsınız?`,
          focus: 'Stratejik bakış açısı ve hızlı adaptasyon',
        },
      ];
    }

    return [
      {
        question: `Walk us through the most complex ${jobTitle} project you owned and the measurable business impact you delivered.`,
        focus: 'Verify hands-on ownership and quantified impact',
      },
      {
        question: weaknesses[0]
          ? `Our screening flagged a potential gap around (${weaknesses[0]}). How have you approached this in past roles?`
          : 'Which core capability for this role do you consider your strongest, and which are you actively sharpening?',
        focus: 'Probe identified CV gap directly',
      },
      {
        question: 'Tell us about a time competing deadlines forced trade-offs. How did you communicate and deliver?',
        focus: 'Execution under pressure and stakeholder alignment',
      },
      {
        question: 'Describe a situation where you proactively spotted a bottleneck and fixed it before being asked.',
        focus: 'Initiative and ownership mindset',
      },
      {
        question: `If you joined as our ${jobTitle}, what would your top 3 priorities be in your first 30 days?`,
        focus: 'Role readiness and strategic thinking',
      },
    ];
  }
}

export async function rewriteCvBulletsWithAI(params: {
  cvText: string;
  targetRole: string;
  jobDescription: string;
  language: Language;
}): Promise<CVRewriteResult> {
  const { cvText, targetRole, jobDescription, language } = params;

  try {
    const data = await invokeAiGateway<CVRewriteResult>('rewrite_cv_bullets', {
      cvText,
      targetRole,
      jobDescription,
      language,
    });
    return {
      improvedSummary: data.improvedSummary || '',
      improvedBullets: Array.isArray(data.improvedBullets) ? data.improvedBullets.slice(0, 4) : [],
    };
  } catch (err) {
    if (!(err instanceof Error) || err.message !== 'NO_SUPABASE_SESSION') {
      throw err;
    }

    if (language === 'ar') {
      return {
        improvedSummary: `متخصص طموح في مجال ${targetRole} بخبرة عملية في تسليم المشاريع بكفاءة عالية، وتحسين جودة العمليات، وتحقيق نتائج قابلة للقياس عبر التعاون مع الفرق متعددة التخصصات.`,
        improvedBullets: [
          `قيادة وتنفيذ مهام ${targetRole} الأساسية مما ساهم في رفع كفاءة الإنجاز بنسبة [X%] وتقليل الأخطاء التشغيلية.`,
          'تطوير وتنظيم سير العمل اليومي بالتعاون مع فرق العمل لتسريع تسليم المخرجات قبل المواعيد المحددة بنسبة [X%].',
          'توظيف الأدوات والمنهجيات الحديثة في تحليل البيانات واتخاذ قرارات دقيقة دعمت تحقيق مستهدفات القسم.',
        ],
        isDemoFallback: true,
      };
    }

    if (language === 'tr') {
      return {
        improvedSummary: `${targetRole} alanında süreç iyileştirme, ölçülebilir iş sonuçları üretme ve çapraz ekip iş birliği konularında güçlü deneyime sahip sonuç odaklı profesyonel.`,
        improvedBullets: [
          `${targetRole} süreçlerini optimize ederek operasyonel verimliliği [%X] artırdı ve teslim sürelerini kısalttı.`,
          'Çapraz fonksiyonlu ekiplerle iş birliği yaparak temel proje hedeflerinin zamanında ve yüksek kaliteyle tamamlanmasını sağladı.',
          'Veri odaklı analiz ve modern araçlar kullanarak departman KPI hedeflerinin aşılmasına doğrudan katkı sundu.',
        ],
        isDemoFallback: true,
      };
    }

    return {
      improvedSummary: `Results-driven ${targetRole} professional with proven ability to deliver high-impact initiatives, streamline core workflows, and collaborate across teams to achieve measurable business outcomes.`,
      improvedBullets: [
        `Spearheaded core ${targetRole} initiatives that improved operational efficiency by [X%] while maintaining high quality standards.`,
        'Partnered across cross-functional teams to accelerate project delivery timelines by [X%] and reduce recurring bottlenecks.',
        'Applied data-driven reporting and modern tooling to consistently exceed quarterly KPI targets.',
      ],
      isDemoFallback: true,
    };
  }
}

export async function generatePerformanceRecommendation(params: {
  employeeName: string;
  roleTitle: string;
  scores: { kpi: number; commitment: number; teamwork: number; initiative: number };
  notes: string;
  language: Language;
}): Promise<string> {
  const { employeeName, roleTitle, scores, notes, language } = params;
  const avg = ((scores.kpi + scores.commitment + scores.teamwork + scores.initiative) / 4).toFixed(2);

  try {
    const data = await invokeAiGateway<{ recommendation: string }>('performance_advice', {
      employeeName,
      roleTitle,
      scores,
      notes,
      language,
    });
    return data.recommendation || '';
  } catch (err) {
    if (!(err instanceof Error) || err.message !== 'NO_SUPABASE_SESSION') {
      throw err;
    }

    const numAvg = Number(avg);
    if (language === 'tr') {
      const verdict =
        numAvg >= 4.2
          ? 'Terfiye Hazır / Yüksek Performans'
          : numAvg >= 3.4
          ? 'Güçlü Performans — Hedefli Gelişim Önerilir'
          : 'Yapılandırılmış Koçluk ve Destek Planı Önerilir';
      return `${employeeName} (${roleTitle}) — Genel Değerlendirme: ${verdict} (${avg}/5)\n\n• Öncelikli Eğitim/Gelişim: En düşük puanlı yetkinlik alanında uygulamalı mentorluk ve aylık hedef takibi planlayın.\n• Liderlik & Görünürlük: Çapraz ekip projelerinde sorumluluk artırarak inisiyatif gelişimini destekleyin.\n• 90 Günlük Hedef: Ölçülebilir 2 KPI belirleyip 30/60/90 gün ara değerlendirmeleri gerçekleştirin.\n\n(Not: Canlı bulut AI önerileri için hesabınızla giriş yapın.)`;
    }
    if (language === 'ar') {
      const verdict =
        numAvg >= 4.2
          ? 'جاهز للترقية / أداء متميز'
          : numAvg >= 3.4
          ? 'أداء قوي مع فرص تطوير موجهة'
          : 'يُوصى بخطة تدريب وتوجيه منظمة';
      return `${employeeName} (${roleTitle}) — التقييم العام: ${verdict} (${avg}/5)\n\n• التطوير والتدريب: التركيز على تدريب عملي وإرشاد مباشر في المعيار الأقل تقييماً.\n• تعزيز الأثر: إشراك الموظف في مبادرة مشتركة بين الفرق لتقوية القيادة والمبادرة.\n• هدف 90 يوماً: تحديد مؤشرين قابلين للقياس مع مراجعة شهرية للتقدم.\n\n(ملاحظة: سجّل الدخول بحسابك لتوليد توصيات الذكاء الاصطناعي السحابي.)`;
    }
    const verdict =
      numAvg >= 4.2
        ? 'Promotion-Ready / High Performer'
        : numAvg >= 3.4
        ? 'Solid Performer — Targeted Growth Recommended'
        : 'Structured Coaching & Enablement Plan Recommended';
    return `${employeeName} (${roleTitle}) — Verdict: ${verdict} (${avg}/5)\n\n• Targeted Training: Pair with a senior mentor on the lowest-scoring dimension and review progress bi-weekly.\n• Stretch Opportunity: Assign ownership of a cross-functional deliverable to elevate initiative and visibility.\n• 90-Day Goal: Define 2 measurable quarterly KPIs with clear 30/60/90-day checkpoints.\n\n(Note: Sign in to use secure Cloud AI recommendations via Supabase Edge Functions.)`;
  }
}

export async function evaluateIndividualCV(params: {
  cvText: string;
  targetRole: string;
  jobDescription: string;
  language: Language;
}): Promise<IndividualEvaluationResult> {
  const { cvText, targetRole, jobDescription, language } = params;

  try {
    const data = await invokeAiGateway<IndividualEvaluationResult>('evaluate_individual_cv', {
      cvText,
      targetRole,
      jobDescription,
      language,
    });
    const atsScore = Math.max(0, Math.min(100, Math.round(Number(data.atsScore) || 0)));
    return {
      atsScore,
      rubric: data.rubric || deriveDemoRubric(atsScore),
      summary: data.summary || '',
      strengths: Array.isArray(data.strengths) ? data.strengths.slice(0, 5) : [],
      gaps: Array.isArray(data.gaps) ? data.gaps.slice(0, 5) : [],
      tips: Array.isArray(data.tips) ? data.tips.slice(0, 5) : [],
    };
  } catch (err) {
    if (!(err instanceof Error) || err.message !== 'NO_SUPABASE_SESSION') {
      throw err;
    }

    const { score, matched, missing } = computeKeywordOverlap(cvText, `${targetRole} ${jobDescription}`);

    if (language === 'tr') {
      return {
        atsScore: score,
        rubric: deriveDemoRubric(
          score,
          matched.length > 0 ? `Tespit edilen anahtar kelimeler: ${matched.join(', ')}` : undefined
        ),
        summary: `CV’niz ${targetRole} pozisyonu için demo ATS analizinde %${score} uyumluluk gösterdi. Canlı bulut AI koçluğu için hesabınızla giriş yapın.`,
        strengths: [
          matched.length > 0 ? `Öne çıkan anahtar kelimeler: ${matched.join(', ')}` : 'Temiz ve okunabilir CV yapısı',
          'Hedef rolle ilişkili deneyim bilgisi mevcut',
        ],
        gaps: [
          missing.length > 0 ? `Eksik olabilecek anahtar terimler: ${missing.join(', ')}` : 'Sayısal başarı metrikleri eklenebilir',
          'Özet (Summary) bölümü hedef pozisyona özel uyarlanabilir',
        ],
        tips: [
          'Her deneyimde ölçülebilir sonuçlar ekleyin (örn. "%25 verimlilik artışı").',
          'Hedef iş tanımındaki teknik terimleri doğal şekilde Yetkinlikler bölümüne yerleştirin.',
          'Tek sütunlu, standart başlıklı ATS uyumlu PDF formatı kullanın.',
        ],
        isDemoFallback: true,
      };
    }

    if (language === 'ar') {
      return {
        atsScore: score,
        rubric: deriveDemoRubric(
          score,
          matched.length > 0 ? `كلمات مفتاحية متطابقة: ${matched.join('، ')}` : undefined
        ),
        summary: `حققت سيرتك الذاتية درجة جاهزية ATS تجريبية قدرها ${score}% لوظيفة ${targetRole}. سجّل الدخول بحسابك لتفعيل التحليل السحابي المباشر.`,
        strengths: [
          matched.length > 0 ? `كلمات مفتاحية متطابقة: ${matched.join('، ')}` : 'بنية نصية واضحة وقابلة للقراءة الآلية',
          'وجود مؤشرات خبرة مرتبطة بالدور المستهدف',
        ],
        gaps: [
          missing.length > 0 ? `كلمات مفتاحية ناقصة مقترحة: ${missing.join('، ')}` : 'قلة الأرقام والمؤشرات القابلة للقياس',
          'الملخص المهني يمكن تخصيصه بشكل أدق للوظيفة المستهدفة',
        ],
        tips: [
          'ابدأ نقاط الخبرة بأفعال إنجاز قوية مع أرقام واضحة (مثل: زيادة الكفاءة بنسبة 30%).',
          'أضف المهارات التقنية المذكورة في الوصف الوظيفي ضمن قسم المهارات بوضوح.',
          'استخدم تصميماً بسيطاً بعمود واحد لضمان قراءة مثالية عبر أنظمة ATS.',
        ],
        isDemoFallback: true,
      };
    }

    return {
      atsScore: score,
      rubric: deriveDemoRubric(
        score,
        matched.length > 0 ? `Strong keyword alignment: ${matched.join(', ')}` : undefined
      ),
      summary: `Local demo ATS preview scored your CV at ${score}% for ${targetRole}. Sign in for full Cloud AI coaching via Supabase Edge Functions.`,
      strengths: [
        matched.length > 0 ? `Strong keyword alignment: ${matched.join(', ')}` : 'Clean, readable resume structure',
        'Relevant domain experience signals detected',
      ],
      gaps: [
        missing.length > 0 ? `Potentially missing keywords: ${missing.join(', ')}` : 'Limited quantified impact numbers',
        'Top summary section could be tailored more closely to the target title',
      ],
      tips: [
        'Lead experience bullet points with strong action verbs and measurable outcomes (%, $, time saved).',
        'Mirror key skills and tools from the target job description in a dedicated Skills section.',
        'Keep formatting single-column with standard headings for maximum ATS parse accuracy.',
      ],
      isDemoFallback: true,
    };
  }
}
