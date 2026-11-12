-- Migration: 012_add_theses_repository.sql
-- Modul Repository Skripsi & Tesis Fakultas Ilmu Administrasi (FIA) Universitas Madura
-- Mendukung manajemen arsip skripsi mahasiswa S1 & tesis S2 serta ekstraksi otomatis berkas ZIP / RAR

CREATE TABLE IF NOT EXISTS theses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  author_name VARCHAR(255) NOT NULL,
  identifier VARCHAR(100), -- NIM Mahasiswa
  department VARCHAR(255) NOT NULL DEFAULT 'Administrasi Publik',
  degree VARCHAR(50) NOT NULL DEFAULT 'S1', -- 'S1' (Skripsi) | 'S2' (Tesis)
  year INT NOT NULL DEFAULT EXTRACT(YEAR FROM now()),
  abstract TEXT,
  advisor VARCHAR(255), -- Dosen Pembimbing
  keywords VARCHAR(500),
  file_name VARCHAR(255) NOT NULL,
  file_data TEXT, -- Base64 encoded document content (PDF/DOCX)
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  file_format VARCHAR(20) NOT NULL DEFAULT 'pdf', -- 'pdf', 'docx', 'doc'
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_theses_year ON theses(year DESC);
CREATE INDEX IF NOT EXISTS idx_theses_department ON theses(department);
CREATE INDEX IF NOT EXISTS idx_theses_degree ON theses(degree);
CREATE INDEX IF NOT EXISTS idx_theses_created_at ON theses(created_at DESC);

-- Seed Contoh Data Skripsi S1 & Tesis S2 untuk FIA Universitas Madura
INSERT INTO theses (
  title, author_name, identifier, department, degree, year,
  abstract, advisor, keywords, file_name, file_size_bytes, file_format
) VALUES
(
  'Evaluasi Efektivitas Kebijakan Program Makan Bergizi Gratis (MBG) Terhadap Kesejahteraan Siswa di Kabupaten Pamekasan',
  'Ahmad Fauzi',
  '2021010045',
  'Administrasi Publik',
  'S1',
  2025,
  'Penelitian ini mengevaluasi implementasi program Makan Bergizi Gratis (MBG) di sekolah dasar wilayah Kabupaten Pamekasan menggunakan model evaluasi CIPP (Context, Input, Process, Product). Hasil penelitian menunjukkan tingkat efektivitas distribusi mencapai 88% dengan kendala utama pada variasi rantai pasok lokal.',
  'Dr. H. Mohammad Subhan, M.Si',
  'Kebijakan Publik, Makan Bergizi Gratis, Evaluasi CIPP, Pamekasan',
  'Skripsi_2021010045_Ahmad_Fauzi_Evaluasi_MBG.pdf',
  2457600,
  'pdf'
),
(
  'Strategi Transformasi Digital Pelayanan Perizinan Berusaha Terintegrasi Secara Elektronik (OSS) Pada Dinas PMPTSP',
  'Siti Nurhaliza',
  '2021010088',
  'Administrasi Publik',
  'S1',
  2025,
  'Kajian mendalam mengenai efektivitas adopsi sistem OSS-RBA dalam memangkas waktu birokrasi dan meningkatkan indeks kepuasan masyarakat terhadap layanan perizinan usaha mikro dan kecil di Madura.',
  'Dra. Hj. Sri Wahyuni, M.AP',
  'Pelayanan Publik, Digitalisasi Birokrasi, OSS-RBA, Kepuasan Masyarakat',
  'Skripsi_2021010088_Siti_Nurhaliza_OSS.pdf',
  3145728,
  'pdf'
),
(
  'Model Tata Kelola Kolaboratif (Collaborative Governance) Dalam Pengentasan Kemiskinan Berbasis Pemberdayaan BUMDes',
  'Bambang Irawan',
  '2023020012',
  'Magister Administrasi Publik',
  'S2',
  2026,
  'Tesis ini mengkaji kerangka kerja Collaborative Governance antara pemerintah daerah, pemerintah desa, dan sektor perbankan dalam optimalisasi permodalan BUMDes mandiri guna mempercepat penurunan angka kemiskinan perdesaan.',
  'Prof. Dr. H. Zainuddin, M.Si',
  'Collaborative Governance, BUMDes, Kemiskinan, Tata Kelola Desa',
  'Tesis_2023020012_Bambang_Irawan_Collaborative_Governance.pdf',
  4194304,
  'pdf'
),
(
  'Analisis Strategi Pemasaran Digital dan Daya Saing Produk UMKM Olahan Garam di Pulau Madura',
  'Dewi Sartika',
  '2021020031',
  'Administrasi Bisnis',
  'S1',
  2024,
  'Studi empiris pengaruh pemanfaatan marketplace dan media sosial terhadap volume penjualan dan keunggulan bersaing UMKM olahan garam rakyat di sentra produksi Madura.',
  'Drs. H. Mulyadi, M.M',
  'Administrasi Bisnis, Pemasaran Digital, Daya Saing, UMKM Garam',
  'Skripsi_2021020031_Dewi_Sartika_UMKM_Garam.pdf',
  1887436,
  'pdf'
)
ON CONFLICT DO NOTHING;
