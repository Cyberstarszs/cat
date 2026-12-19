import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

const ROOT_DIR = 'C:/Users/PC 1/cat';
const ASSETS_DIR = path.join(ROOT_DIR, 'manual_book_assets');
const PUBLIC_DIR = path.join(ROOT_DIR, 'frontend/public');

// Helper to convert image to base64
function getBase64Img(filePath) {
  if (!fs.existsSync(filePath)) {
    console.warn(`File not found: ${filePath}`);
    return '';
  }
  const ext = path.extname(filePath).toLowerCase().replace('.', '');
  const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'png' ? 'image/png' : 'image/svg+xml';
  const data = fs.readFileSync(filePath).toString('base64');
  return `data:${mime};base64,${data}`;
}

console.log('Loading high-resolution assets...');
const imgCoverHome = getBase64Img(path.join(ASSETS_DIR, '01_beranda_utama.png'));
const imgLogin = getBase64Img(path.join(ASSETS_DIR, '02_halaman_login.png'));
const imgStudentDash = getBase64Img(path.join(ASSETS_DIR, '04_dashboard_peserta.png'));
const imgInstructions = getBase64Img(path.join(ASSETS_DIR, '05_petunjuk_ujian.png'));
const imgExamRoom = getBase64Img(path.join(ASSETS_DIR, '06_ruang_ujian.png'));
const imgCertificate = getBase64Img(path.join(ASSETS_DIR, '08_sertifikat_digital.png'));
const imgVerify = getBase64Img(path.join(ASSETS_DIR, '09_verifikasi_sertifikat.png'));
const imgLogoLogic = getBase64Img(path.join(PUBLIC_DIR, 'logo-logic.png'));
const imgCertTemplate = getBase64Img(path.join(PUBLIC_DIR, 'referensi_sertifikat.jpg'));

console.log('Building 10-Page Comprehensive Official Manual Book...');

const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>MANUAL BOOK RESMI PESERTA UJIAN - SISTEM LOGIC FIA UNIVERSITAS MADURA</title>
<style>
  @page {
    size: A4 portrait;
    margin: 0;
  }
  *, *::before, *::after {
    box-sizing: border-box;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    color: #1e293b;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page {
    width: 210mm;
    height: 296.5mm;
    position: relative;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
    background: #ffffff;
    margin: 0 auto;
    box-sizing: border-box;
  }

  /* ==================== OFFICIAL HEADER ==================== */
  .page-header {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 22mm;
    padding: 5mm 18mm 2mm 18mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 2px solid #e2e8f0;
    background: #ffffff;
    z-index: 50;
  }
  .page-header::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 18mm;
    width: 50mm;
    height: 2px;
    background: #6d28d9;
  }
  .header-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .header-logo {
    height: 25px;
    object-fit: contain;
  }
  .header-text {
    display: flex;
    flex-direction: column;
  }
  .header-title {
    font-size: 11.5px;
    font-weight: 800;
    color: #1e1b4b;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .header-title span {
    color: #dc2626;
  }
  .header-sub {
    font-size: 8.5px;
    color: #64748b;
    font-weight: 600;
  }
  .header-badge {
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    color: #475569;
    padding: 3px 10px;
    border-radius: 4px;
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.5px;
  }

  /* ==================== OFFICIAL FOOTER ==================== */
  .page-footer {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 16mm;
    padding: 0 18mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid #f1f5f9;
    background: #ffffff;
    z-index: 50;
  }
  .footer-left {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 8.5px;
    font-weight: 600;
    color: #64748b;
  }
  .footer-left strong {
    color: #4c1d95;
  }
  .footer-page-badge {
    position: absolute;
    bottom: 0;
    right: 0;
    height: 14mm;
    min-width: 44mm;
    background: linear-gradient(135deg, #6d28d9 0%, #4c1d95 100%);
    clip-path: polygon(18% 0%, 100% 0%, 100% 100%, 0% 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    padding-left: 10mm;
    padding-right: 6mm;
    color: #ffffff;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.8px;
    box-shadow: -2px -2px 10px rgba(109, 40, 217, 0.2);
  }

  /* ==================== PAGE CONTENT ==================== */
  .page-content {
    position: absolute;
    top: 22mm;
    bottom: 16mm;
    left: 18mm;
    right: 18mm;
    padding-top: 5mm;
    padding-bottom: 2mm;
    display: flex;
    flex-direction: column;
  }

  .section-tag {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    align-self: flex-start;
    padding: 2.5px 9px;
    border-radius: 9999px;
    background: #f3e8ff;
    color: #7e22ce;
    font-size: 8.5px;
    font-weight: 800;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    margin-bottom: 3px;
  }
  .section-title {
    font-size: 17px;
    font-weight: 800;
    color: #0f172a;
    margin: 0 0 5px 0;
    line-height: 1.25;
    letter-spacing: -0.2px;
  }
  .section-desc {
    font-size: 10.5px;
    color: #475569;
    line-height: 1.45;
    margin: 0 0 8px 0;
  }

  /* Step item list */
  .steps-container {
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin-bottom: 8px;
  }
  .step-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 10px;
    line-height: 1.4;
    color: #334155;
  }
  .step-num {
    flex-shrink: 0;
    width: 19px;
    height: 19px;
    border-radius: 50%;
    background: #6d28d9;
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 9.5px;
    font-weight: 800;
    margin-top: 1px;
  }
  .step-text strong {
    color: #0f172a;
  }
  .step-text code {
    background: #f1f5f9;
    padding: 1px 4px;
    border-radius: 3px;
    font-family: monospace;
    font-size: 9.5px;
    color: #6d28d9;
    border: 1px solid #e2e8f0;
  }

  /* ==================== CLEAN FRAMED IMAGE (GARIS TEPI RAPI) ==================== */
  .screenshot-frame {
    width: 100%;
    border: 1.5px solid #cbd5e1;
    border-radius: 8px;
    background: #ffffff;
    box-shadow: 0 4px 14px -3px rgba(15, 23, 42, 0.08);
    overflow: hidden;
    margin-bottom: 7px;
    display: flex;
    flex-direction: column;
  }
  .browser-header-bar {
    height: 20px;
    background: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
    display: flex;
    align-items: center;
    padding: 0 8px;
    gap: 6px;
    flex-shrink: 0;
  }
  .browser-dots {
    display: flex;
    gap: 4px;
  }
  .b-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }
  .dot-red { background: #ef4444; }
  .dot-yellow { background: #f59e0b; }
  .dot-green { background: #10b981; }
  .browser-url-text {
    flex: 1;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 3px;
    height: 13px;
    display: flex;
    align-items: center;
    padding: 0 6px;
    font-size: 7.5px;
    color: #64748b;
    font-family: monospace;
    overflow: hidden;
    white-space: nowrap;
  }
  .image-wrapper {
    width: 100%;
    background: #ffffff;
    padding: 2px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .image-wrapper img {
    width: 100%;
    height: auto;
    display: block;
    object-fit: contain;
  }

  /* Callout Tip Box */
  .callout-box {
    background: #f8fafc;
    border-left: 3.5px solid #6d28d9;
    padding: 6px 11px;
    border-radius: 0 6px 6px 0;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 9px;
    line-height: 1.4;
    color: #334155;
    margin-top: auto;
    flex-shrink: 0;
  }
  .callout-icon {
    font-size: 12px;
    flex-shrink: 0;
    margin-top: -1px;
  }
  .callout-text strong {
    color: #4c1d95;
  }

  /* Two Column Frame Layout */
  .two-cols-frame {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-bottom: 7px;
  }

  /* ==================== COVER PAGE (STYLE REFERENSI MENARIK) ==================== */
  .cover-page {
    background: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
  }
  .cover-pattern {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 55%;
    background-image: 
      radial-gradient(#e2e8f0 1.5px, transparent 1.5px),
      linear-gradient(to right, rgba(241, 245, 249, 0.4) 1px, transparent 1px);
    background-size: 24px 24px, 60px 60px;
    opacity: 0.6;
    pointer-events: none;
  }
  .cover-top-bar {
    padding: 16mm 20mm 0 20mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    z-index: 10;
  }
  .cover-logos {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .cover-logo-img {
    height: 46px;
    object-fit: contain;
  }
  .cover-inst-text {
    display: flex;
    flex-direction: column;
  }
  .cover-inst-uni {
    font-size: 13.5px;
    font-weight: 800;
    color: #1e1b4b;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .cover-inst-fac {
    font-size: 11px;
    font-weight: 600;
    color: #6d28d9;
    letter-spacing: 0.2px;
  }
  .cover-title-badge {
    text-align: right;
  }
  .cover-manual-word {
    font-size: 44px;
    font-weight: 900;
    line-height: 0.9;
    color: #dc2626;
    letter-spacing: 2px;
    margin: 0;
  }
  .cover-book-word {
    font-size: 44px;
    font-weight: 900;
    line-height: 0.9;
    color: #1e293b;
    letter-spacing: 2px;
    margin: 0;
  }

  /* 3D Monitor Mockup */
  .cover-mockup-area {
    padding: 0 20mm;
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 10;
    margin-top: 4mm;
    perspective: 1000px;
  }
  .monitor-frame {
    width: 140mm;
    background: #0f172a;
    border-radius: 9px;
    padding: 6px 6px 12px 6px;
    box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.45);
    border: 2px solid #334155;
    position: relative;
    transform: rotateX(2deg);
  }
  .monitor-screen {
    width: 100%;
    height: 78mm;
    background: #ffffff;
    border-radius: 4px;
    overflow: hidden;
  }
  .monitor-screen img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
  }
  .monitor-stand {
    width: 30mm;
    height: 15mm;
    background: linear-gradient(to bottom, #94a3b8, #64748b);
    margin: 0 auto;
    clip-path: polygon(20% 0%, 80% 0%, 100% 100%, 0% 100%);
    box-shadow: 0 6px 12px rgba(0,0,0,0.3);
  }
  .monitor-base {
    width: 52mm;
    height: 4mm;
    background: #cbd5e1;
    margin: 0 auto;
    border-radius: 2px;
    box-shadow: 0 8px 16px rgba(0,0,0,0.25);
  }

  /* Cover Bottom Royal Purple Diagonal Banner */
  .cover-bottom-banner {
    position: relative;
    height: 105mm;
    background: linear-gradient(135deg, #3b0764 0%, #581c87 40%, #7e22ce 100%);
    clip-path: polygon(0 15%, 100% 0, 100% 100%, 0% 100%);
    padding: 22mm 20mm 15mm 20mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    color: #ffffff;
    z-index: 5;
  }
  .cover-heading-subtitle {
    font-size: 14px;
    font-weight: 500;
    color: #e9d5ff;
    letter-spacing: 1px;
    margin-bottom: 2px;
    text-transform: uppercase;
  }
  .cover-heading-main {
    font-size: 33px;
    font-weight: 900;
    line-height: 1.1;
    letter-spacing: -0.5px;
    color: #ffffff;
    margin: 0 0 6px 0;
  }
  .cover-heading-main span {
    color: #facc15;
    text-shadow: 0 2px 10px rgba(250, 204, 21, 0.4);
  }
  .cover-heading-desc {
    font-size: 12px;
    font-weight: 500;
    color: #f3e8ff;
    line-height: 1.4;
    max-width: 120mm;
  }
  .cover-footer-meta {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    border-top: 1px solid rgba(255, 255, 255, 0.2);
    padding-top: 4mm;
  }
  .cover-meta-org {
    font-size: 10.5px;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .cover-meta-org small {
    display: block;
    font-size: 9px;
    font-weight: 400;
    color: #e9d5ff;
    margin-top: 2px;
  }
  .cover-meta-year {
    background: rgba(255, 255, 255, 0.15);
    border: 1px solid rgba(255, 255, 255, 0.3);
    padding: 4px 12px;
    border-radius: 6px;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 1px;
    color: #ffffff;
  }
</style>
</head>
<body>

  <!-- ============================================================== -->
  <!-- HALAMAN 1: COVER RESMI & MENARIK (REF MANUAL-BOOK.PDF)         -->
  <!-- ============================================================== -->
  <div class="page cover-page">
    <div class="cover-pattern"></div>
    
    <div class="cover-top-bar">
      <div class="cover-logos">
        <img class="cover-logo-img" src="${imgLogoLogic}" alt="Logo LOGIC">
        <div class="cover-inst-text">
          <span class="cover-inst-uni">Universitas Madura</span>
          <span class="cover-inst-fac">Fakultas Ilmu Administrasi</span>
        </div>
      </div>
      <div class="cover-title-badge">
        <h1 class="cover-manual-word">MANUAL</h1>
        <h2 class="cover-book-word">BOOK</h2>
      </div>
    </div>

    <!-- Centerpiece 3D Mockup -->
    <div class="cover-mockup-area">
      <div class="monitor-frame">
        <div class="monitor-screen">
          <img src="${imgCoverHome}" alt="Tampilan Portal LOGIC FIA UNIRA">
        </div>
        <div class="monitor-stand"></div>
        <div class="monitor-base"></div>
      </div>
    </div>

    <!-- Bottom Royal Purple Angular Banner -->
    <div class="cover-bottom-banner">
      <div>
        <div class="cover-heading-subtitle">Buku Panduan Operasional Peserta</div>
        <h1 class="cover-heading-main">Sistem Asesmen <span>LOGIC</span></h1>
        <div class="cover-heading-desc">
          Panduan Lengkap Tata Cara Pelaksanaan Ujian Berbasis Komputer (CAT/CBT) Mahasiswa — Mulai dari Masuk Akun, Mengerjakan Soal di Ruang Ujian, Navigasi Soal, hingga Pengunduhan E-Sertifikat Resmi.
        </div>
      </div>

      <div class="cover-footer-meta">
        <div class="cover-meta-org">
          Laboratorium LOGIC FIA UNIRA
          <small>Leadership, Governance, Innovation, & Connectivity</small>
        </div>
        <div class="cover-meta-year">TAHUN AKADEMIK 2026/2027</div>
      </div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 2: ALUR SINGKAT 6 LANGKAH & PERSIAPAN AWAL            -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-text">
          <div class="header-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub">Panduan Pengguna: Peserta Ujian / Mahasiswa</div>
        </div>
      </div>
      <div class="header-badge">ALUR UJIAN</div>
    </div>

    <div class="page-content">
      <div class="section-tag">PANDUAN SINGKAT</div>
      <h2 class="section-title">Alur Pelaksanaan Ujian (6 Langkah Sederhana)</h2>
      <div class="section-desc">
        Sistem Asesmen LOGIC dirancang intuitif, terstandarisasi, dan aman. Berikut adalah rangkuman 6 tahapan yang akan Anda lalui dari awal hingga akhir sesi asesmen:
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
        <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 8px; padding: 9px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 28px; height: 28px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; flex-shrink: 0;">1</div>
          <div>
            <div style="font-size: 10.5px; font-weight: 700; color: #1e1b4b;">Login Akun Mahasiswa</div>
            <div style="font-size: 9px; color: #64748b;">Akses halaman login dan masukkan NIM serta kata sandi.</div>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 8px; padding: 9px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 28px; height: 28px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; flex-shrink: 0;">2</div>
          <div>
            <div style="font-size: 10.5px; font-weight: 700; color: #1e1b4b;">Pilih Sesi di Dasbor</div>
            <div style="font-size: 9px; color: #64748b;">Cek jadwal aktif dan klik tombol hijau "Mulai Asesmen".</div>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 8px; padding: 9px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 28px; height: 28px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; flex-shrink: 0;">3</div>
          <div>
            <div style="font-size: 10.5px; font-weight: 700; color: #1e1b4b;">Tata Tertib & Pakta Integritas</div>
            <div style="font-size: 9px; color: #64748b;">Baca aturan, centang persetujuan, & aktifkan Layar Penuh.</div>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 8px; padding: 9px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 28px; height: 28px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; flex-shrink: 0;">4</div>
          <div>
            <div style="font-size: 10.5px; font-weight: 700; color: #1e1b4b;">Mengerjakan Soal & Nav Soal</div>
            <div style="font-size: 9px; color: #64748b;">Pilih opsi A-E, pantau sisa waktu, dan navigasi nomor soal.</div>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 8px; padding: 9px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 28px; height: 28px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; flex-shrink: 0;">5</div>
          <div>
            <div style="font-size: 10.5px; font-weight: 700; color: #1e1b4b;">Selesai & Kunci Ujian</div>
            <div style="font-size: 9px; color: #64748b;">Periksa kelengkapan jawaban dan konfirmasi penguncian.</div>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 8px; padding: 9px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 28px; height: 28px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; flex-shrink: 0;">6</div>
          <div>
            <div style="font-size: 10.5px; font-weight: 700; color: #1e1b4b;">Hasil & Unduh E-Sertifikat</div>
            <div style="font-size: 9px; color: #64748b;">Nilai langsung terbit otomatis dan sertifikat siap diunduh.</div>
          </div>
        </div>
      </div>

      <div style="font-size: 11px; font-weight: 800; color: #1e1b4b; margin: 4px 0 6px 0;">Persiapan Wajib Peserta Sebelum Masuk Lab:</div>
      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">✓</div>
          <div class="step-text"><strong>Browser Resmi:</strong> Disarankan kuat menggunakan <strong>Google Chrome versi terbaru</strong> agar fitur keamanan layar penuh (Fullscreen Lock) berjalan tanpa kendala.</div>
        </div>
        <div class="step-item">
          <div class="step-num">✓</div>
          <div class="step-text"><strong>Data Akun Mahasiswa:</strong> Pastikan Anda telah memiliki dan menghafal <strong>Nomor Induk Mahasiswa (NIM)</strong> serta kata sandi akun resmi Anda.</div>
        </div>
        <div class="step-item">
          <div class="step-num">✓</div>
          <div class="step-text"><strong>Kehadiran Tepat Waktu:</strong> Peserta wajib berada di laboratorium minimal <strong>15 menit sebelum</strong> sesi ujian dimulai untuk melakukan verifikasi kehadiran.</div>
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">💡</span>
        <div class="callout-text">
          <strong>Kejujuran Akademik:</strong> Sistem LOGIC dilengkapi mesin pengawas otomatis (*Anti-Cheat Engine*) yang mencatat setiap upaya keluar layar penuh atau pembukaan tab baru ke dalam log audit pengawas.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 2</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 3: TAHAP 1 — AKSES PORTAL & LOGIN AKUN MAHASISWA       -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-text">
          <div class="header-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub">Tahap 1: Autentikasi & Masuk ke Akun Mahasiswa</div>
        </div>
      </div>
      <div class="header-badge">LANGKAH 1</div>
    </div>

    <div class="page-content">
      <div class="section-tag">TAHAP 1 DARI 6</div>
      <h2 class="section-title">Langkah 1: Masuk ke Akun Peserta Ujian</h2>
      <div class="section-desc">
        Langkah awal pengerjaan asesmen adalah melakukan autentikasi ke dalam portal menggunakan akun mahasiswa yang telah didaftarkan oleh tim administrator lab.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Buka peramban Google Chrome dan ketik alamat: <code>http://localhost:5173/login</code> pada bilah alamat.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text">Pada kolom <strong>NIM atau Alamat Email</strong>, ketikkan Nomor Induk Mahasiswa Anda dengan benar.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text">Pada kolom <strong>Kata Sandi</strong>, masukkan kata sandi akun Anda (klik ikon mata untuk memeriksa ketikan).</div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-text">Klik tombol ungu <strong>"Masuk ke Akun"</strong>. Anda akan langsung dialihkan menuju Dasbor Mahasiswa.</div>
        </div>
      </div>

      <!-- Framed Clean Screenshot (Garis Tepi Rapi) -->
      <div class="screenshot-frame">
        <div class="browser-header-bar">
          <div class="browser-dots"><div class="b-dot dot-red"></div><div class="b-dot dot-yellow"></div><div class="b-dot dot-green"></div></div>
          <div class="browser-url-text">http://localhost:5173/login - Layar Autentikasi Peserta Ujian</div>
        </div>
        <div class="image-wrapper">
          <img src="${imgLogin}" alt="Halaman Login Sistem LOGIC">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">🔒</span>
        <div class="callout-text">
          <strong>Bantuan Akses Akun:</strong> Apabila muncul pemberitahuan *"Kredensial tidak valid"*, periksa kembali apakah huruf besar/kecil pada sandi sudah sesuai, atau tanyakan pada petugas helpdesk di ruang lab.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 3</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 4: TAHAP 2 — DASBOR MAHASISWA & JADWAL SESI           -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-text">
          <div class="header-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub">Tahap 2: Dasbor Mahasiswa & Status Sesi Ujian</div>
        </div>
      </div>
      <div class="header-badge">LANGKAH 2</div>
    </div>

    <div class="page-content">
      <div class="section-tag">TAHAP 2 DARI 6</div>
      <h2 class="section-title">Langkah 2: Memeriksa Sesi Ujian pada Dasbor</h2>
      <div class="section-desc">
        Setelah login, Dasbor Mahasiswa menyajikan informasi profil Anda, kartu jadwal asesmen aktif, serta status kesiapan sesi ujian yang siap dikerjakan.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Periksa Data Identitas:</strong> Pastikan Nama Lengkap dan NIM yang tertera di bagian atas dasbor sudah sesuai dengan identitas KTM Anda.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Cek Kartu Sesi Ujian:</strong> Periksa nama paket soal kompetensi yang diujikan, jadwal pelaksanaan hari ini, dan durasi pengerjaan.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Mulai Ujian:</strong> Saat pengawas telah mengumumkan sesi dibuka, klik tombol hijau <strong>"Mulai Asesmen"</strong> pada kartu jadwal aktif.</div>
        </div>
      </div>

      <!-- Framed Clean Screenshot (Garis Tepi Rapi) -->
      <div class="screenshot-frame">
        <div class="browser-header-bar">
          <div class="browser-dots"><div class="b-dot dot-red"></div><div class="b-dot dot-yellow"></div><div class="b-dot dot-green"></div></div>
          <div class="browser-url-text">http://localhost:5173/dashboard - Dasbor Mahasiswa & Kartu Jadwal Aktif</div>
        </div>
        <div class="image-wrapper">
          <img src="${imgStudentDash}" alt="Dasbor Mahasiswa LOGIC">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">💡</span>
        <div class="callout-text">
          <strong>Tombol Masih Belum Aktif?</strong> Apabila kartu sesi masih berstatus *"Belum Dimulai"*, tunggu aba-aba dari pengawas lab, lalu tekan tombol muat ulang (*refresh* / F5) pada browser Anda.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 4</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 5: TAHAP 3 — TATA TERTIB & PAKTA INTEGRITAS            -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub">Tahap 3: Tata Tertib & Pakta Integritas Digital</div>
        </div>
      </div>
      <div class="header-badge">LANGKAH 3</div>
    </div>

    <div class="page-content">
      <div class="section-tag">TAHAP 3 DARI 6</div>
      <h2 class="section-title">Langkah 3: Menyetujui Pakta Integritas Digital</h2>
      <div class="section-desc">
        Sebelum memasuki lembar soal, seluruh peserta diwajibkan membaca ketentuan tata tertib ujian dan menyetujui pakta integritas sebagai komitmen kejujuran akademik.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Baca Tata Tertib:</strong> Pelajari aturan waktu, larangan menggunakan alat bantu komunikasi/kalkulator, dan larangan membuka tab browser lain.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Centang Pernyataan:</strong> Klik kotak centang persetujuan: <em>"Saya telah membaca dan menyetujui seluruh tata tertib ujian di atas"</em>.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Aktifkan Layar Penuh:</strong> Klik tombol hijau <strong>"Mulai Asesmen Sekarang"</strong>. Browser akan meminta beralih ke mode <em>Fullscreen</em> (Layar Penuh).</div>
        </div>
      </div>

      <!-- Framed Clean Screenshot (Garis Tepi Rapi) -->
      <div class="screenshot-frame">
        <div class="browser-header-bar">
          <div class="browser-dots"><div class="b-dot dot-red"></div><div class="b-dot dot-yellow"></div><div class="b-dot dot-green"></div></div>
          <div class="browser-url-text">http://localhost:5173/instructions - Petunjuk Pelaksanaan & Pakta Integritas</div>
        </div>
        <div class="image-wrapper">
          <img src="${imgInstructions}" alt="Petunjuk Ujian & Pakta Integritas">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">⚠️</span>
        <div class="callout-text">
          <strong>Mode Layar Penuh Wajib:</strong> Klik *"Izinkan"* (*Allow*) saat peramban meminta beralih ke Layar Penuh. Menekan tombol Esc atau berpindah jendela dapat memicu peringatan pelanggaran.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 5</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 6: TAHAP 4A — ANATOMI RUANG UJIAN & PALET NAV SOAL     -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub">Tahap 4A: Anatomi Lengkap Ruang Ujian & Nav Soal</div>
        </div>
      </div>
      <div class="header-badge">RUANG UJIAN</div>
    </div>

    <div class="page-content">
      <div class="section-tag">TAHAP 4 DARI 6 (UTAMA)</div>
      <h2 class="section-title">Langkah 4A: Mengenal Antarmuka Ruang Ujian & Nav Soal</h2>
      <div class="section-desc">
        Halaman Ruang Ujian dirancang khusus agar peserta dapat fokus menjawab pertanyaan dengan tata letak 3 panel yang informatif dan efisien:
      </div>

      <!-- Framed Clean Screenshot (REAL EXAM SCREENSHOT FULL!) -->
      <div class="screenshot-frame">
        <div class="browser-header-bar">
          <div class="browser-dots"><div class="b-dot dot-red"></div><div class="b-dot dot-yellow"></div><div class="b-dot dot-green"></div></div>
          <div class="browser-url-text">http://localhost:5173/exam - Antarmuka Ruang Ujian Nyata dengan Navigasi Soal Lengkap</div>
        </div>
        <div class="image-wrapper">
          <img src="${imgExamRoom}" alt="Tangkapan Layar Asli Ruang Ujian & Nav Soal">
        </div>
      </div>

      <div style="font-size: 10px; font-weight: 800; color: #1e1b4b; margin: 4px 0 4px 0;">Penjelasan 4 Elemen Utama Ruang Ujian:</div>
      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Header Pengawasan & Timer:</strong> Memuat nama sesi ujian, tombol ukuran huruf (<code>A- A A+</code>), indikator status keamanan <code>🛡️ Aman</code>, dan <strong>Penghitung Sisa Waktu</strong> (contoh: <em>⏱️ Sisa: 00:47:32</em>).</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Panel Kiri (Profil & Progres):</strong> Memuat foto peserta, Nama, NIM, status sinkronisasi otomatis, persentase progres (contoh: <em>74 / 85 Soal Selesai</em>), dan pintasan keyboard (<code>← / →</code> dan <code>A - E</code>).</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Panel Tengah (Lembar Soal):</strong> Menampilkan nomor soal aktif, indikator <code>✓ Tersimpan</code>, teks pertanyaan lengkap, dan pilihan jawaban radio (A, B, C, D, E).</div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-text"><strong>Panel Kanan (Daftar & Navigasi Soal / Nav Soal):</strong> Palet berisi seluruh nomor soal (01 s.d. 85). Kotak ungu = sudah dijawab, kotak putih = belum dijawab, dan kotak berbingkai = sedang dibuka.</div>
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">💡</span>
        <div class="callout-text">
          <strong>Navigasi Cepat (Nav Soal):</strong> Anda dapat mengklik kotak nomor berapa saja pada panel Daftar Soal di sebelah kanan untuk langsung berpindah ke nomor soal tersebut tanpa harus menekan tombol Berikutnya berkali-kali!
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 6</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 7: TAHAP 4B — TATA CARA MENJAWAB & FITUR AUTOSAVE      -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub">Tahap 4B: Panduan Menjawab & Fitur Penyimpanan</div>
        </div>
      </div>
      <div class="header-badge">TATA CARA MENJAWAB</div>
    </div>

    <div class="page-content">
      <div class="section-tag">PANDUAN PENGERJAAN</div>
      <h2 class="section-title">Langkah 4B: Cara Menjawab, Mengganti & Menyimpan Jawaban</h2>
      <div class="section-desc">
        Selama sesi pengerjaan berlangsung, perhatikan tata cara interaksi berikut agar proses menjawab soal berjalan lancar, teratur, dan tidak ada butir yang terlewat:
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Memilih Opsi Jawaban:</strong> Klik langsung pada kotak opsi pilihan (A, B, C, D, atau E) menggunakan mouse, atau tekan tombol huruf <code>A</code>, <code>B</code>, <code>C</code>, <code>D</code>, atau <code>E</code> pada keyboard Anda. Pilihan yang aktif akan ditandai dengan lingkaran ungu dan garis tepi ungu pekat.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Penyimpanan Otomatis (Real-time Autosave):</strong> Sesaat setelah Anda memilih jawaban, indikator hijau bertuliskan <code>✓ Tersimpan</code> akan menyala di samping nomor soal. Jawaban Anda langsung tersimpan ke basis data server secara permanen.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Mengganti Jawaban:</strong> Anda dapat mengganti pilihan jawaban kapan saja selama sisa waktu ujian masih tersedia dengan cukup mengklik opsi huruf yang baru.</div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-text"><strong>Pindah Soal:</strong> Gunakan tombol <strong>"&lt; Sebelumnya"</strong> atau <strong>"Berikutnya &gt;"</strong> di bagian bawah lembar soal, atau gunakan tombol panah kiri/kanan pada keyboard (<code>←</code> / <code>→</code>).</div>
        </div>
        <div class="step-item">
          <div class="step-num">5</div>
          <div class="step-text"><strong>Mengecek Sisa Soal Belum Terjawab:</strong> Di bagian bawah panel Daftar Soal, perhatikan legenda: <em>Sudah Dijawab</em> dan <em>Belum Dijawab</em>. Pastikan angka soal belum dijawab telah menjadi <strong>0</strong> sebelum Anda mengakhiri ujian.</div>
        </div>
      </div>

      <!-- Feature Highlight Visual Cards -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 6px 0 8px 0;">
        <div style="background: #faf5ff; border: 1.5px solid #d8b4fe; border-radius: 8px; padding: 10px;">
          <div style="font-size: 11px; font-weight: 800; color: #581c87; margin-bottom: 2px;">
            ⚡ Fitur Sinkronisasi Cerdas
          </div>
          <div style="font-size: 9.5px; color: #475569; line-height: 1.45;">
            Jika koneksi internet atau kabel LAN sempat terputus sepersekian detik, sistem akan menyimpan jawaban di memori lokal dan menyinkronkannya kembali secara otomatis saat jaringan tersambung.
          </div>
        </div>

        <div style="background: #eff6ff; border: 1.5px solid #bfdbfe; border-radius: 8px; padding: 10px;">
          <div style="font-size: 11px; font-weight: 800; color: #1e40af; margin-bottom: 2px;">
            ⌨️ Pintasan Keyboard Efisien
          </div>
          <div style="font-size: 9.5px; color: #475569; line-height: 1.45;">
            Untuk kecepatan pengerjaan maksimal, Anda dapat memanfaatkan tombol panah keyboard <code>← / →</code> untuk berpindah nomor dan tombol <code>A s.d. E</code> untuk memilih opsi jawaban.
          </div>
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">⏱️</span>
        <div class="callout-text">
          <strong>Perhatian Timer:</strong> Jam hitung mundur di pojok kanan atas menunjukkan sisa waktu yang tersedia. Bila sisa waktu telah menipis (kurang dari 5 menit), fokuskan perhatian untuk menyelesaikan nomor yang belum terjawab.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 7</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 8: TAHAP 5 — MENYELESAIKAN UJIAN & KUNCI NILAI         -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub">Tahap 5: Menyelesaikan Ujian & Mengunci Jawaban</div>
        </div>
      </div>
      <div class="header-badge">LANGKAH 5</div>
    </div>

    <div class="page-content">
      <div class="section-tag">TAHAP 5 DARI 6</div>
      <h2 class="section-title">Langkah 5: Menyelesaikan Ujian & Mengunci Nilai</h2>
      <div class="section-desc">
        Setelah seluruh butir pertanyaan selesai dikerjakan dan Anda telah memeriksa kembali seluruh nomor pada palet navigasi, ikuti tata cara penguncian ujian berikut ini:
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Pemeriksaan Akhir:</strong> Lihat panel Daftar Soal di sebelah kanan. Pastikan seluruh kotak nomor telah berwarna ungu gelap (sudah dijawab) dan angka <em>"Belum Dijawab"</em> menunjukkan angka 0.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Tombol Selesaikan:</strong> Klik tombol ungu berukuran besar bertuliskan <strong>"Selesaikan Ujian ↗"</strong> yang terletak di bawah palet nomor soal, atau di pojok kanan atas bilah header.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Dialog Konfirmasi:</strong> Sistem akan memunculkan jendela dialog konfirmasi untuk memastikan Anda tidak menekan tombol selesai secara tidak sengaja.</div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-text"><strong>Kunci Nilai:</strong> Klik tombol konfirmasi <strong>"Ya, Selesaikan Ujian"</strong>. Sistem akan mengunci jawaban, mengakhiri sesi pengerjaan, dan langsung menghitung nilai akhir Anda.</div>
        </div>
      </div>

      <!-- Framed Clean Visual Confirmation Dialog (Garis Tepi Rapi) -->
      <div class="screenshot-frame" style="padding: 16px 20px; text-align: center; background: #fafafa;">
        <div style="width: 44px; height: 44px; border-radius: 50%; background: #ede9fe; color: #6d28d9; display: flex; align-items: center; justify-content: center; font-size: 20px; margin: 0 auto 8px auto; border: 1.5px solid #ddd6fe;">
          🏁
        </div>
        <div style="font-size: 13px; font-weight: 800; color: #1e1b4b; margin-bottom: 4px;">
          Konfirmasi Penyelesaian Asesmen
        </div>
        <div style="font-size: 10px; color: #64748b; max-width: 120mm; margin: 0 auto 12px auto; line-height: 1.45;">
          Anda telah menjawab seluruh soal ujian. Setelah menekan tombol konfirmasi, lembar pengerjaan akan dikunci dan Anda tidak dapat mengubah jawaban kembali.
        </div>
        <div style="display: flex; justify-content: center; gap: 10px;">
          <span style="background: #ffffff; border: 1.5px solid #cbd5e1; padding: 5px 14px; border-radius: 6px; font-size: 9.5px; font-weight: 700; color: #475569;">
            Periksa Kembali
          </span>
          <span style="background: #6d28d9; color: white; padding: 5px 16px; border-radius: 6px; font-size: 9.5px; font-weight: 700; box-shadow: 0 2px 6px rgba(109, 40, 217, 0.3);">
            Ya, Selesaikan Sekarang ↗
          </span>
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">⏱️</span>
        <div class="callout-text">
          <strong>Bagaimana Jika Waktu Habis?</strong> Bila penghitung mundur sisa waktu habis sebelum Anda menekan tombol selesai, sistem akan secara otomatis menyimpan seluruh jawaban yang telah Anda klik dan mengumpulkannya ke server secara aman tanpa ada nilai yang hilang.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 8</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 9: TAHAP 6 — HASIL NILAI & UNDUH E-SERTIFIKAT RESMI    -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub">Tahap 6: Nilai Asesmen & Unduh E-Sertifikat Resmi</div>
        </div>
      </div>
      <div class="header-badge">LANGKAH 6</div>
    </div>

    <div class="page-content">
      <div class="section-tag">TAHAP 6 DARI 6 (SELESAI)</div>
      <h2 class="section-title">Langkah 6: Melihat Hasil Skor & Mengunduh E-Sertifikat</h2>
      <div class="section-desc">
        Selamat, Anda telah menuntaskan seluruh rangkaian asesmen kompetensi! Sistem LOGIC langsung menerbitkan nilai hasil pengerjaan secara transparan dan menyediakan E-Sertifikat resmi.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Ringkasan Nilai:</strong> Pada layar akhir asesmen, Anda dapat melihat perolehan total skor, predikat kelulusan (contoh: <em>Sangat Memuaskan</em>), dan rincian skor tiap subtes.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Akses Menu Sertifikat:</strong> Klik menu <strong>"Sertifikat Saya"</strong> pada navigasi atas atau menu samping dasbor mahasiswa.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Unduh Dokumen PDF:</strong> Klik tombol biru <strong>"Download PDF"</strong> untuk mengunduh E-Sertifikat beresolusi tinggi (300 DPI) yang siap dicetak.</div>
        </div>
      </div>

      <!-- Framed Clean Screenshot (Garis Tepi Rapi & Full View) -->
      <div class="screenshot-frame">
        <div class="browser-header-bar">
          <div class="browser-dots"><div class="b-dot dot-red"></div><div class="b-dot dot-yellow"></div><div class="b-dot dot-green"></div></div>
          <div class="browser-url-text">http://localhost:5173/certificates - Layar Riwayat Sertifikat Resmi Peserta Ujian</div>
        </div>
        <div class="image-wrapper">
          <img src="${imgCertificate}" alt="Halaman Sertifikat Digital Mahasiswa">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">⭐</span>
        <div class="callout-text">
          <strong>Legalisasi Dokumen Resmi:</strong> E-Sertifikat ini ditandatangani secara digital oleh Kepala Laboratorium LOGIC FIA UNIRA (Dr. Abdurahman, S. Sos., M. PSDM) dan diakui sebagai Surat Keterangan Pendamping Ijazah (SKPI) resmi.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 9</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 10: VERIFIKASI QR CODE & BANTUAN RESMI LABORATORIUM    -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub">Verifikasi Dokumen & Pusat Bantuan Resmi</div>
        </div>
      </div>
      <div class="header-badge">VERIFIKASI & BANTUAN</div>
    </div>

    <div class="page-content">
      <div class="section-tag">KEASLIAN DOKUMEN & KONTAK</div>
      <h2 class="section-title">Verifikasi Keaslian Sertifikat & Layanan Bantuan</h2>
      <div class="section-desc">
        Setiap sertifikat kelulusan yang diterbitkan dilengkapi fitur keamanan canggih berupa QR Code terenkripsi yang dapat diverifikasi oleh instansi, perusahaan, atau publik secara langsung.
      </div>

      <div class="two-cols-frame">
        <!-- Certificate Template Preview (Garis Tepi Rapi) -->
        <div class="screenshot-frame" style="margin-bottom: 0;">
          <div class="browser-header-bar">
            <div class="browser-dots"><div class="b-dot dot-red"></div><div class="b-dot dot-yellow"></div><div class="b-dot dot-green"></div></div>
            <div class="browser-url-text">E-Sertifikat Digital Resmi Ber-QR Code</div>
          </div>
          <div class="image-wrapper">
            <img src="${imgCertTemplate}" alt="Format Resmi Sertifikat Kelulusan LOGIC">
          </div>
        </div>

        <!-- Verification Portal Preview (Garis Tepi Rapi) -->
        <div class="screenshot-frame" style="margin-bottom: 0;">
          <div class="browser-header-bar">
            <div class="browser-dots"><div class="b-dot dot-red"></div><div class="b-dot dot-yellow"></div><div class="b-dot dot-green"></div></div>
            <div class="browser-url-text">http://localhost:5173/verify - Portal Verifikasi Publik</div>
          </div>
          <div class="image-wrapper">
            <img src="${imgVerify}" alt="Portal Pengecekan Keaslian Dokumen">
          </div>
        </div>
      </div>

      <div style="font-size: 10px; font-weight: 800; color: #1e1b4b; margin: 4px 0 4px 0;">Cara Verifikasi Keaslian Dokumen:</div>
      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Arahkan kamera smartphone ke <strong>QR Code</strong> di pojok kiri bawah lembar sertifikat.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text">Tautan akan membuka portal resmi <code>http://localhost:5173/verify</code> yang menampilkan nama mahasiswa, NIM, skor asesmen, dan tanggal penerbitan.</div>
        </div>
      </div>

      <!-- Helpdesk Contacts -->
      <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 8px 12px; margin-top: 4px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; font-size: 9.5px; line-height: 1.45; color: #334155;">
          <div>
            <strong style="color: #4c1d95;">Sekretariat Laboratorium LOGIC FIA UNIRA:</strong><br>
            Gedung FIA Lantai 2, Universitas Madura<br>
            Jl. Raya Panglegur No. 3,5 Pamekasan, Madura - Jawa Timur
          </div>
          <div style="text-align: right;">
            <strong>Layanan Pengaduan & Helpdesk:</strong><br>
            Email: <span style="color: #6d28d9; font-weight: 600;">logic@unira.ac.id</span><br>
            Hotline: <span style="color: #6d28d9; font-weight: 600;">+62 821-4099-XXXX</span>
          </div>
        </div>
      </div>

      <div class="callout-box" style="margin-top: 6px;">
        <span class="callout-icon">🏛️</span>
        <div class="callout-text">
          <strong>Pengesahan Resmi:</strong> Panduan pengguna ini diterbitkan dan disahkan secara resmi oleh Kepala Laboratorium LOGIC Fakultas Ilmu Administrasi Universitas Madura untuk menjamin kelancaran asesmen mahasiswa.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 10</div>
    </div>
  </div>

</body>
</html>
`;

const htmlPath = path.join(ROOT_DIR, 'MANUAL-BOOK-USER.html');
fs.writeFileSync(htmlPath, html, 'utf-8');
console.log(`HTML written to: ${htmlPath} (${html.length} characters)`);

const targetPdfDownloads = 'C:/Users/PC 1/Downloads/MANUAL-BOOK.pdf';
const targetPdfUser = 'C:/Users/PC 1/Downloads/MANUAL-BOOK-USER.pdf';

console.log('Rendering PDF via Chrome headless...');
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const renderResult = spawnSync(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-pdf-header-footer',
  `--print-to-pdf=${targetPdfDownloads}`,
  htmlPath
]);

if (renderResult.status === 0 && fs.existsSync(targetPdfDownloads)) {
  const stats = fs.statSync(targetPdfDownloads);
  console.log(`✅ Success! Generated Comprehensive Official PDF: ${targetPdfDownloads} (${stats.size} bytes)`);
  
  // Also copy to MANUAL-BOOK-USER.pdf
  fs.copyFileSync(targetPdfDownloads, targetPdfUser);
  console.log(`✅ Copied to: ${targetPdfUser}`);
} else {
  console.error('❌ Failed to generate PDF. Stderr:', renderResult.stderr?.toString());
}
