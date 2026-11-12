import React, { useState, useEffect } from 'react';
import { servicesService } from '../../services';
import { PolicyBrief } from '../../types';
import { alert } from '../../utils/alert';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import {
  FileText,
  Plus,
  Trash2,
  Download,
  Eye,
  Search,
  Filter,
  Building2,
  Users,
  UploadCloud,
  Image as ImageIcon,
  Maximize2,
  ExternalLink,
  X,
} from 'lucide-react';

export const AdminPolicyBriefPage: React.FC = () => {
  const [items, setItems] = useState<PolicyBrief[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedSector, setSelectedSector] = useState('');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedSector]);

  // Dynamic Sectors list
  const [availableSectors, setAvailableSectors] = useState<string[]>([
    'Kebijakan MBG',
    'Tata Kelola Birokrasi',
    'Keuangan Daerah',
    'Pemberdayaan Desa',
    'Pendidikan & Sosial',
  ]);
  const [isCustomSector, setIsCustomSector] = useState(false);
  const [customSectorName, setCustomSectorName] = useState('');

  // Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [sector, setSector] = useState('Kebijakan MBG');
  const [authors, setAuthors] = useState('Tim Riset FIA UNIRA');
  const [executiveSummary, setExecutiveSummary] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  // Detail & Lightbox State
  const [previewItem, setPreviewItem] = useState<PolicyBrief | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchPolicyBriefs();
  }, [search, selectedSector]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxImageUrl) {
        setLightboxImageUrl(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxImageUrl]);

  const fetchPolicyBriefs = async () => {
    setLoading(true);
    try {
      const data = await servicesService.listPolicyBriefs(search, selectedSector);
      setItems(data || []);
      if (Array.isArray(data) && data.length > 0) {
        setAvailableSectors((prev) => {
          const merged = new Set([...prev, ...data.map((d: any) => d.sector).filter(Boolean)]);
          return Array.from(merged);
        });
      }
    } catch (err: any) {
      alert.error('Gagal Memuat Policy Brief', err?.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const isImageFile = (fileName?: string, fileData?: string) => {
    if (fileData?.startsWith('data:image/')) return true;
    if (!fileName) return false;
    const clean = fileName.split('?')[0].split('#')[0];
    const ext = clean.split('.').pop()?.toLowerCase();
    return ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext || '');
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const getImageSource = (item: PolicyBrief) => {
    if (item.file_data?.startsWith('data:')) {
      return item.file_data;
    }
    return servicesService.getPolicyBriefFileUrl(item.id);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 15 * 1024 * 1024) {
        alert.toast('Ukuran file maksimal 15 MB.', 'warning');
        return;
      }
      setSelectedFile(file);

      if (file.type.startsWith('image/') || isImageFile(file.name)) {
        if (imagePreviewUrl) {
          URL.revokeObjectURL(imagePreviewUrl);
        }
        setImagePreviewUrl(URL.createObjectURL(file));
      } else {
        setImagePreviewUrl(null);
      }
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalSector = isCustomSector ? customSectorName.trim() : sector.trim();

    if (!title.trim()) {
      alert.toast('Judul policy brief wajib diisi.', 'warning');
      return;
    }
    if (!finalSector) {
      alert.toast('Sektor kebijakan wajib dipilih atau diisi.', 'warning');
      return;
    }
    if (executiveSummary.trim().length < 20) {
      alert.toast('Ringkasan eksekutif minimal 20 karakter.', 'warning');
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

      await servicesService.createPolicyBrief({
        title: title.trim(),
        sector: finalSector,
        authors: authors.trim() || 'Tim Riset FIA UNIRA',
        target_stakeholder: 'Pemerintah Daerah',
        executive_summary: executiveSummary.trim(),
        recommendations: 'Rekomendasi kebijakan terangkum lengkap dalam naskah terlampir.',
        file_name: selectedFile ? selectedFile.name : `Policy_Brief_${Date.now()}.pdf`,
        file_data: fileData,
        file_size_bytes: selectedFile ? selectedFile.size : 0,
      });

      // Update available sectors if new
      if (isCustomSector && finalSector) {
        setAvailableSectors((prev) => Array.from(new Set([...prev, finalSector])));
      }

      alert.toast('Naskah policy brief berhasil diterbitkan.', 'success');
      setIsUploadModalOpen(false);
      resetForm();
      fetchPolicyBriefs();
    } catch (err: any) {
      alert.error('Gagal Mengunggah Policy Brief', err?.response?.data?.message || err.message);
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setAuthors('Tim Riset FIA UNIRA');
    setExecutiveSummary('');
    setIsCustomSector(false);
    setCustomSectorName('');
    setSelectedFile(null);
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImagePreviewUrl(null);
  };

  const handleDelete = async (id: string, itemTitle: string) => {
    const confirmed = await alert.confirm({
      title: 'Hapus Naskah Policy Brief?',
      text: `Apakah Anda yakin ingin menghapus naskah "${itemTitle}"? Dokumen ini akan ditarik dari arsip fakultas.`,
      confirmButtonText: 'Ya, Hapus',
      isDangerous: true,
    });
    if (!confirmed) return;

    try {
      await servicesService.deletePolicyBrief(id);
      alert.toast('Naskah Policy Brief berhasil dihapus.', 'success');
      fetchPolicyBriefs();
    } catch (err: any) {
      alert.error('Gagal Menghapus', err?.response?.data?.message || err.message);
    }
  };

  const filterSectors = ['Semua Sektor', ...availableSectors];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#24212b]">
            Policy Brief
          </h1>
          <p className="text-xs text-[#595562] mt-0.5">
            Publikasi risalah kebijakan dan infografis FIA UNIRA.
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
          Unggah Naskah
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

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#583682]" />
          <select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value === 'Semua Sektor' ? '' : e.target.value)}
            className="text-xs font-semibold text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
          >
            {filterSectors.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Policy Brief Grid Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-white border border-[#e6e1eb] rounded-[10px] animate-pulse p-6" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 text-center bg-white border border-[#e6e1eb] rounded-[8px]">
          <FileText className="w-12 h-12 text-[#d8cde6] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#24212b] mb-1">Belum Ada Naskah Policy Brief</h3>
          <p className="text-xs text-[#595562] max-w-md mx-auto mb-4">
            Unggah naskah PDF, dokumen Word, atau gambar poster dan infografis kebijakan pertama Anda.
          </p>
          <Button
            variant="primary"
            onClick={() => setIsUploadModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
            className="text-xs"
          >
            Unggah Naskah
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items
            .slice((currentPage - 1) * pageSize, currentPage * pageSize)
            .map((item) => {
            const hasImage = isImageFile(item.file_name, item.file_data);
            const imgSrc = getImageSource(item);
            return (
              <div
                key={item.id}
                className="group bg-white border border-[#e6e1eb] hover:border-[#583682] rounded-[10px] overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  {hasImage ? (
                    <div
                      className="relative w-full h-48 bg-[#1f1b26] overflow-hidden group/img cursor-pointer"
                      onClick={() => setPreviewItem(item)}
                      title="Klik untuk membuka naskah"
                    >
                      <img
                        src={imgSrc}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'none';
                          const fallback = target.nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                      />
                      <div
                        style={{ display: 'none' }}
                        className="w-full h-full items-center justify-center bg-[#f6f2fa] flex-col gap-1.5 text-xs text-[#706a7c]"
                      >
                        <ImageIcon className="w-7 h-7 text-[#583682] opacity-40" />
                        <span className="text-[11px] font-semibold">Infografis Kebijakan</span>
                      </div>

                      {/* Sector Badge & Media Tag Overlays */}
                      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                        <Badge variant="purple" className="shadow-xs backdrop-blur-xs bg-[#583682]/90 text-white border-none">
                          {item.sector}
                        </Badge>
                        <span className="bg-[#24212b]/80 backdrop-blur-xs text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow-xs flex items-center gap-1">
                          <ImageIcon className="w-3 h-3 text-[#d8cde6]" /> Infografis
                        </span>
                      </div>

                      {/* Hover action overlay */}
                      <div className="absolute inset-0 bg-[#24212b]/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxImageUrl(imgSrc);
                          }}
                          className="bg-white/95 hover:bg-white text-[#24212b] text-[11px] font-bold px-3 py-1.5 rounded-[6px] shadow-md flex items-center gap-1.5 transition cursor-pointer"
                          title="Perbesar Layar Penuh"
                        >
                          <Maximize2 className="w-3.5 h-3.5 text-[#583682]" /> Layar Penuh
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 pb-0">
                      <div className="flex items-center justify-between mb-3">
                        <Badge variant="purple">{item.sector}</Badge>
                        <span className="text-[10px] text-[#706a7c] font-mono uppercase bg-[#f6f2fa] px-1.5 py-0.5 rounded border border-[#e6e1eb]">
                          {item.file_name?.split('.').pop() || 'DOKUMEN'}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-5 pt-3">
                    {!hasImage && (
                      <div className="w-full h-16 rounded-[8px] bg-[#faf8fc] border border-[#f1edf5] flex items-center gap-3 px-3.5 mb-3">
                        <div className="w-9 h-9 rounded-[6px] bg-[#f6f2fa] border border-[#e6e1eb] flex items-center justify-center text-[#583682] shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#24212b] truncate">{item.file_name || 'Naskah Dokumen'}</p>
                          <p className="text-[10px] text-[#706a7c]">
                            {item.file_size_bytes ? formatFileSize(item.file_size_bytes) : 'Dokumen PDF'}
                          </p>
                        </div>
                      </div>
                    )}

                    <h3 className="text-sm font-bold text-[#24212b] mb-2 line-clamp-2 leading-snug">
                      {item.title}
                    </h3>

                    <div className="space-y-1.5 mb-3 text-[11px] text-[#595562]">
                      <div className="flex items-center gap-1.5 text-[#352148]">
                        <Users className="w-3.5 h-3.5 text-[#583682] shrink-0" />
                        <span className="line-clamp-1 font-semibold">{item.authors}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#595562]">
                        <Building2 className="w-3.5 h-3.5 text-[#754ead] shrink-0" />
                        <span className="line-clamp-1">{item.target_stakeholder || 'Pemerintah Daerah'}</span>
                      </div>
                    </div>

                    <p className="text-xs text-[#595562] line-clamp-3 leading-relaxed bg-[#faf8fc] p-2.5 rounded border border-[#f1edf5]">
                      {item.executive_summary}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <div className="pt-3 border-t border-[#f1edf5] flex items-center justify-between gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setPreviewItem(item)}
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                      className="text-xs flex-1"
                    >
                      Lihat Naskah
                    </Button>

                    <a
                      href={servicesService.getPolicyBriefDownloadUrl(item.id)}
                      download
                      className="p-2 text-[#583682] bg-[#f6f2fa] hover:bg-[#ede5f7] rounded-[6px] transition cursor-pointer"
                      title="Unduh berkas"
                    >
                      <Download className="w-4 h-4" />
                    </a>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id, item.title)}
                      className="p-2 text-[#9a3440] hover:bg-[#faebee] rounded-[6px] transition cursor-pointer"
                      title="Hapus naskah"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <Pagination
          className="rounded-[10px] border border-[#e6e1eb] bg-white mt-4"
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(items.length / pageSize))}
          totalItems={items.length}
          pageSize={pageSize}
          pageSizeOptions={[6, 9, 18, 36]}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          itemLabel="policy brief"
        />
      </>
    )}

      {/* MODAL UNGGAH NASKAH */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => {
          setIsUploadModalOpen(false);
          resetForm();
        }}
        title="Unggah Policy Brief"
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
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
              form="upload-policy-brief-form"
              variant="primary"
              isLoading={uploading}
              className="text-xs font-bold"
            >
              Unggah Naskah
            </Button>
          </div>
        }
      >
        <form id="upload-policy-brief-form" onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Judul Policy Brief <span className="text-[#9a3440]">*</span>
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
              Sektor Kebijakan <span className="text-[#9a3440]">*</span>
            </label>
            <select
              value={isCustomSector ? '__custom__' : sector}
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setIsCustomSector(true);
                } else {
                  setIsCustomSector(false);
                  setSector(e.target.value);
                }
              }}
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            >
              {availableSectors.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
              <option value="__custom__">+ Tambah Sektor Baru...</option>
            </select>

            {isCustomSector && (
              <input
                type="text"
                required
                autoFocus
                value={customSectorName}
                onChange={(e) => setCustomSectorName(e.target.value)}
                placeholder="Sektor"
                className="mt-2 w-full text-xs text-[#24212b] bg-white border border-[#583682] rounded-[6px] px-3 py-2 outline-none focus:ring-1 focus:ring-[#583682]"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Berkas Dokumen atau Gambar Infografis
            </label>

            {imagePreviewUrl ? (
              <div className="p-3 bg-[#faf9fc] border border-[#d8cde6] rounded-[8px] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-16 h-16 rounded-[6px] overflow-hidden bg-[#24212b] border border-[#e6e1eb] shrink-0 relative group">
                    <img
                      src={imagePreviewUrl}
                      alt="Pratinjau Gambar"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setLightboxImageUrl(imagePreviewUrl)}
                      className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition cursor-pointer"
                      title="Perbesar"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                        Gambar Siap Diunggah
                      </span>
                      <span className="text-[10px] text-[#706a7c] font-mono uppercase">
                        {selectedFile?.name.split('.').pop()}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#24212b] truncate">
                      {selectedFile?.name}
                    </p>
                    <p className="text-[10px] text-[#706a7c]">
                      {selectedFile?.size ? formatFileSize(selectedFile.size) : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="file"
                    id="policy-brief-file-replace"
                    accept=".pdf,.docx,.doc,.png,.jpg,.jpeg,.webp,image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <label
                    htmlFor="policy-brief-file-replace"
                    className="text-[11px] font-bold text-[#583682] bg-white border border-[#d8cde6] hover:bg-[#f6f2fa] px-2.5 py-1.5 rounded-[6px] cursor-pointer transition"
                  >
                    Ganti
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
                      setImagePreviewUrl(null);
                    }}
                    className="text-[11px] font-bold text-[#9a3440] bg-white border border-[#f1d0d5] hover:bg-[#faebee] px-2.5 py-1.5 rounded-[6px] cursor-pointer transition"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ) : selectedFile ? (
              <div className="p-3 bg-[#faf9fc] border border-[#d8cde6] rounded-[8px] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-[6px] bg-[#f6f2fa] border border-[#e6e1eb] flex items-center justify-center text-[#583682] shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#24212b] truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-[10px] text-[#706a7c]">
                      {formatFileSize(selectedFile.size)} • Dokumen Naskah
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setImagePreviewUrl(null);
                  }}
                  className="text-[11px] font-bold text-[#9a3440] hover:bg-[#faebee] px-2.5 py-1.5 rounded-[6px] transition cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            ) : (
              <div className="border border-dashed border-[#d8cde6] hover:border-[#583682] rounded-[6px] p-4 text-center cursor-pointer bg-[#faf9fc] transition">
                <input
                  type="file"
                  id="policy-brief-file"
                  accept=".pdf,.docx,.doc,.png,.jpg,.jpeg,.webp,image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label htmlFor="policy-brief-file" className="cursor-pointer block">
                  <UploadCloud className="w-7 h-7 text-[#583682] mx-auto mb-1.5 opacity-90" />
                  <span className="text-xs font-bold text-[#583682] block truncate">
                    Pilih Gambar Infografis atau Dokumen PDF
                  </span>
                  <span className="text-[10px] text-[#706a7c] block mt-0.5">
                    PNG, JPG, WEBP, atau PDF (Maksimal 15 MB)
                  </span>
                </label>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Ringkasan Eksekutif <span className="text-[#9a3440]">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={executiveSummary}
              onChange={(e) => setExecutiveSummary(e.target.value)}
              placeholder="Ringkasan"
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Penulis (Opsional)
            </label>
            <input
              type="text"
              value={authors}
              onChange={(e) => setAuthors(e.target.value)}
              placeholder="Penulis"
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            />
          </div>
        </form>
      </Modal>

      {/* MODAL PREVIEW DETAIL */}
      {previewItem && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewItem(null)}
          title={previewItem.title}
          maxWidth="lg"
          footer={
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
              <span className="text-[11px] text-[#706a7c]">
                Penulis: <b className="text-[#24212b]">{previewItem.authors}</b>
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={servicesService.getPolicyBriefDownloadUrl(previewItem.id)}
                  download
                  className="inline-flex items-center gap-1.5 bg-[#583682] hover:bg-[#482b6b] text-white text-xs font-bold px-3 py-2 rounded-[6px] transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh Berkas
                </a>
                <Button variant="secondary" onClick={() => setPreviewItem(null)} className="text-xs">
                  Tutup
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#e6e1eb]">
              <Badge variant="purple">{previewItem.sector}</Badge>
              <span className="text-[#595562]">Sasaran: <b>{previewItem.target_stakeholder || 'Pemerintah Daerah'}</b></span>
              {isImageFile(previewItem.file_name, previewItem.file_data) && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-800 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded">
                  <ImageIcon className="w-3 h-3" /> Lembar Infografis
                </span>
              )}
            </div>

            {/* Direct Image Renderer if the Policy Brief is an image/infographic */}
            {isImageFile(previewItem.file_name, previewItem.file_data) && (
              <div className="rounded-[8px] overflow-hidden border border-[#d8cde6] bg-[#18161f]">
                <div className="px-3.5 py-2.5 bg-[#24212b] border-b border-[#352f3f] flex items-center justify-between">
                  <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#bfaad4]" /> {previewItem.file_name || 'Infografis Policy Brief'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLightboxImageUrl(getImageSource(previewItem))}
                      className="text-[11px] text-[#bfaad4] hover:text-white font-bold flex items-center gap-1 bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded transition cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" /> Layar Penuh
                    </button>
                    <a
                      href={servicesService.getPolicyBriefDownloadUrl(previewItem.id)}
                      download
                      className="text-[11px] text-[#bfaad4] hover:text-white font-bold flex items-center gap-1 bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded transition cursor-pointer"
                    >
                      <Download className="w-3 h-3" /> Unduh Asli
                    </a>
                  </div>
                </div>

                <div
                  className="p-3 text-center cursor-zoom-in group/modalimg relative flex items-center justify-center min-h-[280px]"
                  onClick={() => setLightboxImageUrl(getImageSource(previewItem))}
                  title="Klik untuk melihat resolusi penuh"
                >
                  <img
                    src={getImageSource(previewItem)}
                    alt={previewItem.title}
                    className="max-h-[460px] w-auto mx-auto object-contain rounded shadow-lg transition-transform duration-200 group-hover/modalimg:scale-[1.01]"
                  />
                  <div className="absolute bottom-5 inset-x-0 flex justify-center pointer-events-none opacity-0 group-hover/modalimg:opacity-100 transition-opacity">
                    <span className="bg-[#24212b]/90 text-white text-[11px] font-semibold px-3 py-1 rounded-full shadow flex items-center gap-1.5">
                      <Maximize2 className="w-3 h-3 text-[#d8cde6]" /> Klik untuk memperbesar
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <h4 className="font-bold text-[#583682] uppercase tracking-wider text-[11px] mb-1">
                Ringkasan Eksekutif
              </h4>
              <p className="text-[#24212b] leading-relaxed whitespace-pre-line bg-[#faf8fc] p-3 rounded border border-[#f1edf5]">
                {previewItem.executive_summary}
              </p>
            </div>

            <div>
              <h4 className="font-bold text-[#583682] uppercase tracking-wider text-[11px] mb-1">
                Rekomendasi Kebijakan
              </h4>
              <div className="text-[#24212b] leading-relaxed whitespace-pre-line bg-[#f6f2fa] p-3 rounded border border-[#d8cde6]">
                {previewItem.recommendations}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* LIGHTBOX FULLSCREEN IMAGE VIEWER */}
      {lightboxImageUrl && (
        <div
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-sm flex flex-col"
          onClick={() => setLightboxImageUrl(null)}
        >
          {/* Top Bar */}
          <div
            className="p-4 flex items-center justify-between border-b border-white/10 bg-black/40 text-white shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 min-w-0">
              <ImageIcon className="w-4 h-4 text-[#d8cde6] shrink-0" />
              <span className="text-xs font-bold truncate">
                Pratinjau Layar Penuh
              </span>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={lightboxImageUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-white/90 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded transition cursor-pointer"
                title="Buka di tab baru"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Buka Tab Baru
              </a>
              <button
                type="button"
                onClick={() => setLightboxImageUrl(null)}
                className="p-1.5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition cursor-pointer"
                title="Tutup (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Image Display */}
          <div
            className="flex-1 flex items-center justify-center p-4 overflow-auto"
            onClick={() => setLightboxImageUrl(null)}
          >
            <img
              src={lightboxImageUrl}
              alt="Pratinjau Layar Penuh"
              className="max-h-[88vh] max-w-[95vw] object-contain rounded shadow-2xl select-none"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
};
