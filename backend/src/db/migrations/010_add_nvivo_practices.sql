-- Migration: 010_add_nvivo_practices.sql
-- Modul Latihan Kualitatif / NVivo Mahasiswa FIA UNIRA:
-- Penyusunan Pedoman Wawancara Mendalam (Interview Guide), Simulasi Transkrip Informan,
-- Koding Tematik (Nodes), dan Ekspor Dokumen Autocoding Siap-Impor ke Software NVivo.

CREATE TABLE IF NOT EXISTS nvivo_practices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  research_topic VARCHAR(255) NOT NULL DEFAULT 'Kebijakan Publik & Pelayanan',
  description TEXT,
  target_informants VARCHAR(255) DEFAULT 'Kepala Sekolah, Komite Sekolah, Pengelola Dapur/Vendor',
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  informants JSONB NOT NULL DEFAULT '[]'::jsonb,
  nodes JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_template BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_nvivo_practices_user ON nvivo_practices(user_id);
CREATE INDEX IF NOT EXISTS idx_nvivo_practices_template ON nvivo_practices(is_template);
CREATE INDEX IF NOT EXISTS idx_nvivo_practices_created_at ON nvivo_practices(created_at DESC);

-- SEED DATA AWAL: MASTER TEMPLATE LATIHAN KUALITATIF NVIVO
INSERT INTO nvivo_practices (
  id, user_id, title, research_topic, description, target_informants,
  is_template, questions, nodes, informants
) VALUES (
  '44444444-4444-4444-4444-444444444441',
  NULL,
  'Studi Eksploratif Tata Kelola Rantai Pasok dan Kualitas Program Makan Bergizi Gratis (MBG)',
  'Evaluasi Kebijakan Publik & Pelayanan Dasar Pendidikan',
  'Instrumen pedoman wawancara mendalam terstruktur dan transkrip multi-informan untuk analisis tematik kesiapan logistik, higienitas, dan pengawasan masyarakat pada program MBG di Kabupaten Pamekasan.',
  'Kepala Sekolah, Pengelola Dapur Katering, Ketua Komite Sekolah',
  true,
  '[
    {
      "id": "nq1",
      "code": "WQ01",
      "question": "Bagaimana mekanisme koordinasi harian antara pihak sekolah dan mitra penyedia katering dalam memastikan makanan tiba tepat waktu sebelum jam istirahat pertama?",
      "objective": "Eksplorasi efektivitas rantai pasok dan ketepatan distribusi harian",
      "target_nodes": ["NODE_01"]
    },
    {
      "id": "nq2",
      "code": "WQ02",
      "question": "Apa kendala paling mendasar yang dihadapi terkait higienitas wadah makanan, porsi, dan kesesuaian menu makanan dengan standar kecukupan gizi siswa?",
      "objective": "Identifikasi kelayakan standar mutu pangan dan higienitas sanitasi",
      "target_nodes": ["NODE_02"]
    },
    {
      "id": "nq3",
      "code": "WQ03",
      "question": "Bagaimana bentuk keterlibatan komite sekolah dan perwakilan orang tua murid dalam mengawasi menu harian dan menindaklanjuti keluhan siswa?",
      "objective": "Analisis akuntabilitas partisipatif dan transparansi publik",
      "target_nodes": ["NODE_03"]
    },
    {
      "id": "nq4",
      "code": "WQ04",
      "question": "Berdasarkan pengamatan Anda selama program berjalan, apa dampak langsung penyediaan makanan bergizi terhadap stamina, antusiasme, dan konsentrasi belajar siswa di kelas?",
      "objective": "Evaluasi dampak nyata terhadap fokus belajar dan kehadiran siswa",
      "target_nodes": ["NODE_04"]
    }
  ]'::jsonb,
  '[
    {
      "id": "node_1",
      "code": "NODE_01",
      "name": "Manajemen Distribusi & Rantai Pasok",
      "description": "Pernyataan narasi terkait jadwal pengiriman, kendala transportasi, dan komunikasi logistik harian antarpihak.",
      "color": "#3B82F6"
    },
    {
      "id": "node_2",
      "code": "NODE_02",
      "name": "Kualitas Gizi & Higienitas Sanitasi",
      "description": "Pernyataan informan mengenai kesegaran bahan baku, kebersihan wadah makanan bersekat, dan kecukupan gizi anak.",
      "color": "#10B981"
    },
    {
      "id": "node_3",
      "code": "NODE_03",
      "name": "Partisipasi & Transparansi Pengawasan",
      "description": "Pengawasan aktif oleh wali murid, peran komite sekolah, dan keterbukaan saluran aduan menu makanan.",
      "color": "#F59E0B"
    },
    {
      "id": "node_4",
      "code": "NODE_04",
      "name": "Dampak Akademik & Konsentrasi Siswa",
      "description": "Perubahan perilaku belajar, stamina fisik anak di jam pelajaran siang, dan penurunan tingkat absensi siswa.",
      "color": "#8B5CF6"
    }
  ]'::jsonb,
  '[
    {
      "id": "inf_01",
      "name": "Drs. H. Achmad Fauzi, M.Pd",
      "role": "Kepala Sekolah",
      "institution": "SDN Larangan 01 Pamekasan",
      "answers": {
        "WQ01": "Kami setiap pagi pukul 06.30 WIB selalu menerima konfirmasi keberangkatan armada katering via grup WhatsApp terpadu. Makanan biasanya sudah tiba di ruang transit sekolah pukul 09.00 WIB, sekitar 30 menit sebelum istirahat pertama sehingga guru piket punya waktu memeriksa sampel.",
        "WQ02": "Kendala awal terjadi pada masa transisi pemulangan wadah boks stainless. Beberapa kali ada wadah yang tutupnya kurang rapat sehingga kuah sayur merembes. Namun setelah kami minta evaluasi kemasan, vendor sudah memperbaiki penguncinya dan suhu makanan tetap hangat.",
        "WQ03": "Komite sekolah membentuk tim piket bergilir beranggotakan 2 orang wali murid setiap hari. Mereka berhak mencicipi porsi tester sebelum dibagikan ke siswa dan menulis catatan harian pada lembar monitoring sekolah.",
        "WQ04": "Dampaknya sangat terasa pada jam pelajaran ke-5 dan ke-6. Sebelumnya banyak anak yang tampak lemas atau mengeluh sakit perut karena belum sarapan dari rumah, sekarang anak-anak jauh lebih bertenaga dan aktif berdiskusi."
      }
    },
    {
      "id": "inf_02",
      "name": "Hj. Siti Nurhaliza",
      "role": "Koordinator Pengelola Dapur Mitra",
      "institution": "Dapur Sehat Berkah Madura (Vendor MBG)",
      "answers": {
        "WQ01": "Proses masak kami mulai jam 02.30 dini hari dengan bahan segar yang dipasok langsung dari petani lokal di Pamekasan. Pengemasan selesai maksimal jam 07.30 dan armada roda tiga kami mulai bergerak ke 4 sekolah sasaran dengan rute berurutan.",
        "WQ02": "Tantangan terbesar kami adalah menjaga kestabilan pasokan protein seperti daging ayam dan telur segar saat harga pasar berfluktuasi. Kami berkomitmen tidak pernah mengganti protein hewani dengan olahan siap saji berpengawet.",
        "WQ03": "Kami sangat terbuka dengan masukan komite sekolah. Setiap hari Jumat kami menggelar sesi evaluasi daring 15 menit bersama perwakilan guru untuk mereview menu mingguan mana yang paling disukai siswa.",
        "WQ04": "Melihat piring atau kotak makan anak-anak habis bersih adalah kebahagiaan terbesar kami. Kami terus berusaha menyajikan sayuran dengan variasi warna menarik agar anak-anak yang semula tidak suka sayur jadi gemar makan."
      }
    },
    {
      "id": "inf_03",
      "name": "Syaifullah, S.Sos",
      "role": "Ketua Komite Sekolah & Wali Murid",
      "institution": "Komite Sekolah SDN Larangan 01",
      "answers": {
        "WQ01": "Sebagai perwakilan orang tua, kami memantau ketepatan waktu pengiriman. Kalau ada keterlambatan di atas jam 09.30, kami langsung menghubungi narahubung dinas agar tidak mengganggu jam belajar siswa.",
        "WQ02": "Secara higienitas kami melihat ada peningkatan pesat. Petugas katering sekarang selalu mengenakan sarung tangan, celemek, dan penutup kepala saat menurunkan paket makanan.",
        "WQ03": "Orang tua murid dilibatkan penuh. Kami buatkan nomor hotline pengaduan jika ada siswa yang merasa alergi atau porsi kurang pas, dan pihak sekolah langsung merespons hari itu juga.",
        "WQ04": "Uang saku anak sekarang bisa ditabung karena mereka tidak lagi jajan sembarangan di luar pagar sekolah. Ini sangat membantu ekonomi keluarga sekaligus menjaga kesehatan pencernaan anak."
      }
    }
  ]'::jsonb
) ON CONFLICT (id) DO NOTHING;
