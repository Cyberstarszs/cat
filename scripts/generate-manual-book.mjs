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

console.log('Loading image assets...');
const imgCoverHome = getBase64Img(path.join(ASSETS_DIR, '01_beranda_utama.png'));
const imgLogin = getBase64Img(path.join(ASSETS_DIR, '02_halaman_login.png'));
const imgExplore = getBase64Img(path.join(ASSETS_DIR, '03_eksplorasi_jadwal.png'));
const imgStudentDash = getBase64Img(path.join(ASSETS_DIR, '04_dashboard_peserta.png'));
const imgInstructions = getBase64Img(path.join(ASSETS_DIR, '05_petunjuk_ujian.png'));
const imgCertificate = getBase64Img(path.join(ASSETS_DIR, '08_sertifikat_digital.png'));
const imgVerify = getBase64Img(path.join(ASSETS_DIR, '09_verifikasi_sertifikat.png'));
const imgProfile = getBase64Img(path.join(ASSETS_DIR, '10_profil_peserta.png'));
const imgAdminDash = getBase64Img(path.join(ASSETS_DIR, '11_admin_dashboard.png'));
const imgAdminQuestions = getBase64Img(path.join(ASSETS_DIR, '12_admin_bank_soal.png'));
const imgAdminExams = getBase64Img(path.join(ASSETS_DIR, '13_admin_paket_ujian.png'));
const imgAdminSchedules = getBase64Img(path.join(ASSETS_DIR, '14_admin_pusat_kontrol.png'));
const imgAdminResults = getBase64Img(path.join(ASSETS_DIR, '15_admin_evaluasi_nilai.png'));
const imgAdminSettings = getBase64Img(path.join(ASSETS_DIR, '16_admin_pengaturan_server.png'));
const imgAdminLogs = getBase64Img(path.join(ASSETS_DIR, '17_admin_audit_log.png'));
const imgAdminTheses = getBase64Img(path.join(ASSETS_DIR, '18_admin_skripsi.png'));
const imgAdminSpss = getBase64Img(path.join(ASSETS_DIR, '19_admin_spss.png'));
const imgAdminNvivo = getBase64Img(path.join(ASSETS_DIR, '20_admin_nvivo.png'));
const imgLogoLogic = getBase64Img(path.join(PUBLIC_DIR, 'logo-logic.png'));
const imgCertTemplate = getBase64Img(path.join(PUBLIC_DIR, 'referensi_sertifikat.jpg'));

console.log('Building enhanced HTML content...');

const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>MANUAL BOOK - SISTEM LOGIC FIA UNIVERSITAS MADURA</title>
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
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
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
  
  /* ================== SHARED HEADER & FOOTER ================== */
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
    width: 60mm;
    height: 2px;
    background: #6d28d9;
  }
  .header-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .header-logo {
    height: 24px;
    object-fit: contain;
  }
  .header-title-box {
    display: flex;
    flex-direction: column;
  }
  .header-main-title {
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.5px;
    color: #1e1b4b;
    text-transform: uppercase;
  }
  .header-main-title span {
    color: #dc2626;
  }
  .header-sub-title {
    font-size: 8.5px;
    font-weight: 600;
    color: #64748b;
    letter-spacing: 0.2px;
  }
  .header-badge {
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    color: #475569;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.5px;
  }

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
    max-width: 130mm;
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

  /* Content area */
  .page-content {
    position: absolute;
    top: 22mm;
    bottom: 16mm;
    left: 18mm;
    right: 18mm;
    padding-top: 5mm;
    padding-bottom: 3mm;
    display: flex;
    flex-direction: column;
  }

  /* Typography */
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
    font-size: 16.5px;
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
    width: 18px;
    height: 18px;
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

  /* Browser mockup window */
  .mockup-window {
    flex: 1;
    display: flex;
    flex-direction: column;
    border-radius: 7px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    box-shadow: 0 4px 12px -2px rgba(15, 23, 42, 0.08);
    overflow: hidden;
    margin-bottom: 6px;
    min-height: 110mm;
  }
  .mockup-bar {
    height: 20px;
    background: #f1f5f9;
    border-bottom: 1px solid #e2e8f0;
    display: flex;
    align-items: center;
    padding: 0 8px;
    gap: 6px;
    flex-shrink: 0;
  }
  .mockup-dots {
    display: flex;
    gap: 4px;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }
  .dot-red { background: #ef4444; }
  .dot-yellow { background: #f59e0b; }
  .dot-green { background: #10b981; }
  .mockup-url {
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
  .mockup-img-wrap {
    flex: 1;
    position: relative;
    background: #f8fafc;
    overflow: hidden;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 2px;
  }
  .mockup-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: top center;
    display: block;
    background: #ffffff;
  }

  /* Callout Card */
  .callout-box {
    background: #f8fafc;
    border-left: 3.5px solid #6d28d9;
    padding: 6px 10px;
    border-radius: 0 5px 5px 0;
    display: flex;
    align-items: flex-start;
    gap: 7px;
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

  /* Two Column Layout */
  .two-cols {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    flex: 1;
    min-height: 110mm;
  }
  .two-cols .mockup-window {
    min-height: 100%;
  }

  /* ================== COVER PAGE SPECIFIC ================== */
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

  /* Cover Bottom Purple Diagonal Section */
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
  .cover-banner-bg-shape {
    position: absolute;
    bottom: -20px;
    left: -20px;
    width: 180px;
    height: 180px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.08) 0%, transparent 70%);
    pointer-events: none;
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

  /* Table of Contents Styling */
  .toc-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin-top: 6px;
  }
  .toc-section {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 10px 12px;
  }
  .toc-section-header {
    font-size: 10.5px;
    font-weight: 800;
    color: #4c1d95;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    border-bottom: 2px solid #ddd6fe;
    padding-bottom: 4px;
    margin-bottom: 6px;
    display: flex;
    justify-content: space-between;
  }
  .toc-item {
    display: flex;
    align-items: baseline;
    font-size: 9.5px;
    line-height: 1.55;
    color: #334155;
    border-bottom: 1px dashed #e2e8f0;
    padding: 2px 0;
  }
  .toc-item:last-child {
    border-bottom: none;
  }
  .toc-title {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .toc-dots {
    flex: 1;
    border-bottom: 1px dotted #94a3b8;
    margin: 0 6px;
    height: 1px;
  }
  .toc-page {
    font-weight: 700;
    color: #6d28d9;
  }

  /* Custom Spec Table */
  .spec-table {
    width: 100%;
    border-collapse: collapse;
    margin: 6px 0;
    font-size: 9.5px;
  }
  .spec-table th {
    background: #f1f5f9;
    color: #334155;
    text-align: left;
    padding: 5px 8px;
    border: 1px solid #cbd5e1;
    font-weight: 700;
  }
  .spec-table td {
    padding: 5px 8px;
    border: 1px solid #e2e8f0;
    color: #475569;
  }
  .spec-table tr:nth-child(even) td {
    background: #f8fafc;
  }

</style>
</head>
<body>

  <!-- ============================================================== -->
  <!-- HALAMAN 1: COVER / SAMPUL DEPAN (STYLE REF MANUAL-BOOK.PDF)   -->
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
      <div class="cover-banner-bg-shape"></div>
      <div>
        <div class="cover-heading-subtitle">Buku Panduan Operasional Resmi</div>
        <h1 class="cover-heading-main">Sistem Asesmen <span>LOGIC</span></h1>
        <div class="cover-heading-desc">
          Panduan Lengkap Tata Cara Penggunaan Portal Uji Kompetensi Digital (CAT/CBT) untuk Mahasiswa, Dosen Penguji, dan Tim Pengawas Laboratorium.
        </div>
      </div>

      <div class="cover-footer-meta">
        <div class="cover-meta-org">
          Laboratorium LOGIC FIA UNIRA
          <small>Leadership, Governance, Innovation, & Connectivity</small>
        </div>
        <div class="cover-meta-year">TAHUN 2026/2027</div>
      </div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 2: SAMBUTAN & DAFTAR ISI LENGKAP                       -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Panduan Pengguna Sistem Uji Kompetensi Digital</div>
        </div>
      </div>
      <div class="header-badge">DAFTAR ISI</div>
    </div>

    <div class="page-content">
      <div class="section-tag">PENGANTAR & STRUKTUR BUKU</div>
      <h2 class="section-title">Kata Pengantar & Daftar Isi</h2>
      <div class="section-desc">
        Puji syukur kita panjatkan ke hadirat Allah SWT, Buku Panduan Pengguna (Manual Book) Sistem Uji Kompetensi LOGIC Fakultas Ilmu Administrasi Universitas Madura ini berhasil diterbitkan. Panduan ini dirancang dengan bahasa yang komunikatif, visual halaman nyata sistem, serta langkah operasional praktis.
      </div>

      <div style="background: #faf5ff; border: 1px solid #e9d5ff; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; display: flex; gap: 12px; align-items: center;">
        <div style="width: 44px; height: 44px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: bold; flex-shrink: 0;">
          👨‍🏫
        </div>
        <div>
          <div style="font-size: 11px; font-weight: 800; color: #4c1d95;">Dr. Abdurahman, S. Sos., M. PSDM</div>
          <div style="font-size: 9.5px; color: #64748b; font-weight: 600;">Kepala Laboratorium LOGIC FIA - Universitas Madura</div>
          <div style="font-size: 9px; color: #475569; margin-top: 2px; font-style: italic;">
            "Sistem LOGIC ini dihadirkan untuk meningkatkan transparansi, integritas, dan objektivitas asesmen kompetensi seluruh mahasiswa FIA UNIRA."
          </div>
        </div>
      </div>

      <div class="toc-grid">
        <div class="toc-section">
          <div class="toc-section-header">
            <span>BAGIAN I: PANDUAN MAHASISWA</span>
            <span>HAL.</span>
          </div>
          <div class="toc-item"><span class="toc-title">1. Pengenalan Sistem & Spesifikasi</span><span class="toc-page">03</span></div>
          <div class="toc-item"><span class="toc-title">2. Beranda & Eksplorasi Jadwal Sesi</span><span class="toc-page">04</span></div>
          <div class="toc-item"><span class="toc-title">3. Autentikasi & Login Mahasiswa</span><span class="toc-page">05</span></div>
          <div class="toc-item"><span class="toc-title">4. Dasbor Mahasiswa & Status Sesi</span><span class="toc-page">06</span></div>
          <div class="toc-item"><span class="toc-title">5. Tata Tertib & Pakta Integritas</span><span class="toc-page">07</span></div>
          <div class="toc-item"><span class="toc-title">6. Lembar Ruang Ujian & Anti-Cheat</span><span class="toc-page">08</span></div>
          <div class="toc-item"><span class="toc-title">7. Sertifikat Digital & Verifikasi QR</span><span class="toc-page">09</span></div>
          <div class="toc-item"><span class="toc-title">8. Profil Akun & Keamanan Sandi</span><span class="toc-page">10</span></div>
        </div>

        <div class="toc-section">
          <div class="toc-section-header">
            <span>BAGIAN II: PANDUAN PENGELOLA/ADMIN</span>
            <span>HAL.</span>
          </div>
          <div class="toc-item"><span class="toc-title">9. Dasbor Administrator & Monitoring</span><span class="toc-page">11</span></div>
          <div class="toc-item"><span class="toc-title">10. Manajemen Bank Soal & Subtes</span><span class="toc-page">12</span></div>
          <div class="toc-item"><span class="toc-title">11. Konfigurasi Paket Soal & Waktu</span><span class="toc-page">13</span></div>
          <div class="toc-item"><span class="toc-title">12. Pusat Kontrol Jadwal (Sesi Aktif)</span><span class="toc-page">14</span></div>
          <div class="toc-item"><span class="toc-title">13. Evaluasi Nilai & Cetak BAP PDF</span><span class="toc-page">15</span></div>
          <div class="toc-item"><span class="toc-title">14. Pengaturan Server, SMTP & Desain</span><span class="toc-page">16</span></div>
          <div class="toc-item"><span class="toc-title">15. Log Audit Forensik Keamanan</span><span class="toc-page">17</span></div>
          <div class="toc-item"><span class="toc-title">16. Riset Lab SPSS, NVivo & Skripsi</span><span class="toc-page">18</span></div>
          <div class="toc-item"><span class="toc-title">17. Tanya Jawab (FAQ) Masalah Teknis</span><span class="toc-page">19</span></div>
          <div class="toc-item"><span class="toc-title">18. Layanan Bantuan & Lembar Pengesahan</span><span class="toc-page">20</span></div>
        </div>
      </div>

      <div class="callout-box" style="margin-top: 10px;">
        <span class="callout-icon">💡</span>
        <div class="callout-text">
          <strong>Tips Navigasi Dokumen:</strong> Seluruh gambar yang ada pada buku panduan ini merupakan tangkapan layar langsung (real screenshot) dari sistem LOGIC FIA UNIRA yang sedang berjalan.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 2</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 3: BAB 1 - PENGENALAN SISTEM & SPESIFIKASI             -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian I: Panduan Pengguna Mahasiswa</div>
        </div>
      </div>
      <div class="header-badge">BAB 1 - PENDAHULUAN</div>
    </div>

    <div class="page-content">
      <div class="section-tag">PENGENALAN SISTEM</div>
      <h2 class="section-title">Bab 1: Pengenalan Sistem & Spesifikasi Komputer</h2>
      <div class="section-desc">
        Sistem Uji Kompetensi LOGIC (Leadership, Governance, Innovation, & Connectivity) adalah platform ujian berbasis komputer (Computer Adaptive & Assisted Test) modern yang dikembangkan secara mandiri untuk mendukung standarisasi asesmen di Fakultas Ilmu Administrasi Universitas Madura.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Arsitektur Modern:</strong> Menggunakan backend Fastify performa tinggi dan antarmuka responsif React TypeScript yang ringan dan cepat diakses melalui jaringan intranet lab maupun internet.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Keamanan Berlapis (Anti-Cheat Engine):</strong> Dilengkapi deteksi layar penuh wajib (fullscreen lock), pencegahan klik kanan, proteksi pintasan keyboard (copy/paste), dan audit trail log pelanggaran.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Penerbitan Sertifikat Instan:</strong> Nilai asesmen langsung dihitung secara otomatis dan sertifikat digital berkode QR verifikasi resmi dapat langsung diunduh oleh peserta yang telah tuntas.</div>
        </div>
      </div>

      <div style="font-size: 11px; font-weight: 800; color: #1e1b4b; margin: 4px 0 2px 0;">Spesifikasi Minimum Perangkat Peserta:</div>
      <table class="spec-table">
        <tr>
          <th style="width: 30%;">Komponen</th>
          <th style="width: 35%;">Spesifikasi Minimum</th>
          <th style="width: 35%;">Rekomendasi Terbaik</th>
        </tr>
        <tr>
          <td>Perangkat / Komputer</td>
          <td>PC / Laptop / All-in-One</td>
          <td>PC Laboratorium LOGIC FIA</td>
        </tr>
        <tr>
          <td>Aplikasi Browser</td>
          <td>Google Chrome v100+ / MS Edge</td>
          <td><strong>Google Chrome Versi Terbaru</strong></td>
        </tr>
        <tr>
          <td>Resolusi Layar</td>
          <td>1366 x 768 piksel</td>
          <td>1920 x 1080 piksel (Full HD)</td>
        </tr>
        <tr>
          <td>Koneksi Jaringan</td>
          <td>LAN / WiFi Stabil (Min. 5 Mbps)</td>
          <td>Kabel LAN Laboratorium (100 Mbps)</td>
        </tr>
      </table>

      <div class="callout-box">
        <span class="callout-icon">⚠️</span>
        <div class="callout-text">
          <strong>Perhatian Penting:</strong> Sangat disarankan menonaktifkan ekstensi pihak ketiga (seperti translation otomatis atau ad-blocker) sebelum memulai ujian agar tidak mengganggu sistem keamanan fullscreen browser.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 3</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 4: BAB 2 - BERANDA UTAMA & EKSPLORASI JADWAL           -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian I: Panduan Pengguna Mahasiswa</div>
        </div>
      </div>
      <div class="header-badge">BAB 2 - BERANDA & JADWAL</div>
    </div>

    <div class="page-content">
      <div class="section-tag">PORTAL PUBLIK</div>
      <h2 class="section-title">Bab 2: Beranda Utama & Eksplorasi Jadwal Sesi</h2>
      <div class="section-desc">
        Halaman Beranda Utama dapat diakses bebas oleh mahasiswa dan publik tanpa perlu login terlebih dahulu untuk melihat informasi umum, pengumuman lab, dan jadwal asesmen yang sedang dibuka.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Membuka Portal:</strong> Jalankan browser Google Chrome dan ketik alamat: <code>http://localhost:5173/</code> pada address bar.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Melihat Jadwal:</strong> Klik menu <strong>"Jadwal Ujian"</strong> pada navbar atas untuk mengecek kalender sesi asesmen, kuota kursi yang tersedia, waktu pelaksanaan, serta ruang laboratorium.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Tombol Masuk:</strong> Klik tombol merah <strong>"Masuk / Login"</strong> di pojok kanan atas untuk menuju formulir login peserta.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/explore - Katalog Jadwal Asesmen Terbuka</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgExplore}" alt="Eksplorasi Jadwal Asesmen">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">💡</span>
        <div class="callout-text">
          <strong>Informasi Jadwal:</strong> Pastikan Anda memeriksa tanggal pelaksanaan dan jam mulai ujian dengan teliti. Sesi yang telah ditutup atau kuotanya penuh akan otomatis ditandai oleh sistem.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 4</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 5: BAB 3 - AUTENTIKASI & LOGIN AKUN MAHASISWA          -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian I: Panduan Pengguna Mahasiswa</div>
        </div>
      </div>
      <div class="header-badge">BAB 3 - AUTENTIKASI</div>
    </div>

    <div class="page-content">
      <div class="section-tag">AKSES AKUN</div>
      <h2 class="section-title">Bab 3: Autentikasi & Login Mahasiswa</h2>
      <div class="section-desc">
        Untuk memulai asesmen atau mengunduh sertifikat hasil ujian, seluruh peserta wajib melakukan autentikasi menggunakan akun resmi yang telah didaftarkan oleh administrator lab.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Buka menu <strong>Login</strong> pada navigasi atas atau langsung ke <code>http://localhost:5173/login</code>.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text">Pada kolom <strong>Username / Email / NIM</strong>, masukkan Nomor Induk Mahasiswa atau email kampus yang telah terdaftar.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text">Pada kolom <strong>Password</strong>, masukkan kata sandi Anda. Anda dapat mengklik ikon mata untuk memastikan sandi yang diketik telah benar.</div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-text">Klik tombol ungu <strong>"Masuk ke Portal Ujian"</strong>. Sistem akan memvalidasi kredensial dan mengarahkan Anda ke Dasbor Mahasiswa.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/login - Layar Masuk Mahasiswa & Pengawas</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgLogin}" alt="Halaman Login Sistem">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">🔒</span>
        <div class="callout-text">
          <strong>Kendala Login?</strong> Jika muncul notifikasi "Kredensial tidak valid", periksa kembali penulisan huruf kapital pada kata sandi Anda atau segera laporkan ke tim teknis lab di meja helpdesk.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 5</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 6: BAB 4 - DASHBOARD MAHASISWA & CEK STATUS SESI       -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian I: Panduan Pengguna Mahasiswa</div>
        </div>
      </div>
      <div class="header-badge">BAB 4 - DASBOR PESERTA</div>
    </div>

    <div class="page-content">
      <div class="section-tag">AREA MAHASISWA</div>
      <h2 class="section-title">Bab 4: Dasbor Mahasiswa & Status Sesi Asesmen</h2>
      <div class="section-desc">
        Setelah berhasil masuk, Anda akan disambut di halaman Dasbor Mahasiswa. Di halaman ini Anda dapat memantau status sesi yang sedang Anda ikuti, melihat riwayat nilai, dan mengakses tombol ujian.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Kartu Identitas Peserta:</strong> Memuat nama lengkap Anda, NIM, Program Studi, dan status verifikasi akun.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Kartu Jadwal Aktif:</strong> Menampilkan nama paket soal, jadwal pelaksanaan hari ini, dan status sesi (<em>"Belum Dimulai"</em>, <em>"Sedang Berlangsung"</em>, atau <em>"Selesai"</em>).</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Tombol "Mulai Asesmen":</strong> Tombol ini akan otomatis berwarna hijau aktif apabila waktu ujian telah tiba dan pengawas telah membuka sesi di ruang lab.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/dashboard - Halaman Dasbor Mahasiswa</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgStudentDash}" alt="Dasbor Mahasiswa LOGIC">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">💡</span>
        <div class="callout-text">
          <strong>Perhatian Waktu:</strong> Hadirlah di laboratorium minimal 15 menit sebelum sesi dimulai. Apabila tombol ujian belum aktif, segarkan (refresh) halaman setelah ada aba-aba dari pengawas.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 6</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 7: BAB 5 - TATA TERTIB & PAKTA INTEGRITAS              -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian I: Panduan Pengguna Mahasiswa</div>
        </div>
      </div>
      <div class="header-badge">BAB 5 - PETUNJUK & PAKTA</div>
    </div>

    <div class="page-content">
      <div class="section-tag">PETUNJUK PELAKSANAAN</div>
      <h2 class="section-title">Bab 5: Petunjuk Ujian & Pakta Integritas Digital</h2>
      <div class="section-desc">
        Sebelum memasuki ruang pengerjaan soal, setiap mahasiswa diwajibkan membaca tata tertib dan menandatangani pakta integritas digital sebagai bukti komitmen kejujuran akademik.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Baca Tata Tertib:</strong> Pelajari aturan waktu ujian, larangan membuka tab browser lain, larangan membawa kalkulator/alat bantu, dan larangan berdiskusi.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Verifikasi Kesiapan:</strong> Pastikan perangkat terhubung internet dengan stabil dan tidak ada aplikasi pihak ketiga yang berjalan di latar belakang.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Centang Pernyataan:</strong> Klik kotak centang <em>"Saya telah membaca dan menyetujui seluruh tata tertib ujian di atas"</em>.</div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-text"><strong>Masuk Ruang Ujian:</strong> Klik tombol hijau <strong>"Mulai Asesmen Sekarang"</strong>. Browser akan otomatis meminta beralih ke mode Fullscreen.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/instructions - Tata Tertib & Pakta Integritas</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgInstructions}" alt="Petunjuk Ujian & Pakta Integritas">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">⚠️</span>
        <div class="callout-text">
          <strong>Peringatan Sistem:</strong> Menutup paksa browser atau menekan tombol keluar fullscreen berulang kali akan dicatat oleh sistem audit sebagai indikasi kecurangan dan dapat mendiskualifikasi ujian Anda.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 7</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 8: BAB 6 - RUANG UJIAN DIGITAL & ANTI-CHEAT            -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian I: Panduan Pengguna Mahasiswa</div>
        </div>
      </div>
      <div class="header-badge">BAB 6 - RUANG UJIAN</div>
    </div>

    <div class="page-content">
      <div class="section-tag">LEMBAR UJIAN DIGITAL</div>
      <h2 class="section-title">Bab 6: Ruang Ujian Digital (CAT/CBT) & Navigasi Soal</h2>
      <div class="section-desc">
        Halaman Ruang Ujian dirancang intuitif, bebas gangguan (distraction-free), dan secara otomatis menyimpan setiap jawaban Anda ke server secara langsung (real-time autosave).
      </div>

      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; margin-bottom: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 6px;">
          <div>
            <span style="font-size: 11.5px; font-weight: 800; color: #4c1d95;">UJIAN KOMPETENSI ADMINISTRASI PUBLIK</span>
            <div style="font-size: 9px; color: #64748b;">Subtes: Kepemimpinan & Inovasi Sektor Publik</div>
          </div>
          <div style="background: #dc2626; color: white; padding: 3px 8px; border-radius: 5px; font-size: 11px; font-weight: 800; letter-spacing: 1px;">
            ⏱️ 00:44:18 SISA WAKTU
          </div>
        </div>

        <div style="font-size: 10.5px; font-weight: 700; color: #1e293b; margin-bottom: 4px;">
          Soal No. 1 dari 50:
        </div>
        <div style="font-size: 10px; line-height: 1.45; color: #334155; margin-bottom: 8px;">
          Dalam kerangka <em>Good Governance</em> di era digital, salah satu pilar utama yang mendorong transparansi kebijakan anggaran publik kepada masyarakat luas adalah...
        </div>

        <div style="display: flex; flex-direction: column; gap: 4px; font-size: 9.5px; margin-bottom: 8px;">
          <div style="background: #ffffff; border: 1.5px solid #6d28d9; padding: 5px 8px; border-radius: 4px; color: #4c1d95; font-weight: 600;">
            🔘 A. Keterbukaan Data Publik melalui Portal Satu Data (Open Government Data)
          </div>
          <div style="background: #ffffff; border: 1px solid #cbd5e1; padding: 5px 8px; border-radius: 4px; color: #475569;">
            ⚪ B. Sentralisasi seluruh dokumen perencanaan hanya pada badan pengawas internal
          </div>
          <div style="background: #ffffff; border: 1px solid #cbd5e1; padding: 5px 8px; border-radius: 4px; color: #475569;">
            ⚪ C. Pembatasan akses informasi terkait pengadaan barang dan jasa pemerintah
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #e2e8f0; padding-top: 6px;">
          <button style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 3px 8px; border-radius: 4px; font-size: 9px; font-weight: 700;">⬅️ Sebelumnya</button>
          <button style="background: #fef08a; border: 1px solid #fde047; padding: 3px 8px; border-radius: 4px; font-size: 9px; font-weight: 700; color: #854d0e;">⚠️ Ragu-Ragu</button>
          <button style="background: #6d28d9; border: none; padding: 3px 10px; border-radius: 4px; font-size: 9px; font-weight: 700; color: white;">Selanjutnya ➡️</button>
        </div>
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Indikator Warna Soal:</strong> <span style="color: #16a34a; font-weight: 700;">Hijau</span> menandakan soal telah terjawab, <span style="color: #ca8a04; font-weight: 700;">Kuning</span> menandakan ragu-ragu, dan <span style="color: #64748b; font-weight: 700;">Abu-abu</span> menandakan belum terjawab.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Menyelesaikan Ujian:</strong> Setelah seluruh nomor terjawab dan diperiksa kembali, klik tombol merah <strong>"Selesaikan Ujian"</strong> di pojok kanan bawah. Konfirmasikan dialog akhir untuk mengunci nilai Anda.</div>
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">💡</span>
        <div class="callout-text">
          <strong>Otomatisasi Server:</strong> Apabila penghitung waktu (timer) habis sebelum Anda menekan tombol selesai, sistem akan secara otomatis menyimpan dan mengumpulkan seluruh jawaban terakhir Anda tanpa ada data yang hilang.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 8</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 9: BAB 7 - SERTIFIKAT DIGITAL & VERIFIKASI QR CODE     -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian I: Panduan Pengguna Mahasiswa</div>
        </div>
      </div>
      <div class="header-badge">BAB 7 - SERTIFIKAT</div>
    </div>

    <div class="page-content">
      <div class="section-tag">DOKUMEN RESMI</div>
      <h2 class="section-title">Bab 7: Sertifikat Digital Resmi & Verifikasi QR Code</h2>
      <div class="section-desc">
        Mahasiswa yang telah menyelesaikan asesmen dapat langsung melihat riwayat capaian nilai dan mengunduh Sertifikat Digital Resmi berformat PDF berstandar cetak dengan kode verifikasi QR.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Buka menu <strong>"Sertifikat Saya"</strong> pada navigasi atas atau menu samping dasbor.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text">Pilih asesmen yang telah selesai, lalu klik tombol biru <strong>"Lihat Sertifikat"</strong> atau <strong>"Download PDF"</strong>.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Verifikasi Keaslian Dokumen:</strong> Pihak ketiga atau instansi luar dapat memindai QR code pada sertifikat menggunakan kamera smartphone untuk membuka portal publik <code>/verify</code> dan memastikan keabsahan dokumen.</div>
        </div>
      </div>

      <div class="two-cols">
        <div class="mockup-window">
          <div class="mockup-bar">
            <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
            <div class="mockup-url">http://localhost:5173/certificates - Sertifikat Digital</div>
          </div>
          <div class="mockup-img-wrap">
            <img class="mockup-img" src="${imgCertTemplate}" alt="Template Sertifikat Resmi LOGIC">
          </div>
        </div>

        <div class="mockup-window">
          <div class="mockup-bar">
            <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
            <div class="mockup-url">http://localhost:5173/verify - Portal Verifikasi Publik</div>
          </div>
          <div class="mockup-img-wrap">
            <img class="mockup-img" src="${imgVerify}" alt="Verifikasi Keaslian Sertifikat">
          </div>
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">⭐</span>
        <div class="callout-text">
          <strong>Legalisasi Dokumen:</strong> Sertifikat ini ditandatangani secara digital oleh Kepala Laboratorium LOGIC FIA UNIRA (Dr. Abdurahman, S. Sos., M. PSDM) dan diakui sebagai Surat Keterangan Pendamping Ijazah (SKPI).
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 9</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 10: BAB 8 - PROFIL AKUN & KEAMANAN SANDI               -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian I: Panduan Pengguna Mahasiswa</div>
        </div>
      </div>
      <div class="header-badge">BAB 8 - PROFIL AKUN</div>
    </div>

    <div class="page-content">
      <div class="section-tag">PENGATURAN PENGGUNA</div>
      <h2 class="section-title">Bab 8: Profil Akun & Keamanan Kata Sandi</h2>
      <div class="section-desc">
        Untuk memastikan akurasi data pada sertifikat kelulusan, peserta dianjurkan memeriksa profil pribadi dan memperbarui kata sandi secara berkala.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Klik foto profil atau nama Anda di sudut kanan atas, lalu pilih menu <strong>"Profil Saya"</strong> atau akses <code>http://localhost:5173/profile</code>.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Cek Penulisan Nama:</strong> Pastikan ejaan Nama Lengkap dan Nomor Induk Mahasiswa (NIM) sesuai dengan identitas KTP/KTM karena nama ini yang akan tercetak di sertifikat resmi.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Ganti Password:</strong> Masukkan password saat ini, lalu masukkan password baru minimal 8 karakter (kombinasi huruf dan angka), lalu klik <strong>"Simpan Perubahan"</strong>.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/profile - Pengaturan Profil & Kata Sandi</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgProfile}" alt="Profil Akun Mahasiswa">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">🔒</span>
        <div class="callout-text">
          <strong>Jaga Kerahasiaan:</strong> Jangan pernah memberikan kata sandi akun Anda kepada orang lain. Setiap riwayat pengerjaan soal dan login terekam otomatis pada log sistem audit.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 10</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 11: BAB 9 - DASHBOARD ADMINISTRATOR & METRIK           -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian II: Panduan Pengelola / Administrator</div>
        </div>
      </div>
      <div class="header-badge">BAB 9 - DASBOR ADMIN</div>
    </div>

    <div class="page-content">
      <div class="section-tag">PANEL PENGELOLA</div>
      <h2 class="section-title">Bab 9: Dashboard Administrator & Monitoring Real-Time</h2>
      <div class="section-desc">
        Panel Administrator merupakan pusat kendali sistem untuk pengawas ruangan, dosen pembina, dan kepala laboratorium dalam memantau jalannya asesmen secara menyeluruh.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Akses Dasbor Admin:</strong> Masuk menggunakan akun berhak akses administrator melalui <code>http://localhost:5173/admin/dashboard</code>.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>4 Kartu Metrik Utama:</strong> Memantau secara live total mahasiswa terdaftar, sesi ujian yang sedang aktif, ketersediaan bank soal, dan rasio tingkat kelulusan.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Pintasan Cepat (Quick Actions):</strong> Tersedia tombol pintas untuk langsung menambah jadwal sesi baru, mengunggah bank soal, atau mencetak rekapitulasi nilai.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/admin/dashboard - Monitoring Sesi & Metrik Ujian</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgAdminDash}" alt="Dasbor Utama Administrator">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">💡</span>
        <div class="callout-text">
          <strong>Hak Akses:</strong> Hanya akun ber-role <code>admin</code> atau <code>superadmin</code> yang dapat mengakses modul administrator. Sistem akan otomatis memblokir akses pengguna non-otoritas.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 11</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 12: BAB 10 - MANAJEMEN BANK SOAL & SUBTES              -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian II: Panduan Pengelola / Administrator</div>
        </div>
      </div>
      <div class="header-badge">BAB 10 - BANK SOAL</div>
    </div>

    <div class="page-content">
      <div class="section-tag">KONTEN ASESMEN</div>
      <h2 class="section-title">Bab 10: Manajemen Bank Soal & Subtes Kompetensi</h2>
      <div class="section-desc">
        Modul Bank Soal memudahkan tim dosen penguji dalam menyusun pertanyaan, mengelompokkan materi ke dalam subtes kompetensi, serta menetapkan bobot penilaian.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Buka menu <strong>"Bank Soal"</strong> pada sidebar navigasi admin (<code>/admin/questions</code>).</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Membuat Subtes Baru:</strong> Tentukan kategori kompetensi (misalnya: <em>Kepemimpinan Sektor Publik, Kebijakan Daerah, Tata Kelola Digital</em>).</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Input Pertanyaan:</strong> Klik <strong>"+ Tambah Soal"</strong>, ketik teks soal, opsi jawaban (A, B, C, D, E), tandai kunci jawaban benar, dan tentukan bobot nilai (poin).</div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-text"><strong>Filter & Pencarian:</strong> Gunakan kolom filter untuk mencari butir soal berdasarkan kata kunci atau tingkat kesulitan (Mudah, Sedang, Sulit).</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/admin/questions - Manajemen Bank Soal & Subtes</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgAdminQuestions}" alt="Bank Soal Administrator">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">💡</span>
        <div class="callout-text">
          <strong>Tip Pembahasan:</strong> Anda juga dapat menambahkan kolom penjelasan atau pembahasan pada setiap soal untuk keperluan evaluasi bimbingan pasca-ujian.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 12</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 13: BAB 11 - KONFIGURASI PAKET UJIAN & WAKTU           -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian II: Panduan Pengelola / Administrator</div>
        </div>
      </div>
      <div class="header-badge">BAB 11 - PAKET UJIAN</div>
    </div>

    <div class="page-content">
      <div class="section-tag">KONFIGURASI ASESMEN</div>
      <h2 class="section-title">Bab 11: Konfigurasi Paket Ujian & Durasi Pengerjaan</h2>
      <div class="section-desc">
        Paket Ujian berfungsi menggabungkan beberapa subtes soal menjadi satu kesatuan bundel ujian dengan durasi waktu, passing grade, dan aturan pengacakan nomor.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Buka menu <strong>"Paket Ujian"</strong> pada sidebar (<code>/admin/exams</code>).</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text">Klik tombol <strong>"+ Buat Paket Ujian"</strong>, isi Nama Paket (contoh: <em>"Uji Kompetensi Dasar LOGIC 2026"</em>) dan deskripsi singkat.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Tentukan Durasi & Passing Grade:</strong> Atur durasi pengerjaan dalam menit (misal: 60 menit) dan batas minimal nilai kelulusan (misal: 70 poin).</div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-text"><strong>Opsi Acak Soal:</strong> Aktifkan <em>"Randomize Questions"</em> agar urutan soal dan opsi jawaban teracak secara berbeda bagi tiap mahasiswa.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/admin/exams - Pengaturan Paket Ujian & Waktu</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgAdminExams}" alt="Konfigurasi Paket Ujian">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">💡</span>
        <div class="callout-text">
          <strong>Modular & Fleksibel:</strong> Satu subtes dapat digunakan berulang pada paket ujian yang berbeda tanpa perlu mengetik ulang soal dari awal.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 13</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 14: BAB 12 - PUSAT KONTROL JADWAL (SESI AKTIF TERATAS) -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian II: Panduan Pengelola / Administrator</div>
        </div>
      </div>
      <div class="header-badge">BAB 12 - PUSAT JADWAL</div>
    </div>

    <div class="page-content">
      <div class="section-tag">KONTROL SESI UJIAN</div>
      <h2 class="section-title">Bab 12: Pusat Kontrol Jadwal Sesi (Prioritas Sesi Aktif)</h2>
      <div class="section-desc">
        Modul Jadwal Sesi merupakan pusat operasional pengawas pada hari pelaksanaan ujian untuk membuka pintu masuk asesmen, mengatur kuota kursi lab, dan memantau sesi yang sedang berjalan.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Buka menu <strong>"Pusat Kontrol Jadwal"</strong> melalui <code>http://localhost:5173/admin/schedules</code>.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Prioritas Sesi Baru & Aktif:</strong> Sesi yang baru dibuat atau sedang berlangsung otomatis diposisikan di paling atas halaman agar pengawas langsung dapat mengakses tombol kontrol tanpa perlu mencari.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Tombol Kontrol Pengawas:</strong> Klik <strong>"Mulai Sesi"</strong> saat waktu ujian tiba agar mahasiswa dapat mengakses soal. Tersedia tombol <strong>"Jeda"</strong> dan <strong>"Tutup Sesi"</strong> untuk mengakhiri pelaksanaan.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/admin/schedules - Pusat Kontrol Sesi & Prioritas Jadwal</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgAdminSchedules}" alt="Pusat Kontrol Jadwal Sesi">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">⭐</span>
        <div class="callout-text">
          <strong>Fitur Unggulan:</strong> Tampilan urutan prioritas teratas memudahkan pengawas lab mengoperasikan banyak sesi bergantian dalam satu hari tanpa risiko tertukar jadwal.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 14</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 15: BAB 13 - EVALUASI NILAI & CETAK BERITA ACARA (BAP) -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian II: Panduan Pengelola / Administrator</div>
        </div>
      </div>
      <div class="header-badge">BAB 13 - EVALUASI NILAI</div>
    </div>

    <div class="page-content">
      <div class="section-tag">PELAPORAN & AKREDITASI</div>
      <h2 class="section-title">Bab 13: Evaluasi Nilai Peserta & Cetak Berita Acara (BAP)</h2>
      <div class="section-desc">
        Setelah sesi berakhir, seluruh nilai peserta terekam secara otomatis. Administrator dapat memfilter kelulusan, mengekspor data ke Excel, serta mencetak Berita Acara Pelaksanaan (BAP) resmi.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Buka menu <strong>"Hasil & Evaluasi"</strong> melalui <code>http://localhost:5173/admin/results</code>.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Filter & Analisis Data:</strong> Saring data berdasarkan Tanggal Sesi, Paket Ujian, atau status kelulusan (Lulus / Remidi).</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Export Excel & CSV:</strong> Klik tombol hijau <strong>"Export Data"</strong> untuk mengunduh rekapitulasi nilai lengkap untuk arsip akademik program studi.</div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-text"><strong>Cetak Dokumen BAP PDF:</strong> Klik tombol merah <strong>"Cetak BAP PDF"</strong> untuk mengunduh Berita Acara Pelaksanaan resmi berstempel dan bertanda tangan.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/admin/results - Evaluasi Nilai & Laporan Resmi BAP</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgAdminResults}" alt="Hasil Asesmen & Evaluasi Nilai">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">📋</span>
        <div class="callout-text">
          <strong>Dokumen Akreditasi:</strong> Dokumen BAP yang diterbitkan oleh sistem LOGIC memuat daftar hadir peserta, jam mulai, jam selesai, nilai rata-rata, dan catatan pengawas ruangan.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 15</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 16: BAB 14 - PENGATURAN SERVER, SMTP & SERTIFIKAT      -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian II: Panduan Pengelola / Administrator</div>
        </div>
      </div>
      <div class="header-badge">BAB 14 - SISTEM SERVER</div>
    </div>

    <div class="page-content">
      <div class="section-tag">KONFIGURASI SISTEM</div>
      <h2 class="section-title">Bab 14: Pengaturan Server, SMTP Email & Sertifikat</h2>
      <div class="section-desc">
        Halaman Pengaturan Server digunakan oleh administrator utama untuk mengonfigurasi identitas kelembagaan, kredensial server email otomatis, dan penandatangan sertifikat resmi.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Buka menu <strong>"Pengaturan Sistem"</strong> melalui <code>http://localhost:5173/admin/settings</code>.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Identitas Laboratorium:</strong> Sesuaikan nama fakultas, universitas, alamat resmi kampus, dan logo sistem LOGIC.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Konfigurasi SMTP Email:</strong> Masukkan kredensial host SMTP (misal: Google Workspace atau mail server kampus) untuk pengiriman notifikasi nilai dan bukti pendaftaran.</div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-text"><strong>Template Sertifikat:</strong> Tentukan nomor surat keputusan, nama pejabat penandatangan (Dr. Abdurahman, S. Sos., M. PSDM), serta format penomoran sertifikat digital.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/admin/settings - Konfigurasi Server & Desain Dokumen</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgAdminSettings}" alt="Pengaturan Server Sistem">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">⚙️</span>
        <div class="callout-text">
          <strong>Uji Koneksi SMTP:</strong> Gunakan tombol "Tes Kirim Email" sebelum menyimpan pengaturan untuk memastikan server dapat mengirimkan notifikasi ke email mahasiswa tanpa hambatan.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 16</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 17: BAB 15 - LOG AUDIT FORENSIK KEAMANAN               -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian II: Panduan Pengelola / Administrator</div>
        </div>
      </div>
      <div class="header-badge">BAB 15 - AUDIT LOG</div>
    </div>

    <div class="page-content">
      <div class="section-tag">AUDIT TRAIL FORENSIK</div>
      <h2 class="section-title">Bab 15: Log Jejak Audit Keamanan Sistem (Audit Trail)</h2>
      <div class="section-desc">
        Integritas data ujian dilindungi oleh modul Audit Trail yang mencatat seluruh jejak digital pengguna secara terperinci (siapa melakukan apa, kapan, dan dari perangkat mana).
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text">Buka menu <strong>"Log Aktivitas"</strong> melalui <code>http://localhost:5173/admin/activity-log</code>.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Parameter Rekaman:</strong> Setiap aktivitas mencatat timestamp presisi, alamat IP peserta/admin, User Agent browser, jenis aksi (login, jawab soal, submit, ubah konfigurasi), dan status respons.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Deteksi Upaya Pelanggaran:</strong> Aksi mencurigakan seperti percobaan akses menu terlarang atau klik keluar halaman fullscreen akan disorot berwarna merah untuk memudahkan investigasi pengawas.</div>
        </div>
      </div>

      <div class="mockup-window">
        <div class="mockup-bar">
          <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
          <div class="mockup-url">http://localhost:5173/admin/activity-log - Log Jejak Audit Keamanan</div>
        </div>
        <div class="mockup-img-wrap">
          <img class="mockup-img" src="${imgAdminLogs}" alt="Log Aktivitas Sistem">
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">🛡️</span>
        <div class="callout-text">
          <strong>Immutability:</strong> Seluruh catatan pada Audit Log bersifat permanen dan tidak dapat diedit atau dihapus oleh siapapun guna menjamin keaslian data bila terjadi sanggahan nilai.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 17</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 18: BAB 16 - RISET LAB SPSS, NVIVO & SKRIPSI           -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian II: Panduan Pengelola / Administrator</div>
        </div>
      </div>
      <div class="header-badge">BAB 16 - LAYANAN RISET</div>
    </div>

    <div class="page-content">
      <div class="section-tag">LAYANAN PENELITIAN</div>
      <h2 class="section-title">Bab 16: Layanan Riset Lab (SPSS, NVivo & Skripsi)</h2>
      <div class="section-desc">
        Selain sebagai platform ujian CAT, Laboratorium LOGIC FIA UNIRA memfasilitasi pendampingan riset metodologi kuantitatif (SPSS), analisis kualitatif (NVivo), serta pengarsipan naskah skripsi mahasiswa.
      </div>

      <div class="steps-container">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Layanan Praktikum SPSS:</strong> Akses <code>/admin/spss</code> untuk memvalidasi pendaftaran praktikum olah data statistik, regresi linier, dan uji validitas-reliabilitas mahasiswa.</div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Layanan Analisis NVivo:</strong> Akses <code>/admin/nvivo</code> untuk pelatihan coding data wawancara, focus group discussion, dan visualisasi kualitatif.</div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Repositori Skripsi FIA:</strong> Akses <code>/admin/theses</code> untuk mengelola repositori digital judul skripsi dan karya ilmiah mahasiswa guna mencegah duplikasi topik penelitian.</div>
        </div>
      </div>

      <div class="two-cols">
        <div class="mockup-window">
          <div class="mockup-bar">
            <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
            <div class="mockup-url">http://localhost:5173/admin/theses - Repositori Skripsi Mahasiswa</div>
          </div>
          <div class="mockup-img-wrap">
            <img class="mockup-img" src="${imgAdminTheses}" alt="Repositori Skripsi FIA">
          </div>
        </div>

        <div class="mockup-window">
          <div class="mockup-bar">
            <div class="mockup-dots"><div class="dot dot-red"></div><div class="dot dot-yellow"></div><div class="dot dot-green"></div></div>
            <div class="mockup-url">http://localhost:5173/admin/spss - Manajemen Riset SPSS & NVivo</div>
          </div>
          <div class="mockup-img-wrap">
            <img class="mockup-img" src="${imgAdminSpss}" alt="Layanan SPSS & NVivo">
          </div>
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">📚</span>
        <div class="callout-text">
          <strong>Sinergi Tridharma:</strong> Fasilitas ini mendukung peningkatan kualitas publikasi skripsi dan jurnal ilmiah civitas akademika Fakultas Ilmu Administrasi Universitas Madura.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 18</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 19: BAB 17 - FAQ & SOLUSI KENDALA TEKNIS               -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Bagian III: Tanya Jawab & Kendala Teknis</div>
        </div>
      </div>
      <div class="header-badge">BAB 17 - FAQ & PANDUAN</div>
    </div>

    <div class="page-content">
      <div class="section-tag">TROUBLESHOOTING</div>
      <h2 class="section-title">Bab 17: Tanya Jawab (FAQ) & Solusi Kendala Teknis</h2>
      <div class="section-desc">
        Panduan cepat penanganan situasi darurat dan kendala yang kerap dijumpai peserta di ruang ujian laboratorium beserta langkah penyelesaian praktisnya.
      </div>

      <div style="display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px;">
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 7px 10px;">
          <div style="font-size: 10px; font-weight: 800; color: #4c1d95; margin-bottom: 2px;">
            ❓ 1. Bagaimana jika koneksi internet terputus mendadak saat ujian sedang berlangsung?
          </div>
          <div style="font-size: 9.5px; color: #475569; line-height: 1.4;">
            <strong>Solusi:</strong> Tetap tenang dan jangan menutup jendela browser. Setiap jawaban Anda telah tersimpan otomatis di server. Setelah koneksi LAN/WiFi menyala kembali, muat ulang (refresh) halaman F5 dan klik "Lanjutkan Ujian".
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 7px 10px;">
          <div style="font-size: 10px; font-weight: 800; color: #4c1d95; margin-bottom: 2px;">
            ❓ 2. Mengapa muncul peringatan "Browser Keluar dari Mode Fullscreen"?
          </div>
          <div style="font-size: 9.5px; color: #475569; line-height: 1.4;">
            <strong>Solusi:</strong> Peringatan ini muncul bila tombol Esc tertekan atau ada jendela notifikasi aplikasi lain yang muncul. Segera klik tombol "Kembali ke Fullscreen" untuk melanjutkan pengerjaan soal.
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 7px 10px;">
          <div style="font-size: 10px; font-weight: 800; color: #4c1d95; margin-bottom: 2px;">
            ❓ 3. Apakah peserta dapat mengubah pilihan jawaban yang telah dipilih sebelumnya?
          </div>
          <div style="font-size: 9.5px; color: #475569; line-height: 1.4;">
            <strong>Solusi:</strong> Ya, selama sisa waktu ujian masih ada, peserta bebas mengklik nomor pada palet navigasi dan mengganti opsi jawaban atau menghapus tanda ragu-ragu.
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 7px 10px;">
          <div style="font-size: 10px; font-weight: 800; color: #4c1d95; margin-bottom: 2px;">
            ❓ 4. Nilai telah selesai namun tombol unduh sertifikat belum aktif?
          </div>
          <div style="font-size: 9.5px; color: #475569; line-height: 1.4;">
            <strong>Solusi:</strong> Sertifikat diterbitkan bila nilai Anda mencapai Passing Grade (ambang batas kelulusan). Bila belum mencapai ambang batas, hubungi pengawas untuk jadwal remedial.
          </div>
        </div>
      </div>

      <div class="callout-box">
        <span class="callout-icon">🚨</span>
        <div class="callout-text">
          <strong>Prosedur Darurat:</strong> Bila terjadi kendala listrik padam atau komputer mati total, hubungi pengawas ruangan agar sesi Anda dijeda sementara dan dapat dilanjutkan di PC pengganti dengan sisa waktu yang utuh.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 19</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 20: PENUTUP, KONTAK RESMI & PENGESAHAN                -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-main-title">MANUAL <span>BOOK</span> • SISTEM LOGIC FIA UNIRA</div>
          <div class="header-sub-title">Penutup & Layanan Bantuan Resmi</div>
        </div>
      </div>
      <div class="header-badge">HALAMAN PENUTUP</div>
    </div>

    <div class="page-content">
      <div class="section-tag">INFORMASI & KONTAK</div>
      <h2 class="section-title">Pusat Layanan Bantuan & Lembar Pengesahan</h2>
      <div class="section-desc">
        Laboratorium LOGIC senantiasa berkomitmen mendampingi seluruh proses evaluasi akademik. Apabila Anda membutuhkan bimbingan teknis lebih lanjut, silakan menghubungi sekretariat laboratorium kami.
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
        <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px;">
          <div style="font-size: 10.5px; font-weight: 800; color: #4c1d95; margin-bottom: 6px;">
            🏢 Alamat Gedung Laboratorium:
          </div>
          <div style="font-size: 9.5px; color: #334155; line-height: 1.45;">
            <strong>Laboratorium LOGIC FIA UNIRA</strong><br>
            Gedung Fakultas Ilmu Administrasi Lantai 2<br>
            Universitas Madura, Jl. Raya Panglegur No. 3,5<br>
            Kabupaten Pamekasan, Madura - Jawa Timur 69371
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px;">
          <div style="font-size: 10.5px; font-weight: 800; color: #4c1d95; margin-bottom: 6px;">
            📞 Kontak & Layanan Helpdesk:
          </div>
          <div style="font-size: 9.5px; color: #334155; line-height: 1.45;">
            <strong>Jam Operasional:</strong> Senin - Jumat (08.00 - 16.00 WIB)<br>
            <strong>Email Resmi:</strong> logic@unira.ac.id<br>
            <strong>Website:</strong> fia.unira.ac.id<br>
            <strong>Hotline WhatsApp:</strong> +62 821-4099-XXXX (Pusat Bantuan Ujian)
          </div>
        </div>
      </div>

      <div style="margin-top: 6px; border-top: 2px dashed #cbd5e1; padding-top: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; padding: 0 10mm;">
          <div style="text-align: center;">
            <div style="font-size: 9.5px; color: #64748b;">Mengetahui,</div>
            <div style="font-size: 10px; font-weight: 700; color: #1e1b4b; margin-top: 2px;">Tim Pengembang Sistem LOGIC</div>
            <div style="height: 16mm;"></div>
            <div style="font-size: 10px; font-weight: 800; color: #0f172a; border-bottom: 1px solid #0f172a; padding-bottom: 2px; display: inline-block;">
              Tim IT Laboratorium LOGIC
            </div>
            <div style="font-size: 8.5px; color: #64748b; margin-top: 2px;">Divisi Rekayasa Perangkat Lunak</div>
          </div>

          <div style="text-align: center;">
            <div style="font-size: 9.5px; color: #64748b;">Pamekasan, November 2026</div>
            <div style="font-size: 10px; font-weight: 700; color: #1e1b4b; margin-top: 2px;">Kepala Laboratorium LOGIC FIA UNIRA</div>
            <div style="height: 16mm;"></div>
            <div style="font-size: 10px; font-weight: 800; color: #0f172a; border-bottom: 1px solid #0f172a; padding-bottom: 2px; display: inline-block;">
              Dr. Abdurahman, S. Sos., M. PSDM
            </div>
            <div style="font-size: 8.5px; color: #64748b; margin-top: 2px;">NIDN: 0725107501</div>
          </div>
        </div>
      </div>

      <div class="callout-box" style="margin-top: 10px;">
        <span class="callout-icon">⚖️</span>
        <div class="callout-text">
          <strong>Hak Cipta Dilindungi Undang-Undang:</strong> Buku manual ini disusun untuk kepentingan civitas akademika Fakultas Ilmu Administrasi Universitas Madura. Dilarang menggandakan atau menyebarluaskan untuk kepentingan komersial tanpa izin tertulis dari pimpinan laboratorium.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-left">LABORATORIUM LOGIC FIA UNIRA • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-badge">HALAMAN 20</div>
    </div>
  </div>

</body>
</html>
`;

const htmlPath = path.join(ROOT_DIR, 'MANUAL-BOOK-LOGIC.html');
fs.writeFileSync(htmlPath, html, 'utf-8');
console.log(`HTML written to: ${htmlPath} (${html.length} characters)`);

const targetPdfDownloads = 'C:/Users/PC 1/Downloads/MANUAL-BOOK.pdf';
const targetPdfLogic = 'C:/Users/PC 1/Downloads/MANUAL-BOOK-LOGIC.pdf';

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
  console.log(`✅ Success! Generated PDF: ${targetPdfDownloads} (${stats.size} bytes)`);
  
  // Also copy to MANUAL-BOOK-LOGIC.pdf
  fs.copyFileSync(targetPdfDownloads, targetPdfLogic);
  console.log(`✅ Copied to: ${targetPdfLogic}`);
} else {
  console.error('❌ Failed to generate PDF. Stderr:', renderResult.stderr?.toString());
}
