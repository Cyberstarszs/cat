import React, { useState, useEffect } from 'react';
import { servicesService } from '../../services';
import { SpssPractice, ServiceAccessUser } from '../../types';
import { alert } from '../../utils/alert';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import {
  BarChart3,
  Search,
  Filter,
  Download,
  Eye,
  Plus,
  Trash2,
  FileCode,
  Users,
  CheckCircle2,
  XCircle,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

export const AdminSpssMonitorPage: React.FC = () => {
  const [activeMainTab, setActiveMainTab] = useState<'practices' | 'permissions'>('practices');

  // Practices State
  const [practices, setPractices] = useState<SpssPractice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Dynamic Variables list
  const [availableVariables, setAvailableVariables] = useState<{ code: string; label: string }[]>([
    { code: 'VAR', label: 'VAR - Variabel Baku' },
    { code: 'PEL', label: 'PEL - Pelayanan Publik' },
    { code: 'BIO', label: 'BIO - Tata Kelola Birokrasi' },
    { code: 'KEU', label: 'KEU - Keuangan Daerah' },
    { code: 'DES', label: 'DES - Pemberdayaan Desa' },
  ]);
  const [selectedVarFilter, setSelectedVarFilter] = useState('');

  // Template Modal State
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [templateTitle, setTemplateTitle] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [templateVar, setTemplateVar] = useState('VAR');
  const [isCustomVar, setIsCustomVar] = useState(false);
  const [customVarCode, setCustomVarCode] = useState('');
  const [creatingTemplate, setCreatingTemplate] = useState(false);

  // Preview State
  const [previewPractice, setPreviewPractice] = useState<SpssPractice | null>(null);

  // Permissions State
  const [permissions, setPermissions] = useState<ServiceAccessUser[]>([]);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [searchPerm, setSearchPerm] = useState('');
  const [permFilter, setPermFilter] = useState<'all' | 'granted' | 'revoked'>('all');
  const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);
  const [grantIdentifier, setGrantIdentifier] = useState('');
  const [granting, setGranting] = useState(false);

  // Practices Pagination State
  const [practicesPage, setPracticesPage] = useState(1);
  const [practicesLimit, setPracticesLimit] = useState(10);

  // Permissions Pagination State
  const [permPage, setPermPage] = useState(1);
  const [permLimit, setPermLimit] = useState(10);

  useEffect(() => {
    setPracticesPage(1);
  }, [search, selectedVarFilter]);

  useEffect(() => {
    setPermPage(1);
  }, [searchPerm, permFilter]);

  useEffect(() => {
    if (activeMainTab === 'practices') {
      fetchAdminPractices();
    } else if (activeMainTab === 'permissions') {
      fetchPermissions();
    }
  }, [activeMainTab]);

  const fetchAdminPractices = async () => {
    setLoading(true);
    try {
      const data = await servicesService.getAllSpssPracticesAdmin();
      setPractices(data || []);
      if (Array.isArray(data) && data.length > 0) {
        setAvailableVariables((prev) => {
          const map = new Map(prev.map((v) => [v.code, v.label]));
          data.forEach((p: any) => {
            if (p.variable_name && !map.has(p.variable_name.toUpperCase())) {
              const code = p.variable_name.toUpperCase();
              map.set(code, `${code} - Variabel Riset`);
            }
          });
          return Array.from(map.entries()).map(([code, label]) => ({ code, label }));
        });
      }
    } catch (err: any) {
      alert.error('Gagal Memuat Data SPSS', err?.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPermissions = async () => {
    setLoadingPermissions(true);
    try {
      const users = await servicesService.getServicePermissions('spss', searchPerm);
      setPermissions(users || []);
    } catch (err: any) {
      alert.error('Gagal Memuat Data Izin Akses', err?.response?.data?.message || err.message);
    } finally {
      setLoadingPermissions(false);
    }
  };

  const handleToggleAccess = async (userId: string, currentGranted: boolean, studentName: string) => {
    const nextGranted = !currentGranted;
    if (!nextGranted) {
      const confirmed = await alert.confirm({
        title: 'Cabut Izin Akses SPSS?',
        text: `Apakah Anda yakin ingin mencabut izin akses laboratorium SPSS untuk ${studentName}? Mahasiswa tidak akan dapat mengakses modul ini.`,
        confirmButtonText: 'Ya, Cabut Izin',
        cancelButtonText: 'Batal',
        icon: 'warning',
      });
      if (!confirmed) return;
    }

    try {
      await servicesService.toggleServicePermission(userId, 'spss', nextGranted);
      setPermissions((prev) =>
        prev.map((u) => (u.user_id === userId ? { ...u, can_access_spss: nextGranted } : u))
      );
      alert.toast(
        nextGranted
          ? `Izin akses SPSS untuk ${studentName} berhasil diaktifkan.`
          : `Izin akses SPSS untuk ${studentName} berhasil dicabut.`,
        nextGranted ? 'success' : 'info'
      );
    } catch (err: any) {
      alert.error('Gagal Mengubah Izin Akses', err?.response?.data?.message || err.message);
      fetchPermissions();
    }
  };

  const handleGrantByIdentifier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantIdentifier.trim()) {
      alert.toast('Masukkan NIM atau email mahasiswa.', 'warning');
      return;
    }

    setGranting(true);
    try {
      const res = await servicesService.grantServicePermissionByIdentifier(grantIdentifier.trim(), 'spss');
      alert.toast(res.message, 'success');
      setIsGrantModalOpen(false);
      setGrantIdentifier('');
      fetchPermissions();
    } catch (err: any) {
      alert.error('Gagal Memberikan Izin', err?.response?.data?.message || err.message);
    } finally {
      setGranting(false);
    }
  };

  const resetTemplateForm = () => {
    setTemplateTitle('');
    setTemplateDesc('');
    setTemplateVar('VAR');
    setIsCustomVar(false);
    setCustomVarCode('');
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalVar = isCustomVar ? customVarCode.trim().toUpperCase() : templateVar.trim().toUpperCase();

    if (!templateTitle.trim()) {
      alert.toast('Judul template wajib diisi.', 'warning');
      return;
    }
    if (!finalVar) {
      alert.toast('Kode variabel wajib dipilih atau diisi.', 'warning');
      return;
    }

    setCreatingTemplate(true);
    try {
      await servicesService.createSpssPractice({
        title: templateTitle.trim(),
        description: templateDesc.trim() || undefined,
        variable_name: finalVar,
        is_template: true,
        questions: [
          { id: 'q1', code: `${finalVar}01`, text: `Indikator pemenuhan standar mutu dan kualitas implementasi kebijakan` },
          { id: 'q2', code: `${finalVar}02`, text: `Ketepatan waktu dan efektivitas koordinasi tata kelola kerja` },
          { id: 'q3', code: `${finalVar}03`, text: `Keterbukaan informasi dan respon penanganan aspirasi publik` },
          { id: 'q4', code: `${finalVar}04`, text: `Dampak layanan terhadap kepuasan dan kepercayaan penerima manfaat` },
          { id: 'q5', code: `${finalVar}05`, text: `Tingkat kepuasan menyeluruh terhadap transparansi pelayanan` },
        ],
        respondents_data: [
          { id: 'Resp_01', values: { [`${finalVar}01`]: 5, [`${finalVar}02`]: 4, [`${finalVar}03`]: 4, [`${finalVar}04`]: 5, [`${finalVar}05`]: 5 } },
          { id: 'Resp_02', values: { [`${finalVar}01`]: 4, [`${finalVar}02`]: 4, [`${finalVar}03`]: 3, [`${finalVar}04`]: 4, [`${finalVar}05`]: 4 } },
          { id: 'Resp_03', values: { [`${finalVar}01`]: 5, [`${finalVar}02`]: 5, [`${finalVar}03`]: 5, [`${finalVar}04`]: 5, [`${finalVar}05`]: 5 } },
          { id: 'Resp_04', values: { [`${finalVar}01`]: 4, [`${finalVar}02`]: 5, [`${finalVar}03`]: 4, [`${finalVar}04`]: 4, [`${finalVar}05`]: 4 } },
        ],
      });

      if (isCustomVar && finalVar) {
        setAvailableVariables((prev) => {
          if (prev.some((v) => v.code === finalVar)) return prev;
          return [...prev, { code: finalVar, label: `${finalVar} - Variabel Kustom` }];
        });
      }

      alert.toast('Template master kuesioner berhasil diterbitkan untuk mahasiswa!', 'success');
      setIsTemplateModalOpen(false);
      resetTemplateForm();
      fetchAdminPractices();
    } catch (err: any) {
      alert.error('Gagal Membuat Template', err?.response?.data?.message || err.message);
    } finally {
      setCreatingTemplate(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    const confirmed = await alert.confirm({
      title: 'Hapus Praktikum SPSS?',
      text: `Apakah Anda yakin ingin menghapus data "${title}"? Berkas dan hasil tabulasi akan dihapus secara permanen.`,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      isDangerous: true,
    });
    if (!confirmed) return;

    try {
      await servicesService.deleteSpssPractice(id);
      alert.toast('Praktikum SPSS berhasil dihapus.', 'success');
      fetchAdminPractices();
    } catch (err: any) {
      alert.error('Gagal Menghapus', err?.response?.data?.message || err.message);
    }
  };

  const handleOpenDetail = async (id: string) => {
    try {
      const full = await servicesService.getSpssPractice(id);
      setPreviewPractice(full);
    } catch (err: any) {
      alert.error('Gagal Memuat Detail', err?.response?.data?.message || err.message);
    }
  };

  const filteredPractices = practices.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      (p.full_name && p.full_name.toLowerCase().includes(q)) ||
      (p.identifier && p.identifier.toLowerCase().includes(q)) ||
      (p.user_email && p.user_email.toLowerCase().includes(q));

    const matchesVar =
      !selectedVarFilter ||
      (p.variable_name && p.variable_name.toUpperCase() === selectedVarFilter.toUpperCase());

    return matchesSearch && matchesVar;
  });

  const filteredPermissions = permissions.filter((u) => {
    const q = searchPerm.toLowerCase();
    const matchesSearch =
      !q ||
      (u.full_name && u.full_name.toLowerCase().includes(q)) ||
      (u.identifier && u.identifier.toLowerCase().includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q));

    const matchesStatus =
      permFilter === 'all'
        ? true
        : permFilter === 'granted'
        ? u.can_access_spss
        : !u.can_access_spss;

    return matchesSearch && matchesStatus;
  });

  const getPaginationPages = (currentPage: number, totalPages: number) => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) {
        pages.push('...');
      }
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      if (currentPage < totalPages - 2) {
        pages.push('...');
      }
      pages.push(totalPages);
    }
    return pages;
  };

  const totalPractices = filteredPractices.length;
  const totalPracticesPages = Math.max(1, Math.ceil(totalPractices / practicesLimit));
  const currentPracticesPage = Math.min(Math.max(1, practicesPage), totalPracticesPages);
  const practicesFromIndex = totalPractices === 0 ? 0 : (currentPracticesPage - 1) * practicesLimit + 1;
  const practicesToIndex = Math.min(currentPracticesPage * practicesLimit, totalPractices);

  const paginatedPractices = filteredPractices.slice(
    (currentPracticesPage - 1) * practicesLimit,
    currentPracticesPage * practicesLimit
  );

  const totalPermissions = filteredPermissions.length;
  const totalPermPages = Math.max(1, Math.ceil(totalPermissions / permLimit));
  const currentPermPage = Math.min(Math.max(1, permPage), totalPermPages);
  const permFromIndex = totalPermissions === 0 ? 0 : (currentPermPage - 1) * permLimit + 1;
  const permToIndex = Math.min(currentPermPage * permLimit, totalPermissions);

  const paginatedPermissions = filteredPermissions.slice(
    (currentPermPage - 1) * permLimit,
    currentPermPage * permLimit
  );

  return (
    <div className="space-y-6">
      {/* Tab Navigasi Terpadu SPSS */}
      <div className="flex border-b border-[#e6e1eb] gap-6">
        <button
          type="button"
          onClick={() => setActiveMainTab('practices')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeMainTab === 'practices'
              ? 'border-[#583682] text-[#583682] font-bold'
              : 'border-transparent text-[#595562] hover:text-[#24212b]'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Pemantauan Kuesioner</span>
          {practices.length > 0 && (
            <span className="ml-1 text-[11px] px-2 py-0.5 rounded-full bg-[#f6f2fa] text-[#583682] border border-[#e6e1eb] font-bold">
              {practices.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('permissions')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeMainTab === 'permissions'
              ? 'border-[#583682] text-[#583682] font-bold'
              : 'border-transparent text-[#595562] hover:text-[#24212b]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Izin Akses Mahasiswa</span>
          {permissions.filter((p) => p.can_access_spss).length > 0 && (
            <span className="ml-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
              {permissions.filter((p) => p.can_access_spss).length} Aktif
            </span>
          )}
        </button>
      </div>

      {/* ===================== TAB 1: PEMANTAUAN KUESIONER ===================== */}
      {activeMainTab === 'practices' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
            <div>
              <h1 className="font-display font-bold text-2xl text-[#24212b]">
                Laboratorium SPSS
              </h1>
              <p className="text-xs text-[#595562] mt-0.5">
                Pemantauan kuesioner dan data tabulasi mahasiswa.
              </p>
            </div>

            <Button
              variant="primary"
              onClick={() => {
                resetTemplateForm();
                setIsTemplateModalOpen(true);
              }}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Tambah Template
            </Button>
          </div>

          {/* Filter and Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-[8px] border border-[#e6e1eb]">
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

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#583682]" />
                <select
                  value={selectedVarFilter}
                  onChange={(e) => setSelectedVarFilter(e.target.value)}
                  className="text-xs font-semibold text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
                >
                  <option value="">Semua Variabel</option>
                  {availableVariables.map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.code}
                    </option>
                  ))}
                </select>
              </div>

              <span className="text-xs text-[#706a7c] hidden md:inline">
                Total: <b>{filteredPractices.length}</b> instrumen
              </span>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="h-64 bg-white border border-[#e6e1eb] rounded-[8px] animate-pulse" />
          ) : filteredPractices.length === 0 ? (
            <div className="p-12 text-center bg-white border border-[#e6e1eb] rounded-[8px]">
              <BarChart3 className="w-12 h-12 text-[#d8cde6] mx-auto mb-3" />
              <h3 className="text-sm font-bold text-[#24212b] mb-1">Belum Ada Praktikum SPSS yang Dikerjakan</h3>
              <p className="text-xs text-[#595562]">
                Data latihan mahasiswa akan otomatis muncul saat mahasiswa menyusun kuesioner di menu Latihan SPSS.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#e6e1eb] rounded-[8px] overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#f6f2fa] border-b border-[#e6e1eb]">
                    <tr>
                      <th className="py-3 px-4 font-bold text-[#583682]">Mahasiswa</th>
                      <th className="py-3 px-4 font-bold text-[#583682]">Topik Kuesioner</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-center">Butir Indikator</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-center">Responden</th>
                      <th className="py-3 px-4 font-bold text-[#583682]">Tanggal Dibuat</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e1eb]">
                    {paginatedPractices.map((p) => {
                      const qCount = p.questions ? p.questions.length : 0;
                      const rCount = p.respondents_data ? p.respondents_data.length : 0;
                      const isTemplate = Boolean(p.is_template);
                      return (
                        <tr key={p.id} className="hover:bg-[#faf9fc] transition">
                          <td className="py-3 px-4">
                            {isTemplate ? (
                              <Badge variant="purple">Template Dosen</Badge>
                            ) : (
                              <div>
                                <span className="font-bold text-[#24212b] block">{p.full_name || 'Mahasiswa'}</span>
                                <span className="text-[11px] text-[#706a7c] font-mono">{p.identifier || p.user_email || '-'}</span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 max-w-xs">
                            <span className="font-bold text-[#24212b] block truncate" title={p.title}>
                              {p.title}
                            </span>
                            <span className="text-[11px] text-[#583682] font-mono font-semibold">
                              Var: {p.variable_name || 'MBG'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-[#24212b]">
                            {qCount}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`font-bold ${rCount > 0 ? 'text-emerald-700' : 'text-[#706a7c]'}`}>
                              {rCount}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#706a7c]">
                            {new Date(p.created_at).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(p.id)}
                              className="p-1.5 text-[#583682] hover:bg-[#f6f2fa] rounded-[6px] transition inline-flex items-center cursor-pointer"
                              title="Tinjau Kuesioner"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <a
                              href={servicesService.getSpssCsvUrl(p.id)}
                              download
                              className="p-1.5 text-[#287a58] hover:bg-[#ecfdf5] rounded-[6px] transition inline-flex items-center cursor-pointer"
                              title="Unduh CSV"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                            <a
                              href={servicesService.getSpssSyntaxUrl(p.id)}
                              download
                              className="p-1.5 text-[#583682] hover:bg-[#f6f2fa] rounded-[6px] transition inline-flex items-center cursor-pointer"
                              title="Unduh Sintaks SPS"
                            >
                              <FileCode className="w-4 h-4" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleDelete(p.id, p.title)}
                              className="p-1.5 text-[#9a3440] hover:bg-[#faebee] rounded-[6px] transition inline-flex items-center cursor-pointer"
                              title="Hapus Praktikum"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              {totalPractices > 0 && (
                <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-[#faf9fc] border-t border-[#e6e1eb] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#595562]">
                    <span>
                      Menampilkan <span className="font-semibold text-[#24212b]">{practicesFromIndex}</span> -{' '}
                      <span className="font-semibold text-[#24212b]">{practicesToIndex}</span> dari{' '}
                      <span className="font-semibold text-[#24212b]">{totalPractices}</span> instrumen
                    </span>
                    <div className="flex items-center gap-1.5 ml-0 sm:ml-2">
                      <span className="text-[#706a7c]">Per halaman:</span>
                      <select
                        value={practicesLimit}
                        onChange={(e) => {
                          setPracticesLimit(Number(e.target.value));
                          setPracticesPage(1);
                        }}
                        className="text-xs bg-white border border-[#d8cde6] rounded-[4px] px-2 py-1 outline-none text-[#24212b] font-semibold focus:border-[#583682]"
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                    </div>
                  </div>

                  {totalPracticesPages > 1 && (
                    <div className="flex items-center gap-1.5 flex-wrap justify-center">
                      <button
                        type="button"
                        onClick={() => setPracticesPage(1)}
                        disabled={currentPracticesPage === 1}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Pertama"
                      >
                        <ChevronsLeft className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setPracticesPage((p) => Math.max(1, p - 1))}
                        disabled={currentPracticesPage === 1}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Sebelumnya"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      {getPaginationPages(currentPracticesPage, totalPracticesPages).map((pNum, idx) => {
                        if (pNum === '...') {
                          return (
                            <span key={`ellipsis-p-${idx}`} className="px-2 py-1 text-xs text-gray-400 font-semibold select-none">
                              ...
                            </span>
                          );
                        }

                        const isCurrent = pNum === currentPracticesPage;
                        return (
                          <button
                            key={`page-p-${pNum}`}
                            type="button"
                            onClick={() => setPracticesPage(Number(pNum))}
                            className={`min-w-[32px] h-[32px] px-2 rounded text-xs font-bold transition cursor-pointer ${
                              isCurrent
                                ? 'bg-[#583682] text-white shadow-xs'
                                : 'border border-[#e6e1eb] bg-white text-[#595562] hover:bg-[#eae2f5]/50 hover:text-[#583682]'
                            }`}
                          >
                            {pNum}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => setPracticesPage((p) => Math.min(totalPracticesPages, p + 1))}
                        disabled={currentPracticesPage === totalPracticesPages}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Berikutnya"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setPracticesPage(totalPracticesPages)}
                        disabled={currentPracticesPage === totalPracticesPages}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Terakhir"
                      >
                        <ChevronsRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 2: IZIN AKSES MAHASISWA ===================== */}
      {activeMainTab === 'permissions' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
            <div>
              <h1 className="font-display font-bold text-2xl text-[#24212b]">
                Izin Akses Laboratorium SPSS
              </h1>
              <p className="text-xs text-[#595562] mt-0.5">
                Atur mahasiswa yang diizinkan mengakses modul instrumen dan tabulasi SPSS.
              </p>
            </div>

            <Button
              variant="primary"
              onClick={() => {
                setGrantIdentifier('');
                setIsGrantModalOpen(true);
              }}
              leftIcon={<UserCheck className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Beri Izin Mahasiswa
            </Button>
          </div>

          {/* Search and Status Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-[8px] border border-[#e6e1eb]">
            <div className="relative flex-1 max-w-md flex items-center">
              <Search className="w-4 h-4 text-[#706a7c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                type="text"
                value={searchPerm}
                onChange={(e) => setSearchPerm(e.target.value)}
                placeholder="Cari..."
                className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] !pl-11 pr-3 py-2.5 outline-none focus:border-[#583682] focus:bg-white transition"
              />
            </div>

            <div className="flex items-center gap-2">
              {(['all', 'granted', 'revoked'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setPermFilter(filter)}
                  className={`px-3 py-1.5 rounded-[6px] text-xs font-semibold transition cursor-pointer ${
                    permFilter === filter
                      ? 'bg-[#583682] text-white shadow-xs'
                      : 'bg-white border border-[#d8cde6] text-[#706a7c] hover:bg-[#faf9fc]'
                  }`}
                >
                  {filter === 'all'
                    ? 'Semua'
                    : filter === 'granted'
                    ? 'Diizinkan'
                    : 'Belum Diizinkan'}
                </button>
              ))}
            </div>
          </div>

          {/* Student Permissions Table */}
          {loadingPermissions ? (
            <div className="h-64 bg-white border border-[#e6e1eb] rounded-[8px] animate-pulse" />
          ) : filteredPermissions.length === 0 ? (
            <div className="p-12 text-center bg-white border border-[#e6e1eb] rounded-[8px]">
              <Users className="w-12 h-12 text-[#d8cde6] mx-auto mb-3" />
              <h3 className="text-sm font-bold text-[#24212b] mb-1">Tidak Ada Mahasiswa Ditemukan</h3>
              <p className="text-xs text-[#595562] mb-4">
                Tidak ada data mahasiswa yang cocok dengan kriteria pencarian atau filter.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#e6e1eb] rounded-[8px] overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#f6f2fa] border-b border-[#e6e1eb]">
                    <tr>
                      <th className="py-3 px-4 font-bold text-[#583682]">Mahasiswa</th>
                      <th className="py-3 px-4 font-bold text-[#583682]">NIM / Identitas</th>
                      <th className="py-3 px-4 font-bold text-[#583682]">Institusi</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-center">Status Akses SPSS</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-right">Kontrol Akses</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e1eb]">
                    {paginatedPermissions.map((u) => {
                      const isGranted = Boolean(u.can_access_spss);
                      const studentName = u.full_name || u.email;
                      return (
                        <tr key={u.user_id} className="hover:bg-[#faf9fc] transition">
                          <td className="py-3 px-4">
                            <span className="font-bold text-[#24212b] block">{u.full_name || 'Peserta Ujian'}</span>
                            <span className="text-[11px] text-[#706a7c]">{u.email}</span>
                          </td>
                          <td className="py-3 px-4 font-mono font-semibold text-[#583682]">
                            {u.identifier || '-'}
                          </td>
                          <td className="py-3 px-4 text-[#595562]">
                            {u.institution || 'FIA Universitas Madura'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {isGranted ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Diizinkan
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#706a7c] bg-[#f6f2fa] border border-[#e6e1eb] px-2 py-0.5 rounded">
                                <XCircle className="w-3 h-3 text-[#9a94a6]" /> Belum Diizinkan
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {isGranted ? (
                              <button
                                type="button"
                                onClick={() => handleToggleAccess(u.user_id, true, studentName)}
                                className="px-3 py-1.5 text-xs font-bold text-[#9a3440] hover:bg-[#faebee] border border-[#f1d0d5] rounded-[6px] transition cursor-pointer"
                              >
                                Cabut Izin
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleToggleAccess(u.user_id, false, studentName)}
                                className="px-3 py-1.5 text-xs font-bold text-white bg-[#583682] hover:bg-[#482b6b] rounded-[6px] shadow-2xs transition cursor-pointer"
                              >
                                Beri Izin
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              {totalPermissions > 0 && (
                <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-[#faf9fc] border-t border-[#e6e1eb] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#595562]">
                    <span>
                      Menampilkan <span className="font-semibold text-[#24212b]">{permFromIndex}</span> -{' '}
                      <span className="font-semibold text-[#24212b]">{permToIndex}</span> dari{' '}
                      <span className="font-semibold text-[#24212b]">{totalPermissions}</span> mahasiswa
                    </span>
                    <div className="flex items-center gap-1.5 ml-0 sm:ml-2">
                      <span className="text-[#706a7c]">Per halaman:</span>
                      <select
                        value={permLimit}
                        onChange={(e) => {
                          setPermLimit(Number(e.target.value));
                          setPermPage(1);
                        }}
                        className="text-xs bg-white border border-[#d8cde6] rounded-[4px] px-2 py-1 outline-none text-[#24212b] font-semibold focus:border-[#583682]"
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                    </div>
                  </div>

                  {totalPermPages > 1 && (
                    <div className="flex items-center gap-1.5 flex-wrap justify-center">
                      <button
                        type="button"
                        onClick={() => setPermPage(1)}
                        disabled={currentPermPage === 1}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Pertama"
                      >
                        <ChevronsLeft className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setPermPage((p) => Math.max(1, p - 1))}
                        disabled={currentPermPage === 1}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Sebelumnya"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      {getPaginationPages(currentPermPage, totalPermPages).map((pNum, idx) => {
                        if (pNum === '...') {
                          return (
                            <span key={`ellipsis-perm-${idx}`} className="px-2 py-1 text-xs text-gray-400 font-semibold select-none">
                              ...
                            </span>
                          );
                        }

                        const isCurrent = pNum === currentPermPage;
                        return (
                          <button
                            key={`page-perm-${pNum}`}
                            type="button"
                            onClick={() => setPermPage(Number(pNum))}
                            className={`min-w-[32px] h-[32px] px-2 rounded text-xs font-bold transition cursor-pointer ${
                              isCurrent
                                ? 'bg-[#583682] text-white shadow-xs'
                                : 'border border-[#e6e1eb] bg-white text-[#595562] hover:bg-[#eae2f5]/50 hover:text-[#583682]'
                            }`}
                          >
                            {pNum}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => setPermPage((p) => Math.min(totalPermPages, p + 1))}
                        disabled={currentPermPage === totalPermPages}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Berikutnya"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setPermPage(totalPermPages)}
                        disabled={currentPermPage === totalPermPages}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Terakhir"
                      >
                        <ChevronsRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================== MODAL BERI IZIN (NIM / EMAIL) ===================== */}
      <Modal
        isOpen={isGrantModalOpen}
        onClose={() => setIsGrantModalOpen(false)}
        title="Beri Izin Akses Laboratorium SPSS"
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsGrantModalOpen(false)}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="grant-spss-form"
              variant="primary"
              isLoading={granting}
              className="text-xs font-bold"
            >
              Berikan Izin
            </Button>
          </div>
        }
      >
        <form id="grant-spss-form" onSubmit={handleGrantByIdentifier} className="space-y-4">
          <p className="text-xs text-[#595562] leading-relaxed">
            Ketik NIM atau alamat email mahasiswa yang akan diberikan izin akses ke instrumen dan modul tabulasi laboratorium SPSS.
          </p>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              NIM atau Email Mahasiswa <span className="text-[#9a3440]">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={grantIdentifier}
              onChange={(e) => setGrantIdentifier(e.target.value)}
              placeholder="NIM"
              className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2.5 outline-none focus:border-[#583682] focus:bg-white transition"
            />
          </div>
        </form>
      </Modal>

      {/* ===================== MODAL TAMBAH TEMPLATE ===================== */}
      <Modal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        title="Terbitkan Template Master SPSS"
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsTemplateModalOpen(false)}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="create-template-form"
              variant="primary"
              isLoading={creatingTemplate}
              className="text-xs font-bold"
            >
              Terbitkan Template
            </Button>
          </div>
        }
      >
        <form id="create-template-form" onSubmit={handleCreateTemplate} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Judul Template Kuesioner <span className="text-[#9a3440]">*</span>
            </label>
            <input
              type="text"
              required
              value={templateTitle}
              onChange={(e) => setTemplateTitle(e.target.value)}
              placeholder="Judul"
              className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2.5 outline-none focus:border-[#583682] focus:bg-white transition"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-[#24212b]">
                Kode Variabel Riset <span className="text-[#9a3440]">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsCustomVar(!isCustomVar);
                  if (!isCustomVar) setCustomVarCode('');
                }}
                className="text-[11px] font-bold text-[#583682] hover:underline cursor-pointer"
              >
                {isCustomVar ? '← Pilih Variabel Standar' : '+ Buat Variabel Kustom'}
              </button>
            </div>

            {isCustomVar ? (
              <div className="space-y-1">
                <input
                  type="text"
                  required
                  value={customVarCode}
                  onChange={(e) => setCustomVarCode(e.target.value.toUpperCase())}
                  placeholder="Kode"
                  maxLength={10}
                  className="w-full text-xs font-mono font-bold text-[#583682] bg-[#faf9fc] border border-[#583682] rounded-[6px] px-3 py-2.5 outline-none focus:bg-white transition uppercase"
                />
                <p className="text-[11px] text-[#706a7c]">
                  Variabel baru akan otomatis ditambahkan ke daftar pilihan riset.
                </p>
              </div>
            ) : (
              <select
                value={templateVar}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setIsCustomVar(true);
                    setCustomVarCode('');
                  } else {
                    setTemplateVar(e.target.value);
                  }
                }}
                className="w-full text-xs font-semibold text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2.5 outline-none focus:border-[#583682] focus:bg-white transition"
              >
                {availableVariables.map((v) => (
                  <option key={v.code} value={v.code}>
                    {v.label}
                  </option>
                ))}
                <option value="__custom__">+ Variabel Kustom Baru...</option>
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Deskripsi Singkat / Pengantar
            </label>
            <textarea
              rows={3}
              value={templateDesc}
              onChange={(e) => setTemplateDesc(e.target.value)}
              placeholder="Instruksi"
              className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682] focus:bg-white transition"
            />
          </div>
        </form>
      </Modal>

      {/* ===================== MODAL DETAIL / PREVIEW ===================== */}
      {previewPractice && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewPractice(null)}
          title={`Tinjau: ${previewPractice.title}`}
          maxWidth="lg"
          footer={
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
              <span className="text-xs text-[#595562]">
                Variabel: <b>{previewPractice.variable_name}</b> · {previewPractice.questions?.length || 0} Soal · {previewPractice.respondents_data?.length || 0} Responden
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={servicesService.getSpssCsvUrl(previewPractice.id)}
                  download
                  className="inline-flex items-center gap-1.5 bg-[#583682] hover:bg-[#482b6b] text-white text-xs font-bold px-3 py-2 rounded-[6px] transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh CSV
                </a>
                <a
                  href={servicesService.getSpssSyntaxUrl(previewPractice.id)}
                  download
                  className="inline-flex items-center gap-1.5 bg-white border border-[#d8cde6] hover:bg-[#f6f2fa] text-[#583682] text-xs font-bold px-3 py-2 rounded-[6px] transition cursor-pointer"
                >
                  <FileCode className="w-3.5 h-3.5" /> Unduh Sintaks SPS
                </a>
                <Button variant="secondary" onClick={() => setPreviewPractice(null)} className="text-xs">
                  Tutup
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#e6e1eb]">
              <Badge variant={previewPractice.is_template ? 'purple' : 'neutral'}>
                {previewPractice.is_template ? 'Template Master Dosen' : 'Praktikum Mahasiswa'}
              </Badge>
              <span className="text-[#595562]">
                Kode Variabel: <b className="font-mono text-[#583682]">{previewPractice.variable_name}</b>
              </span>
              <span className="text-[#595562]">
                Skala: <b>Likert ({previewPractice.scale_min || 1}–{previewPractice.scale_max || 5})</b>
              </span>
            </div>

            {previewPractice.description && (
              <p className="text-[#595562] bg-[#faf8fc] p-3 rounded border border-[#f1edf5] leading-relaxed">
                {previewPractice.description}
              </p>
            )}

            <div>
              <h4 className="font-bold text-[#583682] uppercase tracking-wider text-[11px] mb-2">
                Daftar Butir Indikator Pertanyaan ({previewPractice.questions?.length || 0} Butir)
              </h4>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {previewPractice.questions?.map((q, idx) => (
                  <div key={q.code || idx} className="p-2.5 bg-[#faf8fc] rounded border border-[#e6e1eb] flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#583682] bg-white px-2 py-1 rounded border border-[#d8cde6] shrink-0">
                      {q.code}
                    </span>
                    <span className="text-[#24212b] font-medium">{q.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {previewPractice.respondents_data && previewPractice.respondents_data.length > 0 && (
              <div>
                <h4 className="font-bold text-[#583682] uppercase tracking-wider text-[11px] mb-2">
                  Pratinjau Matriks Tabulasi Responden (Sampel Data)
                </h4>
                <div className="border border-[#e6e1eb] rounded-[6px] overflow-hidden max-h-44 overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#f6f2fa] border-b border-[#e6e1eb]">
                      <tr>
                        <th className="py-1.5 px-3 font-bold text-[#583682]">Responden</th>
                        {previewPractice.questions?.slice(0, 6).map((q) => (
                          <th key={q.code} className="py-1.5 px-2 font-bold text-[#583682] text-center font-mono">
                            {q.code}
                          </th>
                        ))}
                        <th className="py-1.5 px-2 font-bold text-white bg-[#583682] text-center font-mono">
                          TOTAL
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e6e1eb]">
                      {previewPractice.respondents_data.slice(0, 6).map((r, rIdx) => {
                        const totalScore = (previewPractice.questions || []).reduce(
                          (sum, q) => sum + (Number(r.values?.[q.code]) || 0),
                          0
                        );
                        return (
                          <tr key={r.id || rIdx} className="hover:bg-[#faf9fc]">
                            <td className="py-1.5 px-3 font-semibold text-[#24212b]">{r.id || `Resp_${rIdx + 1}`}</td>
                            {previewPractice.questions?.slice(0, 6).map((q) => (
                              <td key={q.code} className="py-1.5 px-2 text-center font-bold text-[#583682]">
                                {r.values?.[q.code] ?? '-'}
                              </td>
                            ))}
                            <td className="py-1.5 px-2 text-center font-bold text-[#583682] bg-[#f6f2fa]">
                              {totalScore}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
