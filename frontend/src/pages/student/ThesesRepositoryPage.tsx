import React, { useState, useEffect } from 'react';
import { servicesService } from '../../services';
import { Thesis, ThesisStats } from '../../types';
import { alert } from '../../utils/alert';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import {
  Search,
  Download,
  BookOpen,
} from 'lucide-react';

export const ThesesRepositoryPage: React.FC = () => {
  const [theses, setTheses] = useState<Thesis[]>([]);
  const [stats, setStats] = useState<ThesisStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters (Khusus Skripsi S1)
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedYear, setSelectedYear] = useState('');

  // Preview Modal
  const [previewThesis, setPreviewThesis] = useState<Thesis | null>(null);

  const departmentsList = [
    'Administrasi Publik',
    'Administrasi Bisnis',
  ];

  useEffect(() => {
    fetchTheses();
    fetchStats();
  }, [search, selectedDept, selectedYear]);

  const fetchTheses = async () => {
    setLoading(true);
    try {
      const data = await servicesService.listTheses({
        search: search.trim() || undefined,
        department: selectedDept || undefined,
        degree: 'S1',
        year: selectedYear ? parseInt(selectedYear, 10) : undefined,
      });
      setTheses(data || []);
    } catch (err: any) {
      alert.error('Gagal Memuat Repositori Skripsi (S1)', err?.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const data = await servicesService.getThesisStats();
      setStats(data);
    } catch (err: any) {
      console.error('Failed to fetch thesis stats', err);
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#24212b]">
            Repositori Skripsi (S1)
          </h1>
          <p className="text-xs text-[#595562] mt-0.5">
            Koleksi karya ilmiah dan skripsi S1 Fakultas Ilmu Administrasi Universitas Madura.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#706a7c]">
          <span>Total <b>{stats?.total ?? theses.length}</b> Skripsi S1 Terindeks</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-[8px] border border-[#e6e1eb] space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md flex items-center">
            <Search className="w-4 h-4 text-[#706a7c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari..."
              className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] !pl-11 pr-3 py-2.5 outline-none focus:border-[#583682] focus:bg-white transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Program Studi */}
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="text-xs font-semibold text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-2.5 py-2 outline-none focus:border-[#583682]"
            >
              <option value="">Semua Prodi</option>
              {departmentsList.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            {/* Filter Tahun */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="text-xs font-semibold text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-2.5 py-2 outline-none focus:border-[#583682]"
            >
              <option value="">Semua Tahun</option>
              {(stats?.years || [2026, 2025, 2024, 2023, 2022]).map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid of Theses Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-56 bg-white border border-[#e6e1eb] rounded-[10px] animate-pulse p-6" />
          ))}
        </div>
      ) : theses.length === 0 ? (
        <div className="p-12 text-center bg-white border border-[#e6e1eb] rounded-[8px]">
          <BookOpen className="w-12 h-12 text-[#d8cde6] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#24212b] mb-1">Karya Ilmiah Belum Ditemukan</h3>
          <p className="text-xs text-[#595562] max-w-md mx-auto">
            Tidak ada dokumen skripsi yang cocok dengan kata kunci pencarian Anda. Silakan coba filter atau kata kunci lainnya.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {theses.map((t) => (
            <div
              key={t.id}
              className="group bg-white border border-[#e6e1eb] hover:border-[#583682] rounded-[10px] p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <Badge variant="neutral">
                    Skripsi S1
                  </Badge>
                  <span className="text-[11px] font-mono text-[#706a7c] bg-[#f6f2fa] px-2 py-0.5 rounded border border-[#e6e1eb]">
                    {t.year}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-[#24212b] mb-2 line-clamp-2 leading-snug group-hover:text-[#583682] transition" title={t.title}>
                  {t.title}
                </h3>

                <p className="text-xs text-[#595562] line-clamp-3 mb-4 leading-relaxed">
                  {t.abstract || 'Abstrak belum ditambahkan untuk karya ilmiah ini.'}
                </p>

                <div className="text-[11px] text-[#706a7c] space-y-1 pb-4 border-b border-[#f1edf5]">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#24212b]">{t.author_name}</span>
                    {t.identifier && <span className="font-mono text-[#583682]">({t.identifier})</span>}
                  </div>
                  <div>Prodi: <span className="font-medium text-[#24212b]">{t.department}</span></div>
                </div>
              </div>

              <div className="pt-4 flex items-center gap-2">
                <Button
                  variant="primary"
                  onClick={() => setPreviewThesis(t)}
                  className="flex-1 text-xs font-bold"
                >
                  Tinjau Abstrak
                </Button>
                <a
                  href={servicesService.getThesisDownloadUrl(t.id)}
                  download
                  className="p-2 bg-[#f6f2fa] hover:bg-[#ede5f7] text-[#583682] rounded-[6px] border border-[#d8cde6] transition cursor-pointer"
                  title="Unduh Berkas Naskah"
                >
                  <Download className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ===================== MODAL DETAIL / PREVIEW ===================== */}
      {previewThesis && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewThesis(null)}
          title={previewThesis.title}
          maxWidth="lg"
          footer={
            <div className="flex items-center justify-between w-full">
              <span className="text-xs text-[#595562]">
                Format: <b>{previewThesis.file_format.toUpperCase()}</b> · {formatFileSize(previewThesis.file_size_bytes)}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={servicesService.getThesisDownloadUrl(previewThesis.id)}
                  download
                  className="inline-flex items-center gap-1.5 bg-[#583682] hover:bg-[#482b6b] text-white text-xs font-bold px-3 py-2 rounded-[6px] transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh Dokumen Lengkap
                </a>
                <Button variant="secondary" onClick={() => setPreviewThesis(null)} className="text-xs">
                  Tutup
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#e6e1eb]">
              <Badge variant="neutral">
                Skripsi S1
              </Badge>
              <span className="text-[#595562]">
                Program Studi: <b className="text-[#24212b]">{previewThesis.department}</b>
              </span>
              <span className="text-[#595562]">
                Tahun Publikasi: <b>{previewThesis.year}</b>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#faf9fc] p-3 rounded-[8px] border border-[#e6e1eb]">
              <div>
                <span className="text-[11px] text-[#706a7c] block">Penulis / Mahasiswa:</span>
                <span className="font-bold text-[#24212b] block">{previewThesis.author_name}</span>
                <span className="font-mono text-[11px] text-[#583682]">{previewThesis.identifier || '-'}</span>
              </div>
              <div>
                <span className="text-[11px] text-[#706a7c] block">Dosen Pembimbing:</span>
                <span className="font-semibold text-[#24212b] block">{previewThesis.advisor || 'Belum diisi'}</span>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[#583682] uppercase tracking-wider text-[11px] mb-2">
                Abstrak Penelitian
              </h4>
              <p className="text-[#352148] leading-relaxed bg-[#faf8fc] p-3.5 rounded border border-[#f1edf5] whitespace-pre-line text-xs">
                {previewThesis.abstract || 'Abstrak tidak tersedia untuk naskah ini.'}
              </p>
            </div>

            {previewThesis.keywords && (
              <div>
                <span className="font-bold text-[#706a7c] text-[11px] mr-2">Kata Kunci:</span>
                <span className="text-xs text-[#583682] italic">{previewThesis.keywords}</span>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
