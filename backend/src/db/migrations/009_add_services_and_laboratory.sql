-- Migration: 009_add_services_and_laboratory.sql
-- Modul Sistem & Layanan FIA UNIRA:
-- 1. Policy Brief (Manajemen Naskah Risalah Kebijakan Publik)
-- 2. NVivo Laboratory (Template Transkrip Wawancara & Modul Kualitatif)
-- 3. SPSS Laboratory (Latihan Instrumen Kuesioner Likert 1-5 & Tabulasi Data Siap SPSS)

-- 1. TABEL POLICY BRIEFS
CREATE TABLE IF NOT EXISTS policy_briefs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  sector VARCHAR(100) NOT NULL, -- e.g. 'Tata Kelola Publik', 'Kebijakan MBG', 'Pelayanan Dasar', 'Keuangan Daerah', 'Reformasi Birokrasi'
  authors VARCHAR(255) NOT NULL,
  institution VARCHAR(255) NOT NULL DEFAULT 'Fakultas Ilmu Administrasi Universitas Madura',
  target_stakeholder VARCHAR(255) DEFAULT 'Pemerintah Kabupaten Pamekasan / OPD Terkait',
  executive_summary TEXT NOT NULL,
  problem_statement TEXT,
  policy_options TEXT,
  recommendations TEXT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_data TEXT, -- Base64 encoded PDF / document content
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_policy_briefs_sector ON policy_briefs(sector);
CREATE INDEX IF NOT EXISTS idx_policy_briefs_created_at ON policy_briefs(created_at DESC);

-- 2. TABEL NVIVO RESOURCES
CREATE TABLE IF NOT EXISTS nvivo_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL, -- 'template_transcript', 'guide_module', 'sample_corpus'
  description TEXT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_data TEXT, -- Base64 encoded or formatted text content
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_nvivo_resources_category ON nvivo_resources(category);

-- 3. TABEL SPSS PRACTICES (Latihan Kuesioner & Tabulasi Mahasiswa)
CREATE TABLE IF NOT EXISTS spss_practices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  variable_name VARCHAR(100) DEFAULT 'X',
  scale_min INT NOT NULL DEFAULT 1,
  scale_max INT NOT NULL DEFAULT 5,
  scale_labels JSONB NOT NULL DEFAULT '{
    "1": "Sangat Tidak Setuju / Sangat Tidak Puas",
    "2": "Tidak Setuju / Kurang Puas",
    "3": "Cukup / Netral",
    "4": "Setuju / Puas",
    "5": "Sangat Setuju / Sangat Puas"
  }'::jsonb,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  respondents_data JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_template BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_spss_practices_user ON spss_practices(user_id);
CREATE INDEX IF NOT EXISTS idx_spss_practices_template ON spss_practices(is_template);
CREATE INDEX IF NOT EXISTS idx_spss_practices_created_at ON spss_practices(created_at DESC);

-- SEED DATA AWAL: POLICY BRIEF RESMI PERCONTOHAN FIA UNIRA
INSERT INTO policy_briefs (
  id, title, sector, authors, institution, target_stakeholder,
  executive_summary, recommendations, file_name, file_size_bytes
) VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Evaluasi Kesiapan Tata Kelola dan Rantai Pasok Kebijakan Makan Bergizi Gratis (MBG) di Kabupaten Pamekasan',
  'Kebijakan MBG & Pelayanan Publik',
  'Pusat Kajian Kebijakan Publik & Tata Kelola FIA UNIRA',
  'Fakultas Ilmu Administrasi Universitas Madura',
  'Pemerintah Kabupaten Pamekasan & Dinas Pendidikan',
  'Kebijakan Makan Bergizi Gratis (MBG) memerlukan kepastian tata kelola pengadaan bahan pangan lokal, akuntabilitas anggaran, dan pengawasan higienitas terpadu di tingkat sekolah dasar guna memastikan tidak terjadi pemborosan logistik.',
  '1. Membentuk Tim Koordinasi Terpadu Lintas OPD untuk standardisasi menu lokal.\n2. Mengintegrasikan UMKM dan BUMDes sebagai rantai pasok pangan segar.\n3. Menerapkan sistem pemantauan berkala berbasis laporan digital sekolah.',
  'Policy_Brief_MBG_Pamekasan_FIA_UNIRA.pdf',
  245760
) ON CONFLICT (id) DO NOTHING;

-- SEED DATA AWAL: NVIVO RESOURCES PERCONTOHAN
INSERT INTO nvivo_resources (
  id, title, category, description, file_name, file_size_bytes
) VALUES
(
  '22222222-2222-2222-2222-222222222221',
  'Template Format Baku Transkrip Wawancara Mendalam (In-Depth Interview) Standar NVivo',
  'template_transcript',
  'Format baku teks wawancara dengan penandaan paragraf penanya dan informan sesuai kaidah Heading Style NVivo untuk fitur otomatis Auto-Code by Speaker.',
  'Template_Transkrip_Wawancara_NVivo_FIA.docx',
  48120
),
(
  '22222222-2222-2222-2222-222222222222',
  'Template Format Transkrip Diskusi Kelompok Terfokus (FGD) Siap-Impor NVivo',
  'template_transcript',
  'Struktur transkrip FGD multi-partisipan dengan identifikasi kode narasumber terstandar untuk mempermudah perbandingan respons antar-kelompok di NVivo.',
  'Template_Transkrip_FGD_NVivo_FIA.docx',
  53240
),
(
  '22222222-2222-2222-2222-222222222223',
  'Modul Praktikum Laboratorium: Koding Tematik & Matriks Analisis Kualitatif NVivo',
  'guide_module',
  'Panduan teknis langkah demi langkah: pembuatan proyek baru, import dokumen, pembuatan Parent/Child Nodes, dan visualisasi Hierarchy Chart di software NVivo.',
  'Modul_Praktikum_Kualitatif_NVivo_FIA_UNIRA.pdf',
  1820400
) ON CONFLICT (id) DO NOTHING;

-- SEED DATA AWAL: MASTER TEMPLATE KUESIONER SPSS MAHASISWA
INSERT INTO spss_practices (
  id, user_id, title, description, variable_name, scale_min, scale_max,
  is_template, questions, respondents_data
) VALUES (
  '33333333-3333-3333-3333-333333333331',
  NULL,
  'Survei Kepuasan Masyarakat terhadap Kebijakan Makan Bergizi Gratis (MBG)',
  'Template instrumen kuesioner praktikum statistik untuk mengukur persepsi kepuasan dan efektivitas implementasi program Makan Bergizi Gratis (MBG).',
  'MBG',
  1,
  5,
  true,
  '[
    {"id": "q1", "code": "VAR001", "text": "Mutu gizi, kebersihan, dan cita rasa makanan yang disajikan memenuhi harapan siswa dan wali murid."},
    {"id": "q2", "code": "VAR002", "text": "Ketepatan waktu pengiriman makanan sebelum jam istirahat sekolah berjalan konsisten."},
    {"id": "q3", "code": "VAR003", "text": "Transparansi informasi menu harian dan pelibatan komite sekolah terlaksana dengan terbuka."},
    {"id": "q4", "code": "VAR004", "text": "Program MBG memberikan dampak positif terhadap konsentrasi dan stamina belajar siswa di kelas."},
    {"id": "q5", "code": "VAR005", "text": "Secara keseluruhan, saya merasa puas dan mendukung kelanjutan program MBG di daerah saya."}
  ]'::jsonb,
  '[
    {"id": "Resp_01", "values": {"VAR001": 5, "VAR002": 4, "VAR003": 4, "VAR004": 5, "VAR005": 5}},
    {"id": "Resp_02", "values": {"VAR001": 4, "VAR002": 4, "VAR003": 3, "VAR004": 4, "VAR005": 4}},
    {"id": "Resp_03", "values": {"VAR001": 5, "VAR002": 5, "VAR003": 5, "VAR004": 5, "VAR005": 5}},
    {"id": "Resp_04", "values": {"VAR001": 3, "VAR002": 3, "VAR003": 4, "VAR004": 3, "VAR005": 3}},
    {"id": "Resp_05", "values": {"VAR001": 4, "VAR002": 5, "VAR003": 4, "VAR004": 4, "VAR005": 4}}
  ]'::jsonb
) ON CONFLICT (id) DO NOTHING;
