export type Language = 'en' | 'tr' | 'ar';
export type ThemeId = 'macos-indigo' | 'emerald-navy';
export type AccountRole = 'company' | 'individual';
export type ApplicationStatus = 'new' | 'reviewed' | 'shortlisted' | 'hired' | 'rejected';

export interface Company {
  id: string;
  name: string;
  slug: string;
  industry?: string;
  website?: string;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: AccountRole;
  company_id: string | null;
  preferred_language: Language;
  preferred_theme: ThemeId;
  created_at: string;
}

export interface Job {
  id: string;
  company_id: string;
  title: string;
  department: string;
  location: string;
  employment_type: string;
  description: string;
  requirements: string;
  is_active: boolean;
  created_at: string;
  companies?: Pick<Company, 'id' | 'name' | 'slug' | 'industry'>;
}

export interface Application {
  id: string;
  company_id: string;
  job_id: string | null;
  candidate_name: string;
  candidate_email: string;
  candidate_phone?: string;
  cv_url?: string;
  cv_filename?: string;
  cv_text: string;
  cover_note?: string;
  status: ApplicationStatus;
  ai_score: number | null;
  ai_summary: string | null;
  ai_strengths: string[];
  ai_weaknesses: string[];
  ai_analyzed_at: string | null;
  created_at: string;
  jobs?: Pick<Job, 'id' | 'title' | 'department'> | null;
}

export interface Employee {
  id: string;
  company_id: string;
  application_id: string | null;
  full_name: string;
  email: string;
  role_title: string;
  department: string;
  hired_at: string;
  status: 'active' | 'inactive';
  created_at: string;
}

export interface PerformanceReview {
  id: string;
  company_id: string;
  employee_id: string;
  period_label: string;
  kpi_score: number;
  commitment_score: number;
  teamwork_score: number;
  initiative_score: number;
  overall_score: number;
  notes: string;
  ai_recommendation: string | null;
  created_at: string;
}

export interface IndividualCVEvaluation {
  id: string;
  user_id: string;
  target_role: string;
  job_description: string;
  cv_filename: string;
  cv_text: string;
  ats_score: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  tips: string[];
  created_at: string;
}

export interface CVAnalysisResult {
  score: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  isDemoFallback?: boolean;
}

export interface IndividualEvaluationResult {
  atsScore: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  tips: string[];
  isDemoFallback?: boolean;
}
