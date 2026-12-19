// Otomatis menentukan nama sesi berdasarkan pilihan slot/jam (Sesi 1 - 4)
export function getAutoSessionName(dateTimeStr: string): string {
  if (!dateTimeStr || dateTimeStr.length < 16) return 'Sesi 1';
  const time = dateTimeStr.slice(11, 16);
  if (time === '08:00') return 'Sesi 1';
  if (time === '10:00') return 'Sesi 2';
  if (time === '13:00') return 'Sesi 3';
  if (time === '15:30') return 'Sesi 4';

  const [hours, mins] = time.split(':').map(Number);
  const totalMins = (hours || 0) * 60 + (mins || 0);
  if (totalMins < 10 * 60) return 'Sesi 1';
  if (totalMins < 12 * 60 + 30) return 'Sesi 2';
  if (totalMins < 15 * 60) return 'Sesi 3';
  return 'Sesi 4';
}

import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminParticipantsPage } from './AdminParticipantsPage';
import { sessionService, examService, reportService, questionService } from '../../services';
import { ExamSession, Exam, SessionEnrollment, CandidateResponse, CandidateStudent } from '../../types';
import { useToast } from '../../context/ToastContext';
import { alert } from '../../utils/alert';
import { formatToWIBInput, wibInputToISOString, formatWIBDateTime, getWIBDateString, addMinutesToWIBDateTime, calculateMinutesDuration } from '../../utils/date';
import { SessionSchedulePicker } from '../../components/sessions/SessionSchedulePicker';
import { SessionLiveProctorModal } from '../../components/sessions/SessionLiveProctorModal';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { CardSkeleton, Skeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorAlert } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import {
  Plus,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  Download,
  AlertTriangle,
  UserPlus,
  Search,
  Edit2,
  Sparkles,
  CheckSquare,
  Square,
  Scissors,
  Copy,
  Info,
  Filter,
  RefreshCw,
  Printer,
  FileText,
  Radio,
  Trash2,
  Ban,
  UserMinus,
  Send,
  Mail,
  Eye,
  EyeOff,
} from 'lucide-react';

export interface QuestionYearDetail {
  year: number | string;
  total_count: number;
  active_count: number;
}

export const AdminSchedulesPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'schedules' | 'monitoring' | 'participants'>(
    tabParam === 'monitoring' ? 'monitoring' : tabParam === 'participants' ? 'participants' : 'schedules'
  );

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'monitoring') setActiveTab('monitoring');
    else if (t === 'participants') setActiveTab('participants');
    else setActiveTab('schedules');
  }, [searchParams]);

  const handleTabChange = (tab: 'schedules' | 'monitoring' | 'participants') => {
    setActiveTab(tab);
    if (tab === 'schedules') {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
  };

  const [sessions, setSessions] = useState<ExamSession[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [availableQuestionYears, setAvailableQuestionYears] = useState<QuestionYearDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'scheduled' | 'completed' | 'cancelled'>('all');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);
  const [publishingSessionId, setPublishingSessionId] = useState<string | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [cancellingSessionId, setCancellingSessionId] = useState<string | null>(null);
  const [unenrollingStudentId, setUnenrollingStudentId] = useState<string | null>(null);

  // Create Session Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedQuestionYear, setSelectedQuestionYear] = useState('');
  const [sessionCode, setSessionCode] = useState('');
  const [sessionName, setSessionName] = useState('');
  const [sessionCapacity, setSessionCapacity] = useState('27');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [savingSession, setSavingSession] = useState(false);

  // Edit Session Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<ExamSession | null>(null);
  const [editSessionName, setEditSessionName] = useState('');
  const [editSessionCapacity, setEditSessionCapacity] = useState('27');
  const [editQuestionYear, setEditQuestionYear] = useState('');
  const [editStartsAt, setEditStartsAt] = useState('');
  const [editEndsAt, setEditEndsAt] = useState('');
  const [savingEditSession, setSavingEditSession] = useState(false);

  // Auto Session Name (Mengikuti pilihan slot Sesi 1 - 4)
  const autoSessionName = useMemo(() => getAutoSessionName(startsAt), [startsAt]);
  const autoEditSessionName = useMemo(() => getAutoSessionName(editStartsAt), [editStartsAt]);

  // Enroll Participants Modal (FR-S04)
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [activeSessionForEnroll, setActiveSessionForEnroll] = useState<ExamSession | null>(null);
  const [enrollMode, setEnrollMode] = useState<'candidate_list' | 'manual_input'>('candidate_list');
  const [candidateData, setCandidateData] = useState<CandidateResponse | null>(null);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [candidateFilter, setCandidateFilter] = useState<'available' | 'all' | 'other_session'>('available');
  const [candidateCohortFilter, setCandidateCohortFilter] = useState('all');
  const [selectedIdentifiers, setSelectedIdentifiers] = useState<string[]>([]);
  const [identifiersText, setIdentifiersText] = useState('');
  const [remainingExcessNIMs, setRemainingExcessNIMs] = useState<string[]>([]);
  const [enrollPreview, setEnrollPreview] = useState<any>(null);
  const [previewingEnroll, setPreviewingEnroll] = useState(false);
  const [enrolling, setEnrolling] = useState(false);

  // View Enrollments Modal
  const [viewEnrollmentsModalOpen, setViewEnrollmentsModalOpen] = useState(false);
  const [enrolledStudents, setEnrolledStudents] = useState<SessionEnrollment[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [resendingAllEmails, setResendingAllEmails] = useState(false);
  const [resendingEmailId, setResendingEmailId] = useState<string | null>(null);
  const [showPasswordsInModal, setShowPasswordsInModal] = useState(false);

  // Live Proctor & BAP State (Fitur A & C)
  const [proctorModalOpen, setProctorModalOpen] = useState(false);
  const [activeSessionForProctor, setActiveSessionForProctor] = useState<ExamSession | null>(null);
  const [downloadingBapId, setDownloadingBapId] = useState<string | null>(null);

  const handleOpenProctor = (sess: ExamSession) => {
    setActiveSessionForProctor(sess);
    setProctorModalOpen(true);
  };

  const handleExportBapPDF = async (sess: ExamSession) => {
    setDownloadingBapId(sess.id);
    try {
      const blob = await sessionService.exportSessionBapPDF(sess.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `BAP_Presensi_${sess.code}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      showToast(`Berita Acara & Daftar Presensi Sesi "${sess.name}" berhasil diunduh (PDF)!`, 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.message || err.message || 'Gagal mengunduh Berita Acara PDF.', 'error');
    } finally {
      setDownloadingBapId(null);
    }
  };


  const fetchSessionsAndExams = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sessionsData, examsData, yearsDetails] = await Promise.all([
        sessionService.getSessions(),
        examService.getExams(),
        questionService.getQuestionYearsDetailed().catch(() => []),
      ]);
      setSessions(sessionsData);
      setExams(examsData);

      const currentYear = new Date().getFullYear();
      let details: QuestionYearDetail[] = yearsDetails || [];
      if (!details.some((d) => String(d.year) === String(currentYear))) {
        details.push({ year: currentYear, total_count: 0, active_count: 0 });
      }
      details = details.sort((a, b) =>
        String(b.year).localeCompare(String(a.year), undefined, { numeric: true })
      );
      setAvailableQuestionYears(details);

      if (examsData.length > 0 && !selectedExamId) {
        setSelectedExamId(examsData[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Gagal memuat jadwal sesi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionsAndExams();
  }, []);

  const selectedExam = useMemo(() => {
    return exams.find((x) => x.id === selectedExamId) || exams[0];
  }, [exams, selectedExamId]);

  const generateNewSessionCode = () => {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    setSessionCode(`SES-${randomSuffix}`);
  };

  const openCreateModal = () => {
    generateNewSessionCode();
    setSessionName('');
    setSessionCapacity('27');

    const exam = exams.find((e) => e.id === selectedExamId) || exams[0];
    if (exam && (!selectedExamId || !exams.some((e) => e.id === selectedExamId))) {
      setSelectedExamId(exam.id);
    }
    const duration = exam?.duration_minutes || 90;
    const today = getWIBDateString(0);
    const startStr = `${today}T08:00`;
    const endStr = addMinutesToWIBDateTime(startStr, duration);
    setStartsAt(startStr);
    setEndsAt(endStr);
    setCreateModalOpen(true);
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId) {
      showToast('Pilih ujian terlebih dahulu.', 'warning');
      return;
    }
    const duration = calculateMinutesDuration(startsAt, endsAt);
    if (duration <= 0) {
      showToast('Waktu selesai harus lebih lambat dari waktu mulai.', 'warning');
      return;
    }
    if (duration < 5) {
      showToast('Rentang waktu sesi minimal harus 5 menit.', 'warning');
      return;
    }
    setSavingSession(true);
    try {
      await sessionService.createSession({
        exam_id: selectedExamId,
        code: sessionCode.trim().toUpperCase(),
        name: autoSessionName,
        starts_at: wibInputToISOString(startsAt),
        ends_at: wibInputToISOString(endsAt),
        capacity: sessionCapacity ? parseInt(sessionCapacity, 10) : 27,
      });
      showToast('Sesi ujian baru berhasil dijadwalkan (Kapasitas: ' + (sessionCapacity || 27) + ' peserta)!', 'success');
      setCreateModalOpen(false);
      fetchSessionsAndExams();
    } catch (err: any) {
      showToast(err.message || 'Gagal menjadwalkan sesi ujian.', 'error');
    } finally {
      setSavingSession(false);
    }
  };

  const openEditModal = (sess: ExamSession) => {
    setEditingSession(sess);
    setEditSessionName(sess.name);
    setEditSessionCapacity(sess.capacity ? sess.capacity.toString() : '27');
    const startStr = formatToWIBInput(sess.starts_at);
    const endStr = formatToWIBInput(sess.ends_at);
    setEditStartsAt(startStr);
    setEditEndsAt(endStr);
    setEditModalOpen(true);
  };

  const handleUpdateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSession) return;
    const duration = calculateMinutesDuration(editStartsAt, editEndsAt);
    if (duration <= 0) {
      showToast('Waktu selesai harus lebih lambat dari waktu mulai.', 'warning');
      return;
    }
    if (duration < 5) {
      showToast('Rentang waktu sesi minimal harus 5 menit.', 'warning');
      return;
    }
    setSavingEditSession(true);
    try {
      await sessionService.updateSession(editingSession.id, {
        name: autoEditSessionName,
        starts_at: wibInputToISOString(editStartsAt),
        ends_at: wibInputToISOString(editEndsAt),
        capacity: editSessionCapacity ? parseInt(editSessionCapacity, 10) : 27,
      });
      showToast('Pengaturan sesi ujian berhasil diperbarui!', 'success');
      setEditModalOpen(false);
      fetchSessionsAndExams();
    } catch (err: any) {
      showToast(err.message || 'Gagal memperbarui pengaturan sesi ujian.', 'error');
    } finally {
      setSavingEditSession(false);
    }
  };

  const fetchCandidatesForSession = async (sessionId: string) => {
    setLoadingCandidates(true);
    try {
      const data = await sessionService.getCandidates(sessionId);
      setCandidateData(data);
    } catch (err: any) {
      showToast(err.message || 'Gagal memuat kandidat mahasiswa.', 'error');
    } finally {
      setLoadingCandidates(false);
    }
  };

  const openEnrollModal = (sess: ExamSession) => {
    setActiveSessionForEnroll(sess);
    setEnrollMode('candidate_list');
    setIdentifiersText('');
    setRemainingExcessNIMs([]);
    setSelectedIdentifiers([]);
    setCandidateSearch('');
    setCandidateFilter('available');
    setCandidateCohortFilter('all');
    setEnrollPreview(null);
    setEnrollModalOpen(true);
    fetchCandidatesForSession(sess.id);
  };

  const handleAutoSelectCandidates = () => {
    if (!candidateData) return;
    const remainingSlots = candidateData.session.remaining_slots;
    if (remainingSlots <= 0) {
      showToast(`Kapasitas sesi sudah penuh (maksimal ${candidateData?.session?.capacity ?? 27}).`, 'warning');
      return;
    }
    const available = candidateData.candidates.filter((c) => c.status === 'available');
    if (available.length === 0) {
      showToast('Tidak ada peserta belum terjadwal yang siap dialokasikan.', 'info');
      return;
    }
    const toPick = available.slice(0, remainingSlots).map((c) => c.identifier);
    setSelectedIdentifiers(toPick);
    showToast(`Otomatis memilih ${toPick.length} peserta pertama yang belum terjadwal!`, 'success');
  };

  const toggleSelectCandidate = (identifier: string) => {
    if (!candidateData) return;
    const remainingSlots = candidateData.session.remaining_slots;

    if (selectedIdentifiers.includes(identifier)) {
      setSelectedIdentifiers(selectedIdentifiers.filter((id) => id !== identifier));
    } else {
      if (selectedIdentifiers.length >= remainingSlots) {
        showToast(`Batas maksimal kuota sesi (${remainingSlots} peserta tersisa) telah tercapai!`, 'warning');
        return;
      }
      setSelectedIdentifiers([...selectedIdentifiers, identifier]);
    }
  };

  const handleClearSelectedCandidates = () => {
    setSelectedIdentifiers([]);
    showToast('Pilihan peserta dibatalkan.', 'info');
  };

  const handleSplitManualNIMs = () => {
    const list = Array.from(
      new Set(
        identifiersText
          .split(/[\n,;]/)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
      )
    );
    const remainingSlots = candidateData?.session?.remaining_slots ?? (activeSessionForEnroll?.capacity || 27);
    const firstPart = list.slice(0, remainingSlots);
    const excessPart = list.slice(remainingSlots);
    setIdentifiersText(firstPart.join('\n'));
    setRemainingExcessNIMs(excessPart);
    showToast(`${firstPart.length} nomor peserta dimasukkan ke sesi ini. ${excessPart.length} sisa nomor peserta disiapkan untuk sesi lain.`, 'info');
  };

  const handleCopyExcessNIMs = () => {
    if (remainingExcessNIMs.length === 0) return;
    navigator.clipboard.writeText(remainingExcessNIMs.join('\n'));
    showToast(`${remainingExcessNIMs.length} nomor peserta berhasil disalin ke clipboard!`, 'success');
  };

  const getActiveIdentifiers = (): string[] => {
    if (enrollMode === 'candidate_list') {
      return Array.from(new Set(selectedIdentifiers.map((s) => s.trim().toUpperCase()).filter(Boolean)));
    }
    return Array.from(
      new Set(
        identifiersText
          .split(/[\n,;]/)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
      )
    );
  };

  const handlePreviewEnrollment = async () => {
    if (!activeSessionForEnroll) return;
    const list = getActiveIdentifiers();
    if (list.length === 0) {
      showToast('Pilih atau masukkan minimal 1 NIM / No. Peserta terlebih dahulu.', 'warning');
      return;
    }
    setPreviewingEnroll(true);
    try {
      const data = await sessionService.previewEnrollments(activeSessionForEnroll.id, list);
      setEnrollPreview(data);
      showToast(`Pratinjau: ${data.valid_count || list.length} peserta siap didaftarkan.`, 'info');
    } catch (err: any) {
      showToast(err.message || 'Gagal memeriksa tabrakan jadwal peserta.', 'error');
    } finally {
      setPreviewingEnroll(false);
    }
  };

  const handleCommitEnrollment = async () => {
    if (!activeSessionForEnroll) return;
    const list = getActiveIdentifiers();
    if (list.length === 0) {
      showToast('Pilih atau masukkan minimal 1 NIM / No. Peserta terlebih dahulu.', 'warning');
      return;
    }
    const remainingSlots = candidateData?.session?.remaining_slots ?? (activeSessionForEnroll?.capacity || 27);
    if (list.length > remainingSlots) {
      showToast(`Jumlah peserta (${list.length}) melebihi sisa kapasitas sesi (${remainingSlots} peserta).`, 'warning');
      return;
    }

    setEnrolling(true);
    try {
      const res = await sessionService.enrollStudents(activeSessionForEnroll.id, list);
      if (res.skipped && res.skipped.length > 0) {
        showToast(
          `Pendaftaran selesai: ${res.enrolled} peserta berhasil didaftarkan, ${res.skipped.length} dilewati. Akun login & jadwal otomatis dijadwalkan ke email peserta (anti-spam queue).`,
          'warning'
        );
      } else {
        showToast(
          `Berhasil mendaftarkan ${res.enrolled || list.length} peserta ke sesi ini! Akun login & jadwal otomatis dikirim ke email masing-masing peserta.`,
          'success'
        );
      }
      setEnrollModalOpen(false);
      fetchSessionsAndExams();
    } catch (err: any) {
      showToast(err.message || 'Gagal mendaftarkan peserta.', 'error');
    } finally {
      setEnrolling(false);
    }
  };

  const openViewEnrollments = async (sess: ExamSession) => {
    setActiveSessionForEnroll(sess);
    setViewEnrollmentsModalOpen(true);
    setLoadingEnrollments(true);
    try {
      const list = await sessionService.getEnrollments(sess.id);
      setEnrolledStudents(list);
    } catch (err: any) {
      showToast(err.message || 'Gagal memuat peserta terdaftar.', 'error');
    } finally {
      setLoadingEnrollments(false);
    }
  };

  const handleResendAllCredentials = async () => {
    if (!activeSessionForEnroll) return;
    const confirmed = await alert.confirm({
      title: 'Kirim Ulang Email Kredensial?',
      text: `Sistem akan mengirimkan email resmi berisi jadwal dan akun login (NIM & Password) ke seluruh (${enrolledStudents.length}) peserta sesi "${activeSessionForEnroll.name}". Pengiriman diproses melalui antrean background dengan perlindungan anti-spam.`,
      confirmButtonText: 'Ya, Kirim Email',
      isDangerous: false,
    });
    if (!confirmed) return;

    setResendingAllEmails(true);
    try {
      const res = await sessionService.resendSessionCredentials(activeSessionForEnroll.id);
      showToast(res.message || `Berhasil mengantrekan ${res.count} email kredensial peserta sesi.`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Gagal mengirim email kredensial.', 'error');
    } finally {
      setResendingAllEmails(false);
    }
  };

  const handleResendSingleCredential = async (studentId: string, studentName: string) => {
    if (!activeSessionForEnroll) return;
    setResendingEmailId(studentId);
    try {
      await sessionService.resendSessionCredentials(activeSessionForEnroll.id, studentId);
      showToast(`Email kredensial untuk ${studentName} berhasil dimasukkan ke antrean kirim!`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Gagal mengirim email kredensial.', 'error');
    } finally {
      setResendingEmailId(null);
    }
  };

  const handleFinalizeSession = async (sess: ExamSession) => {
    const confirmed = await alert.confirm({
      title: 'Finalisasi Sesi Ujian?',
      text: `Apakah Anda yakin ingin memfinalisasi sesi "${sess.name}" (${sess.code})? Seluruh attempt peserta akan dinilai secara otomatis dan status sesi ditutup.`,
      confirmButtonText: 'Ya, Finalisasi Sesi',
    });
    if (!confirmed) return;

    try {
      await sessionService.finalizeSession(sess.id);
      alert.success('Sesi Berhasil Difinalisasi', 'Seluruh pengerjaan peserta telah dinilai dan hasil siap dipublikasikan.');
      fetchSessionsAndExams();
    } catch (err: any) {
      alert.error('Gagal Memfinalisasi Sesi', err?.response?.data?.message || err.message || 'Terjadi kesalahan sistem.');
    }
  };

  const handlePublishSession = async (sess: ExamSession) => {
    const confirmed = await alert.confirm({
      title: 'Publikasikan Sesi Ujian?',
      text: `Sesi "${sess.name}" (${sess.code}) akan dipublikasikan dan dibuka untuk pendaftaran/pengerjaan peserta sesuai jadwal.`,
      confirmButtonText: 'Ya, Publikasikan Sesi',
      isDangerous: false,
    });
    if (!confirmed) return;

    setPublishingSessionId(sess.id);
    try {
      await sessionService.publishSession(sess.id);
      alert.toast(`Sesi "${sess.name}" berhasil dipublikasikan!`, 'success');
      fetchSessionsAndExams();
    } catch (err: any) {
      alert.error('Gagal Mempublikasikan Sesi', err?.response?.data?.message || err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setPublishingSessionId(null);
    }
  };

  const handleCancelSession = async (sess: ExamSession) => {
    const confirmed = await alert.confirm({
      title: 'Batalkan Sesi Ujian?',
      text: `Sesi "${sess.name}" (${sess.code}) akan dinonaktifkan dan mahasiswa tidak dapat lagi mengakses sesi ini.`,
      confirmButtonText: 'Ya, Batalkan Sesi',
      isDangerous: true,
    });
    if (!confirmed) return;

    setCancellingSessionId(sess.id);
    try {
      await sessionService.cancelSession(sess.id);
      alert.toast(`Sesi "${sess.name}" berhasil dibatalkan.`, 'warning');
      fetchSessionsAndExams();
    } catch (err: any) {
      alert.error('Gagal Membatalkan Sesi', err?.response?.data?.message || err.message || 'Terjadi kendala sistem.');
    } finally {
      setCancellingSessionId(null);
    }
  };

  const handleDeleteSession = async (sess: ExamSession) => {
    const enrolledNotice =
      sess.enrolled_count && sess.enrolled_count > 0
        ? `Terdapat ${sess.enrolled_count} peserta terdaftar pada sesi ini yang akan dikembalikan ke status belum terjadwal.`
        : 'Sesi ini belum memiliki peserta.';

    const confirmed = await alert.confirm({
      title: 'Hapus Sesi Ujian?',
      text: `Sesi "${sess.name}" (${sess.code}) akan dihapus permanen dari sistem. ${enrolledNotice}`,
      confirmButtonText: 'Ya, Hapus Sesi',
      cancelButtonText: 'Batal',
      isDangerous: true,
      icon: 'warning',
    });
    if (!confirmed) return;

    setDeletingSessionId(sess.id);
    try {
      await sessionService.deleteSession(sess.id);
      alert.toast(`Sesi "${sess.name}" berhasil dihapus.`, 'success');
      fetchSessionsAndExams();
    } catch (err: any) {
      alert.error(
        'Gagal Menghapus Sesi',
        err?.response?.data?.message || err.message || 'Sesi dengan riwayat pengerjaan ujian tidak dapat dihapus.'
      );
    } finally {
      setDeletingSessionId(null);
    }
  };

  const handleUnenrollStudent = async (enrollmentId: string, studentName: string) => {
    if (!activeSessionForEnroll) return;
    const confirmed = await alert.confirm({
      title: 'Batalkan Pendaftaran Peserta?',
      text: `Batalkan alokasi peserta "${studentName}" dari sesi "${activeSessionForEnroll.name}"? Peserta akan kembali tersedia untuk dijadwalkan pada sesi lain.`,
      confirmButtonText: 'Ya, Batalkan',
      isDangerous: true,
    });
    if (!confirmed) return;

    setUnenrollingStudentId(enrollmentId);
    try {
      await sessionService.unenrollStudent(activeSessionForEnroll.id, enrollmentId);
      alert.toast(`Peserta "${studentName}" berhasil dibatalkan dari sesi.`, 'success');
      // Refresh enrollments modal & main sessions
      const list = await sessionService.getEnrollments(activeSessionForEnroll.id);
      setEnrolledStudents(list);
      fetchSessionsAndExams();
    } catch (err: any) {
      alert.error('Gagal Membatalkan Pendaftaran', err?.response?.data?.message || err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setUnenrollingStudentId(null);
    }
  };

  const handleExportCSV = async (sess: ExamSession) => {
    try {
      const blob = await reportService.exportSessionCSV(sess.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan_Sesi_${sess.code}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      showToast('Laporan CSV sesi berhasil diunduh!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Gagal mengekspor laporan CSV.', 'error');
    }
  };

  const handleExportCredentialsPDF = async (sess: ExamSession) => {
    if ((sess.enrolled_count || 0) === 0) {
      showToast(`Belum ada peserta yang didaftarkan ke sesi "${sess.name}".`, 'warning');
      return;
    }
    setDownloadingPdfId(sess.id);
    try {
      const blob = await sessionService.exportSessionCredentialsPDF(sess.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Kredensial_Peserta_${sess.code}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      showToast(`Kartu kredensial sesi "${sess.name}" berhasil diunduh dalam format PDF!`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Gagal mengunduh kartu kredensial PDF.', 'error');
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const filteredSessions = useMemo(() => {
    const list = sessions.filter((s) => {
      const matchesSearch =
        s.code.toLowerCase().includes(search.toLowerCase()) ||
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        (s.exam_title && s.exam_title.toLowerCase().includes(search.toLowerCase()));
      if (!matchesSearch) return false;
      if (statusFilter === 'all') return true;
      return s.status === statusFilter;
    });

    return list.sort((a, b) => {
      // 1. Bobot Status:
      // - active (sedang berlangsung): Prioritas tertinggi (1)
      // - scheduled (terjadwal): Prioritas (2)
      // - draft: Prioritas (3)
      // - completed (selesai): Prioritas (4)
      // - cancelled (dibatalkan): Prioritas (5)
      const statusWeight: Record<string, number> = {
        active: 1,
        scheduled: 2,
        draft: 3,
        completed: 4,
        cancelled: 5,
      };

      const weightA = statusWeight[a.status] || 99;
      const weightB = statusWeight[b.status] || 99;

      if (weightA !== weightB) {
        return weightA - weightB;
      }

      // 2. Dalam kelompok status yang sama:
      // Sesi yang paling baru dibuat (created_at DESC) ditaruh paling atas
      const createdA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const createdB = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (createdA !== createdB) {
        return createdB - createdA;
      }

      // 3. Fallback: urutkan berdasarkan waktu mulai (starts_at DESC)
      const startA = a.starts_at ? new Date(a.starts_at).getTime() : 0;
      const startB = b.starts_at ? new Date(b.starts_at).getTime() : 0;
      return startB - startA;
    });
  }, [sessions, search, statusFilter]);

  const filteredCandidates: CandidateStudent[] = (candidateData?.candidates || []).filter((cand: CandidateStudent) => {
    if (candidateFilter === 'available' && cand.status !== 'available') return false;
    if (candidateFilter === 'other_session' && cand.status !== 'enrolled_other_session') return false;
    if (candidateCohortFilter !== 'all' && !cand.identifier.startsWith(candidateCohortFilter)) return false;
    if (candidateSearch.trim()) {
      const q = candidateSearch.toLowerCase();
      const mId = cand.identifier.toLowerCase().includes(q);
      const mName = cand.full_name.toLowerCase().includes(q);
      const mEmail = cand.email ? cand.email.toLowerCase().includes(q) : false;
      const mRole = cand.role ? cand.role.toLowerCase().includes(q) : false;
      const mInst = cand.institution ? cand.institution.toLowerCase().includes(q) : false;
      return mId || mName || mEmail || mRole || mInst;
    }
    return true;
  });

  const candidateAvailableCohorts = useMemo(() => {
    const set = new Set<string>();
    (candidateData?.candidates || []).forEach((c) => {
      const match = c.identifier.match(/^(\d{4})/);
      if (match) set.add(match[1]);
    });
    return Array.from(set).sort().reverse();
  }, [candidateData]);

  const visibleAvailableCandidates = useMemo(() => {
    return filteredCandidates.filter((c) => c.status === 'available');
  }, [filteredCandidates]);

  const areAllVisibleSelected =
    visibleAvailableCandidates.length > 0 &&
    visibleAvailableCandidates.every((c) => selectedIdentifiers.includes(c.identifier));

  const handleToggleSelectAllVisible = () => {
    if (!candidateData) return;
    const remainingSlots = candidateData.session.remaining_slots;
    if (areAllVisibleSelected) {
      const visibleIds = visibleAvailableCandidates.map((c) => c.identifier);
      setSelectedIdentifiers((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      const newSelected = [...selectedIdentifiers];
      for (const cand of visibleAvailableCandidates) {
        if (!newSelected.includes(cand.identifier) && newSelected.length < remainingSlots) {
          newSelected.push(cand.identifier);
        }
      }
      setSelectedIdentifiers(newSelected);
      if (newSelected.length >= remainingSlots) {
        showToast(`Batas kuota sesi (${remainingSlots} peserta) telah tercapai.`, 'info');
      }
    }
  };

  const activeSessions = useMemo(() => sessions.filter((s) => s.status === 'active'), [sessions]);
  const scheduledSessions = useMemo(() => sessions.filter((s) => s.status === 'scheduled'), [sessions]);
  const completedSessions = useMemo(() => sessions.filter((s) => s.status === 'completed'), [sessions]);
  const totalEnrolled = useMemo(() => sessions.reduce((acc, s) => acc + (Number(s.enrolled_count) || 0), 0), [sessions]);

  return (
    <div className="space-y-6">
      {/* Tab Navigasi Minimalis: Jadwal & Sesi vs Monitoring Live vs Data Peserta */}
      <div className="flex items-center gap-1 p-1 bg-[#f4effa] rounded-lg w-fit border border-[#e6e1eb]">
        <button
          type="button"
          onClick={() => handleTabChange('schedules')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'schedules'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Jadwal & Sesi Ujian</span>
          <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#eae2f5] text-[#583682] font-semibold">
            {sessions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('monitoring')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'monitoring'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <Radio className="w-3.5 h-3.5 text-[#583682]" />
          <span>Monitoring Pelaksanaan</span>
          {activeSessions.length > 0 ? (
            <span className="flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] bg-emerald-100 text-emerald-800 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              {activeSessions.length} Berjalan
            </span>
          ) : (
            <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#eae2f5] text-[#583682] font-semibold">
              Live
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('participants')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'participants'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Direktori Peserta</span>
        </button>
      </div>

      {activeTab === 'participants' ? (
        <AdminParticipantsPage hideHeaderTitle={true} />
      ) : activeTab === 'monitoring' ? (
        /* ==================== TAB 2: LIVE MONITORING & PROCTORING ==================== */
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-xl sm:text-2xl text-[#24212b]">
                  Monitoring Pelaksanaan Ujian
                </h1>
                {activeSessions.length > 0 && (
                  <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                    {activeSessions.length} Sesi Berjalan
                  </span>
                )}
              </div>
              <p className="text-xs text-[#706a7c] mt-0.5">
                Pusat pengawasan realtime pengawas ujian, rilis PIN/token, perpanjangan waktu, dan aktivitas proctoring lab.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={fetchSessionsAndExams}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                className="text-xs font-bold"
              >
                Segarkan Data
              </Button>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white border border-[#e6e1eb] rounded-[10px] shadow-2xs">
              <span className="text-[11px] font-bold text-[#706a7c] uppercase tracking-wider block mb-1">
                Sesi Sedang Berjalan
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-display font-bold text-2xl text-[#287a58]">
                  {activeSessions.length}
                </span>
                <span className="text-xs text-[#706a7c]">sesi aktif</span>
              </div>
            </div>

            <div className="p-4 bg-white border border-[#e6e1eb] rounded-[10px] shadow-2xs">
              <span className="text-[11px] font-bold text-[#706a7c] uppercase tracking-wider block mb-1">
                Sesi Terjadwal
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-display font-bold text-2xl text-[#583682]">
                  {scheduledSessions.length}
                </span>
                <span className="text-xs text-[#706a7c]">siaga</span>
              </div>
            </div>

            <div className="p-4 bg-white border border-[#e6e1eb] rounded-[10px] shadow-2xs">
              <span className="text-[11px] font-bold text-[#706a7c] uppercase tracking-wider block mb-1">
                Sesi Selesai
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-display font-bold text-2xl text-[#24212b]">
                  {completedSessions.length}
                </span>
                <span className="text-xs text-[#706a7c]">sesi</span>
              </div>
            </div>

            <div className="p-4 bg-white border border-[#e6e1eb] rounded-[10px] shadow-2xs">
              <span className="text-[11px] font-bold text-[#706a7c] uppercase tracking-wider block mb-1">
                Total Peserta Plotting
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-display font-bold text-2xl text-[#583682]">
                  {totalEnrolled}
                </span>
                <span className="text-xs text-[#706a7c]">peserta</span>
              </div>
            </div>
          </div>

          {/* Active Sessions List or Standby State */}
          {activeSessions.length > 0 ? (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-base text-[#24212b] flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
                <span>Sesi yang Sedang Berjalan Saat Ini</span>
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {activeSessions.map((sess) => (
                  <div
                    key={sess.id}
                    className="p-5 bg-white border-2 border-[#583682]/20 hover:border-[#583682] rounded-[12px] shadow-xs flex flex-col justify-between gap-4 transition"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#583682] bg-[#eae2f5] px-2 py-0.5 rounded">
                              {sess.code}
                            </span>
                            <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                              Sedang Berlangsung
                            </span>
                          </div>
                          <h3 className="font-display font-bold text-lg text-[#24212b] mt-1.5">
                            {sess.name}
                          </h3>
                          <p className="text-xs text-[#706a7c]">
                            Paket: <strong>{sess.exam_title || 'Paket Ujian'}</strong>
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 py-3 border-y border-[#f0ebf5] text-xs">
                        <div>
                          <span className="text-[#8a7f96] block text-[11px]">Waktu Ujian (WIB):</span>
                          <span className="font-semibold text-[#24212b]">
                            {formatWIBDateTime(sess.starts_at).slice(11, 16)} - {formatWIBDateTime(sess.ends_at).slice(11, 16)} WIB
                          </span>
                        </div>
                        <div>
                          <span className="text-[#8a7f96] block text-[11px]">Kapasitas Lab:</span>
                          <span className="font-semibold text-[#24212b]">
                            <strong>{sess.enrolled_count || 0}</strong> / {sess.capacity || 27} PC Terisi
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <Button
                        variant="primary"
                        onClick={() => handleOpenProctor(sess)}
                        leftIcon={<Radio className="w-4 h-4 text-red-400 animate-pulse" />}
                        className="text-xs font-bold flex-1"
                      >
                        Buka Konsol Pengawas (Live Proctor)
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => handleExportBapPDF(sess)}
                        leftIcon={<FileText className="w-3.5 h-3.5" />}
                        className="text-xs font-bold"
                        title="Cetak Berita Acara / Presensi"
                      >
                        BAP Presensi
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => handleFinalizeSession(sess)}
                        className="text-xs text-[#706a7c] hover:text-[#24212b]"
                        title="Tutup & Finalisasi Sesi"
                      >
                        Finalisasi
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Standby Card */
            <div className="p-8 bg-white border border-[#e6e1eb] rounded-[12px] shadow-2xs text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#faf6fd] border border-[#eae2f5] text-[#583682] flex items-center justify-center mx-auto shadow-2xs">
                <Radio className="w-6 h-6 text-[#583682]" />
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="font-display font-bold text-lg text-[#24212b] mb-1">
                  Tidak Ada Sesi Ujian yang Sedang Berjalan
                </h3>
                <p className="text-xs text-[#706a7c] leading-relaxed">
                  Seluruh 27 PC Lab Komputer FIA Universitas Madura dalam status siaga. Anda dapat memantau sesi yang terjadwal di bawah atau mengaktifkan sesi dari tab Jadwal Sesi.
                </p>
              </div>

              {scheduledSessions.length > 0 && (
                <div className="pt-4 max-w-2xl mx-auto border-t border-[#f0ebf5]">
                  <span className="text-[11px] font-bold text-[#706a7c] uppercase tracking-wider block mb-3 text-left">
                    Sesi Terjadwal Berikutnya ({scheduledSessions.length})
                  </span>
                  <div className="space-y-2 text-left">
                    {scheduledSessions.slice(0, 3).map((sess) => (
                      <div
                        key={sess.id}
                        className="p-3 bg-[#faf9fc] border border-[#e6e1eb] rounded-[8px] flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[#583682]">{sess.code}</span>
                            <span className="font-semibold text-[#24212b]">{sess.name}</span>
                          </div>
                          <span className="text-[11px] text-[#8a7f96]">
                            {formatWIBDateTime(sess.starts_at)} · {sess.enrolled_count || 0} Peserta Terdaftar
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="secondary"
                            onClick={() => handleOpenProctor(sess)}
                            leftIcon={<Radio className="w-3.5 h-3.5 text-red-600" />}
                            className="text-xs font-bold h-8"
                          >
                            Konsol Proctor
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* ==================== TAB 1: SCHEDULES MANAGEMENT ==================== */
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
            <div>
              <h1 className="font-display font-bold text-xl sm:text-2xl text-[#24212b]">
                Jadwal Sesi Ujian
              </h1>
              <p className="text-xs text-[#706a7c] mt-0.5">
                Kelola jadwal sesi ujian, alokasi kapasitas lab komputer, dan cetak dokumen ujian.
              </p>
            </div>

            <Button
              variant="primary"
              onClick={openCreateModal}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Buat Sesi Baru
            </Button>
          </div>

          {error && <ErrorAlert message={error} onRetry={fetchSessionsAndExams} />}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="w-full sm:max-w-md">
              <Input
                placeholder="Cari kode atau nama sesi..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftIcon={<Search className="w-3.5 h-3.5 text-gray-400" />}
                className="h-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-[#595562] shrink-0" />
              <span className="text-xs text-[#706a7c] font-semibold whitespace-nowrap">Status:</span>
              <select
                value={statusFilter}
                onChange={(e: any) => setStatusFilter(e.target.value)}
                className="h-9 px-3 text-xs bg-white border border-[#e6e1eb] rounded text-[#24212b] font-medium focus:border-[#583682] outline-none cursor-pointer"
              >
                <option value="all">Semua Status ({sessions.length})</option>
                <option value="active">Sedang Berjalan ({sessions.filter((s) => s.status === 'active').length})</option>
                <option value="scheduled">Terjadwal ({sessions.filter((s) => s.status === 'scheduled').length})</option>
                <option value="completed">Selesai ({sessions.filter((s) => s.status === 'completed').length})</option>
                <option value="cancelled">Dibatalkan ({sessions.filter((s) => s.status === 'cancelled').length})</option>
              </select>
            </div>
          </div>

          <Card hasShadow className="overflow-hidden p-0 border border-[#e6e1eb]">
        {loading ? (
          <div className="p-6">
            <CardSkeleton />
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Belum Ada Sesi Ujian"
              description="Buka sesi baru untuk mulai mengizinkan mahasiswa terdaftar mengakses LOGIC."
              icon={<Calendar className="w-8 h-8 text-[#583682]" />}
              action={{ label: 'Buka Sesi Baru', onClick: openCreateModal }}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#faf9fc] border-b border-[#e6e1eb] text-[#595562] uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-3.5">Kode Sesi</th>
                  <th className="px-6 py-3.5">Nama Sesi</th>
                  <th className="px-6 py-3.5">Paket Ujian Terpilih</th>
                  <th className="px-6 py-3.5">Waktu Mulai (WIB)</th>
                  <th className="px-6 py-3.5">Waktu Selesai (WIB)</th>
                  <th className="px-6 py-3.5">Peserta</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6e1eb]">
                {filteredSessions
                  .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                  .map((sess) => (
                  <tr key={sess.id} className="hover:bg-[#faf9fc]/80 transition">
                    <td className="px-6 py-4 font-mono font-bold text-[#583682]">
                      <span className="bg-[#eae2f5] px-2 py-0.5 rounded">{sess.code}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-[#24212b] text-sm">{sess.name}</div>
                      <div className="text-[11px] text-[#595562] mt-0.5">
                        Kapasitas: {sess.capacity || 27} PC Lab
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-[#24212b] text-xs">
                        {sess.exam_title || 'Ujian Kompetensi FIA'}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#583682] bg-[#f6f2fa] px-1.5 py-0.5 rounded border border-[#cfc2df]">
                          <Calendar className="w-3 h-3 text-[#583682]" /> Th. {sess.exam_year || exams.find(e => e.id === sess.exam_id)?.year || '2026'}
                        </span>
                        {Number(exams.find(e => e.id === sess.exam_id)?.total_rules_count || 0) > 0 && (
                          <span className="text-[10px] text-[#287a58] font-semibold">
                            • {exams.find(e => e.id === sess.exam_id)?.total_rules_count} Soal
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[#595562] whitespace-nowrap font-medium">
                      {formatWIBDateTime(sess.starts_at)}
                    </td>
                    <td className="px-6 py-4 text-[#595562] whitespace-nowrap font-medium">
                      {formatWIBDateTime(sess.ends_at)}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => openViewEnrollments(sess)}
                        className="text-[#583682] hover:underline font-bold flex items-center gap-1"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>{sess.enrolled_count || 0} / {sess.capacity || 27} Peserta</span>
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        variant={
                          sess.status === 'active'
                            ? 'success'
                            : sess.status === 'completed'
                            ? 'neutral'
                            : sess.status === 'cancelled'
                            ? 'danger'
                            : sess.status === 'draft'
                            ? 'warning'
                            : 'purple'
                        }
                      >
                        {sess.status === 'active'
                          ? 'SEDANG BERJALAN'
                          : sess.status === 'completed'
                          ? 'SELESAI'
                          : sess.status === 'cancelled'
                          ? 'DIBATALKAN'
                          : sess.status === 'draft'
                          ? 'DRAF'
                          : 'TERJADWAL'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {/* 1. Tombol Operasional Lab */}
                        <div className="inline-flex items-center gap-0.5 bg-[#f6f2fa] p-0.5 rounded-lg border border-[#e6e1eb]">
                          {/* Ruang Monitor Pengawas Live */}
                          {sess.status !== 'cancelled' && (
                            <button
                              onClick={() => handleOpenProctor(sess)}
                              className="p-1.5 text-red-600 hover:bg-white rounded-md transition shadow-2xs"
                              title="Ruang Pengawas Ujian Realtime (Live Proctoring & PIN)"
                            >
                              <Radio className={`w-4 h-4 ${sess.status === 'active' ? 'animate-pulse text-red-600' : ''}`} />
                            </button>
                          )}

                          {/* Daftarkan Peserta */}
                          {sess.status !== 'completed' && sess.status !== 'cancelled' && (
                            <button
                              onClick={() => openEnrollModal(sess)}
                              className="p-1.5 text-[#583682] hover:bg-white rounded-md transition shadow-2xs"
                              title="Alokasikan Peserta (FR-S04)"
                            >
                              <UserPlus className="w-4 h-4" />
                            </button>
                          )}

                          {/* Cetak BAP Presensi Sesi */}
                          <button
                            onClick={() => handleExportBapPDF(sess)}
                            disabled={downloadingBapId === sess.id}
                            className="p-1.5 text-indigo-600 hover:bg-white rounded-md transition shadow-2xs"
                            title="Cetak Berita Acara & Daftar Hadir Lab (PDF)"
                          >
                            <FileText className={`w-4 h-4 ${downloadingBapId === sess.id ? 'animate-pulse' : ''}`} />
                          </button>

                          {/* Cetak Kartu Kredensial PDF */}
                          <button
                            onClick={() => handleExportCredentialsPDF(sess)}
                            disabled={downloadingPdfId === sess.id}
                            className="p-1.5 text-amber-600 hover:bg-white rounded-md transition shadow-2xs"
                            title="Cetak Kartu Login Peserta (PDF)"
                          >
                            <Printer className={`w-4 h-4 ${downloadingPdfId === sess.id ? 'animate-pulse' : ''}`} />
                          </button>
                        </div>

                        {/* 2. Tombol Konfigurasi & Governance */}
                        <div className="inline-flex items-center gap-0.5 bg-gray-50 p-0.5 rounded-lg border border-[#e6e1eb]">
                          {/* Ubah Sesi */}
                          {sess.status !== 'completed' && sess.status !== 'cancelled' && (
                            <button
                              onClick={() => openEditModal(sess)}
                              className="p-1.5 text-[#583682] hover:bg-white rounded-md transition shadow-2xs"
                              title="Ubah Waktu & Kapasitas Sesi"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}

                          {/* Unduh Laporan CSV */}
                          <button
                            onClick={() => handleExportCSV(sess)}
                            className="p-1.5 text-gray-600 hover:bg-white rounded-md transition shadow-2xs"
                            title="Unduh Rekapitulasi CSV"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          {/* Publikasikan Sesi (Khusus Draf) */}
                          {sess.status === 'draft' && (
                            <button
                              onClick={() => handlePublishSession(sess)}
                              disabled={publishingSessionId === sess.id}
                              className="p-1.5 text-blue-600 hover:bg-white rounded-md transition shadow-2xs cursor-pointer"
                              title="Publikasikan Sesi (Buka untuk Pengerjaan)"
                            >
                              <Send className={`w-4 h-4 ${publishingSessionId === sess.id ? 'animate-spin' : ''}`} />
                            </button>
                          )}

                          {/* Finalisasi Sesi */}
                          {sess.status !== 'completed' && sess.status !== 'cancelled' && (
                            <button
                              onClick={() => handleFinalizeSession(sess)}
                              className="p-1.5 text-emerald-600 hover:bg-white rounded-md transition shadow-2xs"
                              title="Finalisasi & Nilai Sesi"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}

                          {/* Batalkan Sesi */}
                          {sess.status !== 'completed' && sess.status !== 'cancelled' && (
                            <button
                              onClick={() => handleCancelSession(sess)}
                              disabled={cancellingSessionId === sess.id}
                              className="p-1.5 text-rose-600 hover:bg-white rounded-md transition shadow-2xs"
                              title="Batalkan Sesi Ujian"
                            >
                              <Ban className={`w-4 h-4 ${cancellingSessionId === sess.id ? 'animate-spin' : ''}`} />
                            </button>
                          )}

                          {/* Hapus Sesi */}
                          {(sess.status === 'scheduled' || sess.status === 'cancelled' || sess.status === 'draft' || !sess.status) ? (
                            <button
                              onClick={() => handleDeleteSession(sess)}
                              disabled={deletingSessionId === sess.id}
                              className="p-1.5 text-red-600 hover:bg-white rounded-md transition shadow-2xs cursor-pointer"
                              title="Hapus Sesi Ujian"
                            >
                              <Trash2 className={`w-4 h-4 ${deletingSessionId === sess.id ? 'animate-spin' : ''}`} />
                            </button>
                          ) : (
                            <span
                              className="p-1.5 text-gray-300 rounded-md cursor-not-allowed inline-flex items-center"
                              title={
                                sess.status === 'completed'
                                  ? 'Sesi tidak dapat dihapus karena sudah selesai dan memiliki riwayat nilai peserta.'
                                  : 'Sesi sedang berjalan. Batalkan atau selesaikan sesi terlebih dahulu sebelum menghapus.'
                              }
                            >
                              <Trash2 className="w-4 h-4" />
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={Math.max(1, Math.ceil(filteredSessions.length / pageSize))}
            totalItems={filteredSessions.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
            itemLabel="sesi ujian"
          />
        </>
      )}
          </Card>
        </div>
      )}

      {/* Create Session Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Buat Sesi"
        description="Atur paket, kapasitas, dan waktu ujian."
        maxWidth="lg"
        footer={
          exams.length > 0 ? (
            <div className="flex items-center justify-between gap-3 w-full">
              <div className="text-[11px] text-[#706a7c] flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#583682] shrink-0" />
                <span>Lab Komputer: <strong>27 PC</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setCreateModalOpen(false)}
                  className="text-xs"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  form="create-session-form"
                  variant="primary"
                  isLoading={savingSession}
                  leftIcon={<Plus className="w-4 h-4" />}
                  className="text-xs shadow-xs"
                >
                  Simpan
                </Button>
              </div>
            </div>
          ) : undefined
        }
      >
        {exams.length === 0 ? (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-amber-900">Belum Ada Paket</h4>
                <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                  Buat paket ujian terlebih dahulu.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-amber-200/60">
              <Button type="button" variant="ghost" onClick={() => setCreateModalOpen(false)}>
                Tutup
              </Button>
              <a
                href="/admin/exams"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#583682] text-white text-xs font-bold rounded hover:bg-[#432963] transition"
              >
                Buat Paket &rarr;
              </a>
            </div>
          </div>
        ) : (
          <form id="create-session-form" onSubmit={handleSaveSession} className="space-y-4">
            {/* 1. PAKET UJIAN */}
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Paket Ujian <span className="text-[#b63b48]">*</span>
              </label>
              <div className="relative">
                <select
                  value={selectedExamId}
                  onChange={(e) => {
                    const newId = e.target.value;
                    setSelectedExamId(newId);
                    const ex = exams.find((x) => x.id === newId);
                    if (ex?.duration_minutes && startsAt) {
                      setEndsAt(addMinutesToWIBDateTime(startsAt, ex.duration_minutes));
                    }
                  }}
                  className="w-full h-10 px-3 pr-8 bg-white border border-[#cfc9d6] focus:border-[#583682] focus:ring-1 focus:ring-[#583682] rounded-[6px] text-xs font-semibold text-[#24212b] appearance-none outline-none transition cursor-pointer"
                  required
                >
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex.code}) — {ex.duration_minutes || 90} Menit · Th. {ex.year || '2026'}{ex.status !== 'active' ? ` [${ex.status.toUpperCase()}]` : ''}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                  <Filter className="w-3.5 h-3.5 rotate-90 text-[#706a7c]" />
                </div>
              </div>
              {selectedExam && (
                <div className="space-y-1.5 mt-1.5">
                  <p className="text-[11px] text-[#706a7c] flex items-center gap-1.5 font-medium">
                    <Clock className="w-3.5 h-3.5 text-[#583682]" />
                    <span>{selectedExam.duration_minutes || 90} Menit</span>
                    <span>•</span>
                    <span>
                      {Number(selectedExam.total_rules_count || 0) > 0
                        ? `${selectedExam.total_rules_count} Soal`
                        : 'Komposisi soal belum diatur'}
                    </span>
                    <span>•</span>
                    <span className="text-[#287a58] font-semibold">Tahun {selectedExam.year || '2026'}</span>
                  </p>
                  {Number(selectedExam.total_rules_count || 0) === 0 && (
                    <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Paket ujian ini belum memiliki komposisi subtes soal. Pastikan atur komposisi terlebih dahulu sebelum ujian dimulai.</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 2. IDENTITAS & KAPASITAS SESI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-[#24212b]">
                    Kode Sesi <span className="text-[#b63b48]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={generateNewSessionCode}
                    className="text-[10px] text-[#583682] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    title="Buat kode acak baru"
                  >
                    <RefreshCw className="w-2.5 h-2.5" /> Acak
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={sessionCode}
                  onChange={(e) => setSessionCode(e.target.value.toUpperCase())}
                  placeholder="Kode"
                  className="w-full h-10 px-3 bg-white border border-[#cfc9d6] focus:border-[#583682] focus:ring-1 focus:ring-[#583682] rounded-[6px] text-xs font-mono font-bold text-[#583682] uppercase outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-[#24212b]">
                    Kapasitas <span className="text-[#b63b48]">*</span>
                  </label>
                  <span className="text-[10px] text-[#706a7c]">Maks. 27</span>
                </div>
                <input
                  type="number"
                  required
                  min={1}
                  max={27}
                  value={sessionCapacity}
                  onChange={(e) => setSessionCapacity(e.target.value)}
                  placeholder="Kapasitas"
                  className="w-full h-10 min-h-0 px-3 bg-white border border-[#cfc9d6] focus:border-[#583682] focus:ring-1 focus:ring-[#583682] rounded-[6px] text-xs font-semibold text-[#24212b] outline-none"
                />
              </div>
            </div>

            {/* 3. WAKTU & JADWAL PELAKSANAAN */}
            <SessionSchedulePicker
              startsAt={startsAt}
              endsAt={endsAt}
              onChange={(start, end) => {
                setStartsAt(start);
                setEndsAt(end);
              }}
              examDurationMinutes={exams.find((e) => e.id === selectedExamId)?.duration_minutes}
            />
          </form>
        )}
      </Modal>

      {/* Enroll Participants Modal (FR-S04 with Collision Preview, Max 27, Auto/Manual) */}
      <Modal
        isOpen={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        title={`Daftarkan Peserta: ${activeSessionForEnroll?.name}`}
        description="Pilih peserta untuk dialokasikan ke sesi ini."
        maxWidth="3xl"
        footer={
          <div className="flex items-center justify-between gap-2 w-full">
            <button
              type="button"
              onClick={handlePreviewEnrollment}
              disabled={previewingEnroll}
              className="text-xs text-[#706a7c] hover:text-[#583682] font-semibold px-2 py-1.5 rounded transition cursor-pointer"
            >
              {previewingEnroll ? 'Memeriksa...' : 'Cek Bentrok Jadwal'}
            </button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEnrollModalOpen(false)}
                className="text-xs min-h-[34px] px-3.5"
              >
                Batal
              </Button>

              <Button
                type="button"
                variant="primary"
                onClick={handleCommitEnrollment}
                isLoading={enrolling}
                disabled={
                  (enrollMode === 'candidate_list' && selectedIdentifiers.length === 0) ||
                  (enrollMode === 'manual_input' && !identifiersText.trim())
                }
                className="text-xs min-h-[34px] px-4 font-bold"
              >
                Simpan Peserta (
                {enrollMode === 'candidate_list'
                  ? selectedIdentifiers.length
                  : identifiersText.split(/[\n,;]/).map((s) => s.trim()).filter(Boolean).length}
                )
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-3.5">
          {/* Ringkasan Kuota Sesi (Minimalis & Ringkas) */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#fcfbfe] border border-[#f0ebf5] rounded-[8px] text-xs">
            <div className="flex items-center gap-3 sm:gap-4 text-[#706a7c]">
              <div>
                <span className="text-[#8a7f96]">Kapasitas: </span>
                <strong className="text-[#24212b]">
                  {candidateData?.session?.capacity ?? (activeSessionForEnroll?.capacity || 27)} PC
                </strong>
              </div>
              <span className="text-[#d8cde6]">•</span>
              <div>
                <span className="text-[#8a7f96]">Terdaftar: </span>
                <strong className="text-[#583682]">
                  {candidateData?.session?.current_enrolled ?? (activeSessionForEnroll?.enrolled_count || 0)}
                </strong>
              </div>
              <span className="text-[#d8cde6]">•</span>
              <div>
                <span className="text-[#8a7f96]">Sisa Kuota: </span>
                <strong
                  className={
                    (candidateData?.session?.remaining_slots ?? 27) > 0 ? 'text-[#287a58]' : 'text-[#b63b48]'
                  }
                >
                  {candidateData?.session?.remaining_slots ?? 27} Kursi
                </strong>
              </div>
            </div>
            <div className="text-[#706a7c]">
              <span className="text-[#8a7f96]">Belum Terjadwal: </span>
              <strong className="text-[#583682]">{candidateData?.stats.available_count ?? 0} Peserta</strong>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex border-b border-[#eee8f4] gap-6 text-xs">
            <button
              type="button"
              onClick={() => setEnrollMode('candidate_list')}
              className={`pb-2 font-bold transition flex items-center gap-1.5 border-b-2 -mb-[1px] cursor-pointer ${
                enrollMode === 'candidate_list'
                  ? 'border-[#583682] text-[#583682]'
                  : 'border-transparent text-[#706a7c] hover:text-[#24212b]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Daftar Peserta</span>
            </button>
            <button
              type="button"
              onClick={() => setEnrollMode('manual_input')}
              className={`pb-2 font-bold transition flex items-center gap-1.5 border-b-2 -mb-[1px] cursor-pointer ${
                enrollMode === 'manual_input'
                  ? 'border-[#583682] text-[#583682]'
                  : 'border-transparent text-[#706a7c] hover:text-[#24212b]'
              }`}
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Input Manual (Tempel NIM)</span>
            </button>
          </div>

          {/* TAB 1: CANDIDATE LIST (CHECKLIST & AUTO SELECT) */}
          {enrollMode === 'candidate_list' && (
            <div className="space-y-3">
              {/* Toolbar: Auto-Select + Search + Filter */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAutoSelectCandidates}
                    disabled={
                      (candidateData?.session?.remaining_slots ?? 0) <= 0 ||
                      (candidateData?.stats.available_count || 0) === 0
                    }
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-bold text-white bg-[#583682] hover:bg-[#432963] disabled:opacity-50 disabled:cursor-not-allowed rounded-[6px] transition shadow-xs cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      Pilih Otomatis (
                      {Math.min(
                        candidateData?.session?.remaining_slots ?? 27,
                        candidateData?.stats.available_count || 0
                      )}
                      )
                    </span>
                  </button>

                  {selectedIdentifiers.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearSelectedCandidates}
                      className="inline-flex items-center h-8 px-2.5 text-xs font-semibold text-[#b63b48] hover:bg-[#feecee] rounded-[6px] transition cursor-pointer"
                    >
                      Batal ({selectedIdentifiers.length})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => activeSessionForEnroll && fetchCandidatesForSession(activeSessionForEnroll.id)}
                    disabled={loadingCandidates}
                    className="inline-flex items-center justify-center w-8 h-8 text-[#706a7c] hover:text-[#583682] hover:bg-[#f6f2fa] rounded-[6px] border border-[#e6e1eb] transition cursor-pointer"
                    title="Muat ulang daftar"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingCandidates ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative w-44 sm:w-52">
                    <input
                      type="text"
                      placeholder="Cari nama / NIM..."
                      value={candidateSearch}
                      onChange={(e) => setCandidateSearch(e.target.value)}
                      className="w-full h-8 pl-8 pr-3 text-xs bg-white border border-[#cfc9d6] focus:border-[#583682] focus:ring-1 focus:ring-[#583682] rounded-[6px] text-[#24212b] placeholder-[#8a7f96] outline-none transition"
                    />
                    <Search className="w-3.5 h-3.5 text-[#8a7f96] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  <select
                    value={candidateFilter}
                    onChange={(e: any) => setCandidateFilter(e.target.value)}
                    className="h-8 px-2.5 text-xs bg-white border border-[#cfc9d6] focus:border-[#583682] focus:ring-1 focus:ring-[#583682] rounded-[6px] text-[#24212b] outline-none transition cursor-pointer"
                  >
                    <option value="available">
                      Belum Terjadwal ({candidateData?.stats.available_count ?? 0})
                    </option>
                    <option value="all">
                      Semua ({candidateData?.stats.total_students ?? 0})
                    </option>
                    <option value="other_session">
                      Sesi Lain ({candidateData?.stats.enrolled_other_session ?? 0})
                    </option>
                  </select>

                  <select
                    value={candidateCohortFilter}
                    onChange={(e) => setCandidateCohortFilter(e.target.value)}
                    className="h-8 px-2 text-xs bg-white border border-[#cfc9d6] focus:border-[#583682] focus:ring-1 focus:ring-[#583682] rounded-[6px] text-[#24212b] outline-none transition cursor-pointer"
                    title="Filter Angkatan Mahasiswa (4 Digit Pertama NIM)"
                  >
                    <option value="all">Semua Angkatan</option>
                    {candidateAvailableCohorts.map((yr) => (
                      <option key={yr} value={yr}>
                        Angkatan {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Candidates Table (Minimalist & Clean) */}
              <div className="border border-[#e6e1eb] rounded-[8px] overflow-hidden">
                <div className="max-h-72 overflow-y-auto no-scrollbar">
                  {loadingCandidates ? (
                    <div className="p-4 space-y-2">
                      <Skeleton className="h-7 w-full" />
                      <Skeleton className="h-7 w-full" />
                      <Skeleton className="h-7 w-full" />
                    </div>
                  ) : filteredCandidates.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#706a7c]">
                      {candidateSearch ? 'Tidak ada peserta yang cocok dengan pencarian.' : 'Tidak ada peserta pada filter ini.'}
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#fcfbfe] border-b border-[#e6e1eb] text-[#706a7c] font-bold sticky top-0 z-10">
                        <tr>
                          <th className="p-2.5 w-10 text-center">
                            <input
                              type="checkbox"
                              checked={areAllVisibleSelected}
                              onChange={handleToggleSelectAllVisible}
                              title="Pilih semua yang tampil"
                              className="w-4 h-4 rounded text-[#583682] border-[#cfc9d6] focus:ring-[#583682] cursor-pointer"
                            />
                          </th>
                          <th className="p-2.5 w-28">NIM</th>
                          <th className="p-2.5">Nama & Institusi</th>
                          <th className="p-2.5 w-28 text-right pr-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eee8f4]">
                        {filteredCandidates.map((cand) => {
                          const isSelected = selectedIdentifiers.includes(cand.identifier);
                          const remainingSlots = candidateData?.session?.remaining_slots ?? 27;
                          const isSelectionDisabled =
                            cand.status !== 'available' || (!isSelected && selectedIdentifiers.length >= remainingSlots);

                          return (
                            <tr
                              key={cand.identifier}
                              onClick={() => {
                                if (cand.status === 'available') {
                                  toggleSelectCandidate(cand.identifier);
                                }
                              }}
                              className={`transition ${
                                isSelected
                                  ? 'bg-[#f7f2fc] hover:bg-[#efe6f8]'
                                  : cand.status === 'available'
                                  ? 'hover:bg-[#faf9fc] cursor-pointer'
                                  : 'opacity-55 bg-gray-50/50 cursor-not-allowed'
                              }`}
                            >
                              <td className="p-2.5 w-10 text-center" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  disabled={isSelectionDisabled}
                                  onChange={() => toggleSelectCandidate(cand.identifier)}
                                  className="w-4 h-4 rounded text-[#583682] border-[#cfc9d6] focus:ring-[#583682] cursor-pointer disabled:cursor-not-allowed"
                                />
                              </td>
                              <td className="p-2.5 font-mono text-xs font-semibold text-[#24212b]">
                                <span>{cand.identifier}</span>
                                {cand.role === 'umum' && (
                                  <span className="ml-1.5 inline-block text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                    UMUM
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5">
                                <div className="font-semibold text-xs text-[#24212b]">{cand.full_name}</div>
                                <div className="text-[11px] text-[#706a7c] flex items-center gap-1.5">
                                  <span>{cand.institution || 'FIA UNIRA'}</span>
                                  {cand.email && (
                                    <>
                                      <span className="text-[#d8cde6]">•</span>
                                      <span className="text-[#8a7f96] truncate max-w-[220px]">{cand.email}</span>
                                    </>
                                  )}
                                </div>
                              </td>
                              <td className="p-2.5 text-right pr-4">
                                {cand.status === 'available' ? (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    Siap
                                  </span>
                                ) : cand.status === 'already_enrolled' ? (
                                  <span className="text-xs text-[#583682] font-semibold">Di Sesi Ini</span>
                                ) : cand.status === 'enrolled_other_session' ? (
                                  <span className="text-[11px] text-blue-600 font-medium truncate max-w-[110px] inline-block">
                                    {cand.other_session_name || 'Sesi Lain'}
                                  </span>
                                ) : cand.status === 'schedule_overlap' ? (
                                  <span className="text-xs text-rose-600 font-semibold">Bentrok</span>
                                ) : cand.status === 'already_passed' ? (
                                  <span className="text-xs text-slate-500 font-medium">Lulus</span>
                                ) : cand.status === 'suspended' ? (
                                  <span className="text-xs text-red-600 font-medium">Nonaktif</span>
                                ) : (
                                  <span className="text-xs text-[#706a7c]">{cand.status}</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Table Live Counter & Status */}
              <div className="flex items-center justify-between text-xs pt-0.5 px-0.5">
                <div className="text-[#706a7c]">
                  Terpilih:{' '}
                  <strong
                    className={
                      selectedIdentifiers.length >= (candidateData?.session?.remaining_slots ?? 27)
                        ? 'text-[#b63b48]'
                        : 'text-[#583682]'
                    }
                  >
                    {selectedIdentifiers.length}
                  </strong>{' '}
                  / {candidateData?.session?.remaining_slots ?? 27} Sisa Kuota{' '}
                  <span className="text-[#8a7f96]">(Maks. {candidateData?.session?.capacity ?? 27} PC)</span>
                </div>

                {selectedIdentifiers.length >= (candidateData?.session?.remaining_slots ?? 27) && (
                  <span className="text-[11px] text-[#b63b48] font-bold">
                    ✓ Kuota sesi penuh
                  </span>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MANUAL TEXTAREA INPUT */}
          {enrollMode === 'manual_input' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#24212b] mb-1.5">
                  Daftar NIM / Nomor Peserta (Satu per baris atau pisahkan koma)
                </label>
                <textarea
                  rows={4}
                  value={identifiersText}
                  onChange={(e) => setIdentifiersText(e.target.value)}
                  placeholder="NIM"
                  className="w-full p-3 font-mono text-xs bg-white border border-[#e6e1eb] rounded outline-none focus:border-[#583682]"
                />
              </div>

              {/* Live Count & Split Helper */}
              {(() => {
                const list = identifiersText.split(/[\n,;]/).map((s) => s.trim()).filter(Boolean);
                const remainingSlots = candidateData?.session?.remaining_slots ?? (activeSessionForEnroll?.capacity || 27);
                const isExcess = list.length > remainingSlots;

                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#595562]">
                        Terdeteksi:{' '}
                        <span className={`font-bold ${isExcess ? 'text-[#b63b48]' : 'text-[#287a58]'}`}>
                          {list.length} NIM
                        </span>{' '}
                        / {remainingSlots} Sisa Kuota
                      </span>

                      {isExcess && (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={handleSplitManualNIMs}
                          className="text-xs h-7 px-2 bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                          leftIcon={<Scissors className="w-3.5 h-3.5 text-amber-700" />}
                        >
                          Ambil {remainingSlots} NIM Pertama
                        </Button>
                      )}
                    </div>

                    {isExcess && (
                      <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          Jumlah NIM ({list.length}) melebihi kuota ({remainingSlots}). Klik "Ambil {remainingSlots} NIM Pertama" untuk memotong sisanya.
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Excess NIM Storage & Copy */}
              {remainingExcessNIMs.length > 0 && (
                <div className="p-3 bg-purple-50 border border-purple-200 rounded space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#583682]">
                      Sisa {remainingExcessNIMs.length} NIM Disimpan:
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleCopyExcessNIMs}
                      className="text-xs h-6 px-2 text-[#583682] hover:bg-[#eae2f5]"
                      leftIcon={<Copy className="w-3 h-3" />}
                    >
                      Salin NIM
                    </Button>
                  </div>
                  <div className="font-mono text-[11px] text-[#595562] max-h-20 overflow-y-auto bg-white p-2 rounded border border-purple-100">
                    {remainingExcessNIMs.join(', ')}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Collision Preview Results */}
          {enrollPreview && (
            <div className="p-3 bg-[#faf9fc] rounded border border-[#e6e1eb] text-xs space-y-2">
              <div className="font-bold text-[#24212b]">
                Hasil Cek Jadwal:
              </div>
              <div className="flex gap-4">
                <span className="text-[#287a58] font-semibold">
                  Siap Didaftarkan: {enrollPreview.valid_count || 0}
                </span>
                <span className="text-[#b63b48] font-semibold">
                  Bentrok / Tidak Valid: {enrollPreview.skipped_count || 0}
                </span>
              </div>
              {enrollPreview.skipped && enrollPreview.skipped.length > 0 && (
                <div className="mt-2 space-y-1 text-[11px] text-[#b63b48]">
                  {enrollPreview.skipped.map((s: any, idx: number) => (
                    <div key={idx}>
                      • {s.identifier}: {s.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* View Enrolled Students Modal */}
      <Modal
        isOpen={viewEnrollmentsModalOpen}
        onClose={() => setViewEnrollmentsModalOpen(false)}
        title={`Daftar Peserta: ${activeSessionForEnroll?.name}`}
        description="Peserta yang telah terdaftar dalam sesi ujian ini."
        maxWidth="4xl"
        footer={
          <div className="flex items-center justify-between w-full flex-wrap gap-2">
            {activeSessionForEnroll && enrolledStudents.length > 0 ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleExportCredentialsPDF(activeSessionForEnroll)}
                  isLoading={downloadingPdfId === activeSessionForEnroll.id}
                  leftIcon={<Printer className="w-3.5 h-3.5 text-amber-600" />}
                  className="text-xs"
                >
                  Cetak Kartu Login ({enrolledStudents.length} Peserta)
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleResendAllCredentials}
                  isLoading={resendingAllEmails}
                  leftIcon={<Mail className="w-3.5 h-3.5 text-blue-600" />}
                  className="text-xs"
                  title="Kirim ulang email berisi jadwal dan kredensial login ke seluruh peserta sesi ini"
                >
                  Kirim Ulang Email ({enrolledStudents.length} Peserta)
                </Button>
              </div>
            ) : <div />}
            <Button variant="ghost" onClick={() => setViewEnrollmentsModalOpen(false)} className="text-xs">
              Tutup
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {loadingEnrollments ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : enrolledStudents.length === 0 ? (
            <p className="text-xs text-[#595562] text-center py-6">
              Belum ada peserta di sesi ini.
            </p>
          ) : (
            <div className="overflow-x-auto max-h-[360px] no-scrollbar">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#faf9fc] border-b border-[#e6e1eb] text-[#595562] font-bold">
                  <tr>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">NIM / No. Peserta</th>
                    <th className="p-3">Nama</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">
                      <div className="flex items-center gap-1.5">
                        <span>Kata Sandi</span>
                        <button
                          type="button"
                          onClick={() => setShowPasswordsInModal(!showPasswordsInModal)}
                          className="text-gray-400 hover:text-gray-700"
                          title={showPasswordsInModal ? 'Sembunyikan Sandi' : 'Tampilkan Sandi'}
                        >
                          {showPasswordsInModal ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </th>
                    <th className="p-3">Status Ujian</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e6e1eb]">
                  {enrolledStudents.map((st) => {
                    const enrollmentId = (st as any).enrollment_id || st.id;
                    const studentUserId = (st as any).student_id || st.id;
                    const hasAttempt = Boolean(st.attempt_status);
                    const canUnenroll = !hasAttempt && activeSessionForEnroll?.status !== 'completed' && activeSessionForEnroll?.status !== 'cancelled';
                    const displayPass = st.initial_password || '123456';

                    return (
                      <tr key={enrollmentId} className="hover:bg-[#faf9fc]">
                        <td className="p-3">
                          {st.role === 'umum' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              UMUM
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              MAHASISWA
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-mono font-bold text-[#583682]">{st.identifier}</td>
                        <td className="p-3 font-semibold text-[#24212b]">{st.full_name}</td>
                        <td className="p-3 text-[#595562]">
                          <div>{st.email}</div>
                          {st.institution && (
                            <div className="text-[10px] text-[#595562]">{st.institution}</div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-gray-800 bg-gray-100 px-2 py-0.5 rounded border border-gray-200">
                              {showPasswordsInModal ? displayPass : '••••••'}
                            </span>
                            {showPasswordsInModal && (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(displayPass);
                                  showToast(`Sandi ${st.identifier} berhasil disalin!`, 'info');
                                }}
                                className="text-gray-400 hover:text-[#583682]"
                                title="Salin Kata Sandi"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <Badge
                            variant={
                              st.attempt_status === 'submitted' ||
                              st.attempt_status === 'auto_submitted' ||
                              st.attempt_status === 'graded'
                                ? 'success'
                                : st.attempt_status === 'in_progress'
                                ? 'warning'
                                : 'neutral'
                            }
                          >
                            {st.attempt_status || 'Belum Mengambil'}
                          </Badge>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleResendSingleCredential(studentUserId, st.full_name || st.identifier || 'Peserta')}
                              disabled={resendingEmailId === studentUserId}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded transition"
                              title={`Kirim ulang email kredensial ke ${st.email}`}
                            >
                              <Mail className={`w-3.5 h-3.5 ${resendingEmailId === studentUserId ? 'animate-spin' : ''}`} />
                            </button>
                            {canUnenroll ? (
                              <button
                                type="button"
                                onClick={() => handleUnenrollStudent(enrollmentId, st.full_name || st.identifier || 'Peserta')}
                                disabled={unenrollingStudentId === enrollmentId}
                                className="p-1 text-red-600 hover:bg-red-50 rounded transition"
                                title="Keluarkan peserta"
                              >
                                <UserMinus className={`w-3.5 h-3.5 ${unenrollingStudentId === enrollmentId ? 'animate-spin' : ''}`} />
                              </button>
                            ) : (
                              <span
                                className="text-[10px] text-gray-400 font-medium cursor-not-allowed"
                                title={hasAttempt ? 'Tidak dapat dikeluarkan karena sudah memiliki riwayat pengerjaan ujian' : 'Sesi telah selesai atau dibatalkan'}
                              >
                                Terkunci
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Modal>

      {/* Edit Session Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Ubah Sesi"
        description="Perbarui data sesi dan waktu."
        maxWidth="lg"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="ghost" onClick={() => setEditModalOpen(false)} className="text-xs">
              Batal
            </Button>
            <Button
              type="submit"
              form="edit-session-form"
              variant="primary"
              isLoading={savingEditSession}
              leftIcon={<Edit2 className="w-4 h-4" />}
              className="text-xs shadow-xs"
            >
              Simpan
            </Button>
          </div>
        }
      >
        <form id="edit-session-form" onSubmit={handleUpdateSession} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Kode Sesi
              </label>
              <div className="w-full h-10 flex items-center font-mono text-xs px-3 bg-[#eae2f5] rounded-[6px] text-[#583682] font-bold">
                {editingSession?.code}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#24212b]">
                  Kapasitas <span className="text-[#b63b48]">*</span>
                </label>
                <span className="text-[10px] text-[#706a7c]">Maks. 27</span>
              </div>
              <input
                type="number"
                required
                min={1}
                max={27}
                value={editSessionCapacity}
                onChange={(e) => setEditSessionCapacity(e.target.value)}
                placeholder="Kapasitas"
                className="w-full h-10 min-h-0 px-3 bg-white border border-[#cfc9d6] focus:border-[#583682] focus:ring-1 focus:ring-[#583682] rounded-[6px] text-xs font-semibold text-[#24212b] outline-none"
              />
            </div>
          </div>

          {/* Paket Ujian Info */}
          {editingSession && (
            <div className="text-xs text-[#706a7c] flex items-center gap-1.5 font-medium">
              <span className="font-semibold text-[#583682]">
                {editingSession.exam_title || exams.find((e) => e.id === editingSession.exam_id)?.title}
              </span>
              <span>•</span>
              <span>Tahun {editingSession.exam_year || exams.find((e) => e.id === editingSession.exam_id)?.year || '2026'}</span>
            </div>
          )}

          <SessionSchedulePicker
            startsAt={editStartsAt}
            endsAt={editEndsAt}
            onChange={(start, end) => {
              setEditStartsAt(start);
              setEditEndsAt(end);
            }}
            examDurationMinutes={
              exams.find((e) => e.id === editingSession?.exam_id)?.duration_minutes ||
              editingSession?.duration_minutes
            }
          />
        </form>
      </Modal>
      {/* Fitur A: Modal Ruang Pengawas Lab Realtime */}
      <SessionLiveProctorModal
        isOpen={proctorModalOpen}
        onClose={() => setProctorModalOpen(false)}
        session={activeSessionForProctor}
        onSessionUpdated={fetchSessionsAndExams}
      />
    </div>
  );
};
