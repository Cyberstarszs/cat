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

console.log('Loading clean assets without any install app banners...');
const imgCoverHome = getBase64Img(path.join(ASSETS_DIR, '01_beranda_utama.png'));
const imgLogin = getBase64Img(path.join(ASSETS_DIR, '02_halaman_login.png'));
const imgExplore = getBase64Img(path.join(ASSETS_DIR, '03_eksplorasi_jadwal.png'));
const imgStudentDash = getBase64Img(path.join(ASSETS_DIR, '04_dashboard_peserta.png'));
const imgInstructions = getBase64Img(path.join(ASSETS_DIR, '05_petunjuk_ujian.png'));
const imgCertificate = getBase64Img(path.join(ASSETS_DIR, '08_sertifikat_digital.png'));
const imgVerify = getBase64Img(path.join(ASSETS_DIR, '09_verifikasi_sertifikat.png'));
const imgLogoLogic = getBase64Img(path.join(PUBLIC_DIR, 'logo-logic.png'));
const imgCertTemplate = getBase64Img(path.join(PUBLIC_DIR, 'referensi_sertifikat.jpg'));

console.log('Building clean & comprehensive Student Manual HTML...');

const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>MANUAL BOOK PESERTA UJIAN - SISTEM LOGIC FIA UNIVERSITAS MADURA</title>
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

  /* ==================== CLEAN MINIMALIST HEADER ==================== */
  .page-header {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 20mm;
    padding: 5mm 18mm 0 18mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1.5px solid #e2e8f0;
    background: #ffffff;
    z-index: 50;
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
  .header-text {
    display: flex;
    flex-direction: column;
  }
  .header-title {
    font-size: 11px;
    font-weight: 800;
    color: #1e1b4b;
    letter-spacing: 0.5px;
  }
  .header-title span {
    color: #6d28d9;
  }
  .header-sub {
    font-size: 8.5px;
    color: #64748b;
    font-weight: 500;
  }
  .header-pill {
    background: #f3e8ff;
    color: #6d28d9;
    padding: 3px 10px;
    border-radius: 9999px;
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.3px;
  }

  /* ==================== CLEAN MINIMALIST FOOTER ==================== */
  .page-footer {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 15mm;
    padding: 0 18mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid #f1f5f9;
    background: #ffffff;
    z-index: 50;
  }
  .footer-inst {
    font-size: 8.5px;
    color: #64748b;
    font-weight: 500;
  }
  .footer-inst strong {
    color: #4c1d95;
    font-weight: 700;
  }
  .footer-page-pill {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    padding: 3px 10px;
    border-radius: 9999px;
    font-size: 9px;
    font-weight: 700;
    color: #475569;
  }

  /* ==================== CONTENT CONTAINER ==================== */
  .page-content {
    position: absolute;
    top: 20mm;
    bottom: 15mm;
    left: 18mm;
    right: 18mm;
    padding-top: 6mm;
    padding-bottom: 2mm;
    display: flex;
    flex-direction: column;
  }

  /* Headings & Texts */
  .step-badge-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    align-self: flex-start;
    padding: 3px 10px;
    border-radius: 6px;
    background: #ede9fe;
    color: #5b21b6;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    margin-bottom: 4px;
  }
  .step-heading {
    font-size: 18px;
    font-weight: 800;
    color: #0f172a;
    margin: 0 0 6px 0;
    line-height: 1.3;
  }
  .step-lead {
    font-size: 11px;
    color: #475569;
    line-height: 1.5;
    margin: 0 0 10px 0;
  }

  /* Simple Action Steps List */
  .action-steps {
    display: flex;
    flex-direction: column;
    gap: 7px;
    margin-bottom: 10px;
  }
  .action-item {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    font-size: 10.5px;
    line-height: 1.45;
    color: #334155;
  }
  .action-badge {
    flex-shrink: 0;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #6d28d9;
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    font-weight: 800;
    margin-top: 1px;
  }
  .action-text strong {
    color: #0f172a;
  }
  .action-text code {
    background: #f1f5f9;
    padding: 1px 5px;
    border-radius: 3px;
    font-family: monospace;
    font-size: 10px;
    color: #6d28d9;
    border: 1px solid #e2e8f0;
  }

  /* Clean Screenshot Container */
  .screenshot-card {
    flex: 1;
    display: flex;
    flex-direction: column;
    border-radius: 8px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    box-shadow: 0 4px 14px -3px rgba(15, 23, 42, 0.06);
    overflow: hidden;
    margin-bottom: 8px;
    min-height: 115mm;
  }
  .browser-bar {
    height: 22px;
    background: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
    display: flex;
    align-items: center;
    padding: 0 10px;
    gap: 8px;
    flex-shrink: 0;
  }
  .browser-dots {
    display: flex;
    gap: 4.5px;
  }
  .b-dot {
    width: 7.5px;
    height: 7.5px;
    border-radius: 50%;
  }
  .dot-r { background: #ef4444; }
  .dot-y { background: #f59e0b; }
  .dot-g { background: #10b981; }
  .browser-url {
    flex: 1;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    height: 14px;
    display: flex;
    align-items: center;
    padding: 0 8px;
    font-size: 8px;
    color: #64748b;
    font-family: monospace;
  }
  .screenshot-body {
    flex: 1;
    position: relative;
    background: #ffffff;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    overflow: hidden;
    padding: 2px;
  }
  .screenshot-body img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: top center;
    display: block;
  }

  /* Clean Information Tip */
  .tip-box {
    background: #f8fafc;
    border-left: 3.5px solid #6d28d9;
    padding: 7px 12px;
    border-radius: 0 6px 6px 0;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 9.5px;
    line-height: 1.45;
    color: #334155;
    margin-top: auto;
    flex-shrink: 0;
  }
  .tip-icon {
    font-size: 13px;
    flex-shrink: 0;
    margin-top: -1px;
  }
  .tip-text strong {
    color: #4c1d95;
  }

  /* ==================== COVER PAGE SPECIFIC ==================== */
  .cover-clean {
    background: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 20mm 20mm 16mm 20mm;
  }
  .cover-header-clean {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid #f1f5f9;
    padding-bottom: 12px;
  }
  .cover-logo-group {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .cover-logo-img {
    height: 44px;
    object-fit: contain;
  }
  .cover-inst-desc {
    font-size: 13px;
    font-weight: 800;
    color: #1e1b4b;
    line-height: 1.2;
    letter-spacing: 0.3px;
  }
  .cover-inst-desc small {
    display: block;
    font-size: 10.5px;
    font-weight: 600;
    color: #6d28d9;
    margin-top: 2px;
  }
  .cover-badge-top {
    background: #ede9fe;
    color: #5b21b6;
    font-size: 10px;
    font-weight: 800;
    padding: 5px 12px;
    border-radius: 9999px;
    letter-spacing: 0.5px;
  }

  .cover-main-clean {
    text-align: center;
    margin: 8mm 0;
  }
  .cover-title-small {
    font-size: 13px;
    font-weight: 700;
    color: #6d28d9;
    letter-spacing: 2px;
    text-transform: uppercase;
    margin-bottom: 6px;
  }
  .cover-title-big {
    font-size: 32px;
    font-weight: 900;
    color: #0f172a;
    line-height: 1.2;
    margin: 0 0 8px 0;
    letter-spacing: -0.5px;
  }
  .cover-title-big span {
    color: #6d28d9;
  }
  .cover-subtitle-text {
    font-size: 13px;
    color: #475569;
    max-width: 140mm;
    margin: 0 auto;
    line-height: 1.5;
  }

  .cover-mockup-clean {
    display: flex;
    justify-content: center;
    align-items: center;
    margin: 6mm 0;
  }
  .laptop-outer {
    width: 145mm;
    border-radius: 10px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    box-shadow: 0 20px 40px -15px rgba(15, 23, 42, 0.12);
    overflow: hidden;
  }
  .laptop-bar {
    height: 18px;
    background: #f1f5f9;
    display: flex;
    align-items: center;
    padding: 0 8px;
    gap: 5px;
    border-bottom: 1px solid #e2e8f0;
  }
  .laptop-screen {
    width: 100%;
    height: 80mm;
    background: #ffffff;
    overflow: hidden;
  }
  .laptop-screen img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
  }

  .cover-footer-clean {
    border-top: 1.5px solid #f1f5f9;
    padding-top: 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .cover-footer-left {
    font-size: 10px;
    color: #475569;
    line-height: 1.4;
  }
  .cover-footer-left strong {
    color: #1e1b4b;
    font-weight: 700;
  }
  .cover-footer-year {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    padding: 4px 12px;
    border-radius: 6px;
    font-size: 10px;
    font-weight: 700;
    color: #1e293b;
  }

  /* Two Column Clean Grid */
  .two-cols-clean {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    flex: 1;
    min-height: 115mm;
  }
</style>
</head>
<body>

  <!-- ============================================================== -->
  <!-- HALAMAN 1: COVER BERSIH & ELEGAN                               -->
  <!-- ============================================================== -->
  <div class="page cover-clean">
    <div class="cover-header-clean">
      <div class="cover-logo-group">
        <img class="cover-logo-img" src="${imgLogoLogic}" alt="Logo LOGIC">
        <div class="cover-inst-desc">
          UNIVERSITAS MADURA
          <small>Fakultas Ilmu Administrasi • Laboratorium LOGIC</small>
        </div>
      </div>
      <div class="cover-badge-top">EDISI PESERTA UJIAN</div>
    </div>

    <div class="cover-main-clean">
      <div class="cover-title-small">BUKU PANDUAN PENGGUNA</div>
      <h1 class="cover-title-big">Panduan Ujian Online <span>LOGIC</span></h1>
      <div class="cover-subtitle-text">
        Tata Cara Pelaksanaan Uji Kompetensi Berbasis Komputer (CAT/CBT) Mahasiswa — Mulai dari Masuk Akun (Login) hingga Selesai Mengerjakan Soal & Mengunduh Sertifikat.
      </div>
    </div>

    <div class="cover-mockup-clean">
      <div class="laptop-outer">
        <div class="laptop-bar">
          <div class="b-dot dot-r"></div><div class="b-dot dot-y"></div><div class="b-dot dot-g"></div>
          <span style="font-size: 8px; color: #64748b; margin-left: 8px; font-family: monospace;">http://localhost:5173/login - Portal Asesmen LOGIC</span>
        </div>
        <div class="laptop-screen">
          <img src="${imgLogin}" alt="Tampilan Login Portal LOGIC">
        </div>
      </div>
    </div>

    <div class="cover-footer-clean">
      <div class="cover-footer-left">
        <strong>Laboratorium LOGIC FIA UNIRA</strong><br>
        Jl. Raya Panglegur No. 3,5 Pamekasan, Madura - Jawa Timur
      </div>
      <div class="cover-footer-year">TAHUN AKADEMIK 2026/2027</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 2: RINGKASAN ALUR 6 LANGKAH & PERSIAPAN AWAL          -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-text">
          <div class="header-title">PANDUAN PESERTA UJIAN • <span>LOGIC FIA UNIRA</span></div>
          <div class="header-sub">Alur Singkat & Persiapan Sebelum Ujian</div>
        </div>
      </div>
      <div class="header-pill">RINGKASAN ALUR</div>
    </div>

    <div class="page-content">
      <div class="step-badge-tag">PANDUAN SINGKAT</div>
      <h2 class="step-heading">Alur Pelaksanaan Ujian (6 Langkah Mudah)</h2>
      <div class="step-lead">
        Berikut adalah 6 tahapan yang akan Anda lalui selama mengikuti ujian kompetensi di sistem LOGIC. Setiap tahap dirancang sederhana, otomatis, dan aman.
      </div>

      <!-- Clean 6-Step Visual Diagram -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 30px; height: 30px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; flex-shrink: 0;">1</div>
          <div>
            <div style="font-size: 11px; font-weight: 700; color: #1e1b4b;">Login Akun Mahasiswa</div>
            <div style="font-size: 9.5px; color: #64748b;">Masukkan NIM dan kata sandi resmi Anda.</div>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 30px; height: 30px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; flex-shrink: 0;">2</div>
          <div>
            <div style="font-size: 11px; font-weight: 700; color: #1e1b4b;">Cek Jadwal di Dasbor</div>
            <div style="font-size: 9.5px; color: #64748b;">Periksa nama sesi & klik tombol "Mulai Asesmen".</div>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 30px; height: 30px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; flex-shrink: 0;">3</div>
          <div>
            <div style="font-size: 11px; font-weight: 700; color: #1e1b4b;">Tata Tertib & Pakta Integritas</div>
            <div style="font-size: 9.5px; color: #64748b;">Baca aturan, centang persetujuan, & buka layar penuh.</div>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 30px; height: 30px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; flex-shrink: 0;">4</div>
          <div>
            <div style="font-size: 11px; font-weight: 700; color: #1e1b4b;">Mengerjakan Soal Ujian</div>
            <div style="font-size: 9.5px; color: #64748b;">Pilih jawaban A, B, C, D, E. Jawaban tersimpan otomatis.</div>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 30px; height: 30px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; flex-shrink: 0;">5</div>
          <div>
            <div style="font-size: 11px; font-weight: 700; color: #1e1b4b;">Selesaikan & Kunci Ujian</div>
            <div style="font-size: 9.5px; color: #64748b;">Cek seluruh nomor dan konfirmasi pengiriman akhir.</div>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; display: flex; gap: 10px; align-items: center;">
          <div style="width: 30px; height: 30px; border-radius: 50%; background: #6d28d9; color: white; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; flex-shrink: 0;">6</div>
          <div>
            <div style="font-size: 11px; font-weight: 700; color: #1e1b4b;">Hasil & Unduh Sertifikat</div>
            <div style="font-size: 9.5px; color: #64748b;">Lihat nilai Anda dan unduh E-Sertifikat resmi.</div>
          </div>
        </div>
      </div>

      <div style="font-size: 11.5px; font-weight: 800; color: #1e1b4b; margin: 4px 0 6px 0;">Persiapan Wajib Sebelum Memulai:</div>
      <div style="display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px;">
        <div style="display: flex; gap: 8px; font-size: 10px; color: #334155;">
          <span>🌐</span> <strong>Gunakan Google Chrome:</strong> Pastikan Anda menggunakan Google Chrome versi terbaru agar sistem fullscreen berjalan optimal.
        </div>
        <div style="display: flex; gap: 8px; font-size: 10px; color: #334155;">
          <span>🪪</span> <strong>Siapkan Kredensial:</strong> Pastikan Anda mengingat Nomor Induk Mahasiswa (NIM) dan kata sandi akun Anda.
        </div>
        <div style="display: flex; gap: 8px; font-size: 10px; color: #334155;">
          <span>🔌</span> <strong>Daya & Jaringan:</strong> Bila menggunakan laptop pribadi di ruang lab, pastikan baterai terisi penuh dan tersambung ke jaringan WiFi lab.
        </div>
      </div>

      <div class="tip-box">
        <span class="tip-icon">💡</span>
        <div class="tip-text">
          <strong>Keamanan Ujian:</strong> Selama ujian berlangsung, sistem melarang membuka tab baru, menggunakan alat bantu, atau keluar dari jendela layar penuh (fullscreen).
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-inst">LABORATORIUM LOGIC • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-pill">Halaman 2 dari 8</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 3: LANGKAH 1 — LOGIN & MASUK AKUN                     -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-text">
          <div class="header-title">PANDUAN PESERTA UJIAN • <span>LOGIC FIA UNIRA</span></div>
          <div class="header-sub">Langkah 1: Masuk ke Akun Peserta</div>
        </div>
      </div>
      <div class="header-pill">LANGKAH 1</div>
    </div>

    <div class="page-content">
      <div class="step-badge-tag">TAHAP 1 DARI 6</div>
      <h2 class="step-heading">Langkah 1: Masuk ke Akun Peserta Ujian</h2>
      <div class="step-lead">
        Buka browser di komputer Anda dan akses halaman login sistem untuk memasukkan kredensial akun mahasiswa Anda.
      </div>

      <div class="action-steps">
        <div class="action-item">
          <div class="action-badge">1</div>
          <div class="action-text">Buka aplikasi Google Chrome, lalu ketik alamat <code>http://localhost:5173/login</code> pada address bar.</div>
        </div>
        <div class="action-item">
          <div class="action-badge">2</div>
          <div class="action-text">Pada kolom <strong>Username / Email / NIM</strong>, masukkan Nomor Induk Mahasiswa Anda yang terdaftar.</div>
        </div>
        <div class="action-item">
          <div class="action-badge">3</div>
          <div class="action-text">Pada kolom <strong>Password</strong>, masukkan kata sandi akun Anda secara teliti (perhatikan huruf besar/kecil).</div>
        </div>
        <div class="action-item">
          <div class="action-badge">4</div>
          <div class="action-text">Klik tombol ungu <strong>"Masuk ke Portal Ujian"</strong> untuk melanjutkan ke dasbor utama.</div>
        </div>
      </div>

      <div class="screenshot-card">
        <div class="browser-bar">
          <div class="browser-dots"><div class="b-dot dot-r"></div><div class="b-dot dot-y"></div><div class="b-dot dot-g"></div></div>
          <div class="browser-url">http://localhost:5173/login - Layar Masuk Peserta Ujian</div>
        </div>
        <div class="screenshot-body">
          <img src="${imgLogin}" alt="Tampilan Halaman Login">
        </div>
      </div>

      <div class="tip-box">
        <span class="tip-icon">🔒</span>
        <div class="tip-text">
          <strong>Bantuan Login:</strong> Bila muncul keterangan "Kredensial tidak valid", periksa kembali penulisan NIM atau segera angkat tangan untuk meminta bantuan petugas pengawas di ruang lab.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-inst">LABORATORIUM LOGIC • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-pill">Halaman 3 dari 8</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 4: LANGKAH 2 — CEK SESI DI DASHBOARD                  -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-text">
          <div class="header-title">PANDUAN PESERTA UJIAN • <span>LOGIC FIA UNIRA</span></div>
          <div class="header-sub">Langkah 2: Dasbor & Status Sesi Ujian</div>
        </div>
      </div>
      <div class="header-badge">LANGKAH 2</div>
    </div>

    <div class="page-content">
      <div class="step-badge-tag">TAHAP 2 DARI 6</div>
      <h2 class="step-heading">Langkah 2: Memeriksa Sesi Ujian pada Dasbor</h2>
      <div class="step-lead">
        Setelah login, Anda akan berada di Dasbor Mahasiswa. Di sini Anda dapat melihat jadwal sesi ujian yang sedang aktif dan siap dikerjakan.
      </div>

      <div class="action-steps">
        <div class="action-item">
          <div class="action-badge">1</div>
          <div class="action-text">Periksa identitas Anda di bagian atas dasbor (pastikan Nama dan NIM Anda sudah sesuai).</div>
        </div>
        <div class="action-item">
          <div class="action-badge">2</div>
          <div class="action-text">Lihat <strong>Kartu Sesi Asesmen</strong> yang muncul di tengah layar. Perhatikan Nama Paket Soal dan Jadwal Pelaksanaannya.</div>
        </div>
        <div class="action-item">
          <div class="action-badge">3</div>
          <div class="action-text">Ketika pengawas telah membuka sesi ujian di ruang lab, klik tombol hijau <strong>"Mulai Asesmen"</strong>.</div>
        </div>
      </div>

      <div class="screenshot-card">
        <div class="browser-bar">
          <div class="browser-dots"><div class="b-dot dot-r"></div><div class="b-dot dot-y"></div><div class="b-dot dot-g"></div></div>
          <div class="browser-url">http://localhost:5173/dashboard - Dasbor Mahasiswa & Jadwal Aktif</div>
        </div>
        <div class="screenshot-body">
          <img src="${imgStudentDash}" alt="Dasbor Mahasiswa LOGIC">
        </div>
      </div>

      <div class="tip-box">
        <span class="tip-icon">💡</span>
        <div class="tip-text">
          <strong>Tombol Belum Aktif?</strong> Jika tombol bertuliskan "Belum Dimulai", tunggulah instruksi dari pengawas. Anda dapat menyegarkan (*refresh*) halaman peramban saat pengawas mengumumkan sesi telah dibuka.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-inst">LABORATORIUM LOGIC • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-pill">Halaman 4 dari 8</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 5: LANGKAH 3 — TATA TERTIB & PAKTA INTEGRITAS          -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-title">PANDUAN PESERTA UJIAN • <span>LOGIC FIA UNIRA</span></div>
          <div class="header-sub">Langkah 3: Tata Tertib & Pakta Integritas</div>
        </div>
      </div>
      <div class="header-badge">LANGKAH 3</div>
    </div>

    <div class="page-content">
      <div class="step-badge-tag">TAHAP 3 DARI 6</div>
      <h2 class="step-heading">Langkah 3: Menyetujui Pakta Integritas Digital</h2>
      <div class="step-lead">
        Sebelum soal ditampilkan, Anda wajib membaca tata tertib pelaksanaan asesmen dan menyetujui pakta integritas sebagai komitmen kejujuran akademik.
      </div>

      <div class="action-steps">
        <div class="action-item">
          <div class="action-badge">1</div>
          <div class="action-text">Baca dengan seksama butir-butir tata tertib ujian yang ditampilkan pada layar (aturan waktu, larangan mencontek, dll).</div>
        </div>
        <div class="action-item">
          <div class="action-badge">2</div>
          <div class="action-text">Klik kotak centang <strong>"Saya telah membaca dan menyetujui seluruh tata tertib ujian di atas"</strong>.</div>
        </div>
        <div class="action-item">
          <div class="action-badge">3</div>
          <div class="action-text">Klik tombol hijau <strong>"Mulai Asesmen Sekarang"</strong>. Browser akan meminta izin untuk beralih ke mode <em>Fullscreen</em> (Layar Penuh).</div>
        </div>
      </div>

      <div class="screenshot-card">
        <div class="browser-bar">
          <div class="browser-dots"><div class="b-dot dot-r"></div><div class="b-dot dot-y"></div><div class="b-dot dot-g"></div></div>
          <div class="browser-url">http://localhost:5173/instructions - Petunjuk & Pakta Integritas</div>
        </div>
        <div class="screenshot-body">
          <img src="${imgInstructions}" alt="Petunjuk Ujian & Pakta Integritas">
        </div>
      </div>

      <div class="tip-box">
        <span class="tip-icon">⚠️</span>
        <div class="tip-text">
          <strong>Mode Layar Penuh:</strong> Klik "Izinkan" (*Allow*) saat browser meminta beralih ke Fullscreen. Jangan menekan tombol Esc atau berpindah ke aplikasi lain selama ujian berlangsung.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-inst">LABORATORIUM LOGIC • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-pill">Halaman 5 dari 8</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 6: LANGKAH 4 — MENJAWAB SOAL DI RUANG UJIAN           -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-title">PANDUAN PESERTA UJIAN • <span>LOGIC FIA UNIRA</span></div>
          <div class="header-sub">Langkah 4: Panduan Menjawab Soal Ujian</div>
        </div>
      </div>
      <div class="header-badge">LANGKAH 4</div>
    </div>

    <div class="page-content">
      <div class="step-badge-tag">TAHAP 4 DARI 6</div>
      <h2 class="step-heading">Langkah 4: Mengerjakan Soal & Navigasi Ujian</h2>
      <div class="step-lead">
        Halaman Ruang Ujian dirancang bersih dan fokus. Setiap pilihan jawaban yang Anda klik akan langsung tersimpan secara otomatis (*real-time autosave*) ke server.
      </div>

      <!-- Clean Visual Exam Room Preview -->
      <div style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 10px; box-shadow: 0 4px 12px -2px rgba(0,0,0,0.05);">
        <!-- Top bar of exam -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 10px;">
          <div>
            <span style="font-size: 12px; font-weight: 800; color: #1e1b4b;">ASESMEN KOMPETENSI ADMINISTRASI PUBLIK</span>
            <div style="font-size: 9.5px; color: #64748b;">Subtes: Kepemimpinan & Inovasi Sektor Publik</div>
          </div>
          <div style="background: #fee2e2; border: 1px solid #fecaca; color: #b91c1c; padding: 4px 12px; border-radius: 6px; font-size: 11px; font-weight: 800; letter-spacing: 0.5px;">
            ⏱️ 00:48:25 SISA WAKTU
          </div>
        </div>

        <!-- Question text -->
        <div style="font-size: 11px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
          Soal No. 1 dari 50:
        </div>
        <div style="font-size: 10.5px; line-height: 1.5; color: #334155; margin-bottom: 10px;">
          Dalam tata kelola pemerintahan berbasis digital (*e-Government*), salah satu indikator utama keberhasilan transparansi pelayanan publik kepada masyarakat adalah...
        </div>

        <!-- Options -->
        <div style="display: flex; flex-direction: column; gap: 5px; font-size: 10px; margin-bottom: 12px;">
          <div style="background: #ede9fe; border: 1.5px solid #6d28d9; padding: 6px 12px; border-radius: 6px; color: #5b21b6; font-weight: 700;">
            🔘 A. Keterbukaan informasi dan kemudahan akses portal data publik secara online
          </div>
          <div style="background: #ffffff; border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 6px; color: #475569;">
            ⚪ B. Pembatasan akses laporan kinerja berkala dari pengawasan eksternal
          </div>
          <div style="background: #ffffff; border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 6px; color: #475569;">
            ⚪ C. Penundaan publikasi anggaran pendapatan dan belanja daerah kepada publik
          </div>
        </div>

        <!-- Bottom Controls -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #e2e8f0; padding-top: 8px;">
          <span style="font-size: 9.5px; background: #f1f5f9; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 4px; font-weight: 700;">⬅️ Soal Sebelumnya</span>
          <span style="font-size: 9.5px; background: #fef08a; border: 1px solid #fde047; padding: 4px 10px; border-radius: 4px; font-weight: 700; color: #854d0e;">⚠️ Tandai Ragu-Ragu</span>
          <span style="font-size: 9.5px; background: #6d28d9; color: white; padding: 4px 12px; border-radius: 4px; font-weight: 700;">Soal Selanjutnya ➡️</span>
        </div>
      </div>

      <!-- Action items -->
      <div class="action-steps">
        <div class="action-item">
          <div class="action-badge">1</div>
          <div class="action-text"><strong>Memilih Jawaban:</strong> Klik langsung pada teks pilihan jawaban (A, B, C, D, atau E). Opsi yang terpilih akan berubah warna menjadi ungu terang.</div>
        </div>
        <div class="action-item">
          <div class="action-badge">2</div>
          <div class="action-text"><strong>Palet Warna Nomor Soal:</strong> <span style="color: #16a34a; font-weight: 700;">Hijau</span> = Sudah dijawab, <span style="color: #ca8a04; font-weight: 700;">Kuning</span> = Ragu-ragu, dan <span style="color: #64748b; font-weight: 700;">Abu-abu</span> = Belum dijawab. Anda bebas melompat ke nomor manapun melalui palet nomor.</div>
        </div>
        <div class="action-item">
          <div class="action-badge">3</div>
          <div class="action-text"><strong>Timer Ujian:</strong> Perhatikan penghitung sisa waktu di pojok kanan atas agar Anda dapat menyelesaikan seluruh soal tepat waktu.</div>
        </div>
      </div>

      <div class="tip-box">
        <span class="tip-icon">💡</span>
        <div class="tip-text">
          <strong>Penyimpanan Otomatis:</strong> Jangan khawatir jika terjadi kendala pada listrik atau koneksi. Seluruh jawaban Anda tersimpan per-detik di server pusat.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-inst">LABORATORIUM LOGIC • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-pill">Halaman 6 dari 8</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 7: LANGKAH 5 — MENYELESAIKAN UJIAN                     -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-title">PANDUAN PESERTA UJIAN • <span>LOGIC FIA UNIRA</span></div>
          <div class="header-sub">Langkah 5: Menyelesaikan & Mengunci Jawaban</div>
        </div>
      </div>
      <div class="header-badge">LANGKAH 5</div>
    </div>

    <div class="page-content">
      <div class="step-badge-tag">TAHAP 5 DARI 6</div>
      <h2 class="step-heading">Langkah 5: Menyelesaikan Ujian & Konfirmasi Akhir</h2>
      <div class="step-lead">
        Setelah seluruh soal selesai dijawab dan Anda telah memastikan tidak ada nomor yang terlewat, ikuti langkah berikut untuk mengakhiri sesi ujian.
      </div>

      <div class="action-steps">
        <div class="action-item">
          <div class="action-badge">1</div>
          <div class="action-text"><strong>Periksa Palet Soal:</strong> Pastikan seluruh nomor pada palet soal telah berubah menjadi warna <strong>Hijau</strong> (terjawab) dan tidak ada yang berwarna kuning (ragu-ragu).</div>
        </div>
        <div class="action-item">
          <div class="action-badge">2</div>
          <div class="action-text">Klik tombol merah <strong>"Selesaikan Ujian"</strong> yang terletak di bawah palet nomor atau di sudut kanan bawah layar.</div>
        </div>
        <div class="action-item">
          <div class="action-badge">3</div>
          <div class="action-text"><strong>Konfirmasi Modal:</strong> Kotak dialog konfirmasi akan muncul: <em>"Apakah Anda yakin ingin menyelesaikan ujian? Jawaban Anda akan dikunci."</em></div>
        </div>
        <div class="action-item">
          <div class="action-badge">4</div>
          <div class="action-text">Klik tombol <strong>"Ya, Selesaikan Ujian"</strong>. Sistem akan mengunci jawaban dan menghitung nilai secara instan.</div>
        </div>
      </div>

      <!-- Clean Visual Confirmation Dialog Mockup -->
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 18px; margin: 8px 0 12px 0; text-align: center;">
        <div style="width: 48px; height: 48px; border-radius: 50%; background: #fee2e2; color: #dc2626; display: flex; align-items: center; justify-content: center; font-size: 22px; margin: 0 auto 10px auto;">
          ⚠️
        </div>
        <div style="font-size: 13px; font-weight: 800; color: #0f172a; margin-bottom: 4px;">
          Konfirmasi Selesaikan Ujian
        </div>
        <div style="font-size: 10.5px; color: #64748b; max-width: 100mm; margin: 0 auto 14px auto; line-height: 1.45;">
          Anda telah menjawab <strong>50 dari 50 soal</strong>. Setelah menekan tombol konfirmasi, Anda tidak dapat mengubah jawaban lagi.
        </div>
        <div style="display: flex; justify-content: center; gap: 12px;">
          <span style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 6px 14px; border-radius: 6px; font-size: 10px; font-weight: 700; color: #475569;">
            Periksa Kembali
          </span>
          <span style="background: #dc2626; color: white; padding: 6px 16px; border-radius: 6px; font-size: 10px; font-weight: 700;">
            Ya, Selesaikan Sekarang
          </span>
        </div>
      </div>

      <div class="tip-box">
        <span class="tip-icon">⏱️</span>
        <div class="tip-text">
          <strong>Bila Waktu Habis:</strong> Jika waktu ujian habis sebelum Anda sempat mengklik tombol selesai, sistem akan secara otomatis mengumpulkan seluruh jawaban terakhir Anda tanpa ada nilai yang hilang.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-inst">LABORATORIUM LOGIC • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-pill">Halaman 7 dari 8</div>
    </div>
  </div>


  <!-- ============================================================== -->
  <!-- HALAMAN 8: LANGKAH 6 — HASIL & UNDUH E-SERTIFIKAT              -->
  <!-- ============================================================== -->
  <div class="page">
    <div class="page-header">
      <div class="header-left">
        <img class="header-logo" src="${imgLogoLogic}" alt="LOGIC">
        <div class="header-title-box">
          <div class="header-title">PANDUAN PESERTA UJIAN • <span>LOGIC FIA UNIRA</span></div>
          <div class="header-sub">Langkah 6: Nilai Asesmen & E-Sertifikat Resmi</div>
        </div>
      </div>
      <div class="header-badge">LANGKAH 6</div>
    </div>

    <div class="page-content">
      <div class="step-badge-tag">TAHAP 6 DARI 6 (SELESAI)</div>
      <h2 class="step-heading">Langkah 6: Melihat Hasil & Mengunduh E-Sertifikat</h2>
      <div class="step-lead">
        Selamat, Anda telah menyelesaikan asesmen! Hasil nilai kompetensi Anda langsung diterbitkan oleh sistem dan E-Sertifikat Resmi ber-QR Code dapat langsung Anda unduh.
      </div>

      <div class="action-steps">
        <div class="action-item">
          <div class="action-badge">1</div>
          <div class="action-text">Pada halaman hasil, Anda dapat melihat total skor, predikat kelulusan, dan rincian per-subtes.</div>
        </div>
        <div class="action-item">
          <div class="action-badge">2</div>
          <div class="action-text">Buka menu <strong>"Sertifikat Saya"</strong> pada navigasi atas atau dasbor.</div>
        </div>
        <div class="action-item">
          <div class="action-badge">3</div>
          <div class="action-text">Klik tombol biru <strong>"Download PDF"</strong> untuk mengunduh dokumen E-Sertifikat resmi berkualitas cetak.</div>
        </div>
        <div class="action-item">
          <div class="action-badge">4</div>
          <div class="action-text"><strong>Verifikasi QR Code:</strong> Siapapun dapat memindai QR Code di sertifikat untuk memverifikasi keasliannya di portal resmi kampus.</div>
        </div>
      </div>

      <!-- Two Clean Columns: Template & Verification -->
      <div class="two-cols-clean">
        <div class="screenshot-card">
          <div class="browser-bar">
            <div class="browser-dots"><div class="b-dot dot-r"></div><div class="b-dot dot-y"></div><div class="b-dot dot-g"></div></div>
            <div class="browser-url">Sertifikat Digital Resmi LOGIC FIA UNIRA</div>
          </div>
          <div class="screenshot-body">
            <img src="${imgCertTemplate}" alt="Sertifikat Resmi LOGIC">
          </div>
        </div>

        <div class="screenshot-card">
          <div class="browser-bar">
            <div class="browser-dots"><div class="b-dot dot-r"></div><div class="b-dot dot-y"></div><div class="b-dot dot-g"></div></div>
            <div class="browser-url">http://localhost:5173/verify - Verifikasi Publik</div>
          </div>
          <div class="screenshot-body">
            <img src="${imgVerify}" alt="Verifikasi Keaslian Dokumen">
          </div>
        </div>
      </div>

      <div class="tip-box">
        <span class="tip-icon">⭐</span>
        <div class="tip-text">
          <strong>Legalisasi Dokumen:</strong> E-Sertifikat ini ditandatangani secara digital oleh Kepala Laboratorium LOGIC FIA UNIRA (Dr. Abdurahman, S. Sos., M. PSDM) dan berlaku sebagai Surat Keterangan Pendamping Ijazah (SKPI) resmi.
        </div>
      </div>
    </div>

    <div class="page-footer">
      <div class="footer-inst">LABORATORIUM LOGIC • FAKULTAS ILMU ADMINISTRASI UNIVERSITAS MADURA</div>
      <div class="footer-page-pill">Halaman 8 dari 8</div>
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
  console.log(`✅ Success! Generated Clean User PDF: ${targetPdfDownloads} (${stats.size} bytes)`);
  
  // Also copy to MANUAL-BOOK-USER.pdf
  fs.copyFileSync(targetPdfDownloads, targetPdfUser);
  console.log(`✅ Copied to: ${targetPdfUser}`);
} else {
  console.error('❌ Failed to generate PDF. Stderr:', renderResult.stderr?.toString());
}
