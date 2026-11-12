import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { servicesService } from '../../services';
import { NvivoPractice, NvivoQuestionItem, NvivoNodeItem, NvivoInformantItem } from '../../types';
import { alert } from '../../utils/alert';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import {
  Lock,
  Plus,
  Trash2,
  Download,
  Copy,
  Check,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FileText,
  Pen,
} from 'lucide-react';

// ============================================================================
// 3 CONTOH STUDI KASUS RISET NYATA SIAP PAKAI (FIA UNIRA)
// ============================================================================
interface StarterCaseStudy {
  id: string;
  badge: string;
  category: string;
  title: string;
  research_topic: string;
  description: string;
  target_informants: string;
  questions: NvivoQuestionItem[];
  nodes: NvivoNodeItem[];
  informants: NvivoInformantItem[];
}

const STARTER_CASE_STUDIES: StarterCaseStudy[] = [
  {
    id: 'case_ktp',
    badge: 'Administrasi Publik',
    category: 'Pelayanan Publik & SOP',
    title: 'Evaluasi Kualitas Pelayanan Administrasi Kependudukan (KTP & KK) di Kantor Kecamatan',
    research_topic: 'Pelayanan Publik & Kepatuhan SOP',
    description: 'Studi kualitatif mengenai kepatuhan standar waktu SOP, ketersediaan fasilitas antrean, dan keramahan petugas loket pelayanan.',
    target_informants: 'Camat, Petugas Loket, Warga Pemohon',
    nodes: [
      {
        id: 'node_1',
        code: 'TEMA01',
        name: 'Kepatuhan SOP & Kecepatan Layanan',
        description: 'Waktu penyelesaian berkas, kejelasan syarat administrasi, dan alur birokrasi.',
        color: '#583682',
      },
      {
        id: 'node_2',
        code: 'TEMA02',
        name: 'Kenyamanan Sarana & Antrean',
        description: 'Ruang tunggu ber-AC, kebersihan loket, dan kejelasan nomor panggilan antrean.',
        color: '#287a58',
      },
      {
        id: 'node_3',
        code: 'TEMA03',
        name: 'Keramahan & Penanganan Keluhan',
        description: 'Sikap komunikatif petugas loket, solusi atas berkas yang kurang, dan responsivitas aduan.',
        color: '#a96817',
      },
    ],
    questions: [
      {
        id: 'q_1',
        code: 'Q01',
        question: 'Bagaimana kepatuhan estimasi waktu dan kemudahan alur penyelesaian berkas yang dirasakan masyarakat?',
        objective: 'Menganalisis efisiensi alur kerja',
        target_nodes: ['TEMA01'],
      },
      {
        id: 'q_2',
        code: 'Q02',
        question: 'Bagaimana kelengkapan sarana pendukung, kenyamanan ruang tunggu, dan sistem antrean di kantor?',
        objective: 'Mengukur kualitas fasilitas fisik',
        target_nodes: ['TEMA02'],
      },
      {
        id: 'q_3',
        code: 'Q03',
        question: 'Bagaimana keramahan sikap petugas loket dan kesigapan dalam menindaklanjuti keluhan warga?',
        objective: 'Mengevaluasi responsivitas pelayanan',
        target_nodes: ['TEMA03'],
      },
    ],
    informants: [
      {
        id: 'inf_01',
        name: 'Bpk. H. Sukarno, S.Sos',
        role: 'Camat / Pimpinan Wilayah',
        institution: 'Kantor Kecamatan',
        answers: {
          Q01: 'Dari perspektif kepemimpinan, kami telah menetapkan SOP pembuatan KTP maksimal 3 hari kerja jika berkas lengkap. Kami memantau logbook harian agar tidak ada berkas warga yang mengendap tanpa kejelasan.',
          Q02: 'Terkait sarana, kami telah menyediakan ruang ber-AC dan mesin nomor antrean otomatis. Namun pada jam sibuk pagi hari kursi tunggu kadang masih padat sehingga kami rencanakan penambahan kanopi luar.',
          Q03: 'Kami mewajibkan budaya 3S (Senyum, Sapa, Salam). Kotak saran fisik dan nomor hotline WhatsApp pengaduan selalu saya periksa langsung setiap akhir pekan untuk evaluasi kinerja staf loket.',
        },
      },
      {
        id: 'inf_02',
        name: 'Ibu Siti Fatimah',
        role: 'Petugas Frontline Loket',
        institution: 'Unit Pelayanan Kependudukan',
        answers: {
          Q01: 'Di loket pelayanan, rata-rata perekaman biometrik memakan waktu 10 sampai 15 menit per orang. Kendala keterlambatan biasanya hanya terjadi bila server Dukcapil pusat sedang dalam pemeliharaan sistem.',
          Q02: 'Fasilitas komputer dan alat pemindai sidik jari berjalan normal. Kami juga sediakan air minum gratis bagi warga lansia yang sedang menunggu giliran nomor antrean.',
          Q03: 'Kami selalu berusaha melayani dengan ramah dan sabar. Jika ada berkas pemohon yang belum lengkap, kami jelaskan syarat kekurangannya secara tertulis agar warga tidak bolak-balik.',
        },
      },
      {
        id: 'inf_03',
        name: 'Sdr. Achmad Dani',
        role: 'Warga Pemohon Layanan',
        institution: 'Masyarakat Desa Panglegur',
        answers: {
          Q01: 'Pengalaman saya mengurus pembaruan KTP kemarin terbilang cukup cepat, datang pagi jam 8 langsung dapat nomor antrean dan berkas selesai diverifikasi dalam waktu kurang dari satu jam.',
          Q02: 'Ruang tunggunya bersih dan sejuk, hanya saja suara pengeras nomor panggilan terkadang kurang terdengar jelas jika suasana loket sedang ramai pengunjung.',
          Q03: 'Petugas loket sangat sopan dan informatif ketika menjawab pertanyaan saya mengenai persyaratan foto ulang. Pelayanan sekarang jauh lebih tertib dan memuaskan.',
        },
      },
    ],
  },
  {
    id: 'case_bansos',
    badge: 'Kebijakan Publik',
    category: 'Perlindungan & Bantuan Sosial',
    title: 'Implementasi Kebijakan Penyaluran Bantuan Sosial (Bansos) & Ketepatan Sasaran Warga',
    research_topic: 'Kebijakan Publik & Pengentasan Kemiskinan',
    description: 'Evaluasi kualitatif mengenai verifikasi faktual data kemiskinan DTKS, kelancaran distribusi logistik, dan akuntabilitas penyaluran bantuan.',
    target_informants: 'Kepala Bidang Sosial, Pendamping Bansos Lapangan, Keluarga Penerima Manfaat',
    nodes: [
      {
        id: 'node_1',
        code: 'TEMA01',
        name: 'Akurasi Validasi Data DTKS',
        description: 'Pembaruan data kemiskinan, verifikasi faktual lapangan, dan musyawarah desa.',
        color: '#583682',
      },
      {
        id: 'node_2',
        code: 'TEMA02',
        name: 'Kelancaran Distribusi Bantuan',
        description: 'Ketepatan jadwal penerimaan, alur pencairan bank/pos, dan ketiadaan potongan liar.',
        color: '#4269a6',
      },
      {
        id: 'node_3',
        code: 'TEMA03',
        name: 'Dampak & Akuntabilitas Publik',
        description: 'Pemanfaatan bantuan untuk kebutuhan pokok dan transparansi daftar penerima.',
        color: '#a96817',
      },
    ],
    questions: [
      {
        id: 'q_1',
        code: 'Q01',
        question: 'Bagaimana prosedur pembaruan dan verifikasi faktual data calon penerima bansos agar tepat sasaran?',
        objective: 'Menganalisis validitas data sasaran',
        target_nodes: ['TEMA01'],
      },
      {
        id: 'q_2',
        code: 'Q02',
        question: 'Bagaimana kelancaran alur penyaluran dana/sembako dan apakah terdapat kendala biaya administrasi?',
        objective: 'Menilai efisiensi distribusi',
        target_nodes: ['TEMA02'],
      },
      {
        id: 'q_3',
        code: 'Q03',
        question: 'Bagaimana transparansi daftar warga penerima dan dampak bantuan terhadap pemenuhan kebutuhan dasar?',
        objective: 'Mengukur dampak kebijakan',
        target_nodes: ['TEMA03'],
      },
    ],
    informants: [
      {
        id: 'inf_01',
        name: 'Bpk. Bambang S., M.Si',
        role: 'Kepala Bidang Bantuan Sosial',
        institution: 'Dinas Sosial Kabupaten',
        answers: {
          Q01: 'Kebijakan kami mewajibkan pemutakhiran data melalui Musyawarah Desa berkala agar nama warga yang sudah mampu atau pindah domisili dapat segera dialihkan kepada keluarga yang lebih berhak.',
          Q02: 'Penyaluran dana non-tunai langsung ditransfer ke rekening Kartu Keluarga Sejahtera (KKS) bekerja sama dengan bank pemerintah, sehingga menutup peluang adanya pungutan liar.',
          Q03: 'Daftar penerima bansos kami pasang terbuka di papan informasi balai desa. Data evaluasi menunjukkan bantuan ini sangat signifikan menopang daya beli pangan keluarga rentan.',
        },
      },
      {
        id: 'inf_02',
        name: 'Ibu Nurul Hidayati',
        role: 'Pendamping Program Bansos Lapangan',
        institution: 'Unit Pelaksana Teknis Daerah',
        answers: {
          Q01: 'Di lapangan, kami melakukan verifikasi geospasial dan survei kondisi fisik rumah tangga untuk mencocokkan data formulir dengan kondisi riil ekonomi keluarga calon penerima.',
          Q02: 'Penyaluran berjalan terjadwal per triwulan. Kendala kecil di lapangan biasanya terjadi bila kartu ATM milik lansia terblokir karena lupa nomor PIN, namun langsung kami dampingi ke kantor cabang bank.',
          Q03: 'Masyarakat merasa sangat terbantu dan kami terus mengedukasi agar dana bantuan diutamakan untuk kebutuhan gizi anak serta biaya perlengkapan sekolah anak-anak.',
        },
      },
      {
        id: 'inf_03',
        name: 'Bpk. Miskan',
        role: 'Keluarga Penerima Manfaat (KPM)',
        institution: 'Warga Dusun Tengah',
        answers: {
          Q01: 'Awalnya petugas desa bersama pendamping datang langsung memotret rumah saya dan mendata anggota keluarga secara teliti sebelum saya ditetapkan sebagai penerima resmi bansos.',
          Q02: 'Alhamdulillah uang bantuan masuk utuh sesuai nominal melalui kartu ATM tanpa ada potongan seribu rupiah pun dari pihak perangkat desa.',
          Q03: 'Bantuan ini sangat meringankan beban dapur keluarga kami untuk membeli beras dan kebutuhan pokok sehari-hari saat hasil panen musim kemarau sedang menurun.',
        },
      },
    ],
  },
  {
    id: 'case_digital',
    badge: 'Manajemen Publik',
    category: 'Transformasi Digital & SPBE',
    title: 'Kesiapan Transformasi Digital & Disiplin Kerja ASN di Lingkungan Pemerintah Daerah',
    research_topic: 'Manajemen Publik & Tata Kelola SPBE',
    description: 'Analisis kualitatif terhadap adopsi absensi berbasis lokasi (geofencing), otomatisasi persuratan digital, dan disiplin aparatur sipil negara.',
    target_informants: 'Kepala BKPSDM, Staf IT / Pranata Komputer, Pegawai Pelaksana',
    nodes: [
      {
        id: 'node_1',
        code: 'TEMA01',
        name: 'Literasi & Adaptasi Digital',
        description: 'Kemahiran menggunakan aplikasi kerja, pelatihan berkala, dan penolakan perubahan.',
        color: '#583682',
      },
      {
        id: 'node_2',
        code: 'TEMA02',
        name: 'Disiplin Jam Kerja & Geofencing',
        description: 'Penerapan absensi berbasis GPS dan kepatuhan kehadiran harian pegawai.',
        color: '#287a58',
      },
      {
        id: 'node_3',
        code: 'TEMA03',
        name: 'Keandalan Infrastruktur & Server',
        description: 'Stabilitas koneksi internet kantor, kapasitas server, dan kecepatan bantuan teknis.',
        color: '#b63b48',
      },
    ],
    questions: [
      {
        id: 'q_1',
        code: 'Q01',
        question: 'Bagaimana kesiapan dan respons adaptasi pegawai dalam mengoperasikan sistem naskah dinas digital?',
        objective: 'Menilai literasi digital aparatur',
        target_nodes: ['TEMA01'],
      },
      {
        id: 'q_2',
        code: 'Q02',
        question: 'Bagaimana efektivitas absensi berbasis geofencing terhadap peningkatan disiplin jam kerja ASN?',
        objective: 'Mengevaluasi pengawasan disiplin',
        target_nodes: ['TEMA02'],
      },
      {
        id: 'q_3',
        code: 'Q03',
        question: 'Apa saja tantangan jaringan internet dan keandalan server yang dihadapi selama implementasi?',
        objective: 'Mengidentifikasi kendala teknis',
        target_nodes: ['TEMA03'],
      },
    ],
    informants: [
      {
        id: 'inf_01',
        name: 'Bpk. Dr. Irwan H., M.M.',
        role: 'Kepala Badan Kepegawaian (BKPSDM)',
        institution: 'Pemerintah Kabupaten',
        answers: {
          Q01: 'Digitalisasi birokrasi adalah amanat SPBE nasional. Kami mengadakan bimbingan teknis bertahap kepada seluruh OPD agar proses disposisi surat tidak lagi membutuhkan tandatangan basah secara manual.',
          Q02: 'Penerapan absensi digital dengan deteksi wajah dan radius lokasi berhasil menekan angka keterlambatan apel pagi hingga di bawah lima persen serta memudahkan perhitungan tunjangan kinerja secara transparan.',
          Q03: 'Tantangan terbesar berada pada bandwidth internet di beberapa kantor kecamatan terpencil, sehingga kami mengalokasikan penguatan jaringan serat optik terpadu bersama Dinas Kominfo.',
        },
      },
      {
        id: 'inf_02',
        name: 'Sdr. Rian Pratama, S.Kom',
        role: 'Pranata Komputer / Staf IT',
        institution: 'Dinas Komunikasi & Informatika',
        answers: {
          Q01: 'Kami merancang antarmuka aplikasi sesederhana mungkin agar rekan-rekan staf yang berusia senior tetap mudah memahami alur kirim dan baca berkas digital tanpa kesulitan teknis.',
          Q02: 'Sistem presensi dilengkapi pencegah manipulasi GPS palsu (fake GPS). Data kehadiran otomatis tersinkronisasi ke server data center setiap 10 detik secara aman.',
          Q03: 'Kami menyiapkan tim helpdesk siaga 24 jam dan backup server otomatis sehingga jika terjadi lonjakan akses di pagi hari, aplikasi tetap lancar diakses tanpa down.',
        },
      },
      {
        id: 'inf_03',
        name: 'Ibu Dra. Hj. Susilowati',
        role: 'Pegawai Senior Pelaksana Administrasi',
        institution: 'Bagian Organisasi Setda',
        answers: {
          Q01: 'Awalnya kami yang sudah berusia di atas 50 tahun agak canggung menggunakan aplikasi surat di HP, namun setelah mengikuti simulasi dari tim IT, ternyata pekerjaannya jauh lebih praktis dan cepat selesai.',
          Q02: 'Sekarang semuanya lebih tertib karena jam masuk dan pulang tercatat akurat di sistem, tidak ada lagi kekhawatiran presensi titip tandatangan.',
          Q03: 'Kadang-kadang saat hujan deras jaringan internet kantor sempat melambat, tapi secara umum sistem digital ini sangat membantu memangkas tumpukan berkas kertas di meja kerja.',
        },
      },
    ],
  },
];

export const NvivoPracticePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [practices, setPractices] = useState<NvivoPractice[]>([]);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePractice, setActivePractice] = useState<NvivoPractice | null>(null);

  // Workflow Steps: 'transcripts' | 'coding' | 'matrix' | 'export'
  const [activeTab, setActiveTab] = useState<'transcripts' | 'coding' | 'matrix' | 'export'>('transcripts');

  // Selected Informant for Tab 1
  const [selectedInfIndex, setSelectedInfIndex] = useState(0);

  // Matrix Filter for Tab 3
  const [matrixFilterNode, setMatrixFilterNode] = useState('all');

  // New Custom Practice Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('Administrasi Publik');
  const [newDesc, setNewDesc] = useState('');
  const [newTargetInformants, setNewTargetInformants] = useState('Pimpinan, Staf Pelaksana, Masyarakat');
  const [creating, setCreating] = useState(false);

  // Question Modal (Add / Edit)
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [editingQuestionIndex, setEditingQuestionIndex] = useState<number | null>(null);
  const [questionCode, setQuestionCode] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [questionObjective, setQuestionObjective] = useState('');
  const [questionTargetNodes, setQuestionTargetNodes] = useState<string[]>([]);

  // Node / Theme Modal (Add / Edit)
  const [isNodeModalOpen, setIsNodeModalOpen] = useState(false);
  const [editingNodeIndex, setEditingNodeIndex] = useState<number | null>(null);
  const [nodeCode, setNodeCode] = useState('');
  const [nodeName, setNodeName] = useState('');
  const [nodeDescription, setNodeDescription] = useState('');
  const [nodeColor, setNodeColor] = useState('#583682');

  // Actions state
  const [saving, setSaving] = useState(false);
  const [copiedTranscript, setCopiedTranscript] = useState(false);
  const [copiedCodebook, setCopiedCodebook] = useState(false);
  const [copiedMatrix, setCopiedMatrix] = useState(false);
  const [showPreviewText, setShowPreviewText] = useState(false);

  useEffect(() => {
    fetchPractices();
  }, []);

  const fetchPractices = async () => {
    setLoading(true);
    try {
      const res = await servicesService.getMyNvivoPractices();
      setHasAccess(res.has_access);
      setPractices(res.items || []);
    } catch (err: any) {
      if (err?.response?.status === 403) {
        setHasAccess(false);
      } else {
        alert.error('Gagal Memuat Data', err?.response?.data?.message || err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPractice = async (p: NvivoPractice) => {
    try {
      const full = await servicesService.getNvivoPractice(p.id);
      setActivePractice(full);
      setActiveTab('transcripts');
      setSelectedInfIndex(0);
    } catch (err: any) {
      alert.error('Gagal Membuka Latihan', err?.response?.data?.message || err.message);
    }
  };

  const handleSelectStarterCase = async (starter: StarterCaseStudy) => {
    setCreating(true);
    try {
      const created = await servicesService.createNvivoPractice({
        title: starter.title,
        research_topic: starter.research_topic,
        description: starter.description,
        target_informants: starter.target_informants,
        questions: starter.questions,
        nodes: starter.nodes,
        informants: starter.informants,
      });
      alert.toast(`Studi kasus "${starter.title}" berhasil dimuat!`, 'success');
      await fetchPractices();
      setActivePractice(created);
      setActiveTab('transcripts');
      setSelectedInfIndex(0);
    } catch (err: any) {
      alert.error('Gagal Memuat Studi Kasus', err?.response?.data?.message || err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleCreateNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      alert.toast('Judul penelitian wajib diisi.', 'warning');
      return;
    }

    setCreating(true);
    try {
      const titleStr = newTitle.trim();
      const topicStr = newTopic.trim() || 'Riset Kualitatif Administrasi Publik';
      const created = await servicesService.createNvivoPractice({
        title: titleStr,
        research_topic: topicStr,
        description: newDesc.trim() || '',
        target_informants: newTargetInformants.trim() || 'Pimpinan, Staf Teknis, Masyarakat Pemohon',
        nodes: [
          {
            id: 'node_1',
            code: 'TEMA01',
            name: 'Efektivitas & Kepatuhan Prosedur (SOP)',
            description: 'Kepatuhan alur kerja, standar waktu penyelesaian, dan kejelasan regulasi.',
            color: '#583682',
          },
          {
            id: 'node_2',
            code: 'TEMA02',
            name: 'Kesiapan Sarana & Sumber Daya',
            description: 'Ketersediaan fasilitas pendukung, kapasitas infrastruktur, dan kesiapan staf.',
            color: '#287a58',
          },
          {
            id: 'node_3',
            code: 'TEMA03',
            name: 'Responsivitas & Dampak Layanan',
            description: 'Kecepatan tindak lanjut keluhan, transparansi, dan manfaat yang dirasakan publik.',
            color: '#a96817',
          },
        ],
        questions: [
          {
            id: 'q_1',
            code: 'Q01',
            question: `Bagaimana efektivitas pelaksanaan dan kepatuhan standar waktu kerja terkait ${titleStr}?`,
            objective: 'Menganalisis kepatuhan alur kerja dan prosedur operasional baku',
            target_nodes: ['TEMA01'],
          },
          {
            id: 'q_2',
            code: 'Q02',
            question: 'Bagaimana kelengkapan fasilitas pendukung dan kompetensi aparatur dalam menjalankan tugas?',
            objective: 'Mengidentifikasi kelayakan sarana fisik dan kesiapan sumber daya pelaksana',
            target_nodes: ['TEMA02'],
          },
          {
            id: 'q_3',
            code: 'Q03',
            question: 'Bagaimana responsivitas petugas dalam menangani kendala dan apa dampak nyata yang dirasakan masyarakat?',
            objective: 'Mengevaluasi akuntabilitas pelayanan dan dampak langsung kegiatan',
            target_nodes: ['TEMA03'],
          },
        ],
        informants: [
          {
            id: 'inf_01',
            name: 'Informan 1 (Unsur Pimpinan / Pembuat Kebijakan)',
            role: 'Pimpinan / Penanggung Jawab',
            institution: 'Instansi Pemerintah',
            answers: {},
          },
          {
            id: 'inf_02',
            name: 'Informan 2 (Unsur Pelaksana Teknis / Frontline)',
            role: 'Staf Pelaksana Operasional',
            institution: 'Unit Pelaksana Teknis',
            answers: {},
          },
          {
            id: 'inf_03',
            name: 'Informan 3 (Unsur Penerima Manfaat / Warga)',
            role: 'Masyarakat / Pengguna Layanan',
            institution: 'Masyarakat Terkait',
            answers: {},
          },
        ],
      });
      alert.toast('Lembar riset kualitatif berhasil dibuat!', 'success');
      setIsCreateModalOpen(false);
      setNewTitle('');
      setNewDesc('');
      await fetchPractices();
      setActivePractice(created);
      setActiveTab('transcripts');
      setSelectedInfIndex(0);
    } catch (err: any) {
      alert.error('Gagal Membuat Latihan', err?.response?.data?.message || err.message);
    } finally {
      setCreating(false);
    }
  };

  // Question Management Handlers
  const handleOpenAddQuestion = () => {
    if (!activePractice) return;
    const nextNum = (activePractice.questions || []).length + 1;
    setEditingQuestionIndex(null);
    setQuestionCode(`Q${String(nextNum).padStart(2, '0')}`);
    setQuestionText('');
    setQuestionObjective('');
    const firstNodeCode = activePractice.nodes?.[0]?.code;
    setQuestionTargetNodes(firstNodeCode ? [firstNodeCode] : []);
    setIsQuestionModalOpen(true);
  };

  const handleOpenEditQuestion = (index: number) => {
    if (!activePractice || !activePractice.questions?.[index]) return;
    const q = activePractice.questions[index];
    setEditingQuestionIndex(index);
    setQuestionCode(q.code || `Q${String(index + 1).padStart(2, '0')}`);
    setQuestionText(q.question || '');
    setQuestionObjective(q.objective || '');
    setQuestionTargetNodes(q.target_nodes || []);
    setIsQuestionModalOpen(true);
  };

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePractice) return;
    if (!questionText.trim()) {
      alert.toast('Teks pertanyaan wajib diisi.', 'warning');
      return;
    }
    const cleanCode = (questionCode.trim() || `Q${String((activePractice.questions || []).length + 1).padStart(2, '0')}`).toUpperCase();
    const questions = [...(activePractice.questions || [])];

    if (editingQuestionIndex !== null && editingQuestionIndex >= 0) {
      const oldCode = questions[editingQuestionIndex].code;
      questions[editingQuestionIndex] = {
        ...questions[editingQuestionIndex],
        code: cleanCode,
        question: questionText.trim(),
        objective: questionObjective.trim(),
        target_nodes: questionTargetNodes,
      };

      if (oldCode && oldCode !== cleanCode) {
        const informants = (activePractice.informants || []).map((inf) => {
          const answers = { ...(inf.answers || {}) };
          if (answers[oldCode] !== undefined) {
            answers[cleanCode] = answers[oldCode];
            delete answers[oldCode];
          }
          return { ...inf, answers };
        });
        setActivePractice({ ...activePractice, questions, informants });
      } else {
        setActivePractice({ ...activePractice, questions });
      }
      alert.toast(`Pertanyaan ${cleanCode} berhasil diperbarui.`, 'success');
    } else {
      const newQ: NvivoQuestionItem = {
        id: `q_${Date.now()}`,
        code: cleanCode,
        question: questionText.trim(),
        objective: questionObjective.trim(),
        target_nodes: questionTargetNodes,
      };
      questions.push(newQ);
      setActivePractice({ ...activePractice, questions });
      alert.toast(`Pertanyaan ${cleanCode} berhasil ditambahkan.`, 'success');
    }

    setIsQuestionModalOpen(false);
  };

  const handleDeleteQuestion = async (index: number) => {
    if (!activePractice || !activePractice.questions?.[index]) return;
    const q = activePractice.questions[index];
    const confirmed = await alert.confirm({
      title: 'Hapus Pertanyaan Wawancara?',
      text: `Apakah Anda yakin ingin menghapus pertanyaan "${q.code}: ${q.question}"? Tanggapan narasumber pada pertanyaan ini akan ikut terhapus.`,
      confirmButtonText: 'Ya, Hapus',
      isDangerous: true,
    });
    if (!confirmed) return;

    const questions = activePractice.questions.filter((_, i) => i !== index);
    const informants = (activePractice.informants || []).map((inf) => {
      const answers = { ...(inf.answers || {}) };
      if (q.code) delete answers[q.code];
      return { ...inf, answers };
    });

    setActivePractice({ ...activePractice, questions, informants });
    alert.toast(`Pertanyaan ${q.code} berhasil dihapus.`, 'info');
  };

  // Node / Theme Management Handlers
  const handleOpenAddNode = () => {
    if (!activePractice) return;
    const nextNum = (activePractice.nodes || []).length + 1;
    const colors = ['#583682', '#287a58', '#a96817', '#b63b48', '#2563eb', '#059669', '#d97706', '#dc2626'];
    const assignedColor = colors[(nextNum - 1) % colors.length];

    setEditingNodeIndex(null);
    setNodeCode(`TEMA${String(nextNum).padStart(2, '0')}`);
    setNodeName('');
    setNodeDescription('');
    setNodeColor(assignedColor);
    setIsNodeModalOpen(true);
  };

  const handleOpenEditNode = (index: number) => {
    if (!activePractice || !activePractice.nodes?.[index]) return;
    const n = activePractice.nodes[index];
    setEditingNodeIndex(index);
    setNodeCode(n.code || `TEMA${String(index + 1).padStart(2, '0')}`);
    setNodeName(n.name || '');
    setNodeDescription(n.description || '');
    setNodeColor(n.color || '#583682');
    setIsNodeModalOpen(true);
  };

  const handleSaveNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePractice) return;
    if (!nodeName.trim()) {
      alert.toast('Nama tema koding wajib diisi.', 'warning');
      return;
    }
    const cleanCode = (nodeCode.trim() || `TEMA${String((activePractice.nodes || []).length + 1).padStart(2, '0')}`).toUpperCase();
    const nodes = [...(activePractice.nodes || [])];

    if (editingNodeIndex !== null && editingNodeIndex >= 0) {
      const oldCode = nodes[editingNodeIndex].code;
      nodes[editingNodeIndex] = {
        ...nodes[editingNodeIndex],
        code: cleanCode,
        name: nodeName.trim(),
        description: nodeDescription.trim(),
        color: nodeColor,
      };

      if (oldCode && oldCode !== cleanCode) {
        const questions = (activePractice.questions || []).map((q) => {
          const tNodes = (q.target_nodes || []).map((c) => (c === oldCode ? cleanCode : c));
          return { ...q, target_nodes: tNodes };
        });
        setActivePractice({ ...activePractice, nodes, questions });
      } else {
        setActivePractice({ ...activePractice, nodes });
      }
      alert.toast(`Tema ${cleanCode} berhasil diperbarui.`, 'success');
    } else {
      const newNode: NvivoNodeItem = {
        id: `node_${Date.now()}`,
        code: cleanCode,
        name: nodeName.trim(),
        description: nodeDescription.trim(),
        color: nodeColor,
      };
      nodes.push(newNode);
      setActivePractice({ ...activePractice, nodes });
      alert.toast(`Tema ${cleanCode} berhasil ditambahkan.`, 'success');
    }

    setIsNodeModalOpen(false);
  };

  const handleDeleteNode = async (index: number) => {
    if (!activePractice || !activePractice.nodes?.[index]) return;
    const n = activePractice.nodes[index];
    const confirmed = await alert.confirm({
      title: 'Hapus Tema Koding?',
      text: `Apakah Anda yakin ingin menghapus tema "${n.code}: ${n.name}"? Tautan pada butir pertanyaan terkait akan dilepas.`,
      confirmButtonText: 'Ya, Hapus',
      isDangerous: true,
    });
    if (!confirmed) return;

    const nodes = activePractice.nodes.filter((_, i) => i !== index);
    const questions = (activePractice.questions || []).map((q) => ({
      ...q,
      target_nodes: (q.target_nodes || []).filter((c) => c !== n.code),
    }));

    setActivePractice({ ...activePractice, nodes, questions });
    alert.toast(`Tema ${n.code} berhasil dihapus.`, 'info');
  };

  const handleDeletePractice = async (id: string, title: string) => {
    const confirmed = await alert.confirm({
      title: 'Hapus Latihan NVivo?',
      text: `Apakah Anda yakin ingin menghapus latihan "${title}"? Data transkrip dan tema koding akan dihapus secara permanen.`,
      confirmButtonText: 'Ya, Hapus',
      isDangerous: true,
    });
    if (!confirmed) return;

    try {
      await servicesService.deleteNvivoPractice(id);
      alert.toast('Lembar latihan berhasil dihapus.', 'info');
      if (activePractice?.id === id) {
        setActivePractice(null);
      }
      await fetchPractices();
    } catch (err: any) {
      alert.error('Gagal Menghapus', err?.response?.data?.message || err.message);
    }
  };

  const handleSaveWorkspace = async () => {
    if (!activePractice) return;
    setSaving(true);
    try {
      const sanitizedQuestions = (activePractice.questions || []).map((q, idx) => ({
        id: q.id || `nq_${idx + 1}`,
        code: q.code || `Q${String(idx + 1).padStart(2, '0')}`,
        question: q.question || '',
        objective: q.objective || '',
        target_nodes: q.target_nodes || [],
      }));

      const sanitizedNodes = (activePractice.nodes || []).map((n, idx) => ({
        id: n.id || `node_${idx + 1}`,
        code: n.code || `TEMA${String(idx + 1).padStart(2, '0')}`,
        name: n.name || `Tema ${idx + 1}`,
        description: n.description || '',
        color: n.color || '#583682',
      }));

      const sanitizedInformants = (activePractice.informants || []).map((inf, idx) => ({
        id: inf.id || `inf_${String(idx + 1).padStart(2, '0')}`,
        name: inf.name || `Informan ${idx + 1}`,
        role: inf.role || 'Narasumber',
        institution: inf.institution || '',
        answers: inf.answers || {},
      }));

      const updated = await servicesService.updateNvivoPractice(activePractice.id, {
        title: activePractice.title || 'Latihan Kualitatif NVivo',
        research_topic: activePractice.research_topic || '',
        description: activePractice.description || '',
        target_informants: activePractice.target_informants || '',
        questions: sanitizedQuestions,
        nodes: sanitizedNodes,
        informants: sanitizedInformants,
      });
      setActivePractice(updated);
      alert.toast('Seluruh perubahan berhasil disimpan dengan aman.', 'success');
      fetchPractices();
    } catch (err: any) {
      alert.error('Gagal Menyimpan', err?.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSimulateTranscripts = async () => {
    if (!activePractice) return;
    const confirmed = await alert.confirm({
      title: 'Isi Transkrip Otomatis?',
      text: 'Sistem akan mengisi kutipan jawaban realistis dari 3 narasumber (Pimpinan, Staf Teknis, dan Masyarakat).',
      confirmButtonText: 'Ya, Isi Otomatis',
      cancelButtonText: 'Batal',
    });
    if (!confirmed) return;

    setSaving(true);
    try {
      const updated = await servicesService.simulateNvivoPractice(activePractice.id);
      setActivePractice(updated);
      alert.toast('Transkrip 3 narasumber berhasil diperbarui!', 'success');
      fetchPractices();
    } catch (err: any) {
      alert.error('Gagal Memuat Simulasi', err?.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateInformantAnswer = (infIdx: number, qCode: string, ans: string) => {
    if (!activePractice) return;
    const updated = [...activePractice.informants];
    const inf = { ...updated[infIdx] };
    inf.answers = { ...(inf.answers || {}), [qCode]: ans };
    updated[infIdx] = inf;
    setActivePractice({ ...activePractice, informants: updated });
  };

  const handleUpdateInformantField = (infIdx: number, field: keyof NvivoInformantItem, val: string) => {
    if (!activePractice) return;
    const updated = [...activePractice.informants];
    updated[infIdx] = { ...updated[infIdx], [field]: val };
    setActivePractice({ ...activePractice, informants: updated });
  };

  const handleAddInformant = () => {
    if (!activePractice) return;
    const nextIdx = activePractice.informants.length + 1;
    const newInf: NvivoInformantItem = {
      id: `inf_${Date.now()}`,
      name: `Informan ${nextIdx} (Narasumber Baru)`,
      role: 'Informan Lapangan',
      institution: 'Instansi / Desa',
      answers: {},
    };
    const updated = [...activePractice.informants, newInf];
    setActivePractice({ ...activePractice, informants: updated });
    setSelectedInfIndex(updated.length - 1);
    alert.toast(`Narasumber ${nextIdx} berhasil ditambahkan. Silakan isi jawabannya.`, 'info');
  };

  const handleDeleteInformant = (idx: number) => {
    if (!activePractice) return;
    const updated = activePractice.informants.filter((_, i) => i !== idx);
    setActivePractice({ ...activePractice, informants: updated });
    setSelectedInfIndex(Math.max(0, idx - 1));
  };

  // Format Auto-Code NVivo Heading
  const generateAutocodeDoc = () => {
    if (!activePractice) return '';
    let text = `TRANSKRIP WAWANCARA KUALITATIF (SIAP IMPOR KE SOFTWARE NVIVO)\n`;
    text += `Judul Penelitian : ${activePractice.title}\n`;
    text += `Topik Utama      : ${activePractice.research_topic || 'Riset Kualitatif FIA'}\n`;
    text += `Format Penulisan : Heading 1 (Narasumber) / Heading 2 (Pertanyaan)\n`;
    text += `Keterangan       : Siap digunakan pada wizard Auto Code NVivo Desktop\n`;
    text += `========================================================================\n\n`;

    (activePractice.informants || []).forEach((inf, idx) => {
      text += `# INFORMAN ${idx + 1}: ${inf.name} (${inf.role}${inf.institution ? ` - ${inf.institution}` : ''})\n\n`;

      (activePractice.questions || []).forEach((q) => {
        text += `## ${q.code}: ${q.question}\n`;
        const ans = inf.answers?.[q.code]?.trim() || '(Tidak ada catatan tanggapan)';
        text += `[TRANSKRIP JAWABAN VERBATIM]:\n${ans}\n\n`;
      });

      text += `------------------------------------------------------------------------\n\n`;
    });

    return text;
  };

  const generateCodebookCsv = () => {
    if (!activePractice) return '';
    const headers = ['Node Code', 'Node Name', 'Hierarchical Path', 'Description', 'Color', 'Associated Questions'];
    const lines = [headers.join(',')];

    (activePractice.nodes || []).forEach((n) => {
      const linkedQs = (activePractice.questions || [])
        .filter((q) => (q.target_nodes || []).includes(n.code))
        .map((q) => q.code)
        .join('; ');

      const cleanDesc = `"${(n.description || '').replace(/"/g, '""')}"`;
      const cleanName = `"${n.name.replace(/"/g, '""')}"`;
      const cleanPath = `"${activePractice.research_topic || 'Penelitian'}\\${n.name.replace(/"/g, '""')}"`;
      lines.push([n.code, cleanName, cleanPath, cleanDesc, n.color || '#583682', `"${linkedQs}"`].join(','));
    });

    return lines.join('\n');
  };

  const handleDownloadTranscript = () => {
    const content = generateAutocodeDoc();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Transkrip_NVivo_${(activePractice?.title || 'Wawancara').replace(/[^a-zA-Z0-9]/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    alert.toast('Berkas transkrip NVivo (.txt) berhasil diunduh.', 'success');
  };

  const handleDownloadCodebook = () => {
    const content = generateCodebookCsv();
    const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Codebook_Tema_${(activePractice?.title || 'NVivo').replace(/[^a-zA-Z0-9]/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    alert.toast('Berkas Codebook NVivo (.csv) berhasil diunduh.', 'success');
  };

  const handleCopyClipboard = (text: string, type: 'transcript' | 'codebook' | 'matrix') => {
    navigator.clipboard.writeText(text);
    if (type === 'transcript') {
      setCopiedTranscript(true);
      setTimeout(() => setCopiedTranscript(false), 2000);
    } else if (type === 'codebook') {
      setCopiedCodebook(true);
      setTimeout(() => setCopiedCodebook(false), 2000);
    } else {
      setCopiedMatrix(true);
      setTimeout(() => setCopiedMatrix(false), 2000);
    }
    alert.toast('Teks berhasil disalin ke clipboard.', 'success');
  };

  // Helper salin teks matriks Bab 4 ke format Word
  const generateBab4Text = () => {
    if (!activePractice) return '';
    let doc = `HASIL ANALISIS KUALITATIF & REDUKSI DATA (BAB 4 SKRIPSI)\n`;
    doc += `Judul Penelitian: ${activePractice.title}\n`;
    doc += `Fokus Penelitian: ${activePractice.research_topic}\n\n`;
    doc += `========================================================================\n\n`;

    (activePractice.nodes || []).forEach((node, nIdx) => {
      doc += `4.${nIdx + 1}. Pembahasan Tematik: ${node.name}\n`;
      doc += `Deskripsi Fokus: ${node.description}\n\n`;

      const relatedQuestions = (activePractice.questions || []).filter(
        (q) => (q.target_nodes || []).includes(node.code)
      );

      relatedQuestions.forEach((q) => {
        doc += `Pertanyaan: "${q.question}"\n\n`;
        (activePractice.informants || []).forEach((inf) => {
          const ans = inf.answers?.[q.code]?.trim() || '-';
          doc += `• ${inf.name} (${inf.role}):\n  "${ans}"\n\n`;
        });
      });

      const focusText = node.description
        ? node.description.toLowerCase()
        : `aspek ${node.name.toLowerCase()} yang perlu diperkuat secara konsisten`;
      doc += `Sintesis Temuan: Berdasarkan triangulasi data narasumber di atas terkait "${node.name}", mayoritas informan menekankan pentingnya ${focusText} guna memastikan ketercapaian tujuan program secara optimal.\n\n`;
      doc += `------------------------------------------------------------------------\n\n`;
    });

    return doc;
  };

  // LOCKED STATE (Izin Akses Mahasiswa)
  if (!loading && hasAccess === false) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#e6e1eb] rounded-[12px] p-8 shadow-xs">
          <div className="w-14 h-14 rounded-full bg-[#f6f2fa] text-[#583682] flex items-center justify-center mx-auto mb-4 border border-[#e6e1eb]">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="font-display font-bold text-lg text-[#24212b] mb-1">
            Akses Laboratorium NVivo Belum Aktif
          </h2>
          <p className="text-xs text-[#706a7c] leading-relaxed mb-6">
            Akun Anda belum memiliki izin akses laboratorium NVivo. Mahasiswa aktif dapat meminta aktivasi izin akses ke admin laboratorium.
          </p>
          <div className="flex items-center justify-center gap-2">
            <Button variant="secondary" onClick={() => navigate('/dashboard')} className="text-xs">
              Kembali ke Beranda
            </Button>
            <Button variant="primary" onClick={fetchPractices} className="text-xs font-bold">
              Muat Ulang Izin
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 2: RUANG KERJA ANALISIS NVIVO (WORKSPACE TERPANDU)
  // ==========================================================================
  if (activePractice) {
    const currentInf = activePractice.informants?.[selectedInfIndex];

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 font-sans">
        {/* Header Lembar Kerja matching SPSS */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-[#e6e1eb]">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setActivePractice(null);
                fetchPractices();
              }}
              className="p-2 text-[#583682] hover:bg-[#ede5f7] rounded-[6px] transition flex items-center gap-1.5 text-xs font-bold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar
            </button>
            <div className="h-5 w-[1px] bg-[#d8cde6]" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-[#24212b] line-clamp-1">
                  {activePractice.title}
                </h1>
              </div>
              <p className="text-xs text-[#595562] mt-0.5">
                Topik: <span className="font-semibold text-[#583682]">{activePractice.research_topic || 'Administrasi Publik'}</span> · {activePractice.informants?.length || 0} Narasumber · {activePractice.nodes?.length || 0} Tema Koding
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={handleSimulateTranscripts}
              disabled={saving}
              className="text-xs font-semibold"
              title="Isi otomatis kutipan 3 narasumber"
            >
              Simulasi Jawaban
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveWorkspace}
              isLoading={saving}
              className="text-xs font-bold"
            >
              Simpan
            </Button>
          </div>
        </div>

        {/* 4-Step Navigasi Alur Kerja NVivo (Horizontal Underline Tabs matching SPSS) */}
        <div className="flex border-b border-[#e6e1eb] gap-2 sm:gap-6 mb-6 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('transcripts')}
            className={`pb-3 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'transcripts'
                ? 'border-[#583682] text-[#583682] font-bold'
                : 'border-transparent text-[#595562] hover:text-[#24212b]'
            }`}
          >
            <span>1. Transkrip Wawancara</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#eae2f5] text-[#583682] font-bold">
              {activePractice.informants?.length || 0} Informan
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('coding')}
            className={`pb-3 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'coding'
                ? 'border-[#583682] text-[#583682] font-bold'
                : 'border-transparent text-[#595562] hover:text-[#24212b]'
            }`}
          >
            <span>2. Koding Tematik (Nodes)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#eae2f5] text-[#583682] font-bold">
              {activePractice.nodes?.length || 0} Tema
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`pb-3 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'matrix'
                ? 'border-[#583682] text-[#583682] font-bold'
                : 'border-transparent text-[#595562] hover:text-[#24212b]'
            }`}
          >
            <span>3. Matriks Bab 4 Skripsi</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold">
              Triangulasi
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`pb-3 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'export'
                ? 'border-[#583682] text-[#583682] font-bold'
                : 'border-transparent text-[#595562] hover:text-[#24212b]'
            }`}
          >
            <span>4. Ekspor NVivo Desktop</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#eae2f5] text-[#583682] font-bold">
              .txt & .csv
            </span>
          </button>
        </div>

        {/* ================================================================ */}
        {/* TAHAP 1: TRANSKRIP WAWANCARA & NARASUMBER                        */}
        {/* ================================================================ */}
        {activeTab === 'transcripts' && (
          <div className="space-y-4">
            <div className="bg-[#fcfbfe] border border-[#f0ebf5] rounded-[8px] p-3.5 text-xs text-[#595562] leading-relaxed">
              <strong className="text-[#24212b]">Cara Kerja Tahap 1:</strong> Pilih salah satu nama narasumber di bawah. Anda dapat membaca narasi wawancaranya atau mengetikkan hasil wawancara baru. Setiap pertanyaan otomatis terhubung dengan tema koding. Anda juga dapat menambah, mengedit, atau menghapus butir pertanyaan dan narasumber.
            </div>

            <div className="bg-white border border-[#e6e1eb] rounded-[8px] p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#f1edf5]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#24212b]">Pilih Narasumber:</span>
                  <span className="text-[11px] text-[#706a7c]">
                    ({(activePractice.informants || []).length} Informan · {(activePractice.questions || []).length} Pertanyaan)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" onClick={handleOpenAddQuestion} leftIcon={<Plus className="w-3.5 h-3.5" />} className="text-xs h-7.5 px-3 font-semibold">
                    Tambah Pertanyaan
                  </Button>
                  <Button variant="secondary" onClick={handleAddInformant} leftIcon={<Plus className="w-3.5 h-3.5" />} className="text-xs h-7.5 px-3 font-semibold">
                    Tambah Narasumber
                  </Button>
                </div>
              </div>

              {/* Tab Pill Narasumber */}
              {(activePractice.informants || []).length > 0 ? (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {activePractice.informants.map((inf, idx) => (
                    <button
                      key={inf.id || idx}
                      type="button"
                      onClick={() => setSelectedInfIndex(idx)}
                      className={`px-3 py-2 rounded-[6px] text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-2 ${
                        selectedInfIndex === idx
                          ? 'bg-[#583682] text-white shadow-xs'
                          : 'bg-[#faf9fc] text-[#706a7c] hover:bg-[#f6f2fa] border border-[#e6e1eb]'
                      }`}
                    >
                      <span>{inf.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded ${selectedInfIndex === idx ? 'bg-white/20' : 'bg-black/5'}`}>
                        {inf.role}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center bg-[#faf9fc] rounded-[8px] border border-dashed border-[#d8cde6]">
                  <p className="text-xs text-[#706a7c] mb-2 font-semibold">Belum ada narasumber terdaftar.</p>
                  <Button variant="primary" onClick={handleAddInformant} leftIcon={<Plus className="w-3.5 h-3.5" />} className="text-xs">
                    Tambah Narasumber Pertama
                  </Button>
                </div>
              )}

              {/* Lembar Percakapan / Transkrip Narasumber Terpilih */}
              {currentInf ? (
                <div className="space-y-4 pt-1">
                  {/* Profil Singkat Informan */}
                  <div className="p-3 bg-[#faf9fc] border border-[#ede5f7] rounded-[6px] grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#706a7c] mb-1">Nama Narasumber</label>
                      <input
                        type="text"
                        value={currentInf.name}
                        onChange={(e) => handleUpdateInformantField(selectedInfIndex, 'name', e.target.value)}
                        className="w-full text-xs p-1.5 bg-white border border-[#cfc9d6] rounded font-semibold text-[#24212b] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#706a7c] mb-1">Peran / Jabatan</label>
                      <input
                        type="text"
                        value={currentInf.role}
                        onChange={(e) => handleUpdateInformantField(selectedInfIndex, 'role', e.target.value)}
                        className="w-full text-xs p-1.5 bg-white border border-[#cfc9d6] rounded text-[#24212b] outline-none"
                      />
                    </div>
                    <div className="flex items-end justify-between gap-2">
                      <div className="flex-1">
                        <label className="block text-[11px] font-bold text-[#706a7c] mb-1">Instansi / Lokasi</label>
                        <input
                          type="text"
                          value={currentInf.institution || ''}
                          onChange={(e) => handleUpdateInformantField(selectedInfIndex, 'institution', e.target.value)}
                          className="w-full text-xs p-1.5 bg-white border border-[#cfc9d6] rounded text-[#24212b] outline-none"
                        />
                      </div>
                      {activePractice.informants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteInformant(selectedInfIndex)}
                          className="p-1.5 text-[#706a7c] hover:text-[#b63b48] hover:bg-[#feecee] rounded transition cursor-pointer"
                          title="Hapus narasumber ini"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Daftar Butir Pertanyaan & Transkrip Jawaban */}
                  <div className="space-y-3">
                    {(activePractice.questions || []).length > 0 ? (
                      activePractice.questions.map((q, qIdx) => {
                        const ans = currentInf.answers?.[q.code] || '';
                        const linkedNodes = (activePractice.nodes || []).filter((n) => (q.target_nodes || []).includes(n.code));

                        return (
                          <div
                            key={q.code || qIdx}
                            className="bg-white p-3.5 border border-[#e6e1eb] rounded-[8px] space-y-2 hover:border-[#cfc9d6] transition"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-2 flex-1">
                                <span className="font-mono font-bold text-[#583682] bg-[#f6f2fa] px-1.5 py-0.5 rounded text-[11px] shrink-0">
                                  {q.code}
                                </span>
                                <div>
                                  <span className="text-xs font-bold text-[#24212b] leading-relaxed block">
                                    {q.question}
                                  </span>
                                  {q.objective && (
                                    <span className="text-[10px] text-[#706a7c] italic mt-0.5 block">
                                      Tujuan Analisis: {q.objective}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {linkedNodes.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mr-1">
                                    {linkedNodes.map((n) => (
                                      <span
                                        key={n.code}
                                        className="text-[10px] font-bold text-white px-2 py-0.5 rounded-full shrink-0"
                                        style={{ backgroundColor: n.color || '#583682' }}
                                      >
                                        {n.name}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditQuestion(qIdx)}
                                  className="p-1 text-[#583682] hover:bg-[#ede5f7] rounded transition cursor-pointer"
                                  title="Edit butir pertanyaan ini"
                                >
                                  <Pen className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteQuestion(qIdx)}
                                  className="p-1 text-[#706a7c] hover:text-[#b63b48] hover:bg-[#feecee] rounded transition cursor-pointer"
                                  title="Hapus pertanyaan ini"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <textarea
                              rows={3}
                              value={ans}
                              onChange={(e) => handleUpdateInformantAnswer(selectedInfIndex, q.code, e.target.value)}
                              placeholder="Ketik kutipan jawaban wawancara dari narasumber ini..."
                              className="w-full text-xs p-2.5 bg-[#faf9fc] border border-[#cfc9d6] focus:bg-white focus:border-[#583682] rounded text-[#24212b] outline-none transition leading-relaxed"
                            />
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-8 text-center bg-[#faf9fc] rounded-[8px] border border-dashed border-[#d8cde6]">
                        <p className="text-xs text-[#706a7c] mb-2 font-semibold">
                          Belum ada pertanyaan wawancara pada instrumen ini.
                        </p>
                        <Button variant="primary" onClick={handleOpenAddQuestion} leftIcon={<Plus className="w-3.5 h-3.5" />} className="text-xs">
                          Tambah Pertanyaan Wawancara Pertama
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-[#706a7c]">
                  Belum ada narasumber yang dipilih.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAHAP 2: PROSES KODING TEMATIK (NODES / CODING PREVIEW)          */}
        {/* ================================================================ */}
        {activeTab === 'coding' && (
          <div className="space-y-4">
            <div className="bg-[#fcfbfe] border border-[#f0ebf5] rounded-[8px] p-3.5 text-xs text-[#595562] leading-relaxed">
              <strong className="text-[#24212b]">Apa itu Koding di NVivo?</strong> Koding adalah proses menandai (<i>highlighting</i>) kalimat penting informan dan memasukkannya ke wadah tema yang disebut <b>Node</b>. Di bawah ini disimulasikan bagaimana software NVivo memberi label tema pada setiap kutipan verbatim narasumber. Anda dapat mengelola tema atau menambahkan tema koding baru.
            </div>

            {/* Header Manajemen Node / Tema */}
            <div className="flex items-center justify-between pb-1">
              <h3 className="text-xs font-bold text-[#24212b]">
                Daftar Wadah Tema Koding (Nodes)
              </h3>
              <Button
                variant="secondary"
                onClick={handleOpenAddNode}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                className="text-xs h-7.5 px-3 font-semibold"
              >
                Tambah Tema Koding
              </Button>
            </div>

            {/* Rangkuman Node / Tema yang Ditemukan */}
            {(activePractice.nodes || []).length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activePractice.nodes.map((node, nIdx) => {
                  let referenceCount = 0;
                  (activePractice.informants || []).forEach((inf) => {
                    (activePractice.questions || []).forEach((q) => {
                      if ((q.target_nodes || []).includes(node.code) && inf.answers?.[q.code]?.trim()) {
                        referenceCount++;
                      }
                    });
                  });

                  return (
                    <div
                      key={node.code || nIdx}
                      className="bg-white border border-[#e6e1eb] rounded-[8px] p-3.5 space-y-2 hover:border-[#cfc9d6] transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="text-[10px] font-bold text-white px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: node.color || '#583682' }}
                            >
                              {node.code}
                            </span>
                            <span className="text-[11px] font-semibold text-[#583682] bg-[#f6f2fa] px-1.5 py-0.2 rounded">
                              {referenceCount} Kutipan
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditNode(nIdx)}
                              className="p-1 text-[#583682] hover:bg-[#ede5f7] rounded transition cursor-pointer"
                              title="Edit tema ini"
                            >
                              <Pen className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteNode(nIdx)}
                              className="p-1 text-[#706a7c] hover:text-[#b63b48] hover:bg-[#feecee] rounded transition cursor-pointer"
                              title="Hapus tema ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <h4 className="text-xs font-bold text-[#24212b] mb-1">{node.name}</h4>
                        <p className="text-[11px] text-[#706a7c] leading-relaxed line-clamp-3">
                          {node.description || 'Tidak ada deskripsi tema.'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center bg-[#faf9fc] rounded-[8px] border border-dashed border-[#d8cde6]">
                <p className="text-xs text-[#706a7c] mb-2 font-semibold">
                  Belum ada tema koding (Node) yang dibuat.
                </p>
                <Button variant="primary" onClick={handleOpenAddNode} leftIcon={<Plus className="w-3.5 h-3.5" />} className="text-xs">
                  Tambah Tema Koding Pertama
                </Button>
              </div>
            )}

            {/* Tampilan Visual Koding */}
            <div className="bg-white border border-[#e6e1eb] rounded-[8px] p-4 space-y-3">
              <h3 className="text-xs font-bold text-[#24212b]">
                Hasil Penyorotan Teks (Visual Coding Strip)
              </h3>

              <div className="space-y-3 pt-1">
                {(activePractice.informants || []).map((inf, iIdx) => (
                  <div key={inf.id || iIdx} className="border border-[#e6e1eb] rounded-[6px] overflow-hidden">
                    <div className="px-3.5 py-2 bg-[#faf9fc] border-b border-[#e6e1eb] flex items-center justify-between text-xs">
                      <strong className="text-[#24212b]">
                        Narasumber: {inf.name} <span className="font-normal text-[#706a7c]">({inf.role})</span>
                      </strong>
                      <span className="text-[11px] text-[#583682] font-semibold">
                        {inf.institution || 'Instansi Terkait'}
                      </span>
                    </div>

                    <div className="p-3.5 space-y-2.5">
                      {(activePractice.questions || []).map((q) => {
                        const ans = inf.answers?.[q.code]?.trim() || '';
                        const linkedNodes = (activePractice.nodes || []).filter((n) => (q.target_nodes || []).includes(n.code));
                        const primaryNode = linkedNodes[0];

                        return (
                          <div key={q.code} className="text-xs space-y-1">
                            <div className="text-[11px] font-semibold text-[#706a7c]">
                              Pertanyaan: "{q.question}"
                            </div>
                            {ans ? (
                              <div className="flex items-start gap-2">
                                <div
                                  className="p-2.5 rounded-[4px] flex-1 leading-relaxed border-l-4"
                                  style={{
                                    backgroundColor: `${primaryNode?.color || '#583682'}0f`,
                                    borderColor: primaryNode?.color || '#583682',
                                  }}
                                >
                                  <span className="text-[#24212b]">"{ans}"</span>
                                </div>
                                {linkedNodes.length > 0 && (
                                  <div className="flex flex-col gap-1 shrink-0 self-center">
                                    {linkedNodes.map((ln) => (
                                      <span
                                        key={ln.code}
                                        className="text-[10px] font-bold text-white px-2 py-0.5 rounded text-center"
                                        style={{ backgroundColor: ln.color || '#583682' }}
                                      >
                                        Dikodekan: {ln.name}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-[#8a7f96] text-[11px] italic">(Belum ada kutipan jawaban)</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAHAP 3: MATRIKS ANALISIS BAB 4 SKRIPSI (HASIL TEMUAN)           */}
        {/* ================================================================ */}
        {activeTab === 'matrix' && (
          <div className="space-y-4">
            <div className="bg-[#fcfbfe] border border-[#f0ebf5] rounded-[8px] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#595562] leading-relaxed">
                <strong className="text-[#24212b]">Matriks Triangulasi Sumber (Bab 4):</strong> Tabel ini membandingkan jawaban antar-informan per tema riset, siap disalin langsung ke draf laporan skripsi kualitatif Anda.
              </div>
              <Button
                variant="primary"
                onClick={() => handleCopyClipboard(generateBab4Text(), 'matrix')}
                leftIcon={copiedMatrix ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4 text-white" />}
                className="text-xs font-bold shrink-0 self-start sm:self-auto"
              >
                {copiedMatrix ? 'Tersalin!' : 'Salin untuk Word Bab 4'}
              </Button>
            </div>

            <div className="bg-white border border-[#e6e1eb] rounded-[8px] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#24212b]">
                  Tabel Matriks Reduksi & Komparasi Antar-Narasumber
                </h3>
                <select
                  value={matrixFilterNode}
                  onChange={(e) => setMatrixFilterNode(e.target.value)}
                  className="text-xs px-2 py-1 bg-[#faf9fc] border border-[#cfc9d6] rounded text-[#24212b] outline-none cursor-pointer"
                >
                  <option value="all">Semua Tema Riset</option>
                  {activePractice.nodes.map((n) => (
                    <option key={n.code} value={n.code}>
                      {n.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border border-[#e6e1eb] rounded-[6px] overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#faf9fc] text-[#706a7c] border-b border-[#e6e1eb] font-bold">
                    <tr>
                      <th className="p-3 w-10 text-center">No</th>
                      <th className="p-3 w-40">Tema Kualitatif</th>
                      <th className="p-3 w-44">Informan & Jabatan</th>
                      <th className="p-3 min-w-[280px]">Kutipan Verbatim Wawancara</th>
                      <th className="p-3 w-44 text-right pr-4">Sintesis Reduksi Data</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0ebf5] bg-white">
                    {(() => {
                      const rows: any[] = [];
                      (activePractice.nodes || []).forEach((node) => {
                        if (matrixFilterNode !== 'all' && node.code !== matrixFilterNode) return;
                        const questions = (activePractice.questions || []).filter(
                          (q) => (q.target_nodes || []).includes(node.code)
                        );

                        questions.forEach((q) => {
                          (activePractice.informants || []).forEach((inf) => {
                            const ans = inf.answers?.[q.code]?.trim() || '';
                            rows.push({
                              node,
                              question: q,
                              informant: inf,
                              answer: ans,
                            });
                          });
                        });
                      });

                      if (rows.length === 0) {
                        return (
                          <tr>
                            <td colSpan={5} className="p-8 text-center text-[#706a7c]">
                              Tidak ada data matriks yang sesuai filter.
                            </td>
                          </tr>
                        );
                      }

                      return rows.map((r, idx) => (
                        <tr key={idx} className="hover:bg-[#faf9fc] transition">
                          <td className="p-3 text-center text-[#706a7c] font-mono text-[11px] align-top">
                            {idx + 1}
                          </td>
                          <td className="p-3 align-top">
                            <span
                              className="inline-block text-[10px] font-bold text-white px-2 py-0.5 rounded-full mb-1"
                              style={{ backgroundColor: r.node.color || '#583682' }}
                            >
                              {r.node.name}
                            </span>
                            <div className="text-[10px] text-[#706a7c] leading-tight">
                              {r.node.description}
                            </div>
                          </td>
                          <td className="p-3 align-top">
                            <div className="font-bold text-[#24212b]">{r.informant.name}</div>
                            <div className="text-[11px] text-[#583682]">{r.informant.role}</div>
                            <div className="text-[10px] text-[#706a7c]">{r.informant.institution}</div>
                          </td>
                          <td className="p-3 align-top leading-relaxed">
                            {r.answer ? (
                              <p className="italic text-[#24212b] bg-[#faf9fc] p-2 rounded border border-[#ede5f7]">
                                "{r.answer}"
                              </p>
                            ) : (
                              <span className="text-[#8a7f96] text-[11px] italic">(Tidak ada tanggapan)</span>
                            )}
                          </td>
                          <td className="p-3 align-top text-right pr-4 text-[11px] text-[#706a7c]">
                            {r.answer ? (
                              <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                                Tervalidasi Sumber
                              </span>
                            ) : (
                              <span>-</span>
                            )}
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAHAP 4: EKSPOR KE SOFTWARE NVIVO DESKTOP (BERKAS .TXT & .CSV)   */}
        {/* ================================================================ */}
        {activeTab === 'export' && (
          <div className="space-y-4">
            <div className="bg-[#fcfbfe] border border-[#f0ebf5] rounded-[8px] p-3.5 text-xs text-[#595562] leading-relaxed">
              <strong className="text-[#24212b]">Siap Masuk ke Software NVivo:</strong> Unduh kedua berkas di bawah ini. Berkas teks disusun dengan heading standar sehingga software NVivo di komputer laboratorium langsung mengenali nama informan dan kodenya secara otomatis.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* File 1: Transkrip .txt Auto-code */}
              <div className="bg-white border border-[#e6e1eb] rounded-[10px] p-5 flex flex-col justify-between space-y-4 shadow-2xs">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-[#24212b]">
                    1. Berkas Transkrip Wawancara (.txt)
                  </h3>
                  <p className="text-xs text-[#706a7c] leading-relaxed">
                    Format Heading 1 (Narasumber) dan Heading 2 (Pertanyaan). Langsung terbaca otomatis saat di-import ke NVivo menggunakan wizard <i>Auto-Code</i>.
                  </p>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <Button
                    variant="primary"
                    onClick={handleDownloadTranscript}
                    leftIcon={<Download className="w-4 h-4" />}
                    className="text-xs font-bold flex-1"
                  >
                    Unduh Berkas Transkrip (.txt)
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleCopyClipboard(generateAutocodeDoc(), 'transcript')}
                    className="h-9 px-3 text-xs text-[#583682] hover:bg-[#f6f2fa] border border-[#ede5f7] rounded-[6px] font-semibold transition cursor-pointer inline-flex items-center justify-center"
                    title="Salin isi teks transkrip"
                  >
                    {copiedTranscript ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* File 2: Codebook .csv */}
              <div className="bg-white border border-[#e6e1eb] rounded-[10px] p-5 flex flex-col justify-between space-y-4 shadow-2xs">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-[#24212b]">
                    2. Berkas Codebook Tema (.csv)
                  </h3>
                  <p className="text-xs text-[#706a7c] leading-relaxed">
                    Daftar seluruh tema koding (Nodes), kategori topik, dan keterangan definisi tema untuk di-import ke struktur Codebook NVivo.
                  </p>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={handleDownloadCodebook}
                    leftIcon={<Download className="w-4 h-4" />}
                    className="text-xs font-bold flex-1"
                  >
                    Unduh Codebook (.csv)
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleCopyClipboard(generateCodebookCsv(), 'codebook')}
                    className="h-9 px-3 text-xs text-[#583682] hover:bg-[#f6f2fa] border border-[#ede5f7] rounded-[6px] font-semibold transition cursor-pointer inline-flex items-center justify-center"
                    title="Salin isi CSV codebook"
                  >
                    {copiedCodebook ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Panduan 3 Langkah Membuka di NVivo Komputer Lab */}
            <div className="bg-white border border-[#e6e1eb] rounded-[10px] p-5 space-y-3 shadow-2xs">
              <h4 className="text-xs font-bold text-[#24212b]">
                Panduan 3 Langkah Membuka di Software NVivo Desktop:
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-[#faf9fc] rounded border border-[#e6e1eb] space-y-1">
                  <span className="text-[10px] font-bold text-[#583682] block">LANGKAH 1</span>
                  <strong className="text-[#24212b] block">Simpan File Transkrip</strong>
                  <span className="text-[#706a7c]">Unduh berkas <code>.txt</code> di atas dan simpan ke folder laptop/PC Anda.</span>
                </div>
                <div className="p-3 bg-[#faf9fc] rounded border border-[#e6e1eb] space-y-1">
                  <span className="text-[10px] font-bold text-[#583682] block">LANGKAH 2</span>
                  <strong className="text-[#24212b] block">Import ke Software NVivo</strong>
                  <span className="text-[#706a7c]">Buka NVivo ➔ Pilih tab <b>Import</b> ➔ klik <b>Files</b> ➔ pilih file transkrip tadi.</span>
                </div>
                <div className="p-3 bg-[#faf9fc] rounded border border-[#e6e1eb] space-y-1">
                  <span className="text-[10px] font-bold text-[#583682] block">LANGKAH 3</span>
                  <strong className="text-[#24212b] block">Gunakan Auto-Code</strong>
                  <span className="text-[#706a7c]">Klik kanan dokumen transkrip di NVivo ➔ pilih <b>Auto Code</b> ➔ <b>By Paragraph Style (Heading)</b>. Selesai!</span>
                </div>
              </div>
            </div>

            {/* Pratinjau Teks (Opsional) */}
            <div className="bg-white border border-[#e6e1eb] rounded-[8px] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowPreviewText(!showPreviewText)}
                className="w-full px-4 py-3 bg-[#faf9fc] hover:bg-[#f6f2fa] flex items-center justify-between text-xs font-bold text-[#24212b] transition cursor-pointer"
              >
                <span>
                  Pratinjau Isi Berkas Transkrip (.txt)
                </span>
                {showPreviewText ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showPreviewText && (
                <div className="p-4 bg-white border-t border-[#e6e1eb]">
                  <pre className="text-xs font-mono p-3 bg-[#faf9fc] rounded border border-[#e6e1eb] text-[#24212b] max-h-56 overflow-y-auto leading-relaxed">
                    {generateAutocodeDoc()}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAL: TAMBAH / EDIT PERTANYAAN WAWANCARA */}
        <Modal
          isOpen={isQuestionModalOpen}
          onClose={() => setIsQuestionModalOpen(false)}
          title={editingQuestionIndex !== null ? 'Edit Pertanyaan Wawancara' : 'Tambah Pertanyaan Wawancara'}
          maxWidth="md"
          footer={
            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" onClick={() => setIsQuestionModalOpen(false)} className="text-xs">
                Batal
              </Button>
              <Button
                type="submit"
                form="question-form"
                variant="primary"
                className="text-xs font-bold"
              >
                {editingQuestionIndex !== null ? 'Perbarui Pertanyaan' : 'Tambahkan'}
              </Button>
            </div>
          }
        >
          <form id="question-form" onSubmit={handleSaveQuestion} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#24212b] mb-1">
                  Kode Butir <span className="text-[#9a3440]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={questionCode}
                  onChange={(e) => setQuestionCode(e.target.value)}
                  placeholder="Contoh: Q01"
                  className="w-full text-xs font-mono font-bold text-[#583682] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold text-[#24212b] mb-1">
                  Fokus Analisis / Target Tema
                </label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(activePractice.nodes || []).length > 0 ? (
                    activePractice.nodes.map((n) => {
                      const isSelected = questionTargetNodes.includes(n.code);
                      return (
                        <button
                          key={n.code}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setQuestionTargetNodes(questionTargetNodes.filter((c) => c !== n.code));
                            } else {
                              setQuestionTargetNodes([...questionTargetNodes, n.code]);
                            }
                          }}
                          className={`text-[10px] font-bold px-2 py-1 rounded transition cursor-pointer flex items-center gap-1 ${
                            isSelected
                              ? 'text-white'
                              : 'bg-[#faf9fc] text-[#706a7c] border border-[#e6e1eb]'
                          }`}
                          style={isSelected ? { backgroundColor: n.color || '#583682' } : {}}
                        >
                          <span>{n.code}: {n.name}</span>
                        </button>
                      );
                    })
                  ) : (
                    <span className="text-[11px] text-[#706a7c] italic">
                      Belum ada tema koding. Anda dapat menambahkan tema pada Tab 2.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Kalimat Pertanyaan Wawancara <span className="text-[#9a3440]">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Contoh: Bagaimana efektivitas penerapan SOP dan estimasi waktu yang dirasakan oleh warga?"
                className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682] leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Tujuan Eksplorasi (Opsional)
              </label>
              <input
                type="text"
                value={questionObjective}
                onChange={(e) => setQuestionObjective(e.target.value)}
                placeholder="Contoh: Mengukur efisiensi alur pelayanan dan kepatuhan standar waktu"
                className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
              />
            </div>
          </form>
        </Modal>

        {/* MODAL: TAMBAH / EDIT TEMA KODING (NODE) */}
        <Modal
          isOpen={isNodeModalOpen}
          onClose={() => setIsNodeModalOpen(false)}
          title={editingNodeIndex !== null ? 'Edit Tema Koding (Node)' : 'Tambah Tema Koding Baru'}
          maxWidth="md"
          footer={
            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" onClick={() => setIsNodeModalOpen(false)} className="text-xs">
                Batal
              </Button>
              <Button
                type="submit"
                form="node-form"
                variant="primary"
                className="text-xs font-bold"
              >
                {editingNodeIndex !== null ? 'Perbarui Tema' : 'Tambahkan'}
              </Button>
            </div>
          }
        >
          <form id="node-form" onSubmit={handleSaveNode} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#24212b] mb-1">
                  Kode Node <span className="text-[#9a3440]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nodeCode}
                  onChange={(e) => setNodeCode(e.target.value)}
                  placeholder="Contoh: TEMA01"
                  className="w-full text-xs font-mono font-bold text-[#583682] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold text-[#24212b] mb-1">
                  Warna Label Tema
                </label>
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  {['#583682', '#287a58', '#a96817', '#b63b48', '#2563eb', '#059669', '#d97706', '#dc2626', '#4f46e5'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNodeColor(c)}
                      className={`w-6 h-6 rounded-full cursor-pointer transition ${
                        nodeColor === c ? 'ring-2 ring-offset-2 ring-[#583682] scale-110' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Nama Tema (Node Name) <span className="text-[#9a3440]">*</span>
              </label>
              <input
                type="text"
                required
                value={nodeName}
                onChange={(e) => setNodeName(e.target.value)}
                placeholder="Contoh: Kepatuhan Standar Waktu & SOP"
                className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Definisi & Ruang Lingkup Tema
              </label>
              <textarea
                rows={3}
                value={nodeDescription}
                onChange={(e) => setNodeDescription(e.target.value)}
                placeholder="Jelaskan batasan narasi informan yang dikategorikan ke dalam tema ini..."
                className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682] leading-relaxed"
              />
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 1: DAFTAR LATIHAN NVIVO & TEMPLATE MASTER (MATCHING SPSS)
  // ==========================================================================
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 font-sans">
      {/* Header Halaman (Identik dengan SPSS) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#e6e1eb] mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#24212b]">
            Latihan NVivo
          </h1>
          <p className="text-xs text-[#595562] mt-0.5">
            Praktik analisis kualitatif, koding wawancara (nodes), matriks Bab 4, dan ekspor berkas NVivo Desktop.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
          className="text-xs font-bold"
        >
          Buat Latihan Kualitatif
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-white border border-[#e6e1eb] rounded-[8px] animate-pulse p-5" />
          ))}
        </div>
      ) : practices.length === 0 && STARTER_CASE_STUDIES.length === 0 ? (
        <div className="p-12 text-center bg-white border border-[#e6e1eb] rounded-[8px]">
          <FileText className="w-12 h-12 text-[#d8cde6] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#24212b] mb-1">Belum Ada Lembar Latihan NVivo</h3>
          <p className="text-xs text-[#595562] max-w-md mx-auto mb-4">
            Mulai praktikum Anda dengan membuat instrumen kualitatif baru atau gunakan template master yang tersedia.
          </p>
          <Button
            variant="primary"
            onClick={() => setIsCreateModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
            className="text-xs"
          >
            Buat Latihan Pertama
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* 1. Lembar Latihan Saya (Milik Mahasiswa) */}
          {practices.map((p) => {
            const qCount = p.question_count ?? (p.questions || []).length;
            const nCount = p.node_count ?? (p.nodes || []).length;
            const infCount = p.informant_count ?? (p.informants || []).length;

            return (
              <div
                key={p.id}
                className="group bg-white border border-[#e6e1eb] hover:border-[#583682] rounded-[10px] p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="neutral">Latihan Saya</Badge>
                    <span className="text-[11px] font-mono font-bold text-[#583682] bg-[#f6f2fa] px-2 py-0.5 rounded">
                      {p.research_topic || 'KUALITATIF'}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#24212b] mb-1.5 line-clamp-2">
                    {p.title}
                  </h3>
                  <p className="text-xs text-[#595562] line-clamp-2 mb-4 leading-relaxed">
                    {p.description || 'Tidak ada deskripsi tambahan.'}
                  </p>

                  <div className="flex items-center gap-4 text-[11px] text-[#706a7c] pb-4 border-b border-[#f1edf5]">
                    <span><b>{infCount}</b> Narasumber</span>
                    <span>•</span>
                    <span><b>{nCount}</b> Tema Koding</span>
                    <span>•</span>
                    <span><b>{qCount}</b> Pertanyaan</span>
                  </div>
                </div>

                <div className="pt-4 flex items-center gap-2">
                  <Button
                    variant="primary"
                    onClick={() => handleOpenPractice(p)}
                    className="flex-1 text-xs"
                  >
                    Buka Lembar Kerja
                  </Button>
                  <button
                    onClick={() => handleDeletePractice(p.id, p.title)}
                    className="p-2 text-[#9a3440] hover:bg-[#faebee] rounded-[6px] transition cursor-pointer"
                    title="Hapus latihan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* 2. Template Master Studi Kasus */}
          {STARTER_CASE_STUDIES.map((cs) => (
            <div
              key={cs.id}
              className="group bg-white border border-[#e6e1eb] hover:border-[#583682] rounded-[10px] p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="purple">Template Master</Badge>
                  <span className="text-[11px] font-mono font-bold text-[#583682] bg-[#f6f2fa] px-2 py-0.5 rounded">
                    {cs.badge}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-[#24212b] mb-1.5 line-clamp-2">
                  {cs.title}
                </h3>
                <p className="text-xs text-[#595562] line-clamp-2 mb-4 leading-relaxed">
                  {cs.description}
                </p>

                <div className="flex items-center gap-4 text-[11px] text-[#706a7c] pb-4 border-b border-[#f1edf5]">
                  <span><b>{cs.informants.length}</b> Narasumber</span>
                  <span>•</span>
                  <span><b>{cs.nodes.length}</b> Tema Koding</span>
                  <span>•</span>
                  <span><b>{cs.questions.length}</b> Pertanyaan</span>
                </div>
              </div>

              <div className="pt-4 flex items-center gap-2">
                <Button
                  variant="primary"
                  onClick={() => handleSelectStarterCase(cs)}
                  disabled={creating}
                  className="w-full text-xs font-bold"
                >
                  Gunakan Template Ini
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: BUAT LATIHAN BARU (IDENTIK DENGAN SPSS) */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Buat Instrumen Riset Kualitatif NVivo Baru"
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setIsCreateModalOpen(false)} className="text-xs">
              Batal
            </Button>
            <Button
              type="submit"
              form="create-nvivo-form"
              variant="primary"
              isLoading={creating}
              className="text-xs font-bold"
            >
              Buat Instrumen
            </Button>
          </div>
        }
      >
        <form id="create-nvivo-form" onSubmit={handleCreateNew} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Topik / Judul Penelitian Skripsi <span className="text-[#9a3440]">*</span>
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Contoh: Evaluasi Kualitas Pelayanan Administrasi Kependudukan di Kecamatan"
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Fokus / Bidang Kajian
              </label>
              <input
                type="text"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="Contoh: Administrasi Publik"
                className="w-full text-xs font-bold text-[#583682] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Sasaran Informan
              </label>
              <input
                type="text"
                value={newTargetInformants}
                onChange={(e) => setNewTargetInformants(e.target.value)}
                placeholder="Contoh: Camat, Petugas Loket, Warga"
                className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Tujuan riset atau latar belakang masalah..."
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
