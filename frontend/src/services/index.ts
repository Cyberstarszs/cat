import apiClient, { API_BASE_URL } from './api';
import {
  User,
  LoginResponse,
  ExamCategory,
  Exam,
  ExamSession,
  SessionEnrollment,
  Question,
  StartAttemptResponse,
  AttemptDetail,
  ExamResult,
  ResultDetail,
  Certificate,
  VerifyCertificateResponse,
  Appeal,
  AuditLog,
  NotificationItem,
  StudentProfile,
  CandidateResponse,
  CandidateStudent,
  PaginatedResponse,
  SmtpSettings,
  EmailOutboxItem,
  EmailOutboxStats,
  PolicyBrief,
  NvivoResource,
  SpssPractice,
  NvivoPractice,
  ServiceAccessUser,
  Thesis,
  ThesisStats,
} from '../types';

// ==================== AUTH SERVICE ====================
export const authService = {
  async login(username: string, password: string): Promise<LoginResponse> {
    const res = await apiClient.post<LoginResponse>('/auth/login', { username, password });
    return res.data;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      localStorage.removeItem('cat_token');
      localStorage.removeItem('cat_user');
    }
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    try {
      await apiClient.post('/auth/change-password', {
        old_password: oldPassword,
        new_password: newPassword,
      });
    } catch (err: any) {
      if (err?.response?.status === 404) {
        await apiClient.post('/me/password', {
          old_password: oldPassword,
          new_password: newPassword,
        });
        return;
      }
      throw err;
    }
  },

  async dismissPasswordChange(): Promise<void> {
    try {
      await apiClient.post('/auth/dismiss-password-change');
    } catch {
      // Abaikan error agar navigasi user tetap berjalan normal
    }
  },

  async getMe(): Promise<{ user: User; profile?: StudentProfile | null }> {
    const res = await apiClient.get('/me');
    return res.data;
  },

  async updateProfile(data: { full_name?: string; phone?: string; institution?: string }): Promise<StudentProfile> {
    const res = await apiClient.patch('/me/profile', data);
    return res.data.profile;
  },
};

// ==================== EXAMS & CATEGORIES SERVICE ====================
export const examService = {
  async getCategories(params?: { year?: number | string }): Promise<ExamCategory[]> {
    const query = params?.year !== undefined && params.year !== null && String(params.year).trim() !== ''
      ? `?year=${encodeURIComponent(String(params.year).trim())}`
      : '';
    try {
      const res = await apiClient.get<{ data: ExamCategory[] }>(`/categories${query}`);
      return res.data.data;
    } catch (err: any) {
      if (err?.status === 404 || err?.response?.status === 404) {
        const res = await apiClient.get<{ data: ExamCategory[] }>(`/question-categories${query}`);
        return res.data.data;
      }
      throw err;
    }
  },

  async createCategory(data: { name: string; code: string; description?: string }): Promise<ExamCategory> {
    try {
      const res = await apiClient.post<{ category: ExamCategory }>('/categories', data);
      return res.data.category;
    } catch (err: any) {
      if (err?.status === 404 || err?.response?.status === 404) {
        const res = await apiClient.post<{ category: ExamCategory }>('/question-categories', data);
        return res.data.category;
      }
      throw err;
    }
  },

  async updateCategory(id: string, data: { name?: string; code?: string; description?: string }): Promise<ExamCategory> {
    try {
      const res = await apiClient.patch<{ category: ExamCategory }>(`/categories/${id}`, data);
      return res.data.category;
    } catch (err: any) {
      if (err?.status === 404 || err?.response?.status === 404) {
        const res = await apiClient.patch<{ category: ExamCategory }>(`/question-categories/${id}`, data);
        return res.data.category;
      }
      throw err;
    }
  },

  async deleteCategory(id: string): Promise<void> {
    try {
      await apiClient.delete(`/categories/${id}`);
    } catch (err: any) {
      if (err?.status === 404 || err?.response?.status === 404) {
        await apiClient.delete(`/question-categories/${id}`);
        return;
      }
      throw err;
    }
  },

  async getExams(): Promise<Exam[]> {
    const res = await apiClient.get<{ data: Exam[] }>('/exams');
    return res.data.data;
  },

  async getExamById(id: string): Promise<Exam> {
    const res = await apiClient.get<{ exam: Exam }>(`/exams/${id}`);
    return res.data.exam;
  },

  async createExam(data: {
    title: string;
    code: string;
    description?: string;
    year?: number | string;
    passing_score: number;
    duration_minutes?: number;
    rules?: { category_id: string; question_count: number }[];
  }): Promise<Exam> {
    const res = await apiClient.post<{ exam: Exam }>('/exams', data);
    return res.data.exam;
  },

  async updateExam(id: string, data: Partial<Exam>): Promise<Exam> {
    const res = await apiClient.patch<{ exam: Exam }>(`/exams/${id}`, data);
    return res.data.exam;
  },

  async deleteExam(id: string): Promise<void> {
    await apiClient.delete(`/exams/${id}`);
  },

  async copyExam(id: string): Promise<Exam> {
    const res = await apiClient.post<{ exam: Exam }>(`/exams/${id}/copy`);
    return res.data.exam;
  },

  async addRule(examId: string, categoryId: string, count: number, selectedQuestionIds?: string[] | null): Promise<void> {
    await apiClient.post(`/exams/${examId}/rules`, {
      category_id: categoryId,
      question_count: count,
      selected_question_ids: selectedQuestionIds && selectedQuestionIds.length > 0 ? selectedQuestionIds : null,
    });
  },

  async updateRule(examId: string, ruleId: string, count: number, selectedQuestionIds?: string[] | null): Promise<void> {
    const payload: { question_count: number; selected_question_ids?: string[] | null } = {
      question_count: count,
    };
    if (selectedQuestionIds !== undefined) {
      payload.selected_question_ids = selectedQuestionIds && selectedQuestionIds.length > 0 ? selectedQuestionIds : null;
    }
    await apiClient.patch(`/exams/${examId}/rules/${ruleId}`, payload);
  },

  async deleteRule(examId: string, ruleId: string): Promise<void> {
    await apiClient.delete(`/exams/${examId}/rules/${ruleId}`);
  },
};

// ==================== QUESTIONS SERVICE ====================
export const questionService = {
  async getQuestions(params?: { category_id?: string; search?: string; year?: number | string; status?: string; difficulty?: string | number; limit?: number; offset?: number }): Promise<Question[]> {
    const res = await apiClient.get<{ data: Question[] }>('/questions', { params });
    return res.data.data;
  },

  async getQuestionYears(): Promise<string[]> {
    const res = await apiClient.get<{ data: Array<number | string> }>('/questions/years');
    return (res.data.data || []).map((y) => String(y));
  },

  async getQuestionYearsDetailed(): Promise<Array<{ year: string; total_count: number; active_count: number }>> {
    const res = await apiClient.get<{ data: Array<number | string>; details?: Array<{ year: number | string; total_count: number; active_count: number }> }>('/questions/years');
    if (res.data.details && res.data.details.length > 0) {
      return res.data.details.map((d) => ({
        year: String(d.year),
        total_count: Number(d.total_count),
        active_count: Number(d.active_count),
      }));
    }
    return (res.data.data || []).map((y) => ({ year: String(y), total_count: 0, active_count: 0 }));
  },

  async getQuestionById(id: string): Promise<Question> {
    const res = await apiClient.get<{ question: Question }>(`/questions/${id}`);
    return res.data.question;
  },

  async createQuestion(data: {
    code: string;
    category_id: string;
    stem: string;
    weight: number;
    difficulty?: string | number;
    explanation?: string | null;
    year?: number | string;
    options: { label: string; text: string; is_correct: boolean }[];
  }): Promise<Question> {
    const res = await apiClient.post<{ question: Question }>('/questions', data);
    return res.data.question;
  },

  async createNewVersion(
    questionId: string,
    data: {
      stem: string;
      weight: number;
      difficulty?: string | number;
      explanation?: string | null;
      options: { label: string; text: string; is_correct: boolean }[];
    }
  ): Promise<void> {
    await apiClient.post(`/questions/${questionId}/versions`, data);
  },

  async updateQuestion(id: string, data: { status?: string; year?: number | string }): Promise<Question> {
    const res = await apiClient.patch<{ question: Question }>(`/questions/${id}`, data);
    return res.data.question;
  },

  async deleteQuestion(id: string): Promise<void> {
    await apiClient.delete(`/questions/${id}`);
  },

  async deleteQuestionsBulk(ids: string[]): Promise<{ count: number; message: string }> {
    const res = await apiClient.delete<{ count: number; message: string }>('/questions/bulk', {
      data: { ids },
    });
    return res.data;
  },

  async deleteQuestionsByYear(year: number | string): Promise<{ count: number; message: string }> {
    const res = await apiClient.delete<{ count: number; message: string }>(`/questions/year/${encodeURIComponent(String(year).trim())}`);
    return res.data;
  },

  async previewQuestion(questionId: string): Promise<any> {
    const res = await apiClient.get(`/questions/${questionId}/preview`);
    return res.data;
  },

  async previewImportQuestions(file: File): Promise<{
    success: boolean;
    filename: string;
    file_type: 'docx' | 'doc' | 'csv';
    total_rows: number;
    valid_rows: number;
    invalid_rows: number;
    rows: any[];
    valid_payload: any[];
  }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post('/questions/import/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async commitImportQuestions(questions: any[], year?: number | string): Promise<{
    success: boolean;
    total_imported: number;
    imported_count: number;
  }> {
    const res = await apiClient.post('/questions/import/commit', { questions, items: questions, year });
    return res.data;
  },

  async previewImportCSV(file: File): Promise<any> {
    return this.previewImportQuestions(file);
  },

  async commitImportCSV(items: any[]): Promise<any> {
    return this.commitImportQuestions(items);
  },

  async previewCorrection(versionId: string, type: string, oldOptionId?: string, newOptionId?: string): Promise<any> {
    const res = await apiClient.post(`/question-versions/${versionId}/corrections/preview`, {
      type,
      old_option_id: oldOptionId,
      new_option_id: newOptionId,
    });
    return res.data.preview;
  },

  async applyCorrection(
    versionId: string,
    type: string,
    reason: string,
    oldOptionId?: string,
    newOptionId?: string
  ): Promise<any> {
    const res = await apiClient.post(`/question-versions/${versionId}/corrections`, {
      type,
      reason,
      old_option_id: oldOptionId,
      new_option_id: newOptionId,
    });
    return res.data;
  },
};

// ==================== SESSIONS SERVICE ====================
export const sessionService = {
  async getPublicSessions(): Promise<any[]> {
    const res = await apiClient.get<{ data: any[] }>('/sessions/public');
    return res.data.data;
  },

  async getSessions(): Promise<ExamSession[]> {
    const res = await apiClient.get<{ data: ExamSession[] }>('/sessions');
    return res.data.data;
  },

  async getMySessions(): Promise<any[]> {
    const res = await apiClient.get<{ data: any[] }>('/me/sessions');
    return res.data.data;
  },

  async getSessionById(id: string): Promise<ExamSession> {
    const res = await apiClient.get<{ session: ExamSession }>(`/sessions/${id}`);
    return res.data.session;
  },

  async createSession(data: {
    exam_id: string;
    code: string;
    name: string;
    starts_at: string;
    ends_at: string;
    capacity?: number | null;
    question_year?: number | string | null;
  }): Promise<ExamSession> {
    const res = await apiClient.post<{ session: ExamSession }>('/sessions', data);
    return res.data.session;
  },

  async updateSession(id: string, data: Partial<ExamSession>): Promise<ExamSession> {
    const res = await apiClient.patch<{ session: ExamSession }>(`/sessions/${id}`, data);
    return res.data.session;
  },

  async deleteSession(id: string): Promise<void> {
    await apiClient.delete(`/sessions/${id}`);
  },

  async publishSession(id: string): Promise<any> {
    const res = await apiClient.post(`/sessions/${id}/publish`);
    return res.data;
  },

  async cancelSession(id: string): Promise<any> {
    const res = await apiClient.post(`/sessions/${id}/cancel`);
    return res.data;
  },

  async unenrollStudent(sessionId: string, enrollmentId: string): Promise<any> {
    const res = await apiClient.delete(`/sessions/${sessionId}/enrollments/${enrollmentId}`);
    return res.data;
  },

  async getCandidates(sessionId: string): Promise<CandidateResponse> {
    const res = await apiClient.get<CandidateResponse>(`/sessions/${sessionId}/candidates`);
    return res.data;
  },

  async getEnrollments(sessionId: string): Promise<SessionEnrollment[]> {
    const res = await apiClient.get<{ data: SessionEnrollment[] }>(`/sessions/${sessionId}/enrollments`);
    return res.data.data;
  },

  async previewEnrollments(sessionId: string, studentIdentifiers: string[]): Promise<any> {
    const res = await apiClient.post(`/sessions/${sessionId}/enrollments/preview`, {
      student_identifiers: studentIdentifiers,
    });
    return res.data;
  },

  async enrollStudents(sessionId: string, studentIdentifiers: string[]): Promise<any> {
    const res = await apiClient.post(`/sessions/${sessionId}/enrollments`, {
      student_identifiers: studentIdentifiers,
    });
    return res.data;
  },

  async finalizeSession(sessionId: string): Promise<any> {
    const res = await apiClient.post(`/sessions/${sessionId}/finalize`);
    return res.data;
  },

  async getSessionMonitor(sessionId: string): Promise<any> {
    const res = await apiClient.get(`/sessions/${sessionId}/monitor`);
    return res.data;
  },

  async generateAccessCode(sessionId: string, code?: string): Promise<any> {
    const res = await apiClient.post(`/sessions/${sessionId}/access-code`, { access_code: code || null });
    return res.data;
  },

  async extendAllSession(sessionId: string, extraMinutes: number): Promise<any> {
    const res = await apiClient.post(`/sessions/${sessionId}/extend-all`, { extra_minutes: extraMinutes });
    return res.data;
  },

  async exportSessionBapPDF(sessionId: string): Promise<Blob> {
    const res = await apiClient.get(`/sessions/${sessionId}/bap/pdf`, {
      responseType: 'blob',
    });
    return res.data;
  },
  async exportSessionCredentialsPDF(sessionId: string): Promise<Blob> {
    const res = await apiClient.get(`/sessions/${sessionId}/credentials/pdf`, {
      responseType: 'blob',
    });
    return res.data;
  },

  async resendSessionCredentials(sessionId: string, studentId?: string): Promise<{ success: boolean; count: number; message: string }> {
    const res = await apiClient.post<{ success: boolean; count: number; message: string }>(`/sessions/${sessionId}/resend-credentials`, {
      student_id: studentId,
    });
    return res.data;
  },
};

// ==================== ATTEMPTS & LOGIC EXAM SERVICE ====================
export const attemptService = {
  async startAttempt(sessionId: string, accessCode?: string): Promise<StartAttemptResponse> {
    const res = await apiClient.post<StartAttemptResponse>(`/sessions/${sessionId}/start-attempt`, {
      access_code: accessCode || undefined,
    });
    return res.data;
  },

  async getAttempt(attemptId: string): Promise<AttemptDetail> {
    const res = await apiClient.get<{ attempt: AttemptDetail }>(`/attempts/${attemptId}`);
    return res.data.attempt;
  },

  async autosaveAnswer(
    attemptId: string,
    data: {
      attempt_question_id: string;
      selected_option_id: string | null;
      is_flagged?: boolean;
      client_seq: number;
    }
  ): Promise<any> {
    const res = await apiClient.put(`/attempts/${attemptId}/answers`, data);
    return res.data;
  },

  async recordEvent(
    attemptId: string,
    eventType: 'blur' | 'focus' | 'tab_switch' | 'fullscreen_exit' | 'copy_attempt' | 'devtools_attempt' | 'window_blur' | 'heartbeat' | string,
    detail?: any
  ): Promise<void> {
    await apiClient.post(`/attempts/${attemptId}/events`, {
      event_type: eventType,
      detail,
      payload: detail,
    });
  },

  async finishAttempt(attemptId: string): Promise<{ result_id: string; score: number; passed: boolean }> {
    const res = await apiClient.post(`/attempts/${attemptId}/finish`);
    return res.data;
  },

  async voidAttempt(attemptId: string, reason: string): Promise<any> {
    const res = await apiClient.post(`/attempts/${attemptId}/void`, { reason });
    return res.data;
  },

  async extendAttempt(attemptId: string, extraMinutes: number, reason: string): Promise<any> {
    const res = await apiClient.post(`/attempts/${attemptId}/extend`, {
      extra_minutes: extraMinutes,
      reason,
    });
    return res.data;
  },

  async getAttemptEvents(attemptId: string): Promise<any[]> {
    const res = await apiClient.get<{ data: any[] }>(`/attempts/${attemptId}/events`);
    return res.data.data;
  },
  async getAttemptResult(attemptId: string): Promise<ExamResult> {
    const res = await apiClient.get<{ result: ExamResult }>(`/attempts/${attemptId}/result`);
    return res.data.result;
  },
};

// ==================== RESULTS, APPEALS & CERTIFICATES ====================
export const resultService = {
  async getResults(params?: {
    session_id?: string;
    exam_id?: string;
    status?: string;
    passed?: boolean;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<ExamResult[]> {
    const res = await apiClient.get<{ data: ExamResult[] }>('/results', { params });
    return res.data.data;
  },

  async getMyResults(): Promise<ExamResult[]> {
    const res = await apiClient.get<{ data: ExamResult[] }>('/me/results');
    return res.data.data;
  },

  async getResultById(id: string): Promise<ResultDetail> {
    const res = await apiClient.get<{ result: ResultDetail }>(`/results/${id}`);
    return res.data.result;
  },

  async publishResult(id: string): Promise<void> {
    await apiClient.post(`/results/${id}/publish`);
  },

  async publishSessionResults(sessionId: string): Promise<void> {
    await apiClient.post(`/results/publish-session/${sessionId}`);
  },

  async submitAppeal(resultId: string, reason: string): Promise<Appeal> {
    const res = await apiClient.post<{ appeal: Appeal }>(`/results/${resultId}/appeals`, {
      reason,
      message: reason,
    });
    return res.data.appeal;
  },

  async getAppeals(params?: {
    status?: 'open' | 'accepted' | 'rejected';
    session_id?: string;
    limit?: number;
    offset?: number;
  }): Promise<Appeal[]> {
    const res = await apiClient.get<{ data: Appeal[] }>('/appeals', { params });
    return res.data.data;
  },

  async getMyAppeals(): Promise<Appeal[]> {
    const res = await apiClient.get<{ data: Appeal[] }>('/me/appeals');
    return res.data.data;
  },

  async resolveAppeal(appealId: string, status: 'approved' | 'rejected', notes: string): Promise<void> {
    const backendStatus = status === 'approved' ? 'accepted' : 'rejected';
    const noteText = notes.trim() || (status === 'approved' ? 'Sanggahan disetujui.' : 'Sanggahan ditolak.');
    await apiClient.patch(`/appeals/${appealId}`, {
      status: backendStatus,
      response: noteText,
      admin_notes: noteText,
    });
  },

  async getCertificate(id: string): Promise<Certificate> {
    const res = await apiClient.get<{ certificate: Certificate }>(`/certificates/${id}`);
    return res.data.certificate;
  },

  async downloadCertificatePDF(certificateId: string): Promise<Blob> {
    const res = await apiClient.get(`/certificates/${certificateId}/pdf`, {
      responseType: 'blob',
    });
    return res.data;
  },

  async verifyCertificate(code: string): Promise<VerifyCertificateResponse> {
    const res = await apiClient.get<{ certificate?: VerifyCertificateResponse } & VerifyCertificateResponse>(`/verify/${code}`);
    return (res.data as any).certificate || res.data;
  },
};

// ==================== USERS & STUDENTS SERVICE ====================
export const userService = {
  async getStudents(params?: {
    search?: string;
    role?: string;
    institution?: string;
    cohort?: string;
    limit?: number;
    offset?: number;
  }): Promise<PaginatedResponse<StudentProfile>> {
    const res = await apiClient.get<PaginatedResponse<StudentProfile>>('/students', { params });
    return res.data;
  },

  async getCohorts(): Promise<string[]> {
    const res = await apiClient.get<{ data: string[] }>('/students/cohorts');
    return res.data.data;
  },

  async getInstitutions(): Promise<string[]> {
    const res = await apiClient.get<{ data: string[] }>('/students/institutions');
    return res.data.data;
  },

  async createStudent(data: {
    identifier?: string;
    full_name: string;
    email: string;
    institution?: string;
    phone?: string;
    role?: 'mahasiswa' | 'umum';
  }): Promise<{ student: StudentProfile; initial_password?: string }> {
    const res = await apiClient.post('/students', data);
    return res.data;
  },

  async importStudentsCSV(file: File): Promise<{
    success: boolean;
    total_rows: number;
    valid_rows: number;
    invalid_rows: number;
    imported_count: number;
    skipped_count: number;
    import_id: string;
    credentials_download_url: string;
    errors?: Array<{ rowNumber: number; identifier: string; name: string; email: string; errors: string[] }>;
  }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post('/students/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    });
    return res.data;
  },

  async downloadImportCredentials(importId: string): Promise<Blob> {
    const res = await apiClient.get(`/students/import/${importId}/credentials`, {
      responseType: 'blob',
    });
    return res.data;
  },

  async updateStudent(
    id: string,
    data: {
      full_name?: string;
      email?: string;
      institution?: string;
      phone?: string;
      status?: 'active' | 'suspended';
      role?: 'mahasiswa' | 'umum';
    }
  ): Promise<{ success: boolean; student: StudentProfile }> {
    const res = await apiClient.patch<{ success: boolean; student: StudentProfile }>(`/students/${id}`, data);
    return res.data;
  },

  async deleteStudent(id: string): Promise<void> {
    await apiClient.delete(`/users/${id}`);
  },

  async createAdmin(email: string): Promise<{ success: boolean; user: User; initial_password?: string }> {
    const res = await apiClient.post<{ success: boolean; user: User; initial_password?: string }>('/users', { email });
    return res.data;
  },

  async deleteUser(userId: string): Promise<void> {
    await apiClient.delete(`/users/${userId}`);
  },

  async getUsers(params?: {
    search?: string;
    role?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<User[] & { meta: { total: number; limit: number; offset: number } }> {
    const res = await apiClient.get<{ data: User[]; meta: { total: number; limit: number; offset: number } }>('/users', { params });
    const arr = (res.data.data || []) as User[] & { meta: { total: number; limit: number; offset: number } };
    arr.meta = res.data.meta || { total: arr.length, limit: arr.length, offset: 0 };
    return arr;
  },

  async updateUserStatus(userId: string, status: 'active' | 'suspended'): Promise<void> {
    await apiClient.patch(`/users/${userId}`, { status });
  },

  async resetPassword(userId: string): Promise<{ new_password: string; temp_password: string }> {
    const res = await apiClient.post<{
      success: boolean;
      temp_password?: string;
      new_password?: string;
      message?: string;
    }>(`/users/${userId}/reset-password`);
    const pass = res.data.new_password || res.data.temp_password || '';
    return { new_password: pass, temp_password: pass };
  },
};

// ==================== AUDIT & NOTIFICATIONS SERVICE ====================
export const auditService = {
  async getAuditLogs(params?: {
    action?: string;
    entity_type?: string;
    actor_id?: string;
    search?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
  }): Promise<AuditLog[] & { meta: { total: number; limit: number; offset: number } }> {
    const res = await apiClient.get<{ data: AuditLog[]; meta: { total: number; limit: number; offset: number } }>('/audit-logs', { params });
    const arr = (res.data.data || []) as AuditLog[] & { meta: { total: number; limit: number; offset: number } };
    arr.meta = res.data.meta || { total: arr.length, limit: arr.length, offset: 0 };
    return arr;
  },
};

export const notificationService = {
  async getNotifications(): Promise<NotificationItem[]> {
    try {
      const res = await apiClient.get<{ data: NotificationItem[] }>('/me/notifications');
      return res.data.data;
    } catch {
      const res = await apiClient.get<{ data: NotificationItem[] }>('/notifications');
      return res.data.data;
    }
  },

  async markAsRead(id: string): Promise<void> {
    try {
      await apiClient.patch(`/me/notifications/${id}/read`);
    } catch {
      await apiClient.patch(`/notifications/${id}/read`);
    }
  },
};

// ==================== REPORTS SERVICE ====================
export const reportService = {
  async getDashboardMetrics(): Promise<any> {
    const res = await apiClient.get('/dashboard');
    return res.data?.dashboard;
  },

  async getExamReport(examId: string): Promise<any> {
    const res = await apiClient.get(`/reports/exams/${examId}`);
    return res.data;
  },

  async getExamItemAnalysis(examId: string): Promise<any> {
    const res = await apiClient.get(`/reports/exams/${examId}/item-analysis`);
    return res.data;
  },
  async exportSessionCSV(sessionId: string): Promise<Blob> {
    const res = await apiClient.get(`/reports/sessions/${sessionId}/export`, {
      responseType: 'blob',
    });
    return res.data;
  },
};


// ==================== INSTITUTION & SYSTEM SETTINGS ====================
export type { SmtpSettings, EmailOutboxItem, EmailOutboxStats } from '../types';

export interface InstitutionSettings {
  faculty_name: string;
  university_name: string;
  decan_name: string;
  decan_nip: string;
  decan_title: string;
  cert_city: string;
  cert_validity_years: number;
  cert_no_prefix: string;
}

export const settingsService = {
  async getInstitutionSettings(): Promise<InstitutionSettings> {
    const res = await apiClient.get<{ settings: InstitutionSettings }>('/settings/institution');
    return res.data.settings;
  },

  async updateInstitutionSettings(data: Partial<InstitutionSettings>): Promise<InstitutionSettings> {
    const res = await apiClient.patch<{ settings: InstitutionSettings }>('/settings/institution', data);
    return res.data.settings;
  },

  async getSmtpSettings(): Promise<SmtpSettings> {
    const res = await apiClient.get<{ smtp: SmtpSettings }>('/settings/smtp');
    return res.data.smtp;
  },

  async updateSmtpSettings(data: Partial<SmtpSettings>): Promise<SmtpSettings> {
    const res = await apiClient.patch<{ success: boolean; smtp: SmtpSettings }>('/settings/smtp', data);
    return res.data.smtp;
  },

  async testSmtpConnection(data: { test_email: string; pass?: string; host?: string; port?: number; user?: string; from_email?: string }): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post<{ success: boolean; message: string }>('/settings/smtp/test', data);
    return res.data;
  },

  async getEmailOutbox(params?: { limit?: number; offset?: number; status?: string }): Promise<{ items: EmailOutboxItem[]; stats: EmailOutboxStats; meta: { total: number; limit: number; offset: number } }> {
    const res = await apiClient.get<{ items: EmailOutboxItem[]; stats: EmailOutboxStats; meta: { total: number; limit: number; offset: number } }>('/settings/email-outbox', { params });
    return res.data;
  },

  async retryEmailOutbox(id: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post<{ success: boolean; message: string }>(`/settings/email-outbox/${id}/retry`);
    return res.data;
  },
};

// ==================== UNIRA MAHASISWA SERVICE ====================
export * from './unira';


// ==================== SISTEM & LAYANAN (POLICY BRIEF, NVIVO, SPSS) ====================
export const servicesService = {
  // Policy Brief
  async listPolicyBriefs(search?: string, sector?: string): Promise<PolicyBrief[]> {
    const res = await apiClient.get<{ items: PolicyBrief[] }>('/services/policy-briefs', { params: { search, sector } });
    return res.data.items;
  },
  async getPolicyBrief(id: string): Promise<PolicyBrief> {
    const res = await apiClient.get<{ item: PolicyBrief }>('/services/policy-briefs/' + id);
    return res.data.item;
  },
  async createPolicyBrief(data: Partial<PolicyBrief>): Promise<PolicyBrief> {
    const res = await apiClient.post<{ item: PolicyBrief }>('/services/policy-briefs', data);
    return res.data.item;
  },
  async deletePolicyBrief(id: string): Promise<void> {
    await apiClient.delete('/services/policy-briefs/' + id);
  },
  getPolicyBriefDownloadUrl(id: string): string {
    return API_BASE_URL + '/services/policy-briefs/' + id + '/download';
  },
  getPolicyBriefFileUrl(id: string): string {
    return API_BASE_URL + '/services/policy-briefs/' + id + '/file';
  },

  // NVivo Resources
  async listNvivoResources(category?: string): Promise<NvivoResource[]> {
    const res = await apiClient.get<{ items: NvivoResource[] }>('/services/nvivo-resources', { params: { category } });
    return res.data.items;
  },
  async getNvivoResource(id: string): Promise<NvivoResource> {
    const res = await apiClient.get<{ item: NvivoResource }>('/services/nvivo-resources/' + id);
    return res.data.item;
  },
  async createNvivoResource(data: Partial<NvivoResource>): Promise<NvivoResource> {
    const res = await apiClient.post<{ item: NvivoResource }>('/services/nvivo-resources', data);
    return res.data.item;
  },
  async deleteNvivoResource(id: string): Promise<void> {
    await apiClient.delete('/services/nvivo-resources/' + id);
  },
  getNvivoResourceDownloadUrl(id: string): string {
    return API_BASE_URL + '/services/nvivo-resources/' + id + '/download';
  },

  // SPSS Practices
  async getMySpssPractices(): Promise<{ items: SpssPractice[]; has_access: boolean }> {
    const res = await apiClient.get<{ items: SpssPractice[]; has_access?: boolean }>('/services/spss/my-practices');
    return {
      items: res.data.items || [],
      has_access: res.data.has_access ?? true,
    };
  },
  async getAllSpssPracticesAdmin(): Promise<SpssPractice[]> {
    const res = await apiClient.get<{ items: SpssPractice[] }>('/services/spss/all-practices');
    return res.data.items;
  },
  async getSpssPractice(id: string): Promise<SpssPractice> {
    const res = await apiClient.get<{ item: SpssPractice }>('/services/spss/practices/' + id);
    return res.data.item;
  },
  async createSpssPractice(data: Partial<SpssPractice>): Promise<SpssPractice> {
    const res = await apiClient.post<{ item: SpssPractice }>('/services/spss/practices', data);
    return res.data.item;
  },
  async updateSpssPractice(id: string, data: Partial<SpssPractice>): Promise<SpssPractice> {
    const res = await apiClient.put<{ item: SpssPractice }>('/services/spss/practices/' + id, data);
    return res.data.item;
  },
  async deleteSpssPractice(id: string): Promise<void> {
    await apiClient.delete('/services/spss/practices/' + id);
  },
  async simulateSpssRespondents(id: string, count = 30): Promise<SpssPractice> {
    const res = await apiClient.post<{ item: SpssPractice; message: string }>('/services/spss/practices/' + id + '/simulate', { count });
    return res.data.item;
  },
  getSpssCsvUrl(id: string): string {
    return API_BASE_URL + '/services/spss/practices/' + id + '/export/csv';
  },
  getSpssSyntaxUrl(id: string): string {
    return API_BASE_URL + '/services/spss/practices/' + id + '/export/sps';
  },
  // NVivo Practices
  async getMyNvivoPractices(): Promise<{ items: NvivoPractice[]; has_access: boolean }> {
    const res = await apiClient.get<{ items: NvivoPractice[]; has_access?: boolean }>('/services/nvivo/my-practices');
    return {
      items: res.data.items || [],
      has_access: res.data.has_access ?? true,
    };
  },
  async getAllNvivoPracticesAdmin(): Promise<NvivoPractice[]> {
    const res = await apiClient.get<{ items: NvivoPractice[] }>('/services/nvivo/all-practices');
    return res.data.items;
  },
  async getNvivoPractice(id: string): Promise<NvivoPractice> {
    const res = await apiClient.get<{ item: NvivoPractice }>('/services/nvivo/practices/' + id);
    return res.data.item;
  },
  async createNvivoPractice(data: Partial<NvivoPractice>): Promise<NvivoPractice> {
    const res = await apiClient.post<{ item: NvivoPractice }>('/services/nvivo/practices', data);
    return res.data.item;
  },
  async updateNvivoPractice(id: string, data: Partial<NvivoPractice>): Promise<NvivoPractice> {
    const res = await apiClient.put<{ item: NvivoPractice }>('/services/nvivo/practices/' + id, data);
    return res.data.item;
  },
  async deleteNvivoPractice(id: string): Promise<void> {
    await apiClient.delete('/services/nvivo/practices/' + id);
  },
  async simulateNvivoPractice(id: string): Promise<NvivoPractice> {
    const res = await apiClient.post<{ item: NvivoPractice; message: string }>('/services/nvivo/practices/' + id + '/simulate');
    return res.data.item;
  },
  getNvivoTranscriptExportUrl(id: string): string {
    return API_BASE_URL + '/services/nvivo/practices/' + id + '/export/transcript';
  },
  getNvivoCodebookExportUrl(id: string): string {
    return API_BASE_URL + '/services/nvivo/practices/' + id + '/export/codebook';
  },
  // Service Permissions
  async getMyServiceAccess(): Promise<{ spss: boolean; nvivo: boolean }> {
    const res = await apiClient.get<{ spss: boolean; nvivo: boolean }>('/services/my-access');
    return res.data;
  },
  async getServicePermissions(service: 'spss' | 'nvivo', search?: string): Promise<ServiceAccessUser[]> {
    const res = await apiClient.get<{ users: ServiceAccessUser[] }>('/services/permissions', {
      params: { service, search },
    });
    return res.data.users;
  },
  async toggleServicePermission(userId: string, service: 'spss' | 'nvivo', granted: boolean): Promise<void> {
    await apiClient.post('/services/permissions/toggle', { user_id: userId, service, granted });
  },
  async grantServicePermissionByIdentifier(identifier: string, service: 'spss' | 'nvivo'): Promise<{ message: string; user: any }> {
    const res = await apiClient.post<{ message: string; user: any }>('/services/permissions/grant-by-identifier', { identifier, service });
    return res.data;
  },
  async batchSetServiceAccess(userIds: string[], service: 'spss' | 'nvivo', granted: boolean): Promise<void> {
    await apiClient.post('/services/permissions/batch', { user_ids: userIds, service, granted });
  },
  // ==================== THESES & SKRIPSI REPOSITORY ====================
  async listTheses(filters?: {
    search?: string;
    department?: string;
    degree?: string;
    year?: number;
    cohort?: string;
  }): Promise<Thesis[]> {
    const res = await apiClient.get<{ items: Thesis[] }>('/services/theses', { params: filters });
    return res.data.items;
  },
  async getThesisStats(): Promise<ThesisStats> {
    const res = await apiClient.get<{ stats: ThesisStats }>('/services/theses/stats');
    return res.data.stats;
  },
  async getThesis(id: string): Promise<Thesis> {
    const res = await apiClient.get<{ item: Thesis }>('/services/theses/' + id);
    return res.data.item;
  },
  async createThesis(data: Partial<Thesis>): Promise<Thesis> {
    const res = await apiClient.post<{ item: Thesis }>('/services/theses', data);
    return res.data.item;
  },
  async uploadThesesArchive(
    archiveData: string,
    archiveName: string,
    defaultDepartment?: string,
    defaultDegree: 'S1' = 'S1',
    defaultYear?: number
  ): Promise<{ success: boolean; message: string; total_extracted: number; saved_count: number; items: Thesis[] }> {
    const res = await apiClient.post<{
      success: boolean;
      message: string;
      total_extracted: number;
      saved_count: number;
      items: Thesis[];
    }>('/services/theses/upload-archive', {
      archive_data: archiveData,
      archive_name: archiveName,
      default_department: defaultDepartment,
      default_degree: defaultDegree,
      default_year: defaultYear,
    });
    return res.data;
  },
  async updateThesis(id: string, data: Partial<Thesis>): Promise<Thesis> {
    const res = await apiClient.put<{ item: Thesis }>('/services/theses/' + id, data);
    return res.data.item;
  },
  async deleteThesis(id: string): Promise<void> {
    await apiClient.delete('/services/theses/' + id);
  },
  getThesisDownloadUrl(id: string): string {
    return API_BASE_URL + '/services/theses/' + id + '/download';
  },
};