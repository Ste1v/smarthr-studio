export type Language = 'en' | 'tr' | 'ar';
export type ThemeId = 'macos-indigo' | 'emerald-navy';
export type ColorMode = 'light' | 'dark';
export type AccountRole = 'company' | 'individual';
export type ApplicationStatus = 'new' | 'reviewed' | 'shortlisted' | 'hired' | 'rejected';

/**
 * 5-Pillar Weighted ATS Rubric (Total = 100 pts)
 * - skills: 0..40 (Technical & Core Skills Match)
 * - experience: 0..25 (Years & Seniority Relevance)
 * - impact: 0..15 (Quantified Achievements & Business Impact)
 * - education: 0..10 (Education & Certifications)
 * - formatting: 0..10 (ATS Readability & Structure)
 */
export interface ATRubricBreakdown {
  skills: number;
  experience: number;
  impact: number;
  education: number;
  formatting: number;
  evidence?: string;
}

export interface InterviewQuestionItem {
  question: string;
  focus: string;
}

export interface CVRewriteResult {
  improvedSummary: string;
  improvedBullets: string[];
  isDemoFallback?: boolean;
}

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
  ai_rubric?: ATRubricBreakdown | null;
  recruiter_notes?: string | null;
  interview_questions?: InterviewQuestionItem[] | null;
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
  rubric?: ATRubricBreakdown | null;
  created_at: string;
}

export interface CVAnalysisResult {
  score: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  rubric?: ATRubricBreakdown;
  isDemoFallback?: boolean;
}

export interface IndividualEvaluationResult {
  atsScore: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  tips: string[];
  rubric?: ATRubricBreakdown;
  isDemoFallback?: boolean;
}
