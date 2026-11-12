import React, { useState, useEffect } from 'react';
import { servicesService } from '../../services';
import { Thesis, ThesisStats } from '../../types';
import { alert } from '../../utils/alert';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import {
  GraduationCap,
  Search,
  Filter,
  Download,
  Eye,
  Plus,
  Trash2,
  FileText,
  Archive,
  BookOpen,
  Building2,
  Calendar,
  UploadCloud,
  FileCheck,
  Sparkles,
} from 'lucide-react';

export const AdminThesesPage: React.FC = () => {
  const [theses, setTheses] = useState<Thesis[]>([]);
  const [stats, setStats] = useState<ThesisStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters (Khusus Skripsi S1)
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedCohort, setSelectedCohort] = useState('');
  const [selectedYear, setSelectedYear] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Bulk ZIP / RAR Modal
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [archiveFile, setArchiveFile] = useState<File | null>(null);
  const [defaultDept, setDefaultDept] = useState('Administrasi Publik');
  const [defaultYear, setDefaultYear] = useState(new Date().getFullYear());
  const [uploadingArchive, setUploadingArchive] = useState(false);

  // Single Upload Modal
  const [isSingleModalOpen, setIsSingleModalOpen] = useState(false);
  const [singleTitle, setSingleTitle] = useState('');
  const [singleAuthor, setSingleAuthor] = useState('');
  const [singleNim, setSingleNim] = useState('');
  const [singleDept, setSingleDept] = useState('Administrasi Publik');
  const [singleYear, setSingleYear] = useState(new Date().getFullYear());
  const [singleAdvisor, setSingleAdvisor] = useState('');
  const [singleAbstract, setSingleAbstract] = useState('');
  const [singleKeywords, setSingleKeywords] = useState('');
  const [singleFile, setSingleFile] = useState<File | null>(null);
  const [uploadingSingle, setUploadingSingle] = useState(false);

  // Detail Modal
  const [previewThesis, setPreviewThesis] = useState<Thesis | null>(null);

  const departmentsList = [
    'Administrasi Publik',
    'Administrasi Bisnis',
  ];

  useEffect(() => {
    setCurrentPage(1);
    fetchTheses();
    fetchStats();
  }, [search, selectedDept, selectedCohort, selectedYear]);

  const fetchTheses = async () => {
    setLoading(true);
    try {
      const data = await servicesService.listTheses({
        search: search.trim() || undefined,
        department: selectedDept || undefined,
        degree: 'S1',
        year: selectedYear ? parseInt(selectedYear, 10) : undefined,
        cohort: selectedCohort || undefined,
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

  const handleArchiveFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext !== 'zip' && ext !== 'rar') {
        alert.toast('Format berkas harus berupa .zip atau .rar', 'warning');
        return;
      }
      if (file.size > 200 * 1024 * 1024) {
        alert.toast('Ukuran arsip maksimal 200 MB.', 'warning');
        return;
      }
      setArchiveFile(file);
    }
  };

  const handleUploadArchiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archiveFile) {
      alert.toast('Silakan pilih berkas arsip .zip atau .rar terlebih dahulu.', 'warning');
      return;
    }

    setUploadingArchive(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(archiveFile);
      });

      const res = await servicesService.uploadThesesArchive(
        base64,
        archiveFile.name,
        defaultDept,
        'S1',
        defaultYear
      );

      alert.toast(
        `Berhasil mengekstrak & menyimpan ${res.saved_count} naskah skripsi (S1)!`,
        'success'
      );
      setIsArchiveModalOpen(false);
      setArchiveFile(null);
      fetchTheses();
      fetchStats();
    } catch (err: any) {
      alert.error('Gagal Mengunggah Arsip', err?.response?.data?.message || err.message);
    } finally {
      setUploadingArchive(false);
    }
  };

  const handleSingleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 50 * 1024 * 1024) {
        alert.toast('Ukuran file maksimal 50 MB.', 'warning');
        return;
      }
      setSingleFile(file);
    }
  };

  const handleCreateSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleTitle.trim() || !singleAuthor.trim()) {
      alert.toast('Judul dan nama penulis wajib diisi.', 'warning');
      return;
    }

    setUploadingSingle(true);
    try {
      let fileData: string | undefined = undefined;
      if (singleFile) {
        fileData = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(singleFile);
        });
      }

      await servicesService.createThesis({
        title: singleTitle.trim(),
        author_name: singleAuthor.trim(),
        identifier: singleNim.trim() || undefined,
        department: singleDept,
        degree: 'S1',
        year: singleYear,
        abstract: singleAbstract.trim() || undefined,
        advisor: singleAdvisor.trim() || undefined,
        keywords: singleKeywords.trim() || undefined,
        file_name: singleFile ? singleFile.name : `Skripsi_${singleAuthor.replace(/\s+/g, '_')}_${Date.now()}.pdf`,
        file_data: fileData,
        file_size_bytes: singleFile ? singleFile.size : 0,
      });

      alert.toast('Naskah skripsi berhasil ditambahkan!', 'success');
      setIsSingleModalOpen(false);
      resetSingleForm();
      fetchTheses();
      fetchStats();
    } catch (err: any) {
      alert.error('Gagal Menyimpan Naskah', err?.response?.data?.message || err.message);
    } finally {
      setUploadingSingle(false);
    }
  };

  const resetSingleForm = () => {
    setSingleTitle('');
    setSingleAuthor('');
    setSingleNim('');
    setSingleDept('Administrasi Publik');
    setSingleYear(new Date().getFullYear());
    setSingleAdvisor('');
    setSingleAbstract('');
    setSingleKeywords('');
    setSingleFile(null);
  };

  const handleDelete = async (id: string, title: string) => {
    const confirmed = await alert.confirm({
      title: 'Hapus Naskah?',
      text: `Apakah Anda yakin ingin menghapus naskah "${title}"? Berkas dokumen akan dihapus secara permanen dari repositori.`,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      isDangerous: true,
    });
    if (!confirmed) return;

    try {
      await servicesService.deleteThesis(id);
      alert.toast('Naskah berhasil dihapus.', 'success');
      fetchTheses();
      fetchStats();
    } catch (err: any) {
      alert.error('Gagal Menghapus', err?.response?.data?.message || err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#24212b]">
            Repositori Skripsi (S1)
          </h1>
          <p className="text-xs text-[#595562] mt-0.5">
            Kelola dan arsipkan naskah skripsi program Sarjana (S1) FIA Universitas Madura.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="primary"
            onClick={() => {
              setArchiveFile(null);
              setIsArchiveModalOpen(true);
            }}
            leftIcon={<Archive className="w-4 h-4" />}
            className="text-xs font-bold shadow-xs"
          >
            Unggah Arsip
          </Button>

          <Button
            variant="secondary"
            onClick={() => {
              resetSingleForm();
              setIsSingleModalOpen(true);
            }}
            leftIcon={<Plus className="w-4 h-4" />}
            className="text-xs font-bold"
          >
            Tambah Naskah
          </Button>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#e6e1eb] rounded-[10px] p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-[8px] bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5 text-emerald-700" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-[#706a7c] block">Total Skripsi S1</span>
            <span className="text-lg font-bold text-[#24212b]">
              {stats?.total_s1 ?? stats?.total ?? theses.length}
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#e6e1eb] rounded-[10px] p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-[8px] bg-[#faf8fc] text-[#583682] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-[#583682]" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-[#706a7c] block">Program Studi (S1)</span>
            <span className="text-lg font-bold text-[#24212b]">
              2 Prodi Sarjana
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#e6e1eb] rounded-[10px] p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-[8px] bg-[#f6f2fa] text-[#583682] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-[#583682]" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-[#706a7c] block">Naskah Digital Terarsip</span>
            <span className="text-lg font-bold text-[#24212b]">
              {stats?.total ?? theses.length} Berkas
            </span>
          </div>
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
              placeholder="Cari naskah, penulis, atau NIM..."
              className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] !pl-11 pr-3 py-2.5 outline-none focus:border-[#583682] focus:bg-white transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-[#595562]">
              <Filter className="w-3.5 h-3.5 text-[#583682]" />
            </div>

            {/* Filter Program Studi */}
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="text-xs font-semibold text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-2.5 py-2 outline-none focus:border-[#583682]"
            >
              <option value="">Semua Program Studi</option>
              {departmentsList.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            {/* Filter Angkatan (4 Digit Depan NIM Penulis) */}
            <select
              value={selectedCohort}
              onChange={(e) => setSelectedCohort(e.target.value)}
              className="text-xs font-semibold text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-2.5 py-2 outline-none focus:border-[#583682]"
              title="Filter Angkatan Penulis (4 Digit Depan NIM)"
            >
              <option value="">Semua Angkatan</option>
              {(stats?.cohorts && stats.cohorts.length > 0
                ? stats.cohorts
                : ['2026', '2025', '2024', '2023', '2022', '2021', '2020']
              ).map((c) => (
                <option key={c} value={c}>
                  Angkatan {c}
                </option>
              ))}
            </select>

            {/* Filter Tahun Terbit */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="text-xs font-semibold text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-2.5 py-2 outline-none focus:border-[#583682]"
            >
              <option value="">Semua Tahun Terbit</option>
              {(stats?.years || [2026, 2025, 2024, 2023, 2022]).map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="h-64 bg-white border border-[#e6e1eb] rounded-[8px] animate-pulse" />
      ) : theses.length === 0 ? (
        <div className="p-12 text-center bg-white border border-[#e6e1eb] rounded-[8px]">
          <BookOpen className="w-12 h-12 text-[#d8cde6] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#24212b] mb-1">Tidak Ada Naskah Ditemukan</h3>
          <p className="text-xs text-[#595562] max-w-md mx-auto mb-4">
            Belum ada naskah skripsi yang sesuai kriteria. Anda dapat mengunggah berkas ZIP/RAR berisi kumpulan naskah untuk diarsipkan secara otomatis.
          </p>
          <Button
            variant="primary"
            onClick={() => setIsArchiveModalOpen(true)}
            className="text-xs"
          >
            <Archive className="w-3.5 h-3.5 mr-1.5" /> Unggah Berkas ZIP / RAR
          </Button>
        </div>
      ) : (
        <div className="bg-white border border-[#e6e1eb] rounded-[8px] overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#f6f2fa] border-b border-[#e6e1eb]">
                <tr>
                  <th className="py-3 px-4 font-bold text-[#583682]">Naskah Karya Ilmiah</th>
                  <th className="py-3 px-4 font-bold text-[#583682]">Penulis / Mahasiswa</th>
                  <th className="py-3 px-4 font-bold text-[#583682]">Program Studi</th>
                  <th className="py-3 px-4 font-bold text-[#583682] text-center">Tahun</th>
                  <th className="py-3 px-4 font-bold text-[#583682] text-center">Ukuran</th>
                  <th className="py-3 px-4 font-bold text-[#583682] text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6e1eb]">
                {theses
                  .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                  .map((t) => (
                  <tr key={t.id} className="hover:bg-[#faf9fc] transition">
                    <td className="py-3 px-4 max-w-md">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="neutral">
                          Skripsi S1
                        </Badge>
                        <span className="text-[10px] font-mono uppercase bg-[#f6f2fa] text-[#583682] px-1.5 py-0.5 rounded border border-[#e6e1eb]">
                          {t.file_format || 'PDF'}
                        </span>
                      </div>
                      <span className="font-bold text-[#24212b] block line-clamp-2 leading-snug" title={t.title}>
                        {t.title}
                      </span>
                      {t.advisor && (
                        <span className="text-[11px] text-[#706a7c] block mt-0.5">
                          Pembimbing: {t.advisor}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-bold text-[#24212b] block">{t.author_name}</span>
                      <span className="text-[11px] text-[#583682] font-mono font-semibold">
                        {t.identifier || 'NIM -'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-[#595562] whitespace-nowrap">
                      {t.department}
                    </td>

                    <td className="py-3 px-4 text-center font-bold text-[#24212b]">
                      {t.year}
                    </td>

                    <td className="py-3 px-4 text-center font-mono text-[11px] text-[#706a7c]">
                      {formatFileSize(t.file_size_bytes)}
                    </td>

                    <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setPreviewThesis(t)}
                        className="p-1.5 text-[#583682] hover:bg-[#f6f2fa] rounded-[6px] transition inline-flex items-center cursor-pointer"
                        title="Tinjau Detail & Abstrak"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <a
                        href={servicesService.getThesisDownloadUrl(t.id)}
                        download
                        className="p-1.5 text-[#287a58] hover:bg-[#ecfdf5] rounded-[6px] transition inline-flex items-center cursor-pointer"
                        title="Unduh Berkas Naskah"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDelete(t.id, t.title)}
                        className="p-1.5 text-[#9a3440] hover:bg-[#faebee] rounded-[6px] transition inline-flex items-center cursor-pointer"
                        title="Hapus Naskah"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={Math.max(1, Math.ceil(theses.length / pageSize))}
            totalItems={theses.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
            itemLabel="naskah"
          />
        </div>
      )}

      {/* ===================== MODAL UNGGAH ARSIP ZIP / RAR ===================== */}
      <Modal
        isOpen={isArchiveModalOpen}
        onClose={() => !uploadingArchive && setIsArchiveModalOpen(false)}
        title="Unggah Kumpulan Naskah Skripsi (ZIP / RAR)"
        maxWidth="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsArchiveModalOpen(false)}
              disabled={uploadingArchive}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="upload-theses-archive-form"
              variant="primary"
              isLoading={uploadingArchive}
              className="text-xs font-bold"
            >
              Ekstrak & Simpan Naskah
            </Button>
          </div>
        }
      >
        <form
          id="upload-theses-archive-form"
          onSubmit={handleUploadArchiveSubmit}
          className="space-y-4 text-xs"
        >
          <div className="p-3.5 bg-[#f6f2fa] border border-[#e6e1eb] rounded-[8px] flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-[#583682] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-[#583682] block">Ekstraksi Otomatis Bebas Ribet</span>
              <p className="text-[#595562] leading-relaxed text-[11px]">
                Sistem akan secara otomatis membuka arsip <b>.zip</b> atau <b>.rar</b> Anda, menyaring seluruh file naskah PDF/Word, mengekstrak nama mahasiswa, NIM, judul skripsi, serta tahun secara cerdas tanpa perlu memasukkannya satu per satu.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1.5">
              Pilih Berkas Arsip (.zip / .rar) <span className="text-[#9a3440]">*</span>
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#d8cde6] hover:border-[#583682] rounded-[8px] p-6 cursor-pointer bg-[#faf9fc] hover:bg-white transition group">
              <Archive className="w-8 h-8 text-[#583682] mb-2 group-hover:scale-110 transition" />
              <span className="text-xs font-bold text-[#24212b]">
                {archiveFile ? archiveFile.name : 'Pilih atau seret berkas ZIP / RAR ke sini'}
              </span>
              <span className="text-[11px] text-[#706a7c] mt-1">
                {archiveFile
                  ? `Ukuran: ${formatFileSize(archiveFile.size)}`
                  : 'Mendukung berkas arsip .zip dan .rar hingga 200 MB'}
              </span>
              <input
                type="file"
                accept=".zip,.rar"
                onChange={handleArchiveFileChange}
                className="hidden"
                disabled={uploadingArchive}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-[#24212b] mb-1">
                Program Studi Standar
              </label>
              <select
                value={defaultDept}
                onChange={(e) => setDefaultDept(e.target.value)}
                className="w-full text-xs font-medium text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-2.5 py-2 outline-none focus:border-[#583682] focus:bg-white"
              >
                {departmentsList.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#24212b] mb-1">
                Jenjang Pendidikan
              </label>
              <div className="w-full text-xs font-semibold text-[#583682] bg-[#f6f2fa] border border-[#d8cde6] rounded-[6px] px-2.5 py-2">
                Sarjana (S1) — Skripsi
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#24212b] mb-1">
                Tahun Kelulusan Standar
              </label>
              <input
                type="number"
                value={defaultYear}
                onChange={(e) => setDefaultYear(parseInt(e.target.value, 10))}
                className="w-full h-9 min-h-0 text-xs font-medium text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-2.5 outline-none focus:border-[#583682] focus:bg-white"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* ===================== MODAL TAMBAH SATUAN ===================== */}
      <Modal
        isOpen={isSingleModalOpen}
        onClose={() => !uploadingSingle && setIsSingleModalOpen(false)}
        title="Tambah Naskah Skripsi Baru"
        maxWidth="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsSingleModalOpen(false)}
              disabled={uploadingSingle}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="create-single-thesis-form"
              variant="primary"
              isLoading={uploadingSingle}
              className="text-xs font-bold"
            >
              Simpan Naskah
            </Button>
          </div>
        }
      >
        <form
          id="create-single-thesis-form"
          onSubmit={handleCreateSingleSubmit}
          className="space-y-3.5 text-xs"
        >
          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Judul Naskah <span className="text-[#9a3440]">*</span>
            </label>
            <input
              type="text"
              required
              value={singleTitle}
              onChange={(e) => setSingleTitle(e.target.value)}
              placeholder="Judul"
              className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2.5 outline-none focus:border-[#583682] focus:bg-white transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Nama Mahasiswa (Penulis) <span className="text-[#9a3440]">*</span>
              </label>
              <input
                type="text"
                required
                value={singleAuthor}
                onChange={(e) => setSingleAuthor(e.target.value)}
                placeholder="Nama"
                className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682] focus:bg-white transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                NIM / Nomor Induk Mahasiswa
              </label>
              <input
                type="text"
                value={singleNim}
                onChange={(e) => setSingleNim(e.target.value)}
                placeholder="NIM"
                className="w-full text-xs font-mono font-medium text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682] focus:bg-white transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Program Studi <span className="text-[#9a3440]">*</span>
              </label>
              <select
                value={singleDept}
                onChange={(e) => setSingleDept(e.target.value)}
                className="w-full text-xs font-medium text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-2.5 py-2 outline-none focus:border-[#583682] focus:bg-white"
              >
                {departmentsList.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Jenjang Pendidikan
              </label>
              <div className="w-full text-xs font-semibold text-[#583682] bg-[#f6f2fa] border border-[#d8cde6] rounded-[6px] px-2.5 py-2">
                Sarjana (S1) — Skripsi
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Tahun Kelulusan <span className="text-[#9a3440]">*</span>
              </label>
              <input
                type="number"
                value={singleYear}
                onChange={(e) => setSingleYear(parseInt(e.target.value, 10))}
                className="w-full h-9 min-h-0 text-xs font-medium text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-2.5 outline-none focus:border-[#583682] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Dosen Pembimbing
            </label>
            <input
              type="text"
              value={singleAdvisor}
              onChange={(e) => setSingleAdvisor(e.target.value)}
              placeholder="Pembimbing"
              className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682] focus:bg-white transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Ringkasan / Abstrak Penelitian
            </label>
            <textarea
              rows={3}
              value={singleAbstract}
              onChange={(e) => setSingleAbstract(e.target.value)}
              placeholder="Abstrak"
              className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682] focus:bg-white transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Berkas Dokumen Naskah (.pdf / .docx)
            </label>
            <input
              type="file"
              accept=".pdf,.docx,.doc"
              onChange={handleSingleFileChange}
              className="w-full text-xs text-[#595562] file:mr-3 file:py-1.5 file:px-3 file:rounded-[6px] file:border-0 file:text-xs file:font-semibold file:bg-[#f6f2fa] file:text-[#583682] hover:file:bg-[#ede5f7] cursor-pointer"
            />
          </div>
        </form>
      </Modal>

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
                  <Download className="w-3.5 h-3.5" /> Unduh Dokumen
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
                Prodi: <b className="text-[#24212b]">{previewThesis.department}</b>
              </span>
              <span className="text-[#595562]">
                Tahun: <b>{previewThesis.year}</b>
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
