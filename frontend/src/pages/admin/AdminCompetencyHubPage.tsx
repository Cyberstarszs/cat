import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { questionService, examService, sessionService, resultService } from '../../services';
import { Button } from '../../components/ui/Button';
import {
  Award,
  BookOpen,
  Calendar,
  FileText,
  UserCheck,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export const AdminCompetencyHubPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    questions: 0,
    exams: 0,
    sessions: 0,
    results: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      questionService.getQuestions().catch(() => []),
      examService.getExams().catch(() => []),
      sessionService.getSessions().catch(() => []),
      resultService.getResults().catch(() => []),
    ])
      .then(([qRes, exams, sessions, rRes]) => {
        setStats({
          questions: Array.isArray(qRes) ? qRes.length : 0,
          exams: Array.isArray(exams) ? exams.length : 0,
          sessions: Array.isArray(sessions) ? sessions.length : 0,
          results: Array.isArray(rRes) ? rRes.length : 0,
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    {
      title: 'Bank & Impor Soal',
      count: stats.questions,
      unit: 'Butir Soal Terarsip',
      desc: 'Pengelolaan butir soal berbobot, berversi, deteksi kategori otomatis, dan impor dokumen Word/CSV.',
      path: '/admin/questions',
      icon: <BookOpen className="w-5 h-5 text-[#583682]" />,
      actionLabel: 'Kelola Bank Soal',
    },
    {
      title: 'Paket Ujian & Subtes',
      count: stats.exams,
      unit: 'Paket Terdefinisi',
      desc: 'Konfigurasi durasi pengerjaan, sertifikasi kelulusan otomatis, dan aturan komposisi butir soal per kategori.',
      path: '/admin/exams',
      icon: <FileText className="w-5 h-5 text-[#583682]" />,
      actionLabel: 'Atur Paket Ujian',
    },
    {
      title: 'Jadwal Sesi Laboratorium',
      count: stats.sessions,
      unit: 'Sesi Terjadwal',
      desc: 'Penjadwalan 4 sesi laboratorium per hari (08:00, 10:00, 13:00, 15:30), alokasi kuota kursi lab, dan pantauan proctoring.',
      path: '/admin/schedules',
      icon: <Calendar className="w-5 h-5 text-[#583682]" />,
      actionLabel: 'Jadwalkan Sesi',
    },
    {
      title: 'Data & Kredensial Peserta',
      count: 'Terdaftar',
      unit: 'Mahasiswa / Peserta',
      desc: 'Alokasi peserta ke jadwal sesi, pencetakan kartu kredensial PDF, dan sinkronisasi akun mahasiswa.',
      path: '/admin/participants',
      icon: <UserCheck className="w-5 h-5 text-[#583682]" />,
      actionLabel: 'Data Peserta Sesi',
    },
    {
      title: 'Hasil Ujian & Sertifikat',
      count: stats.results,
      unit: 'Lembar Hasil Dinilai',
      desc: 'Penilaian otomatis objektif, publikasi resmi hasil ujian, dan penerbitan sertifikat digital berstempel Dekan FIA.',
      path: '/admin/results',
      icon: <BarChart3 className="w-5 h-5 text-[#583682]" />,
      actionLabel: 'Lihat Rekap Nilai',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 bg-gradient-to-r from-[#352148] to-[#583682] rounded-[12px] text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 backdrop-blur-xs text-white text-[11px] font-bold tracking-wider uppercase mb-2 border border-white/10">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300" /> Pusat Kendali Tata Kelola Ujian
          </div>
          <h1 className="text-2xl font-bold">Asesmen Competency (LOGIC: Leadership, Governance Innovation, & Connectifity)</h1>
          <p className="text-xs text-[#cfc3dc] mt-1 max-w-2xl leading-relaxed">
            Sistem evaluasi kompetensi umum berbasis komputer untuk memastikan transparansi, integritas waktu server, dan penerbitan sertifikat digital terverifikasi Fakultas Ilmu Administrasi Universitas Madura.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
           
            onClick={() => navigate('/admin/schedules')}
            className="text-xs bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            Sesi Lab Aktif
          </Button>
          <Button
            variant="primary"
           
            onClick={() => navigate('/admin/exams')}
            className="text-xs bg-white text-[#583682] hover:bg-gray-100 font-bold"
          >
            Buat Paket Baru
          </Button>
        </div>
      </div>

      {/* Grid Menu Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((c) => (
          <div
            key={c.title}
            className="bg-white border border-[#e6e1eb] hover:border-[#cfc2df] rounded-[10px] p-5 shadow-2xs hover:shadow-sm transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-[8px] bg-[#f6f2fa] flex items-center justify-center border border-[#e6e1eb]">
                  {c.icon}
                </div>
                <div className="text-right">
                  <span className="font-mono text-lg font-bold text-[#583682] block leading-tight">
                    {loading ? '...' : c.count}
                  </span>
                  <span className="text-[10px] font-semibold text-[#706a7c] uppercase tracking-wider">
                    {c.unit}
                  </span>
                </div>
              </div>

              <h3 className="text-sm font-bold text-[#24212b] mb-1">{c.title}</h3>
              <p className="text-xs text-[#595562] leading-relaxed mb-4">{c.desc}</p>
            </div>

            <Button
              variant="secondary"
             
              onClick={() => navigate(c.path)}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              className="w-full text-xs"
            >
              {c.actionLabel}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};
