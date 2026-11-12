import { copyToClipboard } from '../../utils/clipboard';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useToast } from '../../context/ToastContext';
import { sessionService, attemptService } from '../../services';
import { ExamSession } from '../../types';
import {
  ShieldAlert,
  Clock,
  RefreshCw,
  Copy,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  Users,
  Search,
  Eye,
  Ban,
  Activity,
  FileText,
  Radio,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { playProctorViolationAlertSound } from '../../utils/audio';

interface SessionLiveProctorModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: ExamSession | null;
  onSessionUpdated?: () => void;
}

interface ParticipantMonitor {
  enrollment_id: string;
  enrollment_status: string;
  identifier: string;
  full_name: string;
  institution?: string;
  attempt_id?: string;
  attempt_status?: 'in_progress' | 'submitted' | 'auto_submitted' | 'void';
  started_at?: string;
  deadline_at?: string;
  extra_seconds?: number;
  submitted_at?: string;
  submit_reason?: string;
  void_reason?: string;
  score?: number;
  passed?: boolean;
  answered_count: number | string;
  flagged_count: number | string;
  violation_count?: number | string;
}

export const SessionLiveProctorModal: React.FC<SessionLiveProctorModalProps> = ({
  isOpen,
  onClose,
  session,
  onSessionUpdated,
}) => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{
    session: any;
    summary: {
      total_enrolled: number;
      in_progress: number;
      submitted: number;
      absent: number;
    };
    participants: ParticipantMonitor[];
  } | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'submitted' | 'violation' | 'void'>('all');
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());

  // Token Release State
  const [customToken, setCustomToken] = useState('');
  const [generatingToken, setGeneratingToken] = useState(false);

  // Extend All State
  const [extendAllOpen, setExtendAllOpen] = useState(false);
  const [extendAllMinutes, setExtendAllMinutes] = useState('10');
  const [extendingAll, setExtendingAll] = useState(false);

  // Individual Extend State
  const [extendIndivOpen, setExtendIndivOpen] = useState(false);
  const [selectedParticipant, setSelectedParticipant] = useState<ParticipantMonitor | null>(null);
  const [extendIndivMinutes, setExtendIndivMinutes] = useState('10');
  const [extendIndivReason, setExtendIndivReason] = useState('Kendala teknis koneksi internet lab');
  const [extendingIndiv, setExtendingIndiv] = useState(false);

  // Void State
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('Pembatalan sesi ujian oleh pengawas karena kendala tata tertib atau teknis.');
  const [voiding, setVoiding] = useState(false);

  // Event Log State
  const [eventsModalOpen, setEventsModalOpen] = useState(false);
  const [participantEvents, setParticipantEvents] = useState<any[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  // Audio Alarm Proctor State & Tracker
  const [soundAlertEnabled, setSoundAlertEnabled] = useState<boolean>(true);
  const lastViolationsCountRef = useRef<number | null>(null);
  const initialDataLoadedRef = useRef<boolean>(false);

  const fetchMonitorData = useCallback(async (isSilent = false) => {
    if (!session) return;
    if (!isSilent) setLoading(true);
    try {
      const res = await sessionService.getSessionMonitor(session.id);
      setData(res);
      setLastRefreshedAt(new Date());

      // Deteksi penambahan pelanggaran baru secara realtime untuk membunyikan alarm di komputer pengawas
      const currentViolations = (res.participants || []).reduce(
        (acc: number, curr: any) => acc + Number(curr.violation_count || 0),
        0
      );

      if (initialDataLoadedRef.current && lastViolationsCountRef.current !== null) {
        if (currentViolations > lastViolationsCountRef.current) {
          const delta = currentViolations - lastViolationsCountRef.current;
          if (soundAlertEnabled) {
            playProctorViolationAlertSound();
          }
          showToast(
            `🚨 Terdeteksi ${delta} aktivitas pelanggaran layar baru di bilik ujian!`,
            'warning'
          );
        }
      }

      lastViolationsCountRef.current = currentViolations;
      initialDataLoadedRef.current = true;
    } catch (err: any) {
      if (!isSilent) {
        showToast(err?.response?.data?.message || 'Gagal memuat status pengawas sesi', 'error');
      }
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [session, showToast, soundAlertEnabled]);

  useEffect(() => {
    if (isOpen && session) {
      initialDataLoadedRef.current = false;
      lastViolationsCountRef.current = null;
      fetchMonitorData();
    } else {
      setData(null);
      initialDataLoadedRef.current = false;
      lastViolationsCountRef.current = null;
    }
  }, [isOpen, session, fetchMonitorData]);

  // Auto-refresh timer: Otomatis sinkronisasi realtime setiap 3 detik
  useEffect(() => {
    if (!isOpen || !session) return;

    const timer = setInterval(() => {
      fetchMonitorData(true);
    }, 3000);

    return () => clearInterval(timer);
  }, [isOpen, session, fetchMonitorData]);

  const handleGenerateRandomToken = async () => {
    if (!session) return;
    // Generate 6-digit random token
    const token = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratingToken(true);
    try {
      await sessionService.generateAccessCode(session.id, token);
      setCustomToken(token);
      showToast(`Token Sesi Berhasil Dirilis: ${token}`, 'success');
      fetchMonitorData(true);
      if (onSessionUpdated) onSessionUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal merilis token sesi', 'error');
    } finally {
      setGeneratingToken(false);
    }
  };

  const handleSetCustomToken = async () => {
    if (!session || !customToken.trim()) return;
    setGeneratingToken(true);
    try {
      await sessionService.generateAccessCode(session.id, customToken.trim());
      showToast(`Token akses sesi diperbarui menjadi: ${customToken.trim()}`, 'success');
      fetchMonitorData(true);
      if (onSessionUpdated) onSessionUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal mengatur token akses', 'error');
    } finally {
      setGeneratingToken(false);
    }
  };

  const handleExtendAll = async () => {
    if (!session) return;
    const mins = parseInt(extendAllMinutes, 10);
    if (isNaN(mins) || mins <= 0) {
      showToast('Durasi penambahan waktu minimal 1 menit', 'error');
      return;
    }

    setExtendingAll(true);
    try {
      await sessionService.extendAllSession(session.id, mins);
      showToast(`Waktu seluruh peserta aktif berhasil diperpanjang +${mins} menit!`, 'success');
      setExtendAllOpen(false);
      fetchMonitorData(true);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal memperpanjang waktu sesi massal', 'error');
    } finally {
      setExtendingAll(false);
    }
  };

  const handleOpenExtendIndiv = (p: ParticipantMonitor) => {
    setSelectedParticipant(p);
    setExtendIndivMinutes('10');
    setExtendIndivReason('Kendala teknis lab / komputer restart');
    setExtendIndivOpen(true);
  };

  const handleExtendIndivSubmit = async () => {
    if (!selectedParticipant || !selectedParticipant.attempt_id) return;
    const mins = parseInt(extendIndivMinutes, 10);
    if (isNaN(mins) || mins <= 0) {
      showToast('Durasi minimal 1 menit', 'error');
      return;
    }
    if (!extendIndivReason.trim()) {
      showToast('Alasan penambahan waktu wajib diisi', 'error');
      return;
    }

    setExtendingIndiv(true);
    try {
      await attemptService.extendAttempt(selectedParticipant.attempt_id, mins, extendIndivReason.trim());
      showToast(`Waktu ${selectedParticipant.full_name} berhasil ditambah +${mins} menit!`, 'success');
      setExtendIndivOpen(false);
      fetchMonitorData(true);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal menambah waktu peserta', 'error');
    } finally {
      setExtendingIndiv(false);
    }
  };

  const handleOpenVoidModal = (p: ParticipantMonitor) => {
    setSelectedParticipant(p);
    setVoidReason('Pembatalan sesi ujian oleh pengawas karena kendala tata tertib atau teknis.');
    setVoidModalOpen(true);
  };

  const handleVoidSubmit = async () => {
    if (!selectedParticipant || !selectedParticipant.attempt_id) return;
    if (!voidReason.trim()) {
      showToast('Alasan pembatalan ujian wajib diisi.', 'error');
      return;
    }

    setVoiding(true);
    try {
      await attemptService.voidAttempt(selectedParticipant.attempt_id, voidReason.trim());
      showToast(`Percobaan ujian ${selectedParticipant.full_name} telah dibatalkan (void).`, 'info');
      setVoidModalOpen(false);
      fetchMonitorData(true);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal membatalkan ujian peserta.', 'error');
    } finally {
      setVoiding(false);
    }
  };

  const handleViewEvents = async (p: ParticipantMonitor) => {
    if (!p.attempt_id) return;
    setSelectedParticipant(p);
    setEventsModalOpen(true);
    setLoadingEvents(true);
    try {
      const logs = await attemptService.getAttemptEvents(p.attempt_id);
      setParticipantEvents(logs || []);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal memuat log aktivitas layar.', 'error');
    } finally {
      setLoadingEvents(false);
    }
  };

  if (!isOpen || !session) return null;

  // Filter participants
  const participants = data?.participants || [];
  const filteredParticipants = participants.filter((p) => {
    const matchesSearch =
      p.identifier.toLowerCase().includes(search.toLowerCase()) ||
      p.full_name.toLowerCase().includes(search.toLowerCase()) ||
      (p.institution || '').toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === 'in_progress') return p.attempt_status === 'in_progress';
    if (statusFilter === 'submitted') return p.attempt_status === 'submitted' || p.attempt_status === 'auto_submitted';
    if (statusFilter === 'violation') return Number(p.violation_count || 0) > 0;
    if (statusFilter === 'void') return p.attempt_status === 'void';
    return true;
  });

  const totalViolations = participants.reduce((acc, curr) => acc + Number(curr.violation_count || 0), 0);
  const totalVoidCount = participants.filter((p) => p.attempt_status === 'void').length;
  const criticalCount = participants.filter((p) => Number(p.violation_count || 0) >= 3).length;
  const warningCount = participants.filter((p) => {
    const v = Number(p.violation_count || 0);
    return v >= 1 && v < 3;
  }).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ruang Pengawas Lab"
      description="Pemantauan aktivitas peserta ujian real-time."
      maxWidth="4xl"
      footer={
        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-[#706a7c] gap-2 w-full">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Sinkronisasi otomatis aktif · Terakhir dicek: <strong className="text-[#24212b]">{lastRefreshedAt.toLocaleTimeString('id-ID')} WIB</strong></span>
          </div>
          <Button variant="secondary" className="h-8 px-4 text-xs font-bold" onClick={onClose}>
            Tutup
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Header Information & Live Status Bar */}
        <div className="p-3.5 bg-[#faf9fc] border border-[#e6e1eb] rounded-[10px] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#583682] bg-[#eae2f5] px-2 py-0.5 rounded">
                {session.code}
              </span>
              <h3 className="font-display font-bold text-base text-[#24212b]">{session.name}</h3>
            </div>
            <p className="text-xs text-[#706a7c] mt-0.5">
              {data?.session?.exam_title || 'Ujian Kompetensi FIA UNIRA'} · Durasi: {data?.session?.duration_minutes || 90} Menit
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {/* Toggle Suara Alarm Pengawas Lab (Volume 100%) */}
            <button
              type="button"
              onClick={() => {
                const nextState = !soundAlertEnabled;
                setSoundAlertEnabled(nextState);
                if (nextState) {
                  playProctorViolationAlertSound();
                  showToast('Alarm Suara Lab Aktif (Volume 100%)', 'info');
                } else {
                  showToast('Alarm Suara Lab Dinonaktifkan', 'info');
                }
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition cursor-pointer shadow-xs ${
                soundAlertEnabled
                  ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                  : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200'
              }`}
              title={soundAlertEnabled ? 'Alarm Suara Pengawas Aktif (100% Vol). Klik untuk nonaktifkan' : 'Alarm Suara Dinonaktifkan. Klik untuk aktifkan'}
            >
              {soundAlertEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                  <span className="text-[11px] font-bold">Alarm Lab: ON (100%)</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-[11px]">Alarm Lab: OFF</span>
                </>
              )}
            </button>

            {/* Realtime Live Pulse Indicator */}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-[#287a58] bg-[#eaf4ef] border border-[#bce2cf]">
              <span className="w-2 h-2 rounded-full bg-[#287a58] animate-pulse" />
              Live Real-Time
            </span>

            <Button
              onClick={() => setExtendAllOpen(true)}
              className="bg-[#583682] hover:bg-[#43236e] text-white text-xs font-bold h-8 px-3 flex items-center gap-1.5"
            >
              + Waktu Massal
            </Button>
          </div>
        </div>

        {/* Token Access Code Banner & Release Section */}
        <div className="p-3 bg-white border border-[#e6e1eb] rounded-[10px] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#eae2f5] text-[#583682] flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#706a7c] uppercase tracking-wider">
                Token Akses Ujian (PIN Masuk Lab)
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`text-base font-mono font-bold tracking-widest ${
                  customToken || data?.session?.has_access_code ? 'text-[#287a58]' : 'text-[#706a7c]'
                }`}>
                  {customToken || (data?.session?.has_access_code ? 'AKTIF (Telah Diatur)' : 'Belum Dirilis')}
                </span>
                {customToken && (
                  <button
                    onClick={() => {
                      copyToClipboard(customToken);
                      showToast('Token disalin ke clipboard!', 'info');
                    }}
                    className="p-1 text-gray-400 hover:text-[#583682] rounded transition cursor-pointer"
                    title="Salin Token"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customToken}
              onChange={(e) => setCustomToken(e.target.value.toUpperCase())}
              placeholder="KODE"
              className="w-28 h-8 px-2.5 text-center font-mono font-bold tracking-widest uppercase text-xs border border-[#e6e1eb] rounded bg-white outline-none focus:border-[#583682]"
              maxLength={12}
            />
            <Button
              variant="secondary"
              onClick={handleSetCustomToken}
              disabled={generatingToken || !customToken.trim()}
              className="text-xs h-8 px-3 font-bold"
            >
              Simpan
            </Button>
            <Button
              onClick={handleGenerateRandomToken}
              disabled={generatingToken}
              className="bg-[#583682] hover:bg-[#43236e] text-white text-xs font-bold h-8 px-3 whitespace-nowrap flex items-center gap-1.5"
            >
              Acak Token
            </Button>
          </div>
        </div>

        {/* Realtime KPI Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-white border border-[#e6e1eb] p-3 rounded-[10px]">
            <div className="text-[11px] text-[#706a7c] font-medium flex items-center justify-between">
              <span>Total Peserta</span>
              <Users className="w-3.5 h-3.5 text-gray-400" />
            </div>
            <div className="text-xl font-bold text-[#24212b] mt-1 font-mono">
              {data?.summary.total_enrolled || 0}
            </div>
            <div className="text-[10px] text-[#8a7f96] mt-0.5">Kapasitas: {session.capacity || 27}</div>
          </div>

          <div className="bg-white border border-[#e6e1eb] p-3 rounded-[10px]">
            <div className="text-[11px] text-[#706a7c] font-medium flex items-center justify-between">
              <span>Mengerjakan</span>
              <Activity className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
            </div>
            <div className="text-xl font-bold text-blue-700 mt-1 font-mono">
              {data?.summary.in_progress || 0}
            </div>
            <div className="text-[10px] text-[#8a7f96] mt-0.5">Sedang aktif</div>
          </div>

          <div className="bg-white border border-[#e6e1eb] p-3 rounded-[10px]">
            <div className="text-[11px] text-[#706a7c] font-medium flex items-center justify-between">
              <span>Selesai</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="text-xl font-bold text-[#287a58] mt-1 font-mono">
              {data?.summary.submitted || 0}
            </div>
            <div className="text-[10px] text-[#8a7f96] mt-0.5">Terkumpul</div>
          </div>

          <div className={`border p-3 rounded-[10px] transition ${
            criticalCount > 0 ? 'bg-red-50/70 border-red-200' : 'bg-white border-[#e6e1eb]'
          }`}>
            <div className="text-[11px] text-[#706a7c] font-medium flex items-center justify-between">
              <span>Catatan Layar</span>
              <AlertTriangle className={`w-3.5 h-3.5 ${criticalCount > 0 ? 'text-red-600 animate-bounce' : 'text-amber-500'}`} />
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-bold text-[#b63b48] font-mono">{totalViolations}</span>
              {criticalCount > 0 && (
                <span className="text-[10px] font-bold bg-red-600 text-white px-1.5 py-0.5 rounded-full animate-pulse">
                  {criticalCount} Kritis!
                </span>
              )}
            </div>
            <div className="text-[10px] text-[#8a7f96] mt-0.5">
              {criticalCount > 0 ? `${criticalCount} peserta ≥ 3x keluar layar` : 'Peralihan tab / layar'}
            </div>
          </div>

          <div className="bg-white border border-[#e6e1eb] p-3 rounded-[10px]">
            <div className="text-[11px] text-[#706a7c] font-medium flex items-center justify-between">
              <span>Dibatalkan</span>
              <Ban className="w-3.5 h-3.5 text-gray-400" />
            </div>
            <div className="text-xl font-bold text-[#706a7c] mt-1 font-mono">
              {totalVoidCount} <span className="text-[11px] font-normal text-gray-400">/ {data?.summary.absent || 0} abs</span>
            </div>
            <div className="text-[10px] text-[#8a7f96] mt-0.5">Status void</div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIM..."
              className="w-full pl-9 pr-3 h-8 text-xs border border-[#e6e1eb] rounded-[6px] bg-white focus:outline-none focus:border-[#583682] transition"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#f4effa] rounded-lg border border-[#e6e1eb] flex-wrap text-xs">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-white text-[#583682] shadow-xs'
                  : 'text-[#706a7c] hover:text-[#24212b]'
              }`}
            >
              Semua ({participants.length})
            </button>
            <button
              onClick={() => setStatusFilter('in_progress')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                statusFilter === 'in_progress'
                  ? 'bg-white text-[#583682] shadow-xs'
                  : 'text-[#706a7c] hover:text-[#24212b]'
              }`}
            >
              Mengerjakan ({data?.summary.in_progress || 0})
            </button>
            <button
              onClick={() => setStatusFilter('submitted')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                statusFilter === 'submitted'
                  ? 'bg-white text-[#583682] shadow-xs'
                  : 'text-[#706a7c] hover:text-[#24212b]'
              }`}
            >
              Selesai ({data?.summary.submitted || 0})
            </button>
            <button
              onClick={() => setStatusFilter('violation')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'violation'
                  ? 'bg-white text-[#583682] shadow-xs'
                  : 'text-[#706a7c] hover:text-[#24212b]'
              }`}
            >
              <span>Catatan Layar</span>
              {(criticalCount > 0 || warningCount > 0) && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  criticalCount > 0 ? 'bg-red-600 text-white animate-pulse' : 'bg-amber-100 text-amber-800'
                }`}>
                  {criticalCount + warningCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setStatusFilter('void')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                statusFilter === 'void'
                  ? 'bg-white text-[#583682] shadow-xs'
                  : 'text-[#706a7c] hover:text-[#24212b]'
              }`}
            >
              Void ({totalVoidCount})
            </button>
          </div>
        </div>

        {/* Live Participants Table */}
        <div className="border border-[#e6e1eb] rounded-[10px] overflow-hidden shadow-xs bg-white">
          <div className="max-h-[380px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#faf9fc] text-[#706a7c] border-b border-[#e6e1eb] sticky top-0 z-10 font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-2.5 px-4 w-12 text-center">No</th>
                  <th className="py-2.5 px-4">Peserta & NIM</th>
                  <th className="py-2.5 px-4">Status Ujian</th>
                  <th className="py-2.5 px-4">Kemajuan Soal</th>
                  <th className="py-2.5 px-4">Catatan Layar</th>
                  <th className="py-2.5 px-4">Nilai / Hasil</th>
                  <th className="py-2.5 px-4 text-right">Aksi Pengawas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6e1eb]">
                {filteredParticipants.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#706a7c]">
                      Tidak ada peserta yang cocok dengan filter atau kata kunci.
                    </td>
                  </tr>
                ) : (
                  filteredParticipants.map((p, idx) => {
                    const violationNum = Number(p.violation_count || 0);
                    const isVoid = p.attempt_status === 'void';
                    const isInProgress = p.attempt_status === 'in_progress';
                    const isDone = p.attempt_status === 'submitted' || p.attempt_status === 'auto_submitted';

                    return (
                      <tr
                        key={p.enrollment_id}
                        className={`hover:bg-[#faf9fc]/80 transition ${
                          isVoid
                            ? 'bg-red-50/30 opacity-70'
                            : violationNum >= 3
                            ? 'bg-red-50/70 border-l-4 border-l-red-600'
                            : violationNum > 0
                            ? 'bg-amber-50/40 border-l-2 border-l-amber-400'
                            : ''
                        }`}
                      >
                        <td className="py-3 px-4 text-center font-medium text-[#706a7c]">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#24212b]">{p.full_name}</div>
                          <div className="text-[11px] text-[#583682] font-mono mt-0.5">{p.identifier}</div>
                          <div className="text-[10px] text-[#706a7c]">{p.institution || 'FIA UNIRA'}</div>
                        </td>
                        <td className="py-3 px-4">
                          {isVoid ? (
                            <div>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700">
                                Batal (Void)
                              </span>
                              {p.void_reason && (
                                <div className="text-[10px] text-red-600 mt-0.5 max-w-[150px] truncate" title={p.void_reason}>
                                  {p.void_reason}
                                </div>
                              )}
                            </div>
                          ) : isInProgress ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#eae2f5] text-[#583682]">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Mengerjakan
                            </span>
                          ) : isDone ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#eaf4ef] text-[#287a58]">
                              Selesai
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-500">
                              Belum Masuk
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {p.attempt_id ? (
                            <div>
                              <div className="font-semibold text-[#24212b]">
                                {p.answered_count} <span className="text-[#706a7c] font-normal">/ Soal</span>
                              </div>
                              {Number(p.flagged_count) > 0 && (
                                <div className="text-[10px] text-amber-600 font-medium">
                                  {p.flagged_count} ragu-ragu
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[#706a7c]">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {violationNum >= 3 ? (
                            <button
                              onClick={() => handleViewEvents(p)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-red-600 text-white hover:bg-red-700 animate-pulse transition cursor-pointer shadow-xs"
                              title="Pelanggaran kritis (≥3x). Klik untuk rincian waktu & jenis pelanggaran"
                            >
                              <AlertTriangle className="w-3 h-3 text-white" />
                              <span>{violationNum}x Kritis!</span>
                            </button>
                          ) : violationNum > 0 ? (
                            <button
                              onClick={() => handleViewEvents(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 transition cursor-pointer shadow-xs"
                              title="Peringatan layar. Klik untuk rincian"
                            >
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              <span>{violationNum}x Peringatan</span>
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Tertib (0)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {p.score !== undefined && p.score !== null ? (
                            <div>
                              <span className="font-bold text-sm text-[#24212b]">{p.score}</span>
                              <span className="text-[#706a7c] text-[10px]"> / 100</span>
                              <div>
                                {p.passed ? (
                                  <span className="text-[10px] font-bold text-[#287a58]">LULUS</span>
                                ) : (
                                  <span className="text-[10px] font-bold text-red-600">TIDAK LULUS</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#706a7c] text-xs">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Tombol Lihat Log Aktivitas Layar */}
                            {p.attempt_id && (
                              <button
                                onClick={() => handleViewEvents(p)}
                                className="p-1.5 text-[#706a7c] hover:text-[#583682] hover:bg-[#eae2f5] rounded transition cursor-pointer"
                                title="Lihat riwayat aktivitas layar peserta"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Tombol Tambah Waktu Peserta */}
                            {isInProgress && (
                              <button
                                onClick={() => handleOpenExtendIndiv(p)}
                                className="px-2 py-1 bg-white hover:bg-[#faf9fc] text-[#583682] border border-[#e6e1eb] rounded text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                                title="Tambah Waktu Khusus untuk Peserta Ini"
                              >
                                <Clock className="w-3 h-3" />
                                <span>+Waktu</span>
                              </button>
                            )}

                            {/* Tombol Batalkan Percobaan Void */}
                            {p.attempt_id && !isVoid && (
                              <button
                                onClick={() => handleOpenVoidModal(p)}
                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                                title="Batalkan percobaan ujian peserta (void)"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL 1: PERPANJANG WAKTU MASSAL SATU LAB */}
      <Modal
        isOpen={extendAllOpen}
        onClose={() => setExtendAllOpen(false)}
        title="Tambah Waktu Darurat Sesi (Massal Satu Lab)"
        description="Aksi ini akan menambahkan durasi waktu pengerjaan untuk seluruh peserta yang saat ini sedang aktif (in_progress)."
        maxWidth="md"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <Button variant="ghost" className="text-xs" onClick={() => setExtendAllOpen(false)}>
              Batal
            </Button>
            <Button
              onClick={handleExtendAll}
              disabled={extendingAll}
              className="bg-amber-500 hover:bg-amber-600 text-gray-900 font-bold text-xs min-h-[36px] px-4"
            >
              {extendingAll ? 'Memproses...' : 'Terapkan ke Seluruh Lab'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <p className="text-gray-600">
            Aksi ini akan menambahkan durasi waktu pengerjaan untuk <strong>seluruh peserta yang saat ini sedang aktif (in_progress)</strong> di ruangan lab ini.
          </p>

          <div>
            <label className="block font-bold text-gray-700 mb-1">
              Tambahan Durasi (Menit):
            </label>
            <div className="grid grid-cols-4 gap-2 mb-2">
              {['5', '10', '15', '30'].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setExtendAllMinutes(val)}
                  className={`py-1.5 text-center font-bold rounded-lg border transition ${
                    extendAllMinutes === val
                      ? 'bg-[#583682] text-white border-[#583682]'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  +{val} mnt
                </button>
              ))}
            </div>
            <Input
              type="number"
              value={extendAllMinutes}
              onChange={(e) => setExtendAllMinutes(e.target.value)}
              placeholder="Menit"
              min={1}
              max={60}
            />
          </div>
        </div>
      </Modal>

      {/* MODAL 2: PERPANJANG WAKTU INDIVIDUAL */}
      <Modal
        isOpen={extendIndivOpen}
        onClose={() => setExtendIndivOpen(false)}
        title="⏱️ Tambah Waktu Khusus Peserta"
        description="Berikan tambahan waktu untuk peserta yang mengalami kendala teknis."
        maxWidth="md"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <Button variant="ghost" className="text-xs" onClick={() => setExtendIndivOpen(false)}>
              Batal
            </Button>
            <Button
              onClick={handleExtendIndivSubmit}
              disabled={extendingIndiv}
              className="bg-[#583682] hover:bg-[#43236e] text-white font-bold text-xs min-h-[36px] px-4"
            >
              {extendingIndiv ? 'Menyimpan...' : 'Tambah Waktu'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
            <div className="font-bold text-purple-900">{selectedParticipant?.full_name}</div>
            <div className="text-[11px] text-purple-700">NIM: {selectedParticipant?.identifier}</div>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">
              Durasi Perpanjangan (Menit):
            </label>
            <Input
              type="number"
              value={extendIndivMinutes}
              onChange={(e) => setExtendIndivMinutes(e.target.value)}
              min={1}
              max={60}
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">
              Alasan Penambahan Waktu:
            </label>
            <textarea
              value={extendIndivReason}
              onChange={(e) => setExtendIndivReason(e.target.value)}
              rows={3}
              placeholder="Alasan"
              className="w-full text-xs p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#583682]"
            />
          </div>
        </div>
      </Modal>

      {/* MODAL 3: PEMBATALAN PERCOBAAN UJIAN (VOID) */}
      <Modal
        isOpen={voidModalOpen}
        onClose={() => setVoidModalOpen(false)}
        title="Pembatalan Percobaan Ujian (Void)"
        description="Batalkan sesi percobaan ujian peserta yang bersangkutan."
        maxWidth="md"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <Button variant="ghost" className="text-xs" onClick={() => setVoidModalOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={handleVoidSubmit}
              disabled={voiding}
              className="text-xs min-h-[36px] px-4"
            >
              {voiding ? 'Memproses...' : 'Batalkan Percobaan'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-amber-900">
            <p className="font-bold">Konfirmasi Pembatalan Ujian</p>
            <p className="mt-1">
              Percobaan pengerjaan <strong>{selectedParticipant?.full_name} ({selectedParticipant?.identifier})</strong> pada sesi ini akan dibatalkan (status Void). Kuota percobaan peserta dapat dijadwalkan ulang bila diperlukan.
            </p>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">
              Alasan Pembatalan (Tercatat di Berita Acara):
            </label>
            <textarea
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              rows={3}
              placeholder="Alasan"
              className="w-full text-xs p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#583682]"
            />
          </div>
        </div>
      </Modal>

      {/* MODAL 4: LOG AKTIVITAS JENDELA & LAYAR */}
      <Modal
        isOpen={eventsModalOpen}
        onClose={() => setEventsModalOpen(false)}
        title="Rekaman Aktivitas Jendela & Layar"
        description="Log deteksi perpindahan tab, jendela, dan aktivitas peserta."
        maxWidth="lg"
        footer={
          <div className="flex justify-end w-full">
            <Button variant="secondary" className="text-xs min-h-[36px] px-4" onClick={() => setEventsModalOpen(false)}>
              Tutup
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200 flex justify-between items-center">
            <div>
              <span className="font-bold text-gray-800">{selectedParticipant?.full_name}</span>
              <div className="text-[11px] text-gray-500">NIM: {selectedParticipant?.identifier}</div>
            </div>
            <Badge variant="purple">Total Log: {participantEvents.length}</Badge>
          </div>

          <div className="max-h-[300px] overflow-y-auto border border-gray-200 rounded-lg">
            {loadingEvents ? (
              <div className="p-6 text-center text-gray-400">Memuat log kejadian...</div>
            ) : participantEvents.length === 0 ? (
              <div className="p-6 text-center text-gray-400">
                Tidak ada catatan event khusus yang terekam pada peserta ini.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 sticky top-0 border-b">
                  <tr>
                    <th className="py-2 px-3">Waktu Kejadian</th>
                    <th className="py-2 px-3">Jenis Kejadian</th>
                    <th className="py-2 px-3">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {participantEvents.map((ev, i) => (
                    <tr key={ev.id || i} className="hover:bg-gray-50">
                      <td className="py-2 px-3 whitespace-nowrap text-gray-500 font-mono text-[11px]">
                        {new Date(ev.occurred_at).toLocaleTimeString('id-ID')}
                      </td>
                      <td className="py-2 px-3">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                          {ev.event_type}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-gray-600 text-[11px]">
                        {ev.detail ? JSON.stringify(ev.detail) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </Modal>
    </Modal>
  );
};
