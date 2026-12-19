import React, { useState, useEffect } from 'react';
import { settingsService, InstitutionSettings } from '../../services';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { useToast } from '../../context/ToastContext';
import {
  Building2,
  FileCheck2,
  Save,
  RefreshCw,
  QrCode,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Info,
  Maximize2,
  Eye,
  Award,
  CheckCircle2,
} from 'lucide-react';

import certTemplateImg from '../../assets/templete_sertifikat.jpg';
import certRefImg from '../../assets/referensi_sertifikat.jpg';

const FIA_UNIRA_DEFAULTS: InstitutionSettings = {
  faculty_name: 'Fakultas Ilmu Administrasi',
  university_name: 'Universitas Madura',
  decan_name: 'Dr. H. Abd. Razak, S.E., M.Si.',
  decan_nip: '19740512 200501 1 002',
  decan_title: 'Dekan Fakultas Ilmu Administrasi',
  cert_city: 'Pamekasan',
  cert_validity_years: 2,
  cert_no_prefix: 'LOGIC-FIA/UNIRA',
};

export const InstitutionSettingsTab: React.FC = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState<'template' | 'reference'>('template');
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  const [form, setForm] = useState<InstitutionSettings>({
    ...FIA_UNIRA_DEFAULTS,
  });

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const data = await settingsService.getInstitutionSettings();
      setForm(data);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal memuat konfigurasi institusi.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleApplyDefaults = () => {
    setForm(FIA_UNIRA_DEFAULTS);
    showToast('Format standar FIA UNIRA dimuat ke form. Klik "Simpan Konfigurasi" untuk menerapkan.', 'info');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await settingsService.updateInstitutionSettings(form);
      setForm(updated);
      showToast('Konfigurasi institusi dan penandatangan sertifikat berhasil diperbarui!', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan konfigurasi institusi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const sampleCertNo = `${form.cert_no_prefix || 'LOGIC-FIA'}-${new Date().getFullYear()}-0089`;

  return (
    <div className="space-y-6">
      {/* 1. Banner Panduan Institusi & Penandatangan Dekanat */}
      <Card hasShadow className="border-l-4 border-l-[#583682] bg-gradient-to-r from-[#faf9fc] to-white p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#583682]" />
              <h3 className="font-display font-bold text-base text-[#24212b]">
                Identitas Institusi & Pengesahan Sertifikat Kelulusan
              </h3>
            </div>
            <p className="text-xs text-[#595562] max-w-3xl leading-relaxed">
              Data institusi dan pejabat Dekan ini disematkan langsung pada berkas sertifikat asli berstandar FIA Universitas Madura. Sistem secara otomatis menerbitkan dan mengesahkan sertifikat mahasiswa yang telah menyelesaikan ujian.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="secondary"
              onClick={handleApplyDefaults}
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-[#583682]" />}
              className="text-xs"
              title="Isi data form dengan identitas standar FIA Universitas Madura"
            >
              Isi Default FIA UNIRA
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={fetchSettings}
              isLoading={loading}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              className="text-xs"
              title="Muat ulang dari server"
            >
              Muat Ulang
            </Button>
          </div>
        </div>
      </Card>

      {/* 2. Grid Utama: Form Konfigurasi (Kiri) & Pratinjau Sertifikat Asli (Kanan) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Form Pengaturan (5 Kolom pada layar besar) */}
        <div className="xl:col-span-5 space-y-4">
          <Card hasShadow className="p-5 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#e6e1eb]">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#583682]" />
                <h4 className="font-display font-bold text-sm text-[#24212b]">
                  Parameter Pejabat & Sertifikat
                </h4>
              </div>
              <Badge variant="purple">Dekanat FIA UNIRA</Badge>
            </div>

            {loading ? (
              <div className="py-16 text-center text-xs text-[#595562] flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-[#583682]" />
                <span>Memuat konfigurasi institusi dari server...</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                {/* Bagian 1: Identitas Kampus */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold text-[#583682] uppercase tracking-wider">
                    1. Identitas Perguruan Tinggi
                  </div>
                  <div className="space-y-3">
                    <Input
                      label="Nama Universitas"
                      value={form.university_name}
                      onChange={(e) => setForm({ ...form, university_name: e.target.value })}
                      required
                      placeholder="Universitas"
                      helperText="Nama perguruan tinggi resmi."
                    />
                    <Input
                      label="Nama Fakultas"
                      value={form.faculty_name}
                      onChange={(e) => setForm({ ...form, faculty_name: e.target.value })}
                      required
                      placeholder="Fakultas"
                      helperText="Fakultas penyelenggara asesmen."
                    />
                  </div>
                </div>

                {/* Bagian 2: Pejabat Pengesah (Dekanat) */}
                <div className="pt-3 border-t border-dashed border-[#e6e1eb] space-y-3">
                  <div className="text-[11px] font-bold text-[#583682] uppercase tracking-wider">
                    2. Pejabat Pengesah (Dekanat)
                  </div>
                  <div className="space-y-3">
                    <Input
                      label="Nama Lengkap & Gelar Dekan"
                      value={form.decan_name}
                      onChange={(e) => setForm({ ...form, decan_name: e.target.value })}
                      required
                      placeholder="Nama"
                      helperText="Nama lengkap pejabat penandatangan sertifikat."
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="NIP / NIDN Pejabat"
                        value={form.decan_nip}
                        onChange={(e) => setForm({ ...form, decan_nip: e.target.value })}
                        placeholder="NIP"
                        helperText="NIP resmi Dekanat."
                      />
                      <Input
                        label="Jabatan Resmi"
                        value={form.decan_title}
                        onChange={(e) => setForm({ ...form, decan_title: e.target.value })}
                        required
                        placeholder="Jabatan"
                        helperText="Jabatan struktural."
                      />
                    </div>
                  </div>
                </div>

                {/* Bagian 3: Parameter Sertifikat */}
                <div className="pt-3 border-t border-dashed border-[#e6e1eb] space-y-3">
                  <div className="text-[11px] font-bold text-[#583682] uppercase tracking-wider">
                    3. Format Dokumen Sertifikat
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Input
                      label="Kota Penerbitan"
                      value={form.cert_city}
                      onChange={(e) => setForm({ ...form, cert_city: e.target.value })}
                      required
                      placeholder="Kota"
                      helperText="Kota penandatanganan."
                    />

                    <div>
                      <label className="block text-xs font-bold text-[#24212b] mb-1.5">
                        Masa Berlaku
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={form.cert_validity_years}
                          onChange={(e) =>
                            setForm({ ...form, cert_validity_years: parseInt(e.target.value, 10) || 2 })
                          }
                          className="w-full h-10 min-h-0 px-3.5 bg-white border border-[#e6e1eb] rounded-[6px] text-xs font-bold text-[#24212b] outline-none focus:border-[#583682]"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 font-bold">
                          Tahun
                        </span>
                      </div>
                    </div>

                    <Input
                      label="Prefix Nomor"
                      value={form.cert_no_prefix}
                      onChange={(e) => setForm({ ...form, cert_no_prefix: e.target.value })}
                      required
                      placeholder="Prefix"
                      helperText="Format awal registrasi."
                    />
                  </div>
                </div>

                {/* Tombol Simpan */}
                <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-[#e6e1eb]">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#595562]">
                    <Info className="w-3.5 h-3.5 text-[#583682] shrink-0" />
                    <span>Perubahan disimpan permanen ke server LOGIC FIA UNIRA.</span>
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={saving}
                    leftIcon={<Save className="w-4 h-4" />}
                    className="text-xs shrink-0"
                  >
                    Simpan Konfigurasi
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>

        {/* Kolom Kanan: Pratinjau Sertifikat Asli (7 Kolom pada layar besar) */}
        <div className="xl:col-span-7 space-y-4">
          <Card className="p-5 bg-gradient-to-b from-[#faf9fc] to-[#f4effa] border border-[#d9c9ec] shadow-sm sticky top-6 space-y-4">
            {/* Header Pratinjau */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#e5dcf2] gap-2">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-[#583682]" />
                <div>
                  <h4 className="font-display font-bold text-sm text-[#24212b]">
                    Pratinjau Pengesahan Sertifikat Asli
                  </h4>
                  <p className="text-[11px] text-[#595562]">
                    Render otentik menggunakan template resmi FIA Universitas Madura
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Switcher Mode Template vs Dokumen Fisik */}
                <div className="bg-white/80 border border-[#d9c9ec] rounded-lg p-0.5 flex items-center text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('template')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                      previewMode === 'template'
                        ? 'bg-[#583682] text-white shadow-xs'
                        : 'text-[#595562] hover:text-[#583682]'
                    }`}
                  >
                    Template Dinamis
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('reference')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                      previewMode === 'reference'
                        ? 'bg-[#583682] text-white shadow-xs'
                        : 'text-[#595562] hover:text-[#583682]'
                    }`}
                  >
                    Dokumen Fisik
                  </button>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsZoomOpen(true)}
                  leftIcon={<Maximize2 className="w-3.5 h-3.5" />}
                  className="text-xs h-7 px-2.5"
                  title="Perbesar tampilan sertifikat ke ukuran penuh"
                >
                  Perbesar
                </Button>
              </div>
            </div>

            {/* Kontainer Sertifikat Asli (Rasio Asli 1439 : 1057) */}
            <div className="relative w-full aspect-[1439/1057] rounded-lg shadow-md overflow-hidden border border-[#d7cfbc] bg-white select-none">
              {previewMode === 'template' ? (
                <>
                  {/* Gambar Latar Belakang Template Sertifikat Asli */}
                  <img
                    src={certTemplateImg}
                    alt="Template Asli Sertifikat FIA UNIRA"
                    className="w-full h-full object-contain pointer-events-none"
                  />

                  {/* Dynamic Field 1: Nama Lengkap Mahasiswa */}
                  <div className="absolute top-[38.2%] left-0 w-full text-center px-6 flex items-center justify-center">
                    <span className="font-bold text-[#340E63] text-[clamp(11px,2.1vw,28px)] tracking-wide leading-tight font-sans">
                      ACHMAD FAUZI, S.AP.
                    </span>
                  </div>

                  {/* Dynamic Field 2: Nama Asesmen / Kompetensi */}
                  <div className="absolute top-[49.6%] left-0 w-full text-center px-8 flex items-center justify-center">
                    <span className="font-bold text-[#340E63] text-[clamp(9px,1.5vw,20px)] tracking-wide leading-tight font-sans">
                      ASESMEN KOMPETENSI {form.faculty_name.toUpperCase()}
                    </span>
                  </div>

                  {/* Dynamic Field 3: Nilai Asesmen (Di pita ungu) */}
                  <div className="absolute top-[64.5%] left-0 w-full h-[6.5%] flex items-center justify-center">
                    <span className="font-bold text-white text-[clamp(8px,1.3vw,18px)] tracking-wider font-sans">
                      NILAI ASESMEN: 92.5/100
                    </span>
                  </div>

                  {/* Dynamic Field 4: Kota & Tanggal Penerbitan (Kanan atas garis, miring) */}
                  <div className="absolute top-[80.4%] right-[5.6%] text-right flex items-center justify-end">
                    <span className="italic text-[#1E1B26] text-[clamp(7px,1.05vw,14px)] font-sans">
                      {form.cert_city || 'Pamekasan'}, {todayFormatted}
                    </span>
                  </div>

                  {/* Dynamic Field 5 & 6: Barcode / QR Code & Nomor Sertifikat (Di kiri bawah) */}
                  <div className="absolute top-[74.55%] left-[8.62%] w-[10.84%] flex flex-col items-center">
                    <div className="w-full aspect-square bg-white border border-[#e6e1eb] p-0.5 rounded-xs flex items-center justify-center">
                      <QrCode className="w-full h-full text-[#340E63]" />
                    </div>
                    <span className="font-bold text-[#1E1B26] text-[clamp(6px,0.8vw,11px)] text-center mt-1 font-mono tracking-tight leading-none">
                      {sampleCertNo}
                    </span>
                  </div>
                </>
              ) : (
                /* Mode Referensi Dokumen Fisik Dekanat */
                <div className="w-full h-full relative">
                  <img
                    src={certRefImg}
                    alt="Dokumen Fisik Referensi Sertifikat FIA UNIRA"
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-xs">
                    Arsip Dokumen Dekanat FIA
                  </div>
                </div>
              )}
            </div>

            {/* Kartu Spesifikasi Pengesahan Resmi Dekanat */}
            <div className="p-3.5 bg-white rounded-lg border border-[#e0d6ed] text-xs space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#583682] flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#583682]" />
                <span>Legalisasi & Keterangan Pengesahan Dekanat</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#595562]">
                <div className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#287a58] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[#24212b] font-semibold">Pejabat Dekan: </span>
                    <span>{form.decan_name}</span>
                    {form.decan_nip && <span className="block font-mono text-[10px]">NIP. {form.decan_nip}</span>}
                  </div>
                </div>

                <div className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#287a58] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[#24212b] font-semibold">Jabatan: </span>
                    <span>{form.decan_title}</span>
                  </div>
                </div>

                <div className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#287a58] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[#24212b] font-semibold">Kota Penerbitan: </span>
                    <span>{form.cert_city}, Jawa Timur</span>
                  </div>
                </div>

                <div className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#287a58] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[#24212b] font-semibold">Masa Berlaku: </span>
                    <span>{form.cert_validity_years} Tahun sejak kelulusan</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#f0ebf7] flex items-center gap-2 text-[11px] text-[#583682]">
                <ShieldCheck className="w-4 h-4 text-[#287a58] shrink-0" />
                <span>Format nomor sertifikat dan kota di atas disinkronkan langsung ke generator PDF dan pengiriman email otomatis.</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* 3. Modal Zoom Sertifikat Ukuran Penuh */}
      <Modal
        isOpen={isZoomOpen}
        onClose={() => setIsZoomOpen(false)}
        title="Pratinjau Penuh Sertifikat Kelulusan FIA UNIRA"
        maxWidth="4xl"
      >
        <div className="space-y-4">
          <div className="relative w-full aspect-[1439/1057] rounded-lg shadow-xl overflow-hidden border border-[#d7cfbc] bg-white select-none">
            {previewMode === 'template' ? (
              <>
                <img
                  src={certTemplateImg}
                  alt="Template Asli Sertifikat FIA UNIRA"
                  className="w-full h-full object-contain pointer-events-none"
                />

                <div className="absolute top-[38.2%] left-0 w-full text-center px-12 flex items-center justify-center">
                  <span className="font-bold text-[#340E63] text-[clamp(14px,2.4vw,34px)] tracking-wide leading-tight font-sans">
                    ACHMAD FAUZI, S.AP.
                  </span>
                </div>

                <div className="absolute top-[49.6%] left-0 w-full text-center px-16 flex items-center justify-center">
                  <span className="font-bold text-[#340E63] text-[clamp(12px,1.8vw,26px)] tracking-wide leading-tight font-sans">
                    ASESMEN KOMPETENSI {form.faculty_name.toUpperCase()}
                  </span>
                </div>

                <div className="absolute top-[64.5%] left-0 w-full h-[6.5%] flex items-center justify-center">
                  <span className="font-bold text-white text-[clamp(10px,1.6vw,22px)] tracking-wider font-sans">
                    NILAI ASESMEN: 92.5/100
                  </span>
                </div>

                <div className="absolute top-[80.4%] right-[5.6%] text-right flex items-center justify-end">
                  <span className="italic text-[#1E1B26] text-[clamp(9px,1.25vw,17px)] font-sans">
                    {form.cert_city || 'Pamekasan'}, {todayFormatted}
                  </span>
                </div>

                <div className="absolute top-[74.55%] left-[8.62%] w-[10.84%] flex flex-col items-center">
                  <div className="w-full aspect-square bg-white border border-[#e6e1eb] p-0.5 rounded-xs flex items-center justify-center">
                    <QrCode className="w-full h-full text-[#340E63]" />
                  </div>
                  <span className="font-bold text-[#1E1B26] text-[clamp(8px,0.95vw,14px)] text-center mt-2 font-mono tracking-tight leading-none">
                    {sampleCertNo}
                  </span>
                </div>
              </>
            ) : (
              <img
                src={certRefImg}
                alt="Dokumen Fisik Referensi Sertifikat FIA UNIRA"
                className="w-full h-full object-contain"
              />
            )}
          </div>

          <div className="p-3 bg-[#faf9fc] rounded-lg border border-[#e6e1eb] flex items-center justify-between text-xs text-[#595562]">
            <span>Nomor Seri Contoh: <strong className="font-mono text-[#583682]">{sampleCertNo}</strong></span>
            <span>Pejabat: <strong className="text-[#24212b]">{form.decan_name}</strong> ({form.decan_title})</span>
          </div>
        </div>
      </Modal>
    </div>
  );
};
