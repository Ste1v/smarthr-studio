import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  analyzeCandidateCV,
  buildDemoSeedData,
  buildLocalDemoSnapshot,
  evaluateIndividualCV,
  generateInterviewQuestions,
  generatePerformanceRecommendation,
  getSupabaseClient,
  useI18n,
  type AccountRole,
  type Application,
  type ApplicationStatus,
  type Company,
  type Employee,
  type IndividualCVEvaluation,
  type InterviewQuestionItem,
  type Job,
  type PerformanceReview,
  type Profile,
} from '@smarthr/shared';

interface WorkspaceContextValue {
  loadingAuth: boolean;
  loadingData: boolean;
  isDemoSession: boolean;
  profile: Profile | null;
  company: Company | null;
  jobs: Job[];
  applications: Application[];
  employees: Employee[];
  departments: string[];
  reviews: PerformanceReview[];
  individualEvaluations: IndividualCVEvaluation[];

  signIn: (email: string, password: string, expectedRole?: AccountRole) => Promise<void>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    role: AccountRole;
    companyName?: string;
    industry?: string;
  }) => Promise<{ needsConfirmation?: boolean }>;
  resetPassword: (email: string) => Promise<void>;
  enterDemoMode: (role: AccountRole) => void;
  signOut: () => Promise<void>;
  refreshData: () => Promise<void>;

  createJob: (input: {
    title: string;
    department: string;
    location: string;
    employment_type: string;
    description: string;
    requirements: string;
  }) => Promise<void>;
  toggleJobActive: (job: Job) => Promise<void>;
  deleteJob: (jobId: string) => Promise<void>;

  addLocalApplication: (input: {
    job_id: string | null;
    candidate_name: string;
    candidate_email: string;
    cv_filename: string;
    cv_text: string;
  }) => Promise<void>;
  analyzeApplicationWithAI: (app: Application) => Promise<void>;
  analyzeAllUnscored: () => Promise<void>;
  updateApplicationStatus: (appId: string, status: ApplicationStatus) => Promise<void>;
  saveRecruiterNotes: (appId: string, notes: string) => Promise<void>;
  generateCandidateInterviewQuestions: (app: Application) => Promise<InterviewQuestionItem[]>;
  hireApplication: (app: Application) => Promise<void>;

  addEmployee: (input: {
    full_name: string;
    email: string;
    role_title: string;
    department: string;
  }) => Promise<void>;
  addDepartment: (name: string) => Promise<void>;
  renameDepartment: (oldName: string, newName: string) => Promise<void>;
  deleteDepartment: (name: string) => Promise<void>;
  savePerformanceReview: (input: {
    employee_id: string;
    period_label: string;
    kpi_score: number;
    commitment_score: number;
    teamwork_score: number;
    initiative_score: number;
    notes: string;
    ai_recommendation?: string | null;
  }) => Promise<PerformanceReview>;
  generateReviewAIAdvice: (params: {
    employee: Employee;
    scores: { kpi: number; commitment: number; teamwork: number; initiative: number };
    notes: string;
    reviewId?: string;
  }) => Promise<string>;

  runIndividualEvaluation: (input: {
    target_role: string;
    job_description: string;
    cv_filename: string;
    cv_text: string;
  }) => Promise<IndividualCVEvaluation>;
  deleteIndividualEvaluation: (id: string) => Promise<void>;

  updateCompanyProfile: (input: { name: string; industry: string }) => Promise<void>;
  loadDemoData: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const DEMO_STORAGE_KEY = 'smarthr_desktop_demo_v1';

interface DemoStore {
  role: AccountRole;
  profile: Profile;
  company: Company | null;
  jobs: Job[];
  applications: Application[];
  employees: Employee[];
  customDepartments?: string[];
  reviews: PerformanceReview[];
  individualEvaluations: IndividualCVEvaluation[];
}

function readDemoStore(): DemoStore | null {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DemoStore) : null;
  } catch {
    return null;
  }
}

function writeDemoStore(store: DemoStore | null) {
  if (!store) {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    return;
  }
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lang } = useI18n();

  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [isDemoSession, setIsDemoSession] = useState(false);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [customDepartments, setCustomDepartments] = useState<string[]>([]);
  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [individualEvaluations, setIndividualEvaluations] = useState<IndividualCVEvaluation[]>([]);
  const authInFlightRef = useRef(false);

  // Persist demo state whenever it mutates
  const persistDemo = useCallback(
    (patch: Partial<DemoStore>) => {
      if (!isDemoSession || !profile) return;
      const next: DemoStore = {
        role: profile.role,
        profile,
        company,
        jobs,
        applications,
        employees,
        customDepartments,
        reviews,
        individualEvaluations,
        ...patch,
      };
      writeDemoStore(next);
    },
    [
      isDemoSession,
      profile,
      company,
      jobs,
      applications,
      employees,
      customDepartments,
      reviews,
      individualEvaluations,
    ]
  );

  const loadSupabaseData = useCallback(async (prof: Profile) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setLoadingData(true);
    try {
      if (prof.role === 'company' && prof.company_id) {
        const [compRes, jobsRes, appsRes, empRes, revRes, deptRes] = await Promise.all([
          supabase.from('companies').select('*').eq('id', prof.company_id).maybeSingle(),
          supabase
            .from('jobs')
            .select('*')
            .eq('company_id', prof.company_id)
            .order('created_at', { ascending: false })
            .range(0, 99),
          supabase
            .from('applications')
            .select('*, jobs(id, title, department)')
            .eq('company_id', prof.company_id)
            .order('created_at', { ascending: false })
            .range(0, 199),
          supabase
            .from('employees')
            .select('*')
            .eq('company_id', prof.company_id)
            .order('created_at', { ascending: false })
            .range(0, 199),
          supabase
            .from('performance_reviews')
            .select('*')
            .eq('company_id', prof.company_id)
            .order('created_at', { ascending: false })
            .range(0, 299),
          supabase
            .from('company_departments')
            .select('name')
            .eq('company_id', prof.company_id)
            .order('name', { ascending: true }),
        ]);

        const firstErr =
          compRes.error ||
          jobsRes.error ||
          appsRes.error ||
          empRes.error ||
          revRes.error ||
          deptRes.error;
        if (firstErr) {
          throw firstErr;
        }

        setCompany((compRes.data as Company) || null);
        setJobs((jobsRes.data as Job[]) || []);
        setApplications((appsRes.data as Application[]) || []);
        setEmployees((empRes.data as Employee[]) || []);
        setReviews((revRes.data as PerformanceReview[]) || []);
        if (Array.isArray(deptRes.data)) {
          setCustomDepartments(
            deptRes.data.map((d: { name?: string }) => (d.name || '').trim()).filter(Boolean)
          );
        }
      } else if (prof.role === 'individual') {
        setCompany(null);
        const { data, error } = await supabase
          .from('individual_cv_evaluations')
          .select('*')
          .eq('user_id', prof.id)
          .order('created_at', { ascending: false })
          .range(0, 99);
        if (error) throw error;
        setIndividualEvaluations((data as IndividualCVEvaluation[]) || []);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  const hydrateFromSession = useCallback(async () => {
    try {
      const supabase = getSupabaseClient();
      if (!supabase) {
        const savedDemo = readDemoStore();
        if (savedDemo) {
          setIsDemoSession(true);
          setProfile(savedDemo.profile);
          setCompany(savedDemo.company);
          setJobs(savedDemo.jobs);
          setApplications(savedDemo.applications);
          setEmployees(savedDemo.employees);
          setCustomDepartments(savedDemo.customDepartments || []);
          setReviews(savedDemo.reviews);
          setIndividualEvaluations(savedDemo.individualEvaluations);
        }
        return;
      }

      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        const savedDemo = readDemoStore();
        if (savedDemo) {
          setIsDemoSession(true);
          setProfile(savedDemo.profile);
          setCompany(savedDemo.company);
          setJobs(savedDemo.jobs);
          setApplications(savedDemo.applications);
          setEmployees(savedDemo.employees);
          setCustomDepartments(savedDemo.customDepartments || []);
          setReviews(savedDemo.reviews);
          setIndividualEvaluations(savedDemo.individualEvaluations);
        } else {
          setProfile(null);
          setCompany(null);
        }
        return;
      }

      let { data: profData, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (!profErr && !profData) {
        const meta = (user.user_metadata || {}) as Record<string, string | undefined>;
        const rpcRes = await supabase.rpc('complete_onboarding', {
          p_full_name: meta.full_name || '',
          p_role: meta.role === 'company' ? 'company' : 'individual',
          p_company_name: meta.company_name || '',
          p_industry: meta.industry || '',
        });
        if (!rpcRes.error && rpcRes.data) {
          profData = rpcRes.data;
        }
      }

      if (profData) {
        setIsDemoSession(false);
        const prof = profData as Profile;
        setProfile(prof);
        await loadSupabaseData(prof);
      }
    } catch (err) {
      console.error('Session hydration failed:', err);
    } finally {
      setLoadingAuth(false);
    }
  }, [loadSupabaseData]);

  useEffect(() => {
    hydrateFromSession();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setIsDemoSession(false);
        setProfile(null);
        setCompany(null);
        setJobs([]);
        setApplications([]);
        setEmployees([]);
        setCustomDepartments([]);
        setReviews([]);
        setIndividualEvaluations([]);
      } else if (event === 'SIGNED_IN') {
        if (!authInFlightRef.current) {
          hydrateFromSession();
        }
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [hydrateFromSession]);

  const refreshData = useCallback(async () => {
    if (isDemoSession || !profile) return;
    await loadSupabaseData(profile);
  }, [isDemoSession, profile, loadSupabaseData]);

  const signIn = async (email: string, password: string, expectedRole?: AccountRole) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured. Use .env or Try Instant Demo below.');
    }

    authInFlightRef.current = true;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message || 'Authentication failed.');
      if (!data.user) throw new Error('Authentication failed.');

      let { data: profData, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profErr) throw new Error(profErr.message || 'Could not load user profile.');

      if (!profData) {
        const meta = (data.user.user_metadata || {}) as Record<string, string | undefined>;
        const { data: onboarded, error: onboardErr } = await supabase.rpc('complete_onboarding', {
          p_full_name: meta.full_name || '',
          p_role: meta.role === 'company' ? 'company' : 'individual',
          p_company_name: meta.company_name || '',
          p_industry: meta.industry || '',
        });
        if (onboardErr) throw new Error(onboardErr.message || 'Could not complete account setup.');
        profData = onboarded;
      }

      if (!profData) throw new Error('Profile not found. Please sign up first.');

      const prof = profData as Profile;
      if (expectedRole && prof.role !== expectedRole) {
        await supabase.auth.signOut({ scope: 'local' });
        throw new Error(
          prof.role === 'company' ? 'WRONG_ROLE_COMPANY' : 'WRONG_ROLE_INDIVIDUAL'
        );
      }

      writeDemoStore(null);
      setIsDemoSession(false);
      setProfile(prof);
      await loadSupabaseData(prof);
    } finally {
      authInFlightRef.current = false;
    }
  };

  const signUp = async (params: {
    email: string;
    password: string;
    fullName: string;
    role: AccountRole;
    companyName?: string;
    industry?: string;
  }) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured. Use .env or Try Instant Demo below.');
    }

    const redirectBase = (import.meta.env.VITE_WEB_APP_URL || 'http://localhost:5173').replace(
      /\/$/,
      ''
    );

    authInFlightRef.current = true;
    try {
      const { data, error } = await supabase.auth.signUp({
        email: params.email,
        password: params.password,
        options: {
          emailRedirectTo: `${redirectBase}/email-confirmed`,
          data: {
            full_name: params.fullName.trim(),
            role: params.role,
            company_name: params.companyName?.trim() || '',
            industry: params.industry?.trim() || '',
            preferred_language: lang,
          },
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error('Could not create user.');

      // If email confirmation is required by the Supabase project, session may be null
      if (!data.session) {
        return { needsConfirmation: true };
      }

      // Trigger on_auth_user_created provisions company & profile; fallback to RPC if needed
      let { data: profData, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profErr) throw profErr;

      if (!profData) {
        const { data: onboarded, error: onboardErr } = await supabase.rpc('complete_onboarding', {
          p_full_name: params.fullName.trim(),
          p_role: params.role,
          p_company_name: params.companyName?.trim() || '',
          p_industry: params.industry?.trim() || '',
        });
        if (onboardErr) throw onboardErr;
        profData = onboarded;
      }

      writeDemoStore(null);
      setIsDemoSession(false);
      const prof = profData as Profile;
      setProfile(prof);
      await loadSupabaseData(prof);
      return { needsConfirmation: false };
    } finally {
      authInFlightRef.current = false;
    }
  };

  const resetPassword = async (email: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured. Use Try Instant Demo below.');
    }
    const redirectBase = (import.meta.env.VITE_WEB_APP_URL || 'http://localhost:5173').replace(
      /\/$/,
      ''
    );
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${redirectBase}/reset-password`,
    });
    if (error) throw error;
  };

  const enterDemoMode = (role: AccountRole) => {
    const now = new Date().toISOString();
    const demoCompany: Company | null =
      role === 'company'
        ? {
            id: 'demo-company-001',
            name: 'NovaTech Labs',
            slug: 'novatech-labs',
            industry: 'Software & AI',
            website: 'https://novatech.example.com',
            created_at: now,
          }
        : null;

    const demoProfile: Profile = {
      id: role === 'company' ? 'demo-user-company' : 'demo-user-individual',
      email: role === 'company' ? 'hr@novatech.demo' : 'alex.rivera@demo.com',
      full_name: role === 'company' ? 'Nadia Al-Khatib' : 'Alex Rivera',
      role,
      company_id: demoCompany?.id ?? null,
      preferred_language: lang,
      preferred_theme: 'macos-indigo',
      created_at: now,
    };

    const snapshot =
      role === 'company' && demoCompany
        ? buildLocalDemoSnapshot(demoCompany.id, lang)
        : { jobs: [], applications: [], employees: [], reviews: [] };

    const store: DemoStore = {
      role,
      profile: demoProfile,
      company: demoCompany,
      jobs: snapshot.jobs,
      applications: snapshot.applications,
      employees: snapshot.employees,
      reviews: snapshot.reviews,
      individualEvaluations: [],
    };

    setIsDemoSession(true);
    setProfile(store.profile);
    setCompany(store.company);
    setJobs(store.jobs);
    setApplications(store.applications);
    setEmployees(store.employees);
    setCustomDepartments([]);
    setReviews(store.reviews);
    setIndividualEvaluations(store.individualEvaluations);
    writeDemoStore(store);
  };

  const signOut = async () => {
    const supabase = getSupabaseClient();
    try {
      if (supabase && !isDemoSession) {
        await supabase.auth.signOut({ scope: 'local' });
      }
    } catch {
      // Always clear local session even if network signOut fails
    } finally {
      writeDemoStore(null);
      setIsDemoSession(false);
      setProfile(null);
      setCompany(null);
      setJobs([]);
      setApplications([]);
      setEmployees([]);
      setCustomDepartments([]);
      setReviews([]);
      setIndividualEvaluations([]);
    }
  };

  const createJob = async (input: {
    title: string;
    department: string;
    location: string;
    employment_type: string;
    description: string;
    requirements: string;
  }) => {
    if (!company) return;

    if (isDemoSession) {
      const created: Job = {
        id: `job-${Date.now()}`,
        company_id: company.id,
        ...input,
        is_active: true,
        created_at: new Date().toISOString(),
      };
      const next = [created, ...jobs];
      setJobs(next);
      persistDemo({ jobs: next });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('jobs')
      .insert({
        company_id: company.id,
        ...input,
        is_active: true,
      })
      .select('*')
      .single();
    if (error) throw error;
    setJobs((prev) => [data as Job, ...prev]);
  };

  const toggleJobActive = async (job: Job) => {
    const nextVal = !job.is_active;
    if (isDemoSession) {
      const next = jobs.map((j) => (j.id === job.id ? { ...j, is_active: nextVal } : j));
      setJobs(next);
      persistDemo({ jobs: next });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('jobs').update({ is_active: nextVal }).eq('id', job.id);
    if (error) throw error;
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, is_active: nextVal } : j)));
  };

  const deleteJob = async (jobId: string) => {
    if (isDemoSession) {
      const next = jobs.filter((j) => j.id !== jobId);
      setJobs(next);
      persistDemo({ jobs: next });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('jobs').delete().eq('id', jobId);
    if (error) throw error;
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
  };

  const addLocalApplication = async (input: {
    job_id: string | null;
    candidate_name: string;
    candidate_email: string;
    cv_filename: string;
    cv_text: string;
  }) => {
    if (!company) return;
    const matchedJob = jobs.find((j) => j.id === input.job_id) || null;

    if (isDemoSession) {
      const created: Application = {
        id: `app-${Date.now()}`,
        company_id: company.id,
        job_id: input.job_id,
        candidate_name: input.candidate_name,
        candidate_email: input.candidate_email,
        cv_filename: input.cv_filename,
        cv_text: input.cv_text,
        status: 'new',
        ai_score: null,
        ai_summary: null,
        ai_strengths: [],
        ai_weaknesses: [],
        ai_analyzed_at: null,
        created_at: new Date().toISOString(),
        jobs: matchedJob
          ? { id: matchedJob.id, title: matchedJob.title, department: matchedJob.department }
          : null,
      };
      const next = [created, ...applications];
      setApplications(next);
      persistDemo({ applications: next });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('applications')
      .insert({
        company_id: company.id,
        job_id: input.job_id,
        candidate_name: input.candidate_name,
        candidate_email: input.candidate_email,
        cv_filename: input.cv_filename,
        cv_text: input.cv_text,
        status: 'new',
      })
      .select('*, jobs(id, title, department)')
      .single();
    if (error) throw error;
    setApplications((prev) => [data as Application, ...prev]);
  };

  const analyzeApplicationWithAI = async (app: Application) => {
    const job = jobs.find((j) => j.id === app.job_id);
    const result = await analyzeCandidateCV({
      cvText: app.cv_text,
      jobTitle: job?.title || 'General Role',
      jobDescription: job?.description || 'Evaluate overall candidate strength and professionalism.',
      jobRequirements: job?.requirements || '',
      language: lang,
    });

    const patch = {
      ai_score: result.score,
      ai_summary: result.summary,
      ai_strengths: result.strengths,
      ai_weaknesses: result.weaknesses,
      ai_rubric: result.rubric ?? null,
      ai_analyzed_at: new Date().toISOString(),
      status: app.status === 'new' ? ('reviewed' as const) : app.status,
    };

    if (isDemoSession) {
      const next = applications.map((item) => (item.id === app.id ? { ...item, ...patch } : item));
      setApplications(next);
      persistDemo({ applications: next });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('applications').update(patch).eq('id', app.id);
    if (error) throw error;
    setApplications((prev) => prev.map((item) => (item.id === app.id ? { ...item, ...patch } : item)));
  };

  const analyzeAllUnscored = async () => {
    const unscored = applications.filter((a) => a.ai_score === null);
    if (unscored.length === 0) return;

    if (isDemoSession) {
      let working = [...applications];
      for (const app of unscored) {
        const job = jobs.find((j) => j.id === app.job_id);
        const result = await analyzeCandidateCV({
          cvText: app.cv_text,
          jobTitle: job?.title || 'General Role',
          jobDescription:
            job?.description || 'Evaluate overall candidate strength and professionalism.',
          jobRequirements: job?.requirements || '',
          language: lang,
        });
        const patch = {
          ai_score: result.score,
          ai_summary: result.summary,
          ai_strengths: result.strengths,
          ai_weaknesses: result.weaknesses,
          ai_rubric: result.rubric ?? null,
          ai_analyzed_at: new Date().toISOString(),
          status: app.status === 'new' ? ('reviewed' as const) : app.status,
        };
        working = working.map((item) => (item.id === app.id ? { ...item, ...patch } : item));
        setApplications(working);
      }
      persistDemo({ applications: working });
      return;
    }

    for (const app of unscored) {
      await analyzeApplicationWithAI(app);
    }
  };

  const updateApplicationStatus = async (appId: string, status: ApplicationStatus) => {
    if (isDemoSession) {
      const next = applications.map((a) => (a.id === appId ? { ...a, status } : a));
      setApplications(next);
      persistDemo({ applications: next });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('applications').update({ status }).eq('id', appId);
    if (error) throw error;
    setApplications((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
  };

  const saveRecruiterNotes = async (appId: string, notes: string) => {
    const cleaned = notes.trim();
    if (isDemoSession) {
      const next = applications.map((a) =>
        a.id === appId ? { ...a, recruiter_notes: cleaned } : a
      );
      setApplications(next);
      persistDemo({ applications: next });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from('applications')
      .update({ recruiter_notes: cleaned })
      .eq('id', appId);
    if (error) throw error;
    setApplications((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, recruiter_notes: cleaned } : a))
    );
  };

  const generateCandidateInterviewQuestions = async (
    app: Application
  ): Promise<InterviewQuestionItem[]> => {
    const job = jobs.find((j) => j.id === app.job_id);
    const questions = await generateInterviewQuestions({
      cvText: app.cv_text,
      jobTitle: job?.title || app.jobs?.title || 'Role',
      weaknesses: app.ai_weaknesses || [],
      language: lang,
    });

    if (isDemoSession) {
      const next = applications.map((a) =>
        a.id === app.id ? { ...a, interview_questions: questions } : a
      );
      setApplications(next);
      persistDemo({ applications: next });
      return questions;
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from('applications')
        .update({ interview_questions: questions })
        .eq('id', app.id);
      if (error) throw error;
    }
    setApplications((prev) =>
      prev.map((a) => (a.id === app.id ? { ...a, interview_questions: questions } : a))
    );
    return questions;
  };

  const hireApplication = async (app: Application) => {
    if (!company) return;
    const matchedJob = jobs.find((j) => j.id === app.job_id);
    const now = new Date().toISOString();

    if (isDemoSession) {
      const nextApps = applications.map((a) => (a.id === app.id ? { ...a, status: 'hired' as const } : a));
      const alreadyExists = employees.some((e) => e.application_id === app.id || e.email === app.candidate_email);
      const nextEmps = alreadyExists
        ? employees
        : [
            {
              id: `emp-${Date.now()}`,
              company_id: company.id,
              application_id: app.id,
              full_name: app.candidate_name,
              email: app.candidate_email,
              role_title: matchedJob?.title || 'Team Member',
              department: matchedJob?.department || 'General',
              hired_at: now,
              status: 'active' as const,
              created_at: now,
            },
            ...employees,
          ];
      setApplications(nextApps);
      setEmployees(nextEmps);
      persistDemo({ applications: nextApps, employees: nextEmps });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { data: empData, error: rpcErr } = await supabase.rpc('hire_application', {
      p_application_id: app.id,
    });
    if (rpcErr) throw rpcErr;

    const hiredEmployee = empData as Employee;
    setApplications((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: 'hired' } : a)));
    setEmployees((prev) =>
      prev.some((e) => e.id === hiredEmployee.id) ? prev : [hiredEmployee, ...prev]
    );
  };

  const addEmployee = async (input: {
    full_name: string;
    email: string;
    role_title: string;
    department: string;
  }) => {
    if (!company) return;
    const now = new Date().toISOString();

    if (isDemoSession) {
      const created: Employee = {
        id: `emp-${Date.now()}`,
        company_id: company.id,
        application_id: null,
        ...input,
        hired_at: now,
        status: 'active',
        created_at: now,
      };
      const next = [created, ...employees];
      setEmployees(next);
      persistDemo({ employees: next });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('employees')
      .insert({
        company_id: company.id,
        ...input,
        hired_at: now,
        status: 'active',
      })
      .select('*')
      .single();
    if (error) throw error;
    setEmployees((prev) => [data as Employee, ...prev]);
  };

  const addDepartment = async (rawName: string) => {
    const clean = rawName.trim();
    if (!clean || !company) return;

    if (!isDemoSession) {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('company_departments')
        .upsert({ company_id: company.id, name: clean }, { onConflict: 'company_id,name' });
      if (error) throw error;
    }

    const nextDepts = customDepartments.includes(clean)
      ? customDepartments
      : [...customDepartments, clean];
    setCustomDepartments(nextDepts);
    if (isDemoSession) {
      persistDemo({ customDepartments: nextDepts });
    }
  };

  const renameDepartment = async (oldName: string, rawNewName: string) => {
    const nextName = rawNewName.trim();
    if (!nextName || !company || oldName === nextName) return;

    if (!isDemoSession) {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase.rpc('rename_company_department', {
        p_old_name: oldName,
        p_new_name: nextName,
      });
      if (error) throw error;
    }

    const filteredDepts = customDepartments.filter((d) => d !== oldName);
    const nextDepts = filteredDepts.includes(nextName)
      ? filteredDepts
      : [...filteredDepts, nextName];
    setCustomDepartments(nextDepts);
    const nextEmployees = employees.map((e) =>
      e.department === oldName ? { ...e, department: nextName } : e
    );
    const nextJobs = jobs.map((j) =>
      j.department === oldName ? { ...j, department: nextName } : j
    );
    setEmployees(nextEmployees);
    setJobs(nextJobs);

    if (isDemoSession) {
      persistDemo({ customDepartments: nextDepts, employees: nextEmployees, jobs: nextJobs });
    }
  };

  const deleteDepartment = async (name: string) => {
    if (!company || !name) return;
    const fallbackDept = 'General';

    if (!isDemoSession) {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const [delDeptRes, updEmpRes, updJobRes] = await Promise.all([
        supabase
          .from('company_departments')
          .delete()
          .eq('company_id', company.id)
          .eq('name', name),
        supabase
          .from('employees')
          .update({ department: fallbackDept })
          .eq('company_id', company.id)
          .eq('department', name),
        supabase
          .from('jobs')
          .update({ department: fallbackDept })
          .eq('company_id', company.id)
          .eq('department', name),
      ]);
      const err = delDeptRes.error || updEmpRes.error || updJobRes.error;
      if (err) throw err;
    }

    const nextDepts = customDepartments.filter((d) => d !== name);
    setCustomDepartments(nextDepts);
    const nextEmployees = employees.map((e) =>
      e.department === name ? { ...e, department: fallbackDept } : e
    );
    const nextJobs = jobs.map((j) =>
      j.department === name ? { ...j, department: fallbackDept } : j
    );
    setEmployees(nextEmployees);
    setJobs(nextJobs);

    if (isDemoSession) {
      persistDemo({ customDepartments: nextDepts, employees: nextEmployees, jobs: nextJobs });
    }
  };

  const departments = React.useMemo(() => {
    const set = new Set<string>();
    customDepartments.forEach((d) => {
      if (d.trim()) set.add(d.trim());
    });
    employees.forEach((e) => {
      if (e.department?.trim()) set.add(e.department.trim());
    });
    jobs.forEach((j) => {
      if (j.department?.trim()) set.add(j.department.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [customDepartments, employees, jobs]);

  const savePerformanceReview = async (input: {
    employee_id: string;
    period_label: string;
    kpi_score: number;
    commitment_score: number;
    teamwork_score: number;
    initiative_score: number;
    notes: string;
    ai_recommendation?: string | null;
  }): Promise<PerformanceReview> => {
    if (!company) throw new Error('No active company');

    const overall = Number(
      (
        (input.kpi_score +
          input.commitment_score +
          input.teamwork_score +
          input.initiative_score) /
        4
      ).toFixed(2)
    );

    if (isDemoSession) {
      const created: PerformanceReview = {
        id: `rev-${Date.now()}`,
        company_id: company.id,
        employee_id: input.employee_id,
        period_label: input.period_label,
        kpi_score: input.kpi_score,
        commitment_score: input.commitment_score,
        teamwork_score: input.teamwork_score,
        initiative_score: input.initiative_score,
        overall_score: overall,
        notes: input.notes,
        ai_recommendation: input.ai_recommendation ?? null,
        created_at: new Date().toISOString(),
      };
      const next = [created, ...reviews];
      setReviews(next);
      persistDemo({ reviews: next });
      return created;
    }

    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase client unavailable');
    const { data, error } = await supabase
      .from('performance_reviews')
      .insert({
        company_id: company.id,
        employee_id: input.employee_id,
        period_label: input.period_label,
        kpi_score: input.kpi_score,
        commitment_score: input.commitment_score,
        teamwork_score: input.teamwork_score,
        initiative_score: input.initiative_score,
        notes: input.notes,
        ai_recommendation: input.ai_recommendation ?? null,
      })
      .select('*')
      .single();
    if (error) throw error;
    const saved = data as PerformanceReview;
    setReviews((prev) => [saved, ...prev]);
    return saved;
  };

  const generateReviewAIAdvice = async (params: {
    employee: Employee;
    scores: { kpi: number; commitment: number; teamwork: number; initiative: number };
    notes: string;
    reviewId?: string;
  }) => {
    const advice = await generatePerformanceRecommendation({
      employeeName: params.employee.full_name,
      roleTitle: params.employee.role_title,
      scores: params.scores,
      notes: params.notes,
      language: lang,
    });

    if (params.reviewId) {
      if (isDemoSession) {
        const next = reviews.map((r) =>
          r.id === params.reviewId ? { ...r, ai_recommendation: advice } : r
        );
        setReviews(next);
        persistDemo({ reviews: next });
      } else {
        const supabase = getSupabaseClient();
        if (supabase) {
          const { error } = await supabase
            .from('performance_reviews')
            .update({ ai_recommendation: advice })
            .eq('id', params.reviewId);
          if (error) throw error;
          setReviews((prev) =>
            prev.map((r) => (r.id === params.reviewId ? { ...r, ai_recommendation: advice } : r))
          );
        }
      }
    }

    return advice;
  };

  const runIndividualEvaluation = async (input: {
    target_role: string;
    job_description: string;
    cv_filename: string;
    cv_text: string;
  }): Promise<IndividualCVEvaluation> => {
    if (!profile) throw new Error('Not signed in');

    const result = await evaluateIndividualCV({
      cvText: input.cv_text,
      targetRole: input.target_role,
      jobDescription: input.job_description,
      language: lang,
    });

    if (isDemoSession) {
      const created: IndividualCVEvaluation = {
        id: `ind-${Date.now()}`,
        user_id: profile.id,
        target_role: input.target_role,
        job_description: input.job_description,
        cv_filename: input.cv_filename,
        cv_text: input.cv_text,
        ats_score: result.atsScore,
        summary: result.summary,
        strengths: result.strengths,
        gaps: result.gaps,
        tips: result.tips,
        rubric: result.rubric ?? null,
        created_at: new Date().toISOString(),
      };
      const next = [created, ...individualEvaluations];
      setIndividualEvaluations(next);
      persistDemo({ individualEvaluations: next });
      return created;
    }

    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase client unavailable');

    const { data, error } = await supabase
      .from('individual_cv_evaluations')
      .insert({
        user_id: profile.id,
        target_role: input.target_role,
        job_description: input.job_description,
        cv_filename: input.cv_filename,
        cv_text: input.cv_text,
        ats_score: result.atsScore,
        summary: result.summary,
        strengths: result.strengths,
        gaps: result.gaps,
        tips: result.tips,
        rubric: result.rubric ?? null,
      })
      .select('*')
      .single();
    if (error) throw error;
    const saved = data as IndividualCVEvaluation;
    setIndividualEvaluations((prev) => [saved, ...prev]);
    return saved;
  };

  const deleteIndividualEvaluation = async (id: string) => {
    if (isDemoSession) {
      const next = individualEvaluations.filter((e) => e.id !== id);
      setIndividualEvaluations(next);
      persistDemo({ individualEvaluations: next });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('individual_cv_evaluations').delete().eq('id', id);
    if (error) throw error;
    setIndividualEvaluations((prev) => prev.filter((e) => e.id !== id));
  };

  const updateCompanyProfile = async (input: { name: string; industry: string }) => {
    if (!company) return;
    const nextName = input.name.trim();
    if (!nextName) return;
    const nextIndustry = input.industry.trim();

    if (isDemoSession) {
      const updated = { ...company, name: nextName, industry: nextIndustry };
      setCompany(updated);
      persistDemo({ company: updated });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from('companies')
      .update({ name: nextName, industry: nextIndustry })
      .eq('id', company.id)
      .select('*')
      .single();

    if (error) throw error;
    setCompany(data as Company);
  };

  const loadDemoData = async () => {
    if (!company) return;

    if (isDemoSession) {
      const snap = buildLocalDemoSnapshot(company.id, lang);
      const nextJobs = [...snap.jobs, ...jobs];
      const nextApps = [...snap.applications, ...applications];
      const nextEmps = [...snap.employees, ...employees];
      const nextRevs = [...snap.reviews, ...reviews];
      setJobs(nextJobs);
      setApplications(nextApps);
      setEmployees(nextEmps);
      setReviews(nextRevs);
      persistDemo({
        jobs: nextJobs,
        applications: nextApps,
        employees: nextEmps,
        reviews: nextRevs,
      });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const seed = buildDemoSeedData(company.id, lang);

    // 1. Insert jobs
    const { data: insertedJobs, error: jobErr } = await supabase
      .from('jobs')
      .insert(seed.jobs)
      .select('*');
    if (jobErr) throw jobErr;

    const createdJobs = (insertedJobs as Job[]) || [];

    // 2. Insert applications mapped to created jobs
    const appRows = seed.applications.map((a) => ({
      company_id: company.id,
      job_id: createdJobs[a.jobIndex]?.id ?? null,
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
      ai_analyzed_at: a.ai_score !== null ? new Date().toISOString() : null,
    }));

    const { error: appErr } = await supabase.from('applications').insert(appRows);
    if (appErr) throw appErr;

    // 3. Batch insert non-duplicate employees and their performance reviews
    const existingEmails = new Set(employees.map((e) => e.email.trim().toLowerCase()));
    const newSeedEmployees = seed.employees.filter(
      (emp) => !existingEmails.has(emp.email.trim().toLowerCase())
    );

    if (newSeedEmployees.length > 0) {
      const empRows = newSeedEmployees.map((emp) => ({
        company_id: company.id,
        full_name: emp.full_name,
        email: emp.email,
        role_title: emp.role_title,
        department: emp.department,
        hired_at: emp.hired_at,
        status: emp.status,
      }));

      const { data: insertedEmps, error: empErr } = await supabase
        .from('employees')
        .insert(empRows)
        .select('*');
      if (empErr) throw empErr;

      const createdEmps = (insertedEmps as Employee[]) || [];
      const reviewRows = createdEmps
        .map((emp, idx) => {
          const seedEmp = newSeedEmployees[idx];
          if (!seedEmp) return null;
          return {
            company_id: company.id,
            employee_id: emp.id,
            ...seedEmp.review,
          };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      if (reviewRows.length > 0) {
        const { error: revErr } = await supabase.from('performance_reviews').insert(reviewRows);
        if (revErr) throw revErr;
      }
    }

    if (profile) {
      await loadSupabaseData(profile);
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        loadingAuth,
        loadingData,
        isDemoSession,
        profile,
        company,
        jobs,
        applications,
        employees,
        departments,
        reviews,
        individualEvaluations,
        signIn,
        signUp,
        resetPassword,
        enterDemoMode,
        signOut,
        refreshData,
        createJob,
        toggleJobActive,
        deleteJob,
        addLocalApplication,
        analyzeApplicationWithAI,
        analyzeAllUnscored,
        updateApplicationStatus,
        saveRecruiterNotes,
        generateCandidateInterviewQuestions,
        hireApplication,
        addEmployee,
        addDepartment,
        renameDepartment,
        deleteDepartment,
        savePerformanceReview,
        generateReviewAIAdvice,
        runIndividualEvaluation,
        deleteIndividualEvaluation,
        updateCompanyProfile,
        loadDemoData,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within WorkspaceProvider');
  }
  return ctx;
}
