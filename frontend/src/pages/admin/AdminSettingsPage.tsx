import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiClient, API_BASE_URL } from '../../services/api';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import {
  ShieldCheck,
  Server,
  Database,
  Clock,
  RefreshCw,
  KeyRound,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldAlert,
  Users,
  FileText,
  UserCheck,
  Activity,
  Zap,
} from 'lucide-react';

function formatUptime(seconds?: number): string {
  if (!seconds || seconds <= 0) return 'Baru saja dimulai';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} Hari`);
  if (hours > 0) parts.push(`${hours} Jam`);
  if (minutes > 0) parts.push(`${minutes} Menit`);
  if (parts.length === 0 || (days === 0 && hours === 0)) parts.push(`${secs} Detik`);
  return parts.slice(0, 3).join(', ');
}

export const AdminSettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, changePassword } = useAuth();
  const { showToast } = useToast();

  const [healthStatus, setHealthStatus] = useState<any>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);

  // Change password form state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const checkHealth = async () => {
    setCheckingHealth(true);
    const t0 = performance.now();
    try {
      const res = await apiClient.get('/health');
      const t1 = performance.now();
      setLatency(Math.round(t1 - t0));
      setHealthStatus(res.data);
    } catch {
      try {
        const fallback = await apiClient.get('/health', { baseURL: '' });
        const t1 = performance.now();
        setLatency(Math.round(t1 - t0));
        setHealthStatus(fallback.data);
      } catch {
        setLatency(null);
        setHealthStatus({ status: 'OFFLINE' });
      }
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword.trim()) {
      showToast('Masukkan kata sandi lama Anda saat ini.', 'warning');
      return;
    }
    if (newPassword.length < 4) {
      showToast('Kata sandi baru minimal 4 karakter.', 'warning');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Konfirmasi kata sandi baru tidak sesuai.', 'warning');
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword(oldPassword, newPassword);
      showToast('Kata sandi administrator berhasil diperbarui! Gunakan kata sandi baru ini pada login berikutnya.', 'success');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Gagal mengubah kata sandi.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const clockInfo = healthStatus?.clock;
  const poolInfo = healthStatus?.database?.pool;
  const poolMax = poolInfo?.max || 50;
  const poolActive = poolInfo?.activeCount || 0;
  const poolIdle = poolInfo?.idleCount || 0;
  const poolTotal = poolInfo?.totalCount || (poolActive + poolIdle);
  const poolWaiting = poolInfo?.waitingCount || 0;
  const poolUtilization = poolInfo?.utilizationPercentage ?? (poolMax > 0 ? Math.round((poolActive / poolMax) * 100) : 0);

  const serverTimeFormatted = healthStatus?.timestamp
    ? new Date(healthStatus.timestamp).toLocaleString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour12: false,
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }) + ' WIB'
    : 'Menghubungkan...';

  return (
    <div className="space-y-6">
      {/* 1. Header Halaman Konsisten */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
        <div>
          <div className="eyebrow mb-1">PENGATURAN SISTEM</div>
          <h1 className="font-display font-bold text-2xl text-[#24212b]">
            Pengaturan Sistem & Keamanan Server
          </h1>
          <p className="text-xs text-[#595562] mt-0.5">
            Diagnostik performa backend, sinkronisasi jam database, metrik pool PostgreSQL, dan pembaruan kredensial akun administrator.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {healthStatus && (
            <Badge
              variant={
                healthStatus?.status === 'UP'
                  ? 'success'
                  : healthStatus?.status === 'DEGRADED'
                  ? 'warning'
                  : 'danger'
              }
              className="hidden sm:inline-flex"
            >
              <Activity className="w-3 h-3 mr-1 inline" />
              {healthStatus?.status === 'UP'
                ? 'SERVER ONLINE'
                : healthStatus?.status === 'DEGRADED'
                ? 'PERINGATAN WAKTU'
                : 'SERVER TERKENDALA'}
              {latency !== null && ` • ${latency}ms`}
            </Badge>
          )}

          <Button
            variant="secondary"
            onClick={checkHealth}
            isLoading={checkingHealth}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            className="text-xs shrink-0"
            title="Periksa kesehatan server sekarang"
          >
            Periksa Server
          </Button>
        </div>
      </div>

      {/* 2. Status Konektivitas & Respons Server Realtime */}
      <Card hasShadow className="p-5 space-y-4 border-t-4 border-t-[#583682]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#e6e1eb] gap-2">
          <div className="flex items-center gap-2">
            <Server className="w-5 h-5 text-[#583682]" />
            <div>
              <h3 className="font-display font-bold text-base text-[#24212b]">
                Status Konektivitas Server
              </h3>
              <p className="text-xs text-[#595562]">
                Diagnostik backend Fastify dan database PostgreSQL.
              </p>
            </div>
          </div>

          <Badge
            variant={
              healthStatus?.status === 'UP'
                ? 'success'
                : healthStatus?.status === 'DEGRADED'
                ? 'warning'
                : 'danger'
            }
          >
            {healthStatus?.status === 'UP'
              ? 'SEHAT'
              : healthStatus?.status === 'DEGRADED'
              ? 'PERINGATAN'
              : 'OFFLINE'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Metrik 1: Status Layanan & Uptime */}
          <div className="p-4 bg-[#faf9fc] rounded-lg border border-[#e6e1eb] space-y-1">
            <div className="text-[#595562] font-semibold flex items-center justify-between">
              <span>Status Layanan</span>
              <Activity className="w-3.5 h-3.5 text-[#583682]" />
            </div>
            <div className="font-bold text-sm text-[#24212b]">
              {healthStatus?.status === 'UP' ? 'Normal Beroperasi' : 'Perlu Perhatian'}
            </div>
            <div className="text-[11px] text-[#595562] pt-0.5">
              Uptime: <strong className="text-[#583682]">{formatUptime(healthStatus?.uptime_seconds)}</strong>
            </div>
          </div>

          {/* Metrik 2: Latensi Respons (Ping) */}
          <div className="p-4 bg-[#faf9fc] rounded-lg border border-[#e6e1eb] space-y-1">
            <div className="text-[#595562] font-semibold flex items-center justify-between">
              <span>Latensi Round-Trip</span>
              <Zap className="w-3.5 h-3.5 text-[#287a58]" />
            </div>
            <div className="font-bold text-sm font-mono text-[#287a58]">
              {latency !== null ? `${latency} ms` : 'Mengukur...'}
            </div>
            <div className="text-[11px] text-[#595562] pt-0.5">
              {latency !== null && latency <= 50 ? (
                <span className="text-[#287a58] font-semibold">Sangat Cepat (&lt; 50ms)</span>
              ) : latency !== null && latency <= 200 ? (
                <span className="text-[#583682] font-semibold">Responsif (&lt; 200ms)</span>
              ) : (
                <span className="text-[#595562]">Kecepatan Stabil</span>
              )}
            </div>
          </div>

          {/* Metrik 3: API Base URL */}
          <div className="p-4 bg-[#faf9fc] rounded-lg border border-[#e6e1eb] space-y-1">
            <div className="text-[#595562] font-semibold flex items-center justify-between">
              <span>Backend Gateway</span>
              <Server className="w-3.5 h-3.5 text-[#583682]" />
            </div>
            <div className="font-bold font-mono text-xs text-[#583682] truncate" title={API_BASE_URL}>
              {API_BASE_URL}
            </div>
            <div className="text-[11px] text-[#595562] pt-0.5">
              Protokol: <span className="font-semibold text-[#24212b]">Fastify REST API</span>
            </div>
          </div>

          {/* Metrik 4: Waktu Basis Data (WIB) */}
          <div className="p-4 bg-[#faf9fc] rounded-lg border border-[#e6e1eb] space-y-1">
            <div className="text-[#595562] font-semibold flex items-center justify-between">
              <span>Waktu Basis Data (WIB)</span>
              <Clock className="w-3.5 h-3.5 text-[#583682]" />
            </div>
            <div className="font-bold font-mono text-xs text-[#24212b] truncate" title={serverTimeFormatted}>
              {serverTimeFormatted}
            </div>
            <div className="text-[11px] text-[#595562] pt-0.5">
              Zona: <span className="font-semibold text-[#287a58]">Asia/Jakarta (GMT+7)</span>
            </div>
          </div>
        </div>
      </Card>

      {/* 3. Diagnostik Sinkronisasi Jam (NTP) & Pool PostgreSQL */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Kartu 1: NTP Jam Server */}
        <Card hasShadow className="p-5 space-y-4 border-t-4 border-t-[#583682]">
          <div className="flex items-center justify-between pb-3 border-b border-[#e6e1eb]">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#583682]" />
              <h4 className="font-display font-bold text-sm text-[#24212b]">
                Sinkronisasi Jam (NTP)
              </h4>
            </div>
            <Badge
              variant={
                clockInfo?.status === 'HEALTHY'
                  ? 'success'
                  : clockInfo?.status === 'WARNING'
                  ? 'warning'
                  : 'danger'
              }
            >
              {clockInfo?.status || 'HEALTHY'}
            </Badge>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-dashed border-[#e6e1eb]">
              <span className="text-[#595562]">Deviasi Waktu (Clock Drift):</span>
              <strong className="font-mono text-[#24212b]">
                {clockInfo?.drift_ms !== undefined ? `${clockInfo.drift_ms} ms` : '0 ms'}
              </strong>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-dashed border-[#e6e1eb]">
              <span className="text-[#595562]">Ambang Batas Toleransi:</span>
              <span className="text-[#287a58] font-semibold">&lt; 1000 ms (Presisi Tinggi)</span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-dashed border-[#e6e1eb]">
              <span className="text-[#595562]">Sumber Rujukan Jam:</span>
              <span className="font-mono text-[#583682] font-semibold">PostgreSQL clock_timestamp()</span>
            </div>

            <div className="p-3 bg-[#faf9fc] rounded border border-[#e6e1eb] text-[11px] text-[#595562] leading-relaxed">
              <div className="font-semibold text-[#24212b] mb-0.5">Proteksi Integritas Ujian:</div>
              Timer seluruh sesi ujian dikontrol terpusat oleh server Node.js dan database. Mahasiswa tidak dapat memanipulasi waktu pengerjaan dengan mengubah jam di laptop atau ponsel lokal mereka.
            </div>
          </div>
        </Card>

        {/* Kartu 2: PostgreSQL Pool Capacity */}
        <Card hasShadow className="p-5 space-y-4 border-t-4 border-t-[#287a58]">
          <div className="flex items-center justify-between pb-3 border-b border-[#e6e1eb]">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#287a58]" />
              <h4 className="font-display font-bold text-sm text-[#24212b]">
                Kapasitas Database (PostgreSQL Pool)
              </h4>
            </div>
            <Badge variant="purple">MAX: {poolMax} KONEKSI</Badge>
          </div>

          <div className="space-y-3 text-xs">
            {/* Visual Capacity Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#595562] font-semibold">Penggunaan Pool Koneksi</span>
                <strong className="text-[#583682] font-mono">{poolUtilization}% Terpakai</strong>
              </div>
              <div className="w-full bg-[#f0ebf7] h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    poolUtilization > 80
                      ? 'bg-[#b63b48]'
                      : poolUtilization > 50
                      ? 'bg-[#d97706]'
                      : 'bg-[#583682]'
                  }`}
                  style={{ width: `${Math.max(4, Math.min(100, poolUtilization))}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <div className="p-2.5 bg-[#faf9fc] rounded border border-[#e6e1eb]">
                <span className="text-[#595562] block">Koneksi Aktif:</span>
                <strong className="text-[#24212b] text-xs font-mono">{poolActive} thread</strong>
              </div>
              <div className="p-2.5 bg-[#faf9fc] rounded border border-[#e6e1eb]">
                <span className="text-[#595562] block">Koneksi Idle (Siaga):</span>
                <strong className="text-[#287a58] text-xs font-mono">{poolIdle} thread</strong>
              </div>
              <div className="p-2.5 bg-[#faf9fc] rounded border border-[#e6e1eb]">
                <span className="text-[#595562] block">Antrian Permintaan:</span>
                <strong className="text-[#24212b] text-xs font-mono">{poolWaiting} query</strong>
              </div>
              <div className="p-2.5 bg-[#faf9fc] rounded border border-[#e6e1eb]">
                <span className="text-[#595562] block">Daya Tampung Sesi:</span>
                <strong className="text-[#583682] text-xs">300+ Mahasiswa</strong>
              </div>
            </div>

            <p className="text-[11px] text-[#595562] pt-1 leading-relaxed">
              PostgreSQL connection pool mengelola soket database secara efisien untuk menjamin pengerjaan ujian berlangsung instan tanpa antrean data.
            </p>
          </div>
        </Card>
      </div>

      {/* 4. Informasi Akun Admin & Ubah Kata Sandi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Informasi Akun Administrator Aktif (5 Kolom) */}
        <div className="lg:col-span-5 space-y-4">
          <Card hasShadow className="p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#e6e1eb]">
              <UserCheck className="w-4 h-4 text-[#583682]" />
              <h4 className="font-display font-bold text-sm text-[#24212b]">
                Identitas Administrator Aktif
              </h4>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-[#faf9fc] rounded-lg border border-[#e6e1eb] space-y-1">
                <span className="text-[10px] uppercase font-bold text-[#595562] tracking-wider">
                  Alamat Email Terdaftar
                </span>
                <div className="font-bold text-sm text-[#24212b] truncate">
                  {user?.email || 'admin@unira.ac.id'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-[#faf9fc] rounded-lg border border-[#e6e1eb] space-y-1">
                  <span className="text-[10px] uppercase font-bold text-[#595562] tracking-wider">
                    Tingkat Akses
                  </span>
                  <div>
                    <Badge variant="purple">{user?.role?.toUpperCase() || 'ADMIN'}</Badge>
                  </div>
                </div>

                <div className="p-3 bg-[#faf9fc] rounded-lg border border-[#e6e1eb] space-y-1">
                  <span className="text-[10px] uppercase font-bold text-[#595562] tracking-wider">
                    Status Sesi
                  </span>
                  <div>
                    <Badge variant="success">SESI AKTIF</Badge>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg text-[11px] text-amber-900 leading-relaxed">
                <strong>Pemberitahuan Keamanan:</strong> Akun administrator memiliki otoritas penuh terhadap bank soal, jadwal ujian, dan penetapan nilai kelulusan. Jaga kerahasiaan kata sandi Anda dan ganti secara berkala.
              </div>
            </div>
          </Card>
        </div>

        {/* Kolom Kanan: Form Ubah Kata Sandi (7 Kolom) */}
        <div className="lg:col-span-7 space-y-4">
          <Card hasShadow className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#e6e1eb]">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#583682]" />
                <h4 className="font-display font-bold text-sm text-[#24212b]">
                  Perbarui Kata Sandi Administrator
                </h4>
              </div>
              <span className="text-[10px] text-[#595562] font-semibold">Min. 4 Karakter</span>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
              {/* Kata Sandi Lama */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#24212b]">
                  Kata Sandi Saat Ini <span className="text-[#b63b48]">*</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showOldPass ? 'text' : 'password'}
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    required
                    placeholder="Sandi lama"
                    className="w-full h-[46px] pl-3.5 pr-11 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682] focus:ring-2 focus:ring-[#583682]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOldPass((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#583682] p-1"
                    tabIndex={-1}
                    aria-label="Tampilkan atau sembunyikan kata sandi lama"
                  >
                    {showOldPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Kata Sandi Baru */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#24212b]">
                    Kata Sandi Baru <span className="text-[#b63b48]">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={4}
                      placeholder="Sandi baru"
                      className="w-full h-[46px] pl-3.5 pr-11 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682] focus:ring-2 focus:ring-[#583682]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#583682] p-1"
                      tabIndex={-1}
                      aria-label="Tampilkan atau sembunyikan kata sandi baru"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#24212b]">
                    Konfirmasi Kata Sandi Baru <span className="text-[#b63b48]">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={4}
                      placeholder="Konfirmasi"
                      className="w-full h-[46px] pl-3.5 pr-11 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682] focus:ring-2 focus:ring-[#583682]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#583682] p-1"
                      tabIndex={-1}
                      aria-label="Tampilkan atau sembunyikan konfirmasi kata sandi"
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-[#e6e1eb]">
                <div className="text-[11px] text-[#595562]">
                  Kombinasi huruf & angka disarankan untuk keamanan maksimal.
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={savingPassword}
                  leftIcon={<KeyRound className="w-4 h-4" />}
                  className="text-xs"
                >
                  Simpan Kata Sandi
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>

      {/* 5. Pintasan Cepat Navigasi Audit & Pengguna */}
      <div className="pt-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#595562] mb-3">
          Pusat Manajemen & Keamanan Lanjutan
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Pintasan 1: Audit Logs */}
          <div
            onClick={() => navigate('/admin/audit')}
            className="p-4 bg-white rounded-lg border border-[#e6e1eb] hover:border-[#583682] hover:shadow-md transition cursor-pointer flex flex-col justify-between group space-y-3"
          >
            <div className="space-y-1.5">
              <div className="w-8 h-8 rounded-md bg-[#eae2f5] text-[#583682] flex items-center justify-center">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <h5 className="font-bold text-sm text-[#24212b] group-hover:text-[#583682] transition">
                Jejak Audit & Log Sistem
              </h5>
              <p className="text-xs text-[#595562] leading-relaxed">
                Pantau rekam jejak perubahan nilai, mutasi soal, persetujuan sanggahan, dan audit aktivitas administrator.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#583682] pt-2 border-t border-dashed border-[#e6e1eb]">
              <span>Buka Log Audit</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Pintasan 2: Kelola Pengguna */}
          <div
            onClick={() => navigate('/admin/users')}
            className="p-4 bg-white rounded-lg border border-[#e6e1eb] hover:border-[#583682] hover:shadow-md transition cursor-pointer flex flex-col justify-between group space-y-3"
          >
            <div className="space-y-1.5">
              <div className="w-8 h-8 rounded-md bg-[#eae2f5] text-[#583682] flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <h5 className="font-bold text-sm text-[#24212b] group-hover:text-[#583682] transition">
                Kelola Administrator & Akun
              </h5>
              <p className="text-xs text-[#595562] leading-relaxed">
                Tambah administrator baru fakultas, buatkan kata sandi pengawas, dan pantau status aktif peserta ujian.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#583682] pt-2 border-t border-dashed border-[#e6e1eb]">
              <span>Kelola Pengguna</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Pintasan 3: Ringkasan Kebijakan & Integritas */}
          <div
            onClick={() => navigate('/admin/policy-brief')}
            className="p-4 bg-white rounded-lg border border-[#e6e1eb] hover:border-[#583682] hover:shadow-md transition cursor-pointer flex flex-col justify-between group space-y-3"
          >
            <div className="space-y-1.5">
              <div className="w-8 h-8 rounded-md bg-[#eae2f5] text-[#583682] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <h5 className="font-bold text-sm text-[#24212b] group-hover:text-[#583682] transition">
                Ringkasan Kebijakan Sistem
              </h5>
              <p className="text-xs text-[#595562] leading-relaxed">
                Panduan standar teknis penilaian, prinsip zero-trust server timer, dan arsitektur keamanan LOGIC FIA UNIRA.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#583682] pt-2 border-t border-dashed border-[#e6e1eb]">
              <span>Pelajari Kebijakan</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
