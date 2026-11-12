// Centralized Type Definitions matching Backend API Contracts

export type UserRole = 'admin' | 'mahasiswa' | 'umum' | 'student';
export type UserStatus = 'active' | 'suspended';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  must_change_password: boolean;
  created_at: string;
  profile?: StudentProfile | null;
  student_profile?: StudentProfile | null;
  services_access?: {
    spss: boolean;
    nvivo: boolean;
  };
}

export interface ServiceAccessUser {
  user_id: string;
  email: string;
  role: string;
  status: string;
  identifier: string | null;
  full_name: string | null;
  institution: string | null;
  can_access_spss: boolean;
  can_access_nvivo: boolean;
  granted_at: string | null;
}

export interface StudentProfile {
  id: string;
  user_id: string;
  identifier: string; // NIM atau Nomor Peserta
  full_name: string;
  email?: string;
  institution?: string;
  phone?: string;
  role?: UserRole;
  created_at: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    role: UserRole;
    must_change_password: boolean;
    student_profile?: StudentProfile | null;
    services_access?: {
      spss: boolean;
      nvivo: boolean;
    };
  };
  expires_at: string;
}

export interface ExamCategory {
  id: string;
  name: string;
  code: string;
  description?: string;
  created_at: string;
  question_count?: number;
  active_question_count?: number;
  total_question_count?: number;
  all_years_active_count?: number;
}

export type ExamStatus = 'draft' | 'active' | 'archived';

export interface ExamQuestionRule {
  id: string;
  exam_id: string;
  category_id: string;
  category_name?: string;
  category_code?: string;
  question_count: number;
  selected_question_ids?: string[] | null;
}

export interface Exam {
  id: string;
  title: string;
  code: string;
  description?: string;
  year?: number | string;
  passing_score: number;
  duration_minutes: number;
  status: ExamStatus;
  created_at: string;
  rules?: ExamQuestionRule[];
  total_questions?: number;
  question_count?: number;
  total_rules_count?: number | string;
  session_count?: number | string;
  shuffle_questions?: boolean;
  shuffle_options?: boolean;
}

export type SessionStatus = 'scheduled' | 'active' | 'completed' | 'cancelled' | 'draft';

export interface ExamSession {
  id: string;
  exam_id: string;
  code: string;
  name: string;
  starts_at: string;
  ends_at: string;
  status: SessionStatus;
  exam_title?: string;
  exam_code?: string;
  exam_year?: number | string;
  passing_score?: number;
  duration_minutes?: number;
  capacity?: number | null;
  question_year?: number | string | null;
  has_access_code?: boolean;
  enrolled_count?: number;
  completed_count?: number;
  created_at: string;
}

export interface CandidateStudent {
  identifier: string;
  full_name: string;
  institution: string | null;
  role?: string;
  email: string;
  status:
    | 'available'
    | 'already_enrolled'
    | 'enrolled_other_session'
    | 'schedule_overlap'
    | 'already_passed'
    | 'quota_exceeded'
    | 'suspended';
  status_reason: string;
  is_eligible: boolean;
  other_session_name?: string | null;
}

export interface CandidateResponse {
  session: {
    id: string;
    name: string;
    code: string;
    starts_at: string;
    ends_at: string;
    capacity: number;
    current_enrolled: number;
    remaining_slots: number;
  };
  candidates: CandidateStudent[];
  stats: {
    total_students: number;
    available_count: number;
    enrolled_this_session: number;
    enrolled_other_session: number;
    ineligible_count: number;
  };
}

export interface SessionEnrollment {
  id: string;
  session_id: string;
  student_id: string;
  enrolled_at: string;
  identifier?: string;
  full_name?: string;
  role?: string;
  email?: string;
  institution?: string;
  initial_password?: string;
  attempt_status?: string;
  score?: number;
}

export interface QuestionOption {
  id: string;
  label: string; // 'A', 'B', 'C', 'D', 'E'
  text: string;
  is_correct?: boolean;
}

export interface QuestionVersion {
  id: string;
  question_id: string;
  version_number: number;
  stem: string;
  weight: number;
  created_at: string;
  options: QuestionOption[];
}

export interface Question {
  status?: 'draft' | 'active' | 'archived';
  id: string;
  code?: string;
  category_id: string;
  category_name?: string;
  category_code?: string;
  difficulty?: string | number;
  current_version_id?: string;
  version_id?: string;
  version_number?: number;
  version_no?: number;
  stem?: string;
  weight?: number;
  year?: number | string;
  explanation?: string | null;
  options?: QuestionOption[];
  created_at: string;
}

export type AttemptStatus = 'in_progress' | 'submitted' | 'auto_submitted' | 'timed_out' | 'void';

export interface AttemptQuestionItem {
  id: string; // attempt_question_id
  question_version_id: string;
  order_seq: number;
  stem: string;
  weight: number;
  category_name?: string;
  selected_option_id?: string | null;
  is_doubtful?: boolean; // Flag ragu-ragu
  options: {
    id: string;
    label: string;
    text: string;
  }[];
}

export interface StartAttemptResponse {
  attempt_id: string;
  token?: string;
  started_at: string;
  duration_minutes: number;
  time_remaining_seconds: number;
  questions: AttemptQuestionItem[];
}

export interface AttemptDetail {
  id: string;
  session_id: string;
  result_id?: string;
  exam_title?: string;
  status: AttemptStatus;
  started_at: string;
  submitted_at?: string;
  duration_minutes: number;
  time_remaining_seconds: number;
  questions: AttemptQuestionItem[];
}

export interface ExamResult {
  id: string;
  attempt_id: string;
  session_id: string;
  session_name: string;
  exam_title: string;
  identifier: string;
  student_name?: string;
  full_name?: string;
  email?: string;
  institution?: string;
  raw_score: number;
  max_score: number;
  score: number;
  passed: boolean;
  passing_score: number;
  status: 'draft' | 'published' | 'pending_publication';
  published_at?: string;
  submitted_at?: string;
  created_at: string;
  certificate_id?: string;
  certificate_no?: string;
  has_appeal?: boolean;
  appeal_status?: string;
  appeal_message?: string;
  appeal_response?: string;
}

export interface ResultDetail extends ExamResult {
  breakdown?: {
    category_id: string;
    category_name: string;
    total_questions: number;
    correct_count: number;
    score: number;
  }[];
  questions_feedback?: {
    order_seq: number;
    stem: string;
    selected_option_label?: string;
    is_correct?: boolean;
    is_annulled?: boolean;
  }[];
  answers?: Array<{
    position: number;
    stem: string;
    weight: number;
    explanation?: string;
    selected_option_id?: string | null;
    is_correct?: boolean;
    points_awarded?: number;
    answered_at?: string;
    selected_label?: string;
    selected_text?: string;
    correct_label?: string;
    correct_text?: string;
  }>;
}

export interface Certificate {
  id: string;
  result_id: string;
  certificate_no: string;
  verification_code: string;
  status: 'valid' | 'revoked';
  issued_at: string;
  revoked_at?: string;
  revoked_reason?: string;
  student_name?: string;
  full_name?: string;
  identifier: string;
  institution?: string;
  exam_title: string;
  score: number;
  qr_code_url?: string;
}

export interface VerifyCertificateResponse {
  is_valid: boolean;
  certificate_no: string;
  verification_code: string;
  status: 'valid' | 'revoked';
  issued_at: string;
  revoked_at?: string;
  revoked_reason?: string;
  recipient: {
    name: string;
    identifier: string;
    institution: string;
  };
  exam: {
    title: string;
    score: number;
    passed: boolean;
  };
}

export interface Appeal {
  id: string;
  result_id: string;
  student_id: string;
  student_name?: string;
  full_name?: string;
  identifier?: string;
  exam_title?: string;
  reason?: string;
  message?: string;
  status: 'pending' | 'open' | 'approved' | 'accepted' | 'rejected';
  admin_notes?: string;
  response?: string;
  resolved_at?: string;
  responded_at?: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success';
  is_read: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string;
  actor_email?: string;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  ip_address?: string;
  reason?: string;
  before_data?: any;
  after_data?: any;
  created_at: string;
}

export interface ApiErrorResponse {
  message?: string;
  error?: {
    code?: string;
    message?: string;
    details?: any;
  } | string;
}

export interface PaginationMeta {
  total: number;
  limit: number;
  offset: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface SmtpSettings {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass?: string;
  from_name: string;
  from_email: string;
  reply_to?: string;
  rate_limit_per_minute: number;
  delay_between_emails_ms: number;
  is_configured?: boolean;
}

export interface EmailOutboxItem {
  id: string;
  certificate_id: string;
  recipient_email: string;
  recipient_name: string;
  subject: string;
  status: 'pending' | 'sending' | 'sent' | 'failed';
  attempts: number;
  max_attempts: number;
  last_error?: string | null;
  next_retry_at: string;
  sent_at?: string | null;
  created_at: string;
  certificate_no?: string;
  identifier?: string;
}

export interface EmailOutboxStats {
  pending_count: string | number;
  sending_count: string | number;
  sent_count: string | number;
  failed_count: string | number;
  total_count: string | number;
  sent_last_24h?: string | number;
  circuit_breaker?: {
    active: boolean;
    remainingSeconds: number;
    reason: string | null;
  };
}


// ==========================================
// SISTEM & LAYANAN (POLICY BRIEF, NVIVO, SPSS)
// ==========================================

export interface PolicyBrief {
  id: string;
  title: string;
  sector: string;
  authors: string;
  institution: string;
  target_stakeholder: string;
  executive_summary: string;
  problem_statement?: string;
  policy_options?: string;
  recommendations: string;
  file_name: string;
  file_data?: string;
  file_size_bytes: number;
  created_at: string;
  updated_at: string;
}

export interface NvivoResource {
  id: string;
  title: string;
  category: string;
  description: string;
  file_name: string;
  file_data?: string;
  file_size_bytes: number;
  created_at: string;
  updated_at: string;
}

export interface SpssQuestion {
  id: string;
  code: string;
  text: string;
}

export interface SpssRespondentRow {
  id: string;
  values: Record<string, number>;
}

export interface SpssPractice {
  id: string;
  user_id: string | null;
  title: string;
  description?: string;
  variable_name?: string;
  scale_min: number;
  scale_max: number;
  scale_labels: Record<string, string>;
  questions: SpssQuestion[];
  respondents_data: SpssRespondentRow[];
  is_template: boolean;
  question_count?: number;
  respondent_count?: number;
  user_email?: string;
  full_name?: string;
  identifier?: string;
  created_at: string;
  updated_at: string;
}

export interface NvivoQuestionItem {
  id: string;
  code: string;
  question: string;
  objective?: string;
  target_nodes?: string[];
}

export interface NvivoNodeItem {
  id: string;
  code: string;
  name: string;
  description: string;
  color?: string;
}

export interface NvivoInformantItem {
  id: string;
  name: string;
  role: string;
  institution?: string;
  answers: Record<string, string>;
}

export interface NvivoPractice {
  id: string;
  user_id: string | null;
  title: string;
  research_topic: string;
  description?: string;
  target_informants?: string;
  questions: NvivoQuestionItem[];
  nodes: NvivoNodeItem[];
  informants: NvivoInformantItem[];
  is_template: boolean;
  question_count?: number;
  informant_count?: number;
  node_count?: number;
  user_email?: string;
  full_name?: string;
  identifier?: string;
  created_at: string;
  updated_at: string;
}

export interface Thesis {
  id: string;
  title: string;
  author_name: string;
  identifier?: string | null;
  department: string;
  degree: 'S1';
  year: number;
  abstract?: string | null;
  advisor?: string | null;
  keywords?: string | null;
  file_name: string;
  file_data?: string | null;
  file_size_bytes: number;
  file_format: string;
  created_at: string;
  updated_at: string;
}

export interface ThesisStats {
  total: number;
  total_s1: number;
  departments: { department: string; count: number }[];
  years: number[];
  cohorts?: string[];
}
