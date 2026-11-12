import React, { useState, useEffect } from 'react';
import { servicesService } from '../../services';
import { NvivoResource, NvivoPractice, ServiceAccessUser } from '../../types';
import { alert } from '../../utils/alert';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import {
  BookOpen,
  Plus,
  Trash2,
  Download,
  FileText,
  UploadCloud,
  Users,
  Search,
  Filter,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  Tag,
} from 'lucide-react';

export const AdminNvivoPage: React.FC = () => {
  const [activeMainTab, setActiveMainTab] = useState<'practices' | 'resources' | 'permissions'>('practices');

  // Resources state
  const [items, setItems] = useState<NvivoResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchResource, setSearchResource] = useState('');

  // Dynamic Categories list
  const [availableCategories, setAvailableCategories] = useState<{ id: string; label: string }[]>([
    { id: 'template_transcript', label: 'Template Transkrip' },
    { id: 'guide_module', label: 'Modul Praktikum' },
    { id: 'sample_corpus', label: 'Data Riset' },
  ]);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');

  // Practices monitoring state
  const [practices, setPractices] = useState<NvivoPractice[]>([]);
  const [loadingPractices, setLoadingPractices] = useState(false);
  const [searchPractice, setSearchPractice] = useState('');
  const [previewPractice, setPreviewPractice] = useState<NvivoPractice | null>(null);

  // Permissions state
  const [permissions, setPermissions] = useState<ServiceAccessUser[]>([]);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [searchPerm, setSearchPerm] = useState('');
  const [permFilter, setPermFilter] = useState<'all' | 'granted' | 'revoked'>('all');
  const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);
  const [grantIdentifier, setGrantIdentifier] = useState('');
  const [granting, setGranting] = useState(false);

  // Pagination States
  const [resourcesPage, setResourcesPage] = useState(1);
  const [resourcesLimit, setResourcesLimit] = useState(10);

  const [practicesPage, setPracticesPage] = useState(1);
  const [practicesLimit, setPracticesLimit] = useState(10);

  const [permPage, setPermPage] = useState(1);
  const [permLimit, setPermLimit] = useState(10);

  useEffect(() => {
    setResourcesPage(1);
  }, [selectedCategory, searchResource]);

  useEffect(() => {
    setPracticesPage(1);
  }, [searchPractice]);

  useEffect(() => {
    setPermPage(1);
  }, [searchPerm, permFilter]);

  // Modal Upload State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('template_transcript');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const categoryLabels: Record<string, string> = {
    template_transcript: 'Template Transkrip',
    guide_module: 'Modul Praktikum',
    sample_corpus: 'Data Riset',
  };

  useEffect(() => {
    if (activeMainTab === 'practices') {
      fetchPractices();
    } else if (activeMainTab === 'resources') {
      fetchResources();
    } else if (activeMainTab === 'permissions') {
      fetchPermissions();
    }
  }, [activeMainTab]);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const data = await servicesService.listNvivoResources();
      setItems(data || []);
      if (Array.isArray(data) && data.length > 0) {
        setAvailableCategories((prev) => {
          const map = new Map(prev.map((c) => [c.id, c.label]));
          data.forEach((d: any) => {
            if (d.category && !map.has(d.category)) {
              map.set(d.category, categoryLabels[d.category] || d.category);
            }
          });
          return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
        });
      }
    } catch (err: any) {
      alert.error('Gagal Memuat Materi NVivo', err?.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPractices = async () => {
    setLoadingPractices(true);
    try {
      const data = await servicesService.getAllNvivoPracticesAdmin();
      setPractices(data || []);
    } catch (err: any) {
      alert.error('Gagal Memuat Data Latihan Mahasiswa', err?.response?.data?.message || err.message);
    } finally {
      setLoadingPractices(false);
    }
  };

  const handleOpenPreview = async (p: NvivoPractice) => {
    try {
      const full = await servicesService.getNvivoPractice(p.id);
      setPreviewPractice(full);
    } catch (err: any) {
      alert.error('Gagal Memuat Detail Riset', err?.response?.data?.message || err.message);
    }
  };

  const fetchPermissions = async () => {
    setLoadingPermissions(true);
    try {
      const users = await servicesService.getServicePermissions('nvivo', searchPerm);
      setPermissions(users || []);
    } catch (err: any) {
      alert.error('Gagal Memuat Data Izin Akses', err?.response?.data?.message || err.message);
    } finally {
      setLoadingPermissions(false);
    }
  };

  const handleToggleAccess = async (userId: string, currentGranted: boolean, studentName: string) => {
    const nextGranted = !currentGranted;
    try {
      await servicesService.toggleServicePermission(userId, 'nvivo', nextGranted);
      setPermissions((prev) =>
        prev.map((u) => (u.user_id === userId ? { ...u, can_access_nvivo: nextGranted } : u))
      );
      alert.toast(
        nextGranted
          ? `Izin akses NVivo untuk ${studentName} berhasil diaktifkan.`
          : `Izin akses NVivo untuk ${studentName} berhasil dicabut.`,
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
      const res = await servicesService.grantServicePermissionByIdentifier(grantIdentifier.trim(), 'nvivo');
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 20 * 1024 * 1024) {
        alert.toast('Ukuran file maksimal 20 MB.', 'warning');
        return;
      }
      setSelectedFile(file);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setIsCustomCategory(false);
    setCustomCategoryName('');
    setCategory('template_transcript');
    setSelectedFile(null);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalCategory = isCustomCategory ? customCategoryName.trim() : category.trim();

    if (!title.trim() || !description.trim()) {
      alert.toast('Mohon lengkapi judul dan deskripsi materi.', 'warning');
      return;
    }
    if (!finalCategory) {
      alert.toast('Kategori materi wajib dipilih atau diisi.', 'warning');
      return;
    }

    setUploading(true);
    try {
      let fileData: string | undefined = undefined;

      if (selectedFile) {
        fileData = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(selectedFile);
        });
      }

      await servicesService.createNvivoResource({
        title: title.trim(),
        category: finalCategory,
        description: description.trim(),
        file_name: selectedFile ? selectedFile.name : `NVivo_Materi_${Date.now()}.docx`,
        file_data: fileData,
        file_size_bytes: selectedFile ? selectedFile.size : 0,
      });

      if (isCustomCategory && finalCategory) {
        setAvailableCategories((prev) => {
          if (prev.some((c) => c.id === finalCategory)) return prev;
          return [...prev, { id: finalCategory, label: finalCategory }];
        });
      }

      alert.toast('Materi laboratorium NVivo berhasil disimpan!', 'success');
      setIsUploadModalOpen(false);
      resetForm();
      fetchResources();
    } catch (err: any) {
      alert.error('Gagal Mengunggah', err?.response?.data?.message || err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, itemTitle: string) => {
    const confirmed = await alert.confirm({
      title: 'Hapus Materi NVivo?',
      text: `Apakah Anda yakin ingin menghapus "${itemTitle}"? Berkas ini tidak akan dapat diunduh kembali.`,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      icon: 'warning',
    });
    if (!confirmed) return;

    try {
      await servicesService.deleteNvivoResource(id);
      alert.toast('Materi NVivo berhasil dihapus.', 'success');
      fetchResources();
    } catch (err: any) {
      alert.error('Gagal Menghapus', err?.response?.data?.message || err.message);
    }
  };

  const filteredPractices = practices.filter((p) => {
    if (!searchPractice.trim()) return true;
    const q = searchPractice.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      (p.research_topic && p.research_topic.toLowerCase().includes(q)) ||
      (p.full_name && p.full_name.toLowerCase().includes(q)) ||
      (p.identifier && p.identifier.toLowerCase().includes(q))
    );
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
        ? u.can_access_nvivo
        : !u.can_access_nvivo;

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

  const filteredResources = items.filter((item) => {
    const q = searchResource.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      (item.description && item.description.toLowerCase().includes(q));

    const matchesCategory =
      selectedCategory === 'all' || item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Resources pagination
  const totalResources = filteredResources.length;
  const totalResourcesPages = Math.max(1, Math.ceil(totalResources / resourcesLimit));
  const currentResourcesPage = Math.min(Math.max(1, resourcesPage), totalResourcesPages);
  const resourcesFromIndex = totalResources === 0 ? 0 : (currentResourcesPage - 1) * resourcesLimit + 1;
  const resourcesToIndex = Math.min(currentResourcesPage * resourcesLimit, totalResources);
  const paginatedResources = filteredResources.slice(
    (currentResourcesPage - 1) * resourcesLimit,
    currentResourcesPage * resourcesLimit
  );

  // Practices pagination
  const totalPractices = filteredPractices.length;
  const totalPracticesPages = Math.max(1, Math.ceil(totalPractices / practicesLimit));
  const currentPracticesPage = Math.min(Math.max(1, practicesPage), totalPracticesPages);
  const practicesFromIndex = totalPractices === 0 ? 0 : (currentPracticesPage - 1) * practicesLimit + 1;
  const practicesToIndex = Math.min(currentPracticesPage * practicesLimit, totalPractices);
  const paginatedPractices = filteredPractices.slice(
    (currentPracticesPage - 1) * practicesLimit,
    currentPracticesPage * practicesLimit
  );

  // Permissions pagination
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
      {/* Tab Navigasi Terpadu NVivo */}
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
          <BookOpen className="w-4 h-4" />
          <span>Pemantauan Riset</span>
          {practices.length > 0 && (
            <span className="ml-1 text-[11px] px-2 py-0.5 rounded-full bg-[#f6f2fa] text-[#583682] border border-[#e6e1eb] font-bold">
              {practices.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('resources')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeMainTab === 'resources'
              ? 'border-[#583682] text-[#583682] font-bold'
              : 'border-transparent text-[#595562] hover:text-[#24212b]'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Materi & Modul</span>
          {items.length > 0 && (
            <span className="ml-1 text-[11px] px-2 py-0.5 rounded-full bg-[#f6f2fa] text-[#583682] border border-[#e6e1eb] font-bold">
              {items.length}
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
          {permissions.filter((u) => u.can_access_nvivo).length > 0 && (
            <span className="ml-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
              {permissions.filter((u) => u.can_access_nvivo).length} Aktif
            </span>
          )}
        </button>
      </div>

      {/* ===================== TAB 1: PEMANTAUAN RISET ===================== */}
      {activeMainTab === 'practices' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
            <div>
              <h1 className="font-display font-bold text-2xl text-[#24212b]">
                Laboratorium NVivo
              </h1>
              <p className="text-xs text-[#595562] mt-0.5">
                Pemantauan pedoman wawancara dan tema koding mahasiswa.
              </p>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-[8px] border border-[#e6e1eb]">
            <div className="relative flex-1 max-w-md flex items-center">
              <Search className="w-4 h-4 text-[#706a7c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                type="text"
                value={searchPractice}
                onChange={(e) => setSearchPractice(e.target.value)}
                placeholder="Cari..."
                className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] !pl-11 pr-3 py-2.5 outline-none focus:border-[#583682] focus:bg-white transition"
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-[#706a7c]">
                Total: <b>{filteredPractices.length}</b> riset
              </span>
            </div>
          </div>

          {/* Practices Table */}
          {loadingPractices ? (
            <div className="h-64 bg-white border border-[#e6e1eb] rounded-[8px] animate-pulse" />
          ) : filteredPractices.length === 0 ? (
            <div className="p-12 text-center bg-white border border-[#e6e1eb] rounded-[8px]">
              <Users className="w-12 h-12 text-[#d8cde6] mx-auto mb-3" />
              <h3 className="text-sm font-bold text-[#24212b] mb-1">Belum Ada Praktikum NVivo yang Dikerjakan</h3>
              <p className="text-xs text-[#595562]">
                Data latihan mahasiswa akan otomatis terdata saat mahasiswa menyusun pedoman wawancara di menu Latihan NVivo.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#e6e1eb] rounded-[8px] overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#f6f2fa] border-b border-[#e6e1eb]">
                    <tr>
                      <th className="py-3 px-4 font-bold text-[#583682]">Mahasiswa</th>
                      <th className="py-3 px-4 font-bold text-[#583682]">Judul Riset</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-center">Pertanyaan</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-center">Tema Nodes</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-center">Narasumber</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-right">Ekspor NVivo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e1eb]">
                    {paginatedPractices.map((p) => (
                      <tr key={p.id} className="hover:bg-[#faf9fc] transition">
                        <td className="py-3 px-4">
                          {p.is_template ? (
                            <Badge variant="purple">Template Dosen</Badge>
                          ) : (
                            <div>
                              <span className="font-bold text-[#24212b] block">{p.full_name || 'Mahasiswa FIA'}</span>
                              <span className="text-[11px] text-[#706a7c] font-mono">{p.identifier || p.user_email || '-'}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <span className="font-bold text-[#24212b] line-clamp-1 block">{p.title}</span>
                          <span className="text-[11px] text-[#706a7c] line-clamp-1">{p.research_topic}</span>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#24212b]">
                          {p.question_count || (p.questions || []).length} Butir
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#583682]">
                          {p.node_count || (p.nodes || []).length} Kategori
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-[11px]">
                            {p.informant_count || (p.informants || []).length} Orang
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => handleOpenPreview(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-[#faf9fc] text-[#583682] hover:bg-[#ede5f7] text-[11px] font-bold border border-[#eae2f5] transition cursor-pointer"
                            title="Tinjau Pertanyaan & Koding Transkrip"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Tinjau
                          </button>
                          <a
                            href={servicesService.getNvivoTranscriptExportUrl(p.id)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-[#f6f2fa] text-[#583682] hover:bg-[#ede5f7] text-[11px] font-bold border border-[#eae2f5] transition cursor-pointer"
                            title="Unduh Transkrip"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Transkrip (.txt)
                          </a>
                          <a
                            href={servicesService.getNvivoCodebookExportUrl(p.id)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-[#f6f2fa] text-[#583682] hover:bg-[#ede5f7] text-[11px] font-bold border border-[#eae2f5] transition cursor-pointer"
                            title="Unduh Codebook"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Codebook (.csv)
                          </a>
                        </td>
                      </tr>
                    ))}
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
                      <span className="font-semibold text-[#24212b]">{totalPractices}</span> riset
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
                            <span key={`ellipsis-prac-${idx}`} className="px-2 py-1 text-xs text-gray-400 font-semibold select-none">
                              ...
                            </span>
                          );
                        }

                        const isCurrent = pNum === currentPracticesPage;
                        return (
                          <button
                            key={`page-prac-${pNum}`}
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

      {/* ===================== TAB 2: MATERI & MODUL ===================== */}
      {activeMainTab === 'resources' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
            <div>
              <h1 className="font-display font-bold text-2xl text-[#24212b]">
                Materi & Modul NVivo
              </h1>
              <p className="text-xs text-[#595562] mt-0.5">
                Modul praktikum dan transkrip riset kualitatif.
              </p>
            </div>

            <Button
              variant="primary"
              onClick={() => {
                resetForm();
                setIsUploadModalOpen(true);
              }}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Unggah Modul
            </Button>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-[8px] border border-[#e6e1eb]">
            <div className="relative flex-1 max-w-md flex items-center">
              <Search className="w-4 h-4 text-[#706a7c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                type="text"
                value={searchResource}
                onChange={(e) => setSearchResource(e.target.value)}
                placeholder="Cari..."
                className="w-full text-xs text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] !pl-11 pr-3 py-2.5 outline-none focus:border-[#583682] focus:bg-white transition"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#583682]" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="text-xs font-semibold text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
                >
                  <option value="all">Semua Kategori</option>
                  {availableCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <span className="text-xs text-[#706a7c] hidden md:inline">
                Total: <b>{filteredResources.length}</b> berkas
              </span>
            </div>
          </div>

          {/* Resources Table */}
          {loading ? (
            <div className="h-64 bg-white border border-[#e6e1eb] rounded-[8px] animate-pulse" />
          ) : filteredResources.length === 0 ? (
            <div className="p-12 text-center bg-white border border-[#e6e1eb] rounded-[8px]">
              <FileText className="w-12 h-12 text-[#d8cde6] mx-auto mb-3" />
              <h3 className="text-sm font-bold text-[#24212b] mb-1">Belum Ada Berkas NVivo</h3>
              <p className="text-xs text-[#595562] mb-4">
                Unggah template transkrip wawancara atau modul pembelajaran untuk praktikum kualitatif mahasiswa.
              </p>
              <Button
                variant="primary"
                onClick={() => {
                  resetForm();
                  setIsUploadModalOpen(true);
                }}
                className="text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Unggah Sekarang
              </Button>
            </div>
          ) : (
            <div className="bg-white border border-[#e6e1eb] rounded-[8px] overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#f6f2fa] border-b border-[#e6e1eb]">
                    <tr>
                      <th className="py-3 px-4 font-bold text-[#583682]">Nama Berkas / Dokumen</th>
                      <th className="py-3 px-4 font-bold text-[#583682]">Kategori</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-center">Ukuran</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e1eb]">
                    {paginatedResources.map((item) => (
                      <tr key={item.id} className="hover:bg-[#faf9fc] transition">
                        <td className="py-3 px-4">
                          <div className="flex items-start gap-2.5">
                            <div className="w-7 h-7 rounded bg-[#f6f2fa] border border-[#e6e1eb] flex items-center justify-center shrink-0 mt-0.5">
                              <FileText className="w-4 h-4 text-[#583682]" />
                            </div>
                            <div className="max-w-md">
                              <span className="font-bold text-[#24212b] block">{item.title}</span>
                              {item.description && (
                                <span className="text-[11px] text-[#706a7c] line-clamp-1">
                                  {item.description}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="purple">
                            {categoryLabels[item.category] || item.category}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-[11px] text-[#595562]">
                          {(item.file_size_bytes / 1024).toFixed(0)} KB
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <a
                            href={servicesService.getNvivoResourceDownloadUrl(item.id)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-[#f6f2fa] text-[#583682] hover:bg-[#ede5f7] text-[11px] font-bold border border-[#eae2f5] transition cursor-pointer"
                            title="Unduh Berkas"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Unduh
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id, item.title)}
                            className="p-1.5 text-[#9a94a6] hover:text-[#9a3440] hover:bg-[#fbedef] rounded-[6px] transition cursor-pointer"
                            title="Hapus Berkas"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              {totalResources > 0 && (
                <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-[#faf9fc] border-t border-[#e6e1eb] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#595562]">
                    <span>
                      Menampilkan <span className="font-semibold text-[#24212b]">{resourcesFromIndex}</span> -{' '}
                      <span className="font-semibold text-[#24212b]">{resourcesToIndex}</span> dari{' '}
                      <span className="font-semibold text-[#24212b]">{totalResources}</span> berkas
                    </span>
                    <div className="flex items-center gap-1.5 ml-0 sm:ml-2">
                      <span className="text-[#706a7c]">Per halaman:</span>
                      <select
                        value={resourcesLimit}
                        onChange={(e) => {
                          setResourcesLimit(Number(e.target.value));
                          setResourcesPage(1);
                        }}
                        className="text-xs bg-white border border-[#d8cde6] rounded-[4px] px-2 py-1 outline-none text-[#24212b] font-semibold focus:border-[#583682]"
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                    </div>
                  </div>

                  {totalResourcesPages > 1 && (
                    <div className="flex items-center gap-1.5 flex-wrap justify-center">
                      <button
                        type="button"
                        onClick={() => setResourcesPage(1)}
                        disabled={currentResourcesPage === 1}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Pertama"
                      >
                        <ChevronsLeft className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setResourcesPage((p) => Math.max(1, p - 1))}
                        disabled={currentResourcesPage === 1}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Sebelumnya"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      {getPaginationPages(currentResourcesPage, totalResourcesPages).map((pNum, idx) => {
                        if (pNum === '...') {
                          return (
                            <span key={`ellipsis-res-${idx}`} className="px-2 py-1 text-xs text-gray-400 font-semibold select-none">
                              ...
                            </span>
                          );
                        }

                        const isCurrent = pNum === currentResourcesPage;
                        return (
                          <button
                            key={`page-res-${pNum}`}
                            type="button"
                            onClick={() => setResourcesPage(Number(pNum))}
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
                        onClick={() => setResourcesPage((p) => Math.min(totalResourcesPages, p + 1))}
                        disabled={currentResourcesPage === totalResourcesPages}
                        className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        title="Halaman Berikutnya"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setResourcesPage(totalResourcesPages)}
                        disabled={currentResourcesPage === totalResourcesPages}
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

      {/* ===================== TAB 3: PERMISSIONS MANAGEMENT ===================== */}
      {activeMainTab === 'permissions' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
            <div>
              <h1 className="font-display font-bold text-2xl text-[#24212b]">
                Izin Akses Laboratorium NVivo
              </h1>
              <p className="text-xs text-[#595562] mt-0.5">
                Pengaturan hak akses mahasiswa untuk laboratorium kualitatif NVivo.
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

          {/* Filter & Search Bar */}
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

            <div className="flex items-center gap-3">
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

              <span className="text-xs text-[#706a7c] hidden md:inline">
                Total: <b>{filteredPermissions.length}</b> mahasiswa
              </span>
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
                      <th className="py-3 px-4 font-bold text-[#583682] text-center">Status Akses NVivo</th>
                      <th className="py-3 px-4 font-bold text-[#583682] text-right">Kontrol Akses</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e1eb]">
                    {paginatedPermissions.map((u) => {
                      const isGranted = Boolean(u.can_access_nvivo);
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
        title="Beri Izin Akses Laboratorium NVivo"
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
              form="grant-nvivo-form"
              variant="primary"
              isLoading={granting}
              className="text-xs font-bold"
            >
              Berikan Izin
            </Button>
          </div>
        }
      >
        <form id="grant-nvivo-form" onSubmit={handleGrantByIdentifier} className="space-y-4">
          <p className="text-xs text-[#595562] leading-relaxed">
            Ketik NIM atau alamat email mahasiswa yang akan diberikan izin akses ke modul laboratorium riset kualitatif NVivo.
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
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            />
          </div>
        </form>
      </Modal>

      {/* ===================== UPLOAD MODAL ===================== */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => {
          setIsUploadModalOpen(false);
          resetForm();
        }}
        title="Unggah Modul NVivo"
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsUploadModalOpen(false);
                resetForm();
              }}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="upload-nvivo-form"
              disabled={uploading}
              variant="primary"
              className="text-xs font-bold"
            >
              {uploading ? 'Menyimpan...' : 'Simpan Materi'}
            </Button>
          </div>
        }
      >
        <form id="upload-nvivo-form" onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Judul Berkas <span className="text-[#9a3440]">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul"
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Kategori Materi <span className="text-[#9a3440]">*</span>
            </label>
            <select
              value={isCustomCategory ? '__custom__' : category}
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setIsCustomCategory(true);
                } else {
                  setIsCustomCategory(false);
                  setCategory(e.target.value);
                }
              }}
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            >
              {availableCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
              <option value="__custom__">+ Tambah Kategori Baru...</option>
            </select>

            {isCustomCategory && (
              <input
                type="text"
                required
                autoFocus
                value={customCategoryName}
                onChange={(e) => setCustomCategoryName(e.target.value)}
                placeholder="Kategori"
                className="mt-2 w-full text-xs text-[#24212b] bg-white border border-[#583682] rounded-[6px] px-3 py-2 outline-none focus:ring-1 focus:ring-[#583682]"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Deskripsi Materi <span className="text-[#9a3440]">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Panduan"
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Pilih Berkas
            </label>
            {selectedFile ? (
              <div className="p-3 bg-[#faf9fc] border border-[#d8cde6] rounded-[8px] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[6px] bg-[#f6f2fa] border border-[#e6e1eb] flex items-center justify-center text-[#583682] shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#24212b] truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-[10px] text-[#706a7c]">
                      {(selectedFile.size / 1024).toFixed(0)} KB • Berkas Terpilih
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="text-[11px] font-bold text-[#9a3440] hover:bg-[#faebee] px-2.5 py-1.5 rounded-[6px] transition cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            ) : (
              <div className="border border-dashed border-[#d8cde6] hover:border-[#583682] rounded-[6px] p-4 text-center cursor-pointer bg-[#faf9fc] transition">
                <input
                  type="file"
                  id="nvivo-file"
                  accept=".docx,.doc,.pdf,.txt,.rtf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label htmlFor="nvivo-file" className="cursor-pointer block">
                  <UploadCloud className="w-7 h-7 text-[#583682] mx-auto mb-1.5 opacity-90" />
                  <span className="text-xs font-bold text-[#583682] block truncate">
                    Pilih Berkas Template atau Modul
                  </span>
                  <span className="text-[10px] text-[#706a7c] block mt-0.5">
                    Format .docx, .pdf, atau .txt (Maksimal 20 MB)
                  </span>
                </label>
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* ===================== MODAL DETAIL / TINJAU RISET NVIVO ===================== */}
      {previewPractice && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewPractice(null)}
          title={`Tinjau Riset NVivo: ${previewPractice.title}`}
          maxWidth="lg"
          footer={
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
              <span className="text-xs text-[#595562]">
                Topik: <b>{previewPractice.research_topic}</b> · {previewPractice.questions?.length || 0} Pertanyaan · {previewPractice.informants?.length || 0} Narasumber
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={servicesService.getNvivoTranscriptExportUrl(previewPractice.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#583682] hover:bg-[#482b6b] text-white text-xs font-bold px-3 py-2 rounded-[6px] transition cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> Unduh Transkrip (.txt)
                </a>
                <a
                  href={servicesService.getNvivoCodebookExportUrl(previewPractice.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 bg-white border border-[#d8cde6] hover:bg-[#f6f2fa] text-[#583682] text-xs font-bold px-3 py-2 rounded-[6px] transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh Codebook (.csv)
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
                {previewPractice.is_template ? 'Template Dosen' : 'Praktikum Mahasiswa'}
              </Badge>
              <span className="text-[#595562]">
                Sasaran: <b>{previewPractice.target_informants || 'Informan Terkait'}</b>
              </span>
            </div>

            {previewPractice.description && (
              <p className="text-[#595562] bg-[#faf8fc] p-3 rounded border border-[#f1edf5] leading-relaxed">
                {previewPractice.description}
              </p>
            )}

            {/* Tema / Nodes */}
            <div>
              <h4 className="font-bold text-[#583682] uppercase tracking-wider text-[11px] mb-2">
                Daftar Tema / Nodes Koding ({previewPractice.nodes?.length || 0} Tema)
              </h4>
              <div className="flex flex-wrap gap-2">
                {previewPractice.nodes?.map((n) => (
                  <span
                    key={n.code}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold text-white shadow-2xs"
                    style={{ backgroundColor: n.color || '#583682' }}
                    title={n.description}
                  >
                    <Tag className="w-3 h-3" />
                    {n.code}: {n.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Pertanyaan Wawancara */}
            <div>
              <h4 className="font-bold text-[#583682] uppercase tracking-wider text-[11px] mb-2">
                Pedoman Butir Pertanyaan ({previewPractice.questions?.length || 0} Butir)
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {previewPractice.questions?.map((q, idx) => (
                  <div key={q.code || idx} className="p-2.5 bg-[#faf8fc] rounded border border-[#e6e1eb] space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#583682] bg-white px-2 py-0.5 rounded border border-[#d8cde6]">
                        {q.code}
                      </span>
                      <span className="text-[#24212b] font-semibold">{q.question}</span>
                    </div>
                    {q.objective && (
                      <span className="text-[11px] text-[#706a7c] block pl-9">Fokus: {q.objective}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Narasumber & Transkrip */}
            {previewPractice.informants && previewPractice.informants.length > 0 && (
              <div>
                <h4 className="font-bold text-[#583682] uppercase tracking-wider text-[11px] mb-2">
                  Daftar Narasumber & Sampel Transkrip ({previewPractice.informants.length} Informan)
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {previewPractice.informants.map((inf, idx) => (
                    <div key={inf.id || idx} className="p-2.5 bg-white rounded border border-[#e6e1eb] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#24212b]">
                          #{idx + 1} {inf.name} ({inf.role}{inf.institution ? ` - ${inf.institution}` : ''})
                        </span>
                        <span className="text-[10px] text-[#706a7c] bg-[#faf8fc] px-2 py-0.5 rounded">
                          {Object.keys(inf.answers || {}).length} Jawaban
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
