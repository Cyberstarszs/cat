import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { resultService } from '../../services';
import { VerifyCertificateResponse } from '../../types';
import { formatWIBDate } from '../../utils/date';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  Award,
  Calendar,
  Building2,
  User,
  Hash,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

export const VerifyPage: React.FC = () => {
  const { code: paramCode } = useParams<{ code?: string }>();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(paramCode || '');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<VerifyCertificateResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const performVerify = useCallback(async (codeToVerify: string) => {
    const clean = codeToVerify.trim();
    if (!clean) return;

    setLoading(true);
    setErrorMsg(null);
    setData(null);
    setHasSearched(true);

    try {
      const res = await resultService.verifyCertificate(clean);
      setData(res);
    } catch (err: any) {
      if (err?.response?.status === 404 || err?.status === 404) {
        setErrorMsg('Sertifikat dengan kode atau nomor tersebut tidak ditemukan di pangkalan data resmi FIA UNIRA.');
      } else {
        setErrorMsg(err?.response?.data?.message || err?.message || 'Gagal memverifikasi sertifikat.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (paramCode) {
      setInputCode(paramCode);
      performVerify(paramCode);
    }
  }, [paramCode, performVerify]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputCode.trim()) {
      navigate(`/verify/${encodeURIComponent(inputCode.trim())}`);
    }
  };

  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-10 w-full space-y-8">
      {/* 1. Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#ede8f5] text-[#583682] text-xs font-bold rounded-full uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4 text-[#583682]" />
          Verifikasi Dokumen Resmi
        </div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#24212b]">
          Pengecekan Keaslian Sertifikat
        </h1>
        <p className="text-xs sm:text-sm text-[#595562] max-w-lg mx-auto">
          Sistem Verifikasi Mandiri Dokumen Uji Kompetensi LOGIC: Leadership, Governance Innovation, & Connectifity Fakultas Ilmu Administrasi Universitas Madura.
        </p>
      </div>

      {/* 2. Search Box */}
      <Card className="p-4 sm:p-6 bg-white border border-[#e6e1eb] shadow-sm">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 w-full">
            <Input
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Masukkan nomor sertifikat (contoh: CERT-2026-0001) atau kode verifikasi..."
              required
              className="text-xs sm:text-sm font-mono"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            isLoading={loading}
            leftIcon={<Search className="w-4 h-4" />}
            className="w-full sm:w-auto h-11 text-xs shrink-0"
          >
            Periksa Keabsahan
          </Button>
        </form>
      </Card>

      {/* 3. Loading State */}
      {loading && (
        <Card className="p-6 space-y-4">
          <Skeleton className="h-6 w-1/3 mx-auto" />
          <Skeleton className="h-20 w-full rounded-lg" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        </Card>
      )}

      {/* 4. Not Found / Error State */}
      {!loading && errorMsg && (
        <Card className="p-6 bg-[#fff7f7] border border-[#f3c2c2] text-center space-y-3">
          <div className="w-12 h-12 bg-[#fee2e2] text-[#b91c1c] rounded-full flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-[#991b1b]">Dokumen Tidak Valid atau Tidak Ditemukan</h3>
          <p className="text-xs text-[#7f1d1d] max-w-md mx-auto leading-relaxed">
            {errorMsg}
          </p>
          <p className="text-[11px] text-[#9ca3af]">
            Pastikan nomor sertifikat atau kode verifikasi yang Anda masukkan sudah sesuai dengan yang tercantum pada dokumen.
          </p>
        </Card>
      )}

      {/* 5. Verified Success State */}
      {!loading && data && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Validity Banner */}
          {data.is_valid && data.status === 'valid' ? (
            <div className="bg-[#f0f9f4] border-2 border-[#86efac] rounded-xl p-5 sm:p-6 text-center space-y-2 shadow-xs">
              <div className="w-14 h-14 bg-[#dcfce7] text-[#166534] rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="eyebrow text-[#166534] text-[11px] font-bold">STATUS VERIFIKASI RESMI</div>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-[#14532d]">
                Sertifikat Sah & Terverifikasi
              </h2>
              <p className="text-xs text-[#166534] max-w-md mx-auto">
                Dokumen ini merupakan sertifikat kompetensi asli yang diterbitkan oleh sistem resmi LOGIC: Leadership, Governance Innovation, & Connectifity Fakultas Ilmu Administrasi Universitas Madura.
              </p>
            </div>
          ) : (
            <div className="bg-[#fff1f2] border-2 border-[#fca5a5] rounded-xl p-5 text-center space-y-2">
              <div className="w-12 h-12 bg-[#fee2e2] text-[#b91c1c] rounded-full flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="font-display font-bold text-xl text-[#991b1b]">
                Sertifikat Telah Dicabut (Invalid)
              </h2>
              <p className="text-xs text-[#b91c1c]">
                Alasan: {data.revoked_reason || 'Dicabut oleh pihak berwenang.'}
              </p>
            </div>
          )}

          {/* Detailed Metadata Card */}
          <Card className="p-6 bg-white border border-[#e6e1eb] shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#e6e1eb]">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-[#583682]" />
                <h3 className="font-display font-bold text-base text-[#24212b]">
                  Detail Sertifikat
                </h3>
              </div>
              <Badge variant={data.is_valid ? 'success' : 'danger'}>
                {data.certificate_no}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-[#faf9fc] rounded-lg border border-[#f0ebf5] space-y-1">
                <div className="text-[11px] text-[#595562] flex items-center gap-1.5 font-medium">
                  <User className="w-3.5 h-3.5 text-[#583682]" /> Nama Penerima
                </div>
                <div className="font-bold text-[#24212b] text-sm">
                  {data.recipient.name}
                </div>
                <div className="text-[11px] text-[#716c7a]">
                  NIM / Identitas: {data.recipient.identifier}
                </div>
              </div>

              <div className="p-3 bg-[#faf9fc] rounded-lg border border-[#f0ebf5] space-y-1">
                <div className="text-[11px] text-[#595562] flex items-center gap-1.5 font-medium">
                  <Building2 className="w-3.5 h-3.5 text-[#583682]" /> Instansi / Fakultas
                </div>
                <div className="font-bold text-[#24212b] text-sm">
                  {data.recipient.institution || 'Fakultas Ilmu Administrasi'}
                </div>
                <div className="text-[11px] text-[#716c7a]">
                  Universitas Madura
                </div>
              </div>

              <div className="p-3 bg-[#faf9fc] rounded-lg border border-[#f0ebf5] space-y-1">
                <div className="text-[11px] text-[#595562] flex items-center gap-1.5 font-medium">
                  <Award className="w-3.5 h-3.5 text-[#583682]" /> Uji Kompetensi
                </div>
                <div className="font-bold text-[#24212b] text-sm">
                  {data.exam.title}
                </div>
                <div className="text-[11px] text-[#287a58] font-bold">
                  Nilai: {data.exam.score} / 100 · {data.exam.passed ? 'LULUS' : 'TIDAK LULUS'}
                </div>
              </div>

              <div className="p-3 bg-[#faf9fc] rounded-lg border border-[#f0ebf5] space-y-1">
                <div className="text-[11px] text-[#595562] flex items-center gap-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-[#583682]" /> Tanggal Penerbitan
                </div>
                <div className="font-bold text-[#24212b] text-sm">
                  {formatWIBDate(new Date(data.issued_at))}
                </div>
                <div className="text-[11px] text-[#716c7a] font-mono">
                  Kode Verifikasi: {data.verification_code}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#e6e1eb] flex flex-wrap items-center justify-between gap-3 text-xs text-[#716c7a]">
              <span>Penerbit Resmi: Dekanat Fakultas Ilmu Administrasi</span>
              <Button
                variant="secondary"
                onClick={() => navigate('/')}
                className="text-xs"
              >
                Kembali ke Beranda
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* 6. Initial Empty State */}
      {!loading && !data && !errorMsg && !hasSearched && (
        <Card className="p-8 text-center text-xs text-[#595562] space-y-2">
          <Award className="w-10 h-10 text-[#583682]/40 mx-auto" />
          <p className="font-semibold text-[#24212b]">
            Pindai QR code pada sertifikat cetak atau masukkan nomor sertifikat di atas.
          </p>
          <p className="text-[11px] text-[#716c7a]">
            Sistem akan secara instan mencocokkan kode keamanan dengan data penerbitan di server kampus.
          </p>
        </Card>
      )}
    </div>
  );
};
