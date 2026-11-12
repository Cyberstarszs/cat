import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { servicesService } from '../../services';
import { SpssPractice, SpssQuestion, SpssRespondentRow } from '../../types';
import { alert } from '../../utils/alert';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import {
  BarChart3,
  Lock,
  Plus,
  Trash2,
  Download,
  Copy,
  Check,
  FileSpreadsheet,
  FileCode,
  ArrowLeft,
  CheckCircle2,
  Edit3,
} from 'lucide-react';

export const SpssPracticePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [practices, setPractices] = useState<SpssPractice[]>([]);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePractice, setActivePractice] = useState<SpssPractice | null>(null);
  const [activeTab, setActiveTab] = useState<'questions' | 'fill' | 'tabulation'>('questions');
  const [spssViewMode, setSpssViewMode] = useState<'data' | 'variable'>('data');

  // Manual Questionnaire Filling State
  const [currentRespId, setCurrentRespId] = useState('');
  const [fillAnswers, setFillAnswers] = useState<Record<string, number>>({});

  // Likert Options Standard (1 - 5)
  const likertOptions = [
    { val: 1, code: 'STS', label: 'Sangat Tidak Setuju' },
    { val: 2, code: 'TS', label: 'Tidak Setuju' },
    { val: 3, code: 'N', label: 'Cukup / Netral' },
    { val: 4, code: 'S', label: 'Setuju' },
    { val: 5, code: 'SS', label: 'Sangat Setuju' },
  ];

  // New Practice Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newVarName, setNewVarName] = useState('VAR');
  const [creating, setCreating] = useState(false);

  // Workspace State
  const [saving, setSaving] = useState(false);
  const [copiedCsv, setCopiedCsv] = useState(false);
  const [copiedSyntax, setCopiedSyntax] = useState(false);

  useEffect(() => {
    fetchPractices();
  }, []);

  // When practice or active tab changes, sync default answers for manual fill
  useEffect(() => {
    if (activePractice) {
      if (!currentRespId || currentRespId.startsWith('Resp_')) {
        const nextNum = (activePractice.respondents_data?.length || 0) + 1;
        setCurrentRespId(`Resp_${String(nextNum).padStart(2, '0')}`);
      }
      setFillAnswers((prev) => {
        const initial: Record<string, number> = {};
        (activePractice.questions || []).forEach((q) => {
          initial[q.code] = prev[q.code] !== undefined ? prev[q.code] : 4;
        });
        return initial;
      });
    }
  }, [activePractice?.id, activeTab]);

  const fetchPractices = async () => {
    setLoading(true);
    try {
      const res = await servicesService.getMySpssPractices();
      setHasAccess(res.has_access);
      setPractices(res.items || []);
    } catch (err: any) {
      if (err?.response?.status === 403) {
        setHasAccess(false);
      } else {
        alert.error('Gagal Memuat Latihan SPSS', err?.response?.data?.message || err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPractice = async (p: SpssPractice) => {
    try {
      const full = await servicesService.getSpssPractice(p.id);
      setActivePractice(full);
      setActiveTab('questions');
      const nextNum = (full.respondents_data?.length || 0) + 1;
      setCurrentRespId(`Resp_${String(nextNum).padStart(2, '0')}`);
      const initial: Record<string, number> = {};
      (full.questions || []).forEach((q) => {
        initial[q.code] = 4;
      });
      setFillAnswers(initial);
    } catch (err: any) {
      alert.error('Gagal Membuka Latihan', err?.response?.data?.message || err.message);
    }
  };

  const handleCreateNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      alert.toast('Judul instrumen wajib diisi.', 'warning');
      return;
    }
    setCreating(true);
    const vName = newVarName.trim().toUpperCase() || 'VAR';
    try {
      const created = await servicesService.createSpssPractice({
        title: newTitle.trim(),
        description: newDesc.trim() || undefined,
        variable_name: vName,
        questions: [
          { id: 'q1', code: `${vName}01`, text: 'Indikator Butir Pertanyaan 1' },
          { id: 'q2', code: `${vName}02`, text: 'Indikator Butir Pertanyaan 2' },
          { id: 'q3', code: `${vName}03`, text: 'Indikator Butir Pertanyaan 3' },
        ],
        respondents_data: [],
      });
      alert.toast('Lembar latihan SPSS berhasil dibuat!', 'success');
      setIsCreateModalOpen(false);
      setNewTitle('');
      setNewDesc('');
      await fetchPractices();
      setActivePractice(created);
      setActiveTab('questions');

      const initial: Record<string, number> = {};
      (created.questions || []).forEach((q) => {
        initial[q.code] = 4;
      });
      setFillAnswers(initial);
      setCurrentRespId('Resp_01');
    } catch (err: any) {
      alert.error('Gagal Membuat Latihan', err?.response?.data?.message || err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleUseTemplate = async (template: SpssPractice) => {
    try {
      const created = await servicesService.createSpssPractice({
        title: `${template.title} (Salinan Latihan Saya)`,
        description: template.description,
        variable_name: template.variable_name,
        questions: template.questions,
        respondents_data: template.respondents_data,
      });
      alert.toast('Template berhasil dimuat ke lembar latihan Anda!', 'success');
      await fetchPractices();
      setActivePractice(created);
      setActiveTab('questions');
    } catch (err: any) {
      alert.error('Gagal Menggunakan Template', err?.response?.data?.message || err.message);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    const confirmed = await alert.confirm({
      title: 'Hapus Latihan SPSS?',
      text: `Apakah Anda yakin ingin menghapus latihan "${title}"? Data tabulasi akan dihapus secara permanen.`,
      confirmButtonText: 'Ya, Hapus',
      isDangerous: true,
    });
    if (!confirmed) return;

    try {
      await servicesService.deleteSpssPractice(id);
      alert.toast('Latihan SPSS berhasil dihapus.', 'success');
      if (activePractice?.id === id) {
        setActivePractice(null);
      }
      fetchPractices();
    } catch (err: any) {
      alert.error('Gagal Menghapus', err?.response?.data?.message || err.message);
    }
  };

  // 1-Click Realistic 30 Respondents Simulation (Pilot Test for Validity & Reliability)
  const handleSimulateRespondents = async (count = 30) => {
    if (!activePractice) return;
    if (!activePractice.questions || activePractice.questions.length === 0) {
      alert.toast('Tambahkan minimal 1 butir pertanyaan sebelum mengisi simulasi responden.', 'warning');
      return;
    }
    const confirmed = await alert.confirm({
      title: `Simulasikan ${count} Data Responden?`,
      text: `Sistem akan menghasilkan data tabulasi ${count} responden dengan variasi skor Likert 1-5 realistis untuk keperluan latihan analisis uji validitas & reliabilitas di IBM SPSS Statistics.`,
      confirmButtonText: `Ya, Isi ${count} Responden`,
      cancelButtonText: 'Batal',
    });
    if (!confirmed) return;

    setSaving(true);
    try {
      const updated = await servicesService.simulateSpssRespondents(activePractice.id, count);
      setActivePractice(updated);
      setActiveTab('tabulation');
      alert.toast(`Berhasil mengisi ${count} data responden simulasi! Silakan cek tab Tabulasi Data.`, 'success');
      fetchPractices();
    } catch (err: any) {
      alert.error('Gagal Mensimulasikan Data', err?.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  // Workspace Handlers: Questions
  const handleAddQuestion = () => {
    if (!activePractice) return;
    const currentQuestions = activePractice.questions || [];
    const nextIdx = currentQuestions.length + 1;
    const vName = activePractice.variable_name || 'VAR';
    const newQ: SpssQuestion = {
      id: `q_${Date.now()}`,
      code: `${vName}${String(nextIdx).padStart(2, '0')}`,
      text: `Butir Indikator Pertanyaan ${nextIdx}`,
    };
    setActivePractice({
      ...activePractice,
      questions: [...currentQuestions, newQ],
    });
  };

  const handleUpdateQuestionText = (index: number, text: string) => {
    if (!activePractice) return;
    const questions = [...activePractice.questions];
    questions[index].text = text;
    setActivePractice({ ...activePractice, questions });
  };

  const handleDeleteQuestion = (index: number) => {
    if (!activePractice) return;
    if (activePractice.questions.length <= 1) {
      alert.toast('Minimal harus terdapat 1 butir pertanyaan.', 'warning');
      return;
    }
    const questions = activePractice.questions.filter((_, idx) => idx !== index);
    const vName = activePractice.variable_name || 'VAR';
    const reindexed = questions.map((q, idx) => ({
      ...q,
      code: `${vName}${String(idx + 1).padStart(2, '0')}`,
    }));
    setActivePractice({ ...activePractice, questions: reindexed });
  };

  const handleSavePractice = async () => {
    if (!activePractice) return;
    setSaving(true);
    try {
      const sanitizedQuestions = (activePractice.questions || []).map((q, idx) => ({
        id: q.id || `q_${idx + 1}`,
        code: q.code || `${activePractice.variable_name || 'VAR'}${String(idx + 1).padStart(2, '0')}`,
        text: q.text || `Butir Indikator ${idx + 1}`,
      }));

      const updated = await servicesService.updateSpssPractice(activePractice.id, {
        title: activePractice.title || 'Instrumen SPSS',
        description: activePractice.description || '',
        variable_name: activePractice.variable_name || 'VAR',
        questions: sanitizedQuestions,
        respondents_data: activePractice.respondents_data || [],
      });
      setActivePractice(updated);
      alert.toast('Seluruh perubahan instrumen & tabulasi berhasil disimpan!', 'success');
      fetchPractices();
    } catch (err: any) {
      alert.error('Gagal Menyimpan', err?.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  // Step 1 -> Step 2: Proceed to Manual Filling
  const handleProceedToFill = async () => {
    if (!activePractice) return;
    const questions = activePractice.questions || [];
    if (questions.length === 0) {
      alert.toast('Tambahkan minimal 1 butir pertanyaan sebelum melanjutkan pengisian.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const sanitizedQuestions = questions.map((q, idx) => ({
        id: q.id || `q_${idx + 1}`,
        code: q.code || `${activePractice.variable_name || 'VAR'}${String(idx + 1).padStart(2, '0')}`,
        text: q.text || `Butir Indikator ${idx + 1}`,
      }));

      const updated = await servicesService.updateSpssPractice(activePractice.id, {
        title: activePractice.title || 'Instrumen SPSS',
        description: activePractice.description || '',
        variable_name: activePractice.variable_name || 'VAR',
        questions: sanitizedQuestions,
        respondents_data: activePractice.respondents_data || [],
      });
      setActivePractice(updated);

      const nextNum = (updated.respondents_data?.length || 0) + 1;
      setCurrentRespId(`Resp_${String(nextNum).padStart(2, '0')}`);
      const initial: Record<string, number> = {};
      updated.questions.forEach((q) => {
        initial[q.code] = 4;
      });
      setFillAnswers(initial);
      setActiveTab('fill');
      alert.toast('Kuesioner siap diisi secara manual!', 'info');
    } catch (err: any) {
      alert.error('Gagal Menyimpan Kuesioner', err?.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  // Step 2: Save Respondent Answer
  const handleSaveRespondentAnswer = async (continueNext: boolean) => {
    if (!activePractice) return;
    const questions = activePractice.questions || [];
    if (questions.length === 0) {
      alert.toast('Kuesioner belum memiliki butir pertanyaan.', 'warning');
      return;
    }

    const respondentId = currentRespId.trim() || `Resp_${String((activePractice.respondents_data?.length || 0) + 1).padStart(2, '0')}`;

    // Validate that all questions are answered
    const unanswered = questions.filter((q) => fillAnswers[q.code] === undefined);
    if (unanswered.length > 0) {
      alert.toast(`Harap lengkapi seluruh butir kuesioner (${unanswered.length} butir belum diisi).`, 'warning');
      return;
    }

    const currentRows = [...(activePractice.respondents_data || [])];
    const existingIdx = currentRows.findIndex((r) => r.id === respondentId);

    if (existingIdx >= 0) {
      currentRows[existingIdx] = { id: respondentId, values: { ...fillAnswers } };
    } else {
      currentRows.push({ id: respondentId, values: { ...fillAnswers } });
    }

    setSaving(true);
    try {
      const sanitizedQuestions = questions.map((q, idx) => ({
        id: q.id || `q_${idx + 1}`,
        code: q.code || `${activePractice.variable_name || 'VAR'}${String(idx + 1).padStart(2, '0')}`,
        text: q.text || `Butir Indikator ${idx + 1}`,
      }));

      const updated = await servicesService.updateSpssPractice(activePractice.id, {
        title: activePractice.title || 'Instrumen SPSS',
        description: activePractice.description || '',
        variable_name: activePractice.variable_name || 'VAR',
        questions: sanitizedQuestions,
        respondents_data: currentRows,
      });
      setActivePractice(updated);
      alert.toast(`Jawaban untuk ${respondentId} berhasil disimpan ke tabulasi SPSS!`, 'success');

      if (continueNext) {
        const nextNum = (updated.respondents_data?.length || 0) + 1;
        setCurrentRespId(`Resp_${String(nextNum).padStart(2, '0')}`);
        const nextAnswers: Record<string, number> = {};
        questions.forEach((q) => {
          nextAnswers[q.code] = 4;
        });
        setFillAnswers(nextAnswers);
      } else {
        setActiveTab('tabulation');
      }
    } catch (err: any) {
      alert.error('Gagal Menyimpan Jawaban', err?.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  // Edit Respondent from Tabulation
  const handleEditRespondent = (resp: SpssRespondentRow) => {
    setCurrentRespId(resp.id);
    setFillAnswers({ ...(resp.values || {}) });
    setActiveTab('fill');
    alert.toast(`Memuat kuesioner untuk ${resp.id}`, 'info');
  };

    // Copy Tabulation Data to Clipboard (tab-delimited for instant paste into SPSS Data View or Excel)
  const handleCopyCsv = () => {
    if (!activePractice) return;
    const questions = activePractice.questions || [];
    const respondents = activePractice.respondents_data || [];
    const headers = ['RespID', ...questions.map((q) => q.code), 'TOTAL'];
    const lines = [headers.join('\t')];
    respondents.forEach((r, idx) => {
      let sum = 0;
      const vals = questions.map((q) => {
        const val = r.values?.[q.code];
        const num = val !== undefined && val !== null ? Number(val) : 3;
        sum += num;
        return num;
      });
      lines.push([String(idx + 1), ...vals, String(sum)].join('\t'));
    });
    navigator.clipboard.writeText(lines.join('\r\n'));
    setCopiedCsv(true);
    alert.toast('Data tabulasi berhasil disalin! Siap langsung di-paste ke Excel atau Data View SPSS.', 'success');
    setTimeout(() => setCopiedCsv(false), 2500);
  };

  // Tabulation direct cell change
  const handleCellValueChange = (respIndex: number, varCode: string, val: number) => {
    if (!activePractice) return;
    const rows = [...activePractice.respondents_data];
    rows[respIndex].values[varCode] = val;
    setActivePractice({ ...activePractice, respondents_data: rows });
  };

  // Export: Download CSV directly
  const handleDownloadCsvClient = () => {
    if (!activePractice) return;
    const questions = activePractice.questions || [];
    const respondents = activePractice.respondents_data || [];

    const headers = ['RespID', ...questions.map((q) => q.code), 'TOTAL'];
    const lines = [headers.join(',')];

    respondents.forEach((r, idx) => {
      let sum = 0;
      const vals = questions.map((q) => {
        const val = r.values?.[q.code];
        const num = val !== undefined && val !== null ? Number(val) : 3;
        sum += num;
        return num;
      });
      lines.push([String(idx + 1), ...vals, String(sum)].join(','));
    });

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SPSS_Data_${activePractice.variable_name || 'VAR'}_${activePractice.id.substring(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    alert.toast('Berkas CSV SPSS berhasil diunduh!', 'success');
  };

  // Export: Download .SPS Syntax directly
  const handleDownloadSpsClient = () => {
    if (!activePractice) return;
    const questions = activePractice.questions || [];
    if (questions.length === 0) return;

    const firstVar = questions[0].code;
    const lastVar = questions[questions.length - 1].code;

    let sps = `* ==========================================================================\n`;
    sps += `* SINTAKS OTOMATIS IBM SPSS STATISTICS - FIA UNIVERSITAS MADURA\n`;
    sps += `* Topik Riset: ${activePractice.title}\n`;
    sps += `* Variabel Riset: ${activePractice.variable_name || 'VAR'}\n`;
    sps += `* Dihasilkan otomatis oleh LOGIC: Leadership, Governance Innovation, & Connectifity FIA UNIRA\n`;
    sps += `* ==========================================================================\n\n`;

    sps += `* 1. Definisi Label Pertanyaan (Variable View -> Label).\nVARIABLE LABELS\n`;
    questions.forEach((q, idx) => {
      const isLast = idx === questions.length - 1;
      sps += `  ${q.code} '${q.text.replace(/'/g, "''")}'${isLast ? '.' : ''}\n`;
    });
    sps += `\n* 2. Keterangan Skala Likert 1-5 (Variable View -> Values).\nVALUE LABELS\n  ${firstVar} TO ${lastVar}\n`;
    sps += `  1 'Sangat Tidak Setuju'\n  2 'Tidak Setuju'\n  3 'Cukup / Netral'\n  4 'Setuju'\n  5 'Sangat Setuju'.\n\n`;
    sps += `* 3. Pengaturan Measure Scale.\nVARIABLE LEVEL\n  ${firstVar} TO ${lastVar} (SCALE)\n  TOTAL (SCALE).\n\n`;
    sps += `* 4. Uji Reliabilitas Cronbach's Alpha (Analyze -> Scale -> Reliability Analysis).\nRELIABILITY\n  /VARIABLES=${firstVar} TO ${lastVar}\n  /SCALE('Instrumen Kuesioner') ALL\n  /MODEL=ALPHA\n  /SUMMARY=TOTAL.\n\n`;
    sps += `* 5. Eksekusi Perintah.\nEXECUTE.\n`;

    const blob = new Blob([sps], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SPSS_Syntax_${activePractice.variable_name || 'VAR'}_${activePractice.id.substring(0, 8)}.sps`;
    a.click();
    URL.revokeObjectURL(url);
    alert.toast('Berkas Sintaks SPSS (.sps) berhasil diunduh!', 'success');
  };

  const handleCopySyntax = () => {
    if (!activePractice) return;
    const questions = activePractice.questions || [];
    if (questions.length === 0) return;

    const firstVar = questions[0].code;
    const lastVar = questions[questions.length - 1].code;

    let sps = `* SINTAKS OTOMATIS IBM SPSS - FIA UNIVERSITAS MADURA\n`;
    sps += `* Topik: ${activePractice.title}\n\n`;
    sps += `VARIABLE LABELS\n`;
    questions.forEach((q, idx) => {
      const isLast = idx === questions.length - 1;
      sps += `  ${q.code} '${q.text.replace(/'/g, "''")}'${isLast ? '.' : ''}\n`;
    });
    sps += `\nVALUE LABELS\n  ${firstVar} TO ${lastVar}\n`;
    sps += `  1 'Sangat Tidak Setuju'\n  2 'Tidak Setuju'\n  3 'Cukup / Netral'\n  4 'Setuju'\n  5 'Sangat Setuju'.\n\n`;
    sps += `VARIABLE LEVEL\n  ${firstVar} TO ${lastVar} (SCALE)\n  TOTAL (SCALE).\n\nEXECUTE.\n`;

    navigator.clipboard.writeText(sps);
    setCopiedSyntax(true);
    alert.toast('Sintaks SPSS berhasil disalin ke clipboard!', 'success');
    setTimeout(() => setCopiedSyntax(false), 2500);
  };

  // ==========================================
  // RENDER LOCKED STATE IF NO ACCESS
  // ==========================================
  if (!loading && hasAccess === false) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white border border-[#e6e1eb] rounded-[12px] p-8 text-center shadow-xs">
          <div className="w-16 h-16 rounded-full bg-[#f6f2fa] text-[#583682] flex items-center justify-center mx-auto mb-4 border border-[#e6e1eb]">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="font-display font-bold text-xl text-[#24212b] mb-2">
            Akses Laboratorium SPSS Dibatasi
          </h2>
          <p className="text-xs text-[#595562] leading-relaxed mb-6">
            Layanan laboratorium instrumen dan tabulasi SPSS dikontrol oleh administrator sistem. Akses untuk akun Anda saat ini belum diaktifkan. Silakan hubungi admin atau koordinator praktikum.
          </p>
          <div className="bg-[#faf9fc] border border-[#e6e1eb] rounded-[8px] p-3.5 mb-6 text-left space-y-1.5">
            <div className="text-[11px] text-[#706a7c] flex justify-between py-0.5">
              <span>Status Izin:</span>
              <span className="font-bold text-[#9a3440] bg-[#faebee] px-2 py-0.5 rounded text-[10px]">Belum Diizinkan</span>
            </div>
            <div className="text-[11px] text-[#706a7c] flex justify-between py-0.5">
              <span>NIM / Identitas:</span>
              <span className="font-mono font-semibold text-[#24212b]">{profile?.identifier || user?.email || '-'}</span>
            </div>
            <div className="text-[11px] text-[#706a7c] flex justify-between py-0.5">
              <span>Nama Mahasiswa:</span>
              <span className="font-semibold text-[#24212b]">{profile?.full_name || 'Mahasiswa'}</span>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3">
            <Button
              variant="secondary"
              onClick={() => navigate('/dashboard')}
              className="text-xs"
            >
              Kembali ke Beranda
            </Button>
            <Button
              variant="primary"
              onClick={fetchPractices}
              className="text-xs font-bold"
            >
              Periksa Ulang Akses
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER WORKSPACE
  // ==========================================
  if (activePractice) {
    const questions = activePractice.questions || [];
    const respondents = activePractice.respondents_data || [];

    // Calculate column averages for Data View
    const colAverages = questions.map((q) => {
      if (respondents.length === 0) return '0.00';
      const sum = respondents.reduce((acc, r) => acc + (Number(r.values?.[q.code]) || 3), 0);
      return (sum / respondents.length).toFixed(2);
    });

    const totalOverallAvg = respondents.length > 0
      ? (respondents.reduce((acc, r) => {
          return acc + questions.reduce((qAcc, q) => qAcc + (Number(r.values?.[q.code]) || 3), 0);
        }, 0) / respondents.length).toFixed(2)
      : '0.00';

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Workspace Navigation Bar */}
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
                {activePractice.is_template && (
                  <Badge variant="purple">Template Master</Badge>
                )}
              </div>
              <p className="text-xs text-[#595562] mt-0.5">
                Variabel: <span className="font-mono font-bold text-[#583682]">{activePractice.variable_name || 'VAR'}</span> · {questions.length} Butir · {respondents.length} Responden
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => handleSimulateRespondents(30)}
              disabled={saving}
              className="text-xs font-semibold"
              title="Isi otomatis 30 data responden simulasi untuk uji coba validitas & reliabilitas di SPSS"
            >
              Simulasi 30 Responden
            </Button>
            <Button
              variant="primary"
              onClick={handleSavePractice}
              isLoading={saving}
              className="text-xs font-bold"
            >
              Simpan
            </Button>
          </div>
        </div>

        {/* 4-Step Navigasi Alur Kerja Kuesioner SPSS */}
        <div className="flex border-b border-[#e6e1eb] gap-2 sm:gap-6 mb-6 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('questions')}
            className={`pb-3 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'questions'
                ? 'border-[#583682] text-[#583682] font-bold'
                : 'border-transparent text-[#595562] hover:text-[#24212b]'
            }`}
          >
            <span>1. Desain Kuesioner</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#eae2f5] text-[#583682] font-bold">
              {questions.length} Butir
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('fill')}
            className={`pb-3 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'fill'
                ? 'border-[#583682] text-[#583682] font-bold'
                : 'border-transparent text-[#595562] hover:text-[#24212b]'
            }`}
          >
            <span>2. Isi Kuesioner Manual</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold">
              {respondents.length} Terisi
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tabulation')}
            className={`pb-3 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'tabulation'
                ? 'border-[#583682] text-[#583682] font-bold'
                : 'border-transparent text-[#595562] hover:text-[#24212b]'
            }`}
          >
            <span>3. Tabulasi Data & Ekspor SPSS</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#eae2f5] text-[#583682] font-bold">
              N = {respondents.length}
            </span>
          </button>
        </div>

        {/* ========================================================= */}
        {/* TAB 1: PERANCANGAN BUTIR KUESIONER */}
        {/* ========================================================= */}
        {activeTab === 'questions' && (
          <div className="space-y-6">
            <div className="p-4 bg-white border border-[#e6e1eb] rounded-[8px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-[#24212b]">
                  Perancangan Butir Instrumen Kuesioner
                </h3>
                <p className="text-[11px] text-[#595562] mt-0.5">
                  Susun pernyataan butir kuesioner. Skala baku menggunakan standar Likert 1 (Sangat Tidak Setuju) s/d 5 (Sangat Setuju).
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={handleAddQuestion}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                className="text-xs font-bold"
              >
                Tambah Butir Pertanyaan
              </Button>
            </div>

            <div className="space-y-3">
              {questions.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="p-4 bg-white border border-[#e6e1eb] rounded-[8px] flex items-center gap-4 shadow-2xs hover:border-[#cfc2df] transition"
                >
                  <div className="w-20 shrink-0 text-center py-2 px-2.5 bg-[#f6f2fa] rounded border border-[#d8cde6]">
                    <span className="text-[10px] font-bold tracking-wider text-[#754ead] uppercase block">Kode SPSS</span>
                    <span className="font-mono text-xs font-bold text-[#583682]">{q.code}</span>
                  </div>

                  <div className="flex-1">
                    <label className="block text-[11px] font-bold text-[#595562] mb-1">
                      Pernyataan Butir {idx + 1}
                    </label>
                    <input
                      type="text"
                      value={q.text}
                      onChange={(e) => handleUpdateQuestionText(idx, e.target.value)}
                      placeholder="Pernyataan"
                      className="w-full text-xs font-medium text-[#24212b] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682] focus:bg-white transition"
                    />
                  </div>

                  <button
                    onClick={() => handleDeleteQuestion(idx)}
                    className="p-2 text-[#9a3440] hover:bg-[#faebee] rounded-[6px] transition cursor-pointer"
                    title="Hapus butir ini"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button
                variant="secondary"
                onClick={handleAddQuestion}
                leftIcon={<Plus className="w-4 h-4" />}
                className="text-xs"
              >
                Tambah Butir Pertanyaan
              </Button>

              <Button
                variant="primary"
                onClick={handleProceedToFill}
                className="text-xs font-bold"
              >
                Lanjut Isi Kuesioner Manual →
              </Button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: PENGISIAN KUESIONER MANUAL (SISWA / USER) */}
        {/* ========================================================= */}
        {activeTab === 'fill' && (
          <div className="space-y-6">
            {/* Header Pengisian Kuesioner */}
            <div className="p-5 bg-white border border-[#e6e1eb] rounded-[10px] shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#f1edf5]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#583682] uppercase tracking-wider bg-[#f6f2fa] px-2.5 py-1 rounded border border-[#d8cde6]">
                      Lembar Pengisian Kuesioner
                    </span>
                    <Badge variant="purple">Variabel: {activePractice.variable_name || 'MBG'}</Badge>
                  </div>
                  <h2 className="text-base font-bold text-[#24212b] mt-1.5">
                    {activePractice.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#706a7c] bg-[#faf9fc] px-3 py-2 rounded-[6px] border border-[#e6e1eb] shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Responden tersimpan: <b className="text-[#24212b] font-mono">{respondents.length}</b></span>
                </div>
              </div>

              {/* Petunjuk Pengisian */}
              <div className="bg-[#faf8fd] p-3.5 rounded-[8px] border border-[#ede5f7] text-xs text-[#595562] leading-relaxed">
                <p className="font-semibold text-[#352148]">
                  Petunjuk Pengisian Kuesioner:
                </p>
                <p className="mt-0.5">
                  Pilih salah satu dari 5 skala penilaian Likert yang mencerminkan tingkat persetujuan responden (1 = Sangat Tidak Setuju s/d 5 = Sangat Setuju). Setelah selesai, klik tombol <b>"Simpan & Tampilkan Tabulasi SPSS"</b> untuk melihat matriks data angka.
                </p>
              </div>

              {/* Identitas Responden */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-bold text-[#24212b] mb-1">
                    ID / Nama Responden <span className="text-[#9a3440]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={currentRespId}
                    onChange={(e) => setCurrentRespId(e.target.value)}
                    placeholder="Nama"
                    className="w-full text-xs font-mono font-bold text-[#583682] bg-[#faf9fc] border border-[#d8cde6] rounded-[6px] px-3 py-2.5 outline-none focus:border-[#583682] focus:bg-white transition"
                  />
                  <p className="text-[11px] text-[#706a7c] mt-1">
                    Kode pengenal responden yang dimasukkan ke baris dataset SPSS.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#24212b] mb-1">
                    Jumlah Butir Pertanyaan
                  </label>
                  <div className="text-xs font-semibold text-[#595562] bg-[#faf9fc] border border-[#e6e1eb] rounded-[6px] px-3 py-2.5 flex items-center justify-between">
                    <span>{questions.length} Butir Soal Terdaftar</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('questions')}
                      className="text-[11px] font-bold text-[#583682] hover:underline cursor-pointer"
                    >
                      + Desain / Ubah Butir
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* List of Questions with Likert Options */}
            <div className="space-y-4">
              {questions.map((q, idx) => {
                const selectedVal = fillAnswers[q.code];
                return (
                  <div
                    key={q.id || q.code || idx}
                    className="p-5 bg-white border border-[#e6e1eb] rounded-[10px] shadow-2xs hover:border-[#cfc2df] transition space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#f6f2fa] text-[#583682] border border-[#d8cde6] flex items-center justify-center font-bold text-xs shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#583682] bg-[#f6f2fa] px-2 py-0.5 rounded border border-[#e6e1eb]">
                          {q.code}
                        </span>
                      </div>
                      {selectedVal !== undefined ? (
                        <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Nilai: <b>{selectedVal}</b>
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          Belum Dijawab
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-semibold text-[#24212b] leading-relaxed">
                      {q.text}
                    </p>

                    {/* Likert Scale Buttons 1-5 */}
                    <div className="grid grid-cols-5 gap-2 pt-1">
                      {likertOptions.map((opt) => {
                        const isSelected = selectedVal === opt.val;
                        return (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => setFillAnswers({ ...fillAnswers, [q.code]: opt.val })}
                            className={`flex flex-col items-center justify-center p-3 rounded-[8px] border transition cursor-pointer text-center ${
                              isSelected
                                ? 'bg-[#583682] text-white border-[#583682] shadow-sm ring-2 ring-[#583682]/20'
                                : 'bg-[#faf9fc] text-[#595562] border-[#e6e1eb] hover:bg-white hover:border-[#583682]'
                            }`}
                          >
                            <span className="text-base font-black mb-0.5">{opt.val}</span>
                            <span className={`text-[11px] font-bold ${isSelected ? 'text-white' : 'text-[#24212b]'}`}>
                              {opt.code}
                            </span>
                            <span className={`text-[10px] hidden sm:block mt-0.5 ${isSelected ? 'text-purple-100' : 'text-[#706a7c]'}`}>
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Actions Sticky Bar */}
            <div className="p-4 bg-white border border-[#e6e1eb] rounded-[10px] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm sticky bottom-4 z-20">
              <button
                type="button"
                onClick={() => setActiveTab('questions')}
                className="text-xs font-semibold text-[#595562] hover:text-[#24212b] flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Desain Butir
              </button>

              <div className="flex items-center gap-2 flex-wrap justify-end">
                {respondents.length > 0 && (
                  <Button
                    variant="secondary"
                    onClick={() => setActiveTab('tabulation')}
                    className="text-xs"
                  >
                    Lihat Tabulasi ({respondents.length}) →
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={() => handleSaveRespondentAnswer(true)}
                  isLoading={saving}
                  className="text-xs font-bold"
                >
                  Simpan & Isi Responden Baru
                </Button>
                <Button
                  variant="primary"
                  onClick={() => handleSaveRespondentAnswer(false)}
                  isLoading={saving}
                  className="text-xs font-bold"
                >
                  Simpan & Tampilkan Tabulasi SPSS →
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: TABULASI DATA FORMAT SPSS (DATA VIEW & VARIABLE VIEW) */}
        {/* ========================================================= */}
        {activeTab === 'tabulation' && (
          <div className="space-y-6">
            {/* Header & Quick Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 bg-white border border-[#e6e1eb] rounded-[10px] shadow-2xs">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold text-[#583682] uppercase tracking-wider bg-[#f6f2fa] px-2 py-0.5 rounded border border-[#d8cde6]">
                    IBM SPSS Dataset
                  </span>
                  <Badge variant="purple">{activePractice.variable_name || 'MBG'}</Badge>
                </div>
                <h3 className="text-sm font-bold text-[#24212b]">
                  Hasil Tabulasi Matriks Kuesioner (Format SPSS)
                </h3>
                <p className="text-[11px] text-[#595562] mt-0.5">
                  Menampilkan data numerik per responden, total skor per baris, serta metadata variabel siap analisis SPSS.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="secondary"
                  onClick={() => {
                    const nextNum = respondents.length + 1;
                    setCurrentRespId(`Resp_${String(nextNum).padStart(2, '0')}`);
                    const initial: Record<string, number> = {};
                    questions.forEach((q) => {
                      initial[q.code] = 4;
                    });
                    setFillAnswers(initial);
                    setActiveTab('fill');
                  }}
                  className="text-xs font-bold"
                >
                  Isi Kuesioner Manual
                </Button>
                <button
                  type="button"
                  onClick={handleCopyCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#d8cde6] hover:bg-[#f6f2fa] text-[#583682] rounded-[6px] text-xs font-bold transition cursor-pointer"
                  title="Salin data tabulasi ke clipboard (bisa langsung di-paste ke Excel / SPSS)"
                >
                  {copiedCsv ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCsv ? 'Tersalin' : 'Salin Tabulasi'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsvClient}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#583682] hover:bg-[#482b6b] text-white rounded-[6px] text-xs font-bold shadow-2xs transition cursor-pointer"
                  title="Unduh berkas CSV format SPSS"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh CSV SPSS
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSpsClient}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#d8cde6] hover:bg-[#f6f2fa] text-[#583682] rounded-[6px] text-xs font-bold transition cursor-pointer"
                  title="Unduh sintaks IBM SPSS"
                >
                  <FileCode className="w-3.5 h-3.5" /> Unduh Sintaks (.SPS)
                </button>
                <button
                  type="button"
                  onClick={handleCopySyntax}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#d8cde6] hover:bg-[#f6f2fa] text-[#583682] rounded-[6px] text-xs font-bold transition cursor-pointer"
                  title="Salin sintaks IBM SPSS ke clipboard"
                >
                  {copiedSyntax ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSyntax ? 'Sintaks Tersalin' : 'Salin Sintaks'}</span>
                </button>
              </div>
            </div>

            {/* SPSS View Mode Selector (Data View vs Variable View) */}
            <div className="flex items-center justify-between border-b border-[#e6e1eb] pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSpssViewMode('data')}
                  className={`px-3 py-1.5 rounded-[6px] text-xs font-bold transition cursor-pointer ${
                    spssViewMode === 'data'
                      ? 'bg-[#583682] text-white shadow-2xs'
                      : 'bg-white border border-[#d8cde6] text-[#595562] hover:bg-[#faf9fc]'
                  }`}
                >
                  <span>Data View ({respondents.length} Responden)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSpssViewMode('variable')}
                  className={`px-3 py-1.5 rounded-[6px] text-xs font-bold transition cursor-pointer ${
                    spssViewMode === 'variable'
                      ? 'bg-[#583682] text-white shadow-2xs'
                      : 'bg-white border border-[#d8cde6] text-[#595562] hover:bg-[#faf9fc]'
                  }`}
                >
                  <span>Variable View ({questions.length + 1} Variabel)</span>
                </button>
              </div>

              <div className="text-xs text-[#706a7c] hidden sm:flex items-center gap-3 font-medium">
                <span>Responden: <b>{respondents.length}</b></span>
                <span>•</span>
                <span>Butir Soal: <b>{questions.length}</b></span>
                {respondents.length > 0 && (
                  <>
                    <span>•</span>
                    <span>Rata-rata Skor: <b className="text-[#583682]">{totalOverallAvg}</b></span>
                  </>
                )}
              </div>
            </div>

            {/* VIEW A: DATA VIEW */}
            {spssViewMode === 'data' && (
              <>
                {respondents.length === 0 ? (
                  <div className="p-12 text-center bg-white border border-[#e6e1eb] rounded-[10px] space-y-3">
                    <FileSpreadsheet className="w-12 h-12 text-[#d8cde6] mx-auto mb-2" />
                    <h4 className="text-sm font-bold text-[#24212b]">Belum Ada Data Responden</h4>
                    <p className="text-xs text-[#595562] max-w-md mx-auto leading-relaxed">
                      Kuesioner yang Anda susun belum memiliki jawaban responden. Mulai masukkan jawaban kuesioner dari responden penelitian Anda butir demi butir untuk menghasilkan tabulasi data SPSS.
                    </p>
                    <div className="pt-2 flex items-center justify-center gap-3">
                      <Button
                        variant="primary"
                        onClick={() => {
                          const initial: Record<string, number> = {};
                          questions.forEach((q) => {
                            initial[q.code] = 4;
                          });
                          setFillAnswers(initial);
                          setCurrentRespId('Resp_01');
                          setActiveTab('fill');
                        }}
                        className="text-xs font-bold"
                      >
                        Mulai Isi Jawaban Responden
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="border border-[#e6e1eb] rounded-[10px] overflow-hidden bg-white shadow-2xs">
                    <div className="overflow-x-auto max-h-[520px]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-[#f6f2fa] border-b border-[#e6e1eb] sticky top-0 z-10 select-none">
                          <tr>
                            <th className="py-2.5 px-3 font-bold text-[#583682] w-14 text-center border-r border-[#e6e1eb]">
                              No
                            </th>
                            <th className="py-2.5 px-3 font-bold text-[#583682] w-32 border-r border-[#e6e1eb]">
                              RespID
                            </th>
                            {questions.map((q) => (
                              <th
                                key={q.code}
                                className="py-2.5 px-3 font-bold text-[#583682] text-center border-r border-[#e6e1eb] min-w-[85px]"
                                title={q.text}
                              >
                                <span className="block font-mono">{q.code}</span>
                                <span className="text-[10px] text-[#706a7c] font-normal block truncate max-w-[80px]">
                                  Scale
                                </span>
                              </th>
                            ))}
                            {/* TOTAL SKOR COLUMN */}
                            <th className="py-2.5 px-3 font-bold text-white bg-[#583682] text-center border-r border-[#482b6b] min-w-[90px]">
                              <span className="block font-mono">TOTAL</span>
                              <span className="text-[10px] text-purple-200 font-normal block">
                                Sum Skor
                              </span>
                            </th>
                            <th className="py-2.5 px-3 font-bold text-[#583682] text-center w-20">
                              Aksi
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e6e1eb]">
                          {respondents.map((resp, rIdx) => {
                            const rowSum = questions.reduce(
                              (acc, q) => acc + (Number(resp.values?.[q.code]) || 3),
                              0
                            );
                            return (
                              <tr key={resp.id || rIdx} className="hover:bg-[#faf8fd] transition">
                                <td className="py-2 px-3 text-center font-mono text-[11px] text-[#706a7c] border-r border-[#e6e1eb] bg-[#faf9fc]">
                                  {rIdx + 1}
                                </td>
                                <td className="py-2 px-3 font-mono text-[11px] font-bold text-[#24212b] border-r border-[#e6e1eb] bg-[#faf9fc]">
                                  {resp.id || `Resp_${String(rIdx + 1).padStart(2, '0')}`}
                                </td>
                                {questions.map((q) => {
                                  const val = resp.values?.[q.code] ?? 3;
                                  return (
                                    <td key={q.code} className="py-1 px-1 text-center border-r border-[#e6e1eb]">
                                      <select
                                        value={val}
                                        onChange={(e) =>
                                          handleCellValueChange(rIdx, q.code, parseInt(e.target.value, 10))
                                        }
                                        className="w-14 text-center font-mono font-bold text-xs py-1 px-1 bg-white border border-[#d8cde6] rounded focus:border-[#583682] outline-none cursor-pointer"
                                      >
                                        <option value={1}>1</option>
                                        <option value={2}>2</option>
                                        <option value={3}>3</option>
                                        <option value={4}>4</option>
                                        <option value={5}>5</option>
                                      </select>
                                    </td>
                                  );
                                })}
                                {/* Total Score */}
                                <td className="py-2 px-3 text-center font-mono font-bold text-xs text-[#583682] bg-[#f8f5fc] border-r border-[#e6e1eb]">
                                  {rowSum}
                                </td>
                                <td className="py-1.5 px-2 text-center space-x-1 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => handleEditRespondent(resp)}
                                    className="p-1 text-[#583682] hover:bg-[#f6f2fa] rounded transition inline-flex cursor-pointer"
                                    title="Edit jawaban kuesioner"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const rows = respondents.filter((_, idx) => idx !== rIdx);
                                      setActivePractice({ ...activePractice, respondents_data: rows });
                                    }}
                                    className="p-1 text-[#9a3440] hover:bg-[#faebee] rounded transition inline-flex cursor-pointer"
                                    title="Hapus baris responden"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}

                          {/* SUMMARY MEAN ROW */}
                          <tr className="bg-[#f6f2fa] font-bold border-t-2 border-[#d8cde6]">
                            <td colSpan={2} className="py-2.5 px-3 text-right font-bold text-[#583682] border-r border-[#e6e1eb]">
                              RATA-RATA (MEAN):
                            </td>
                            {questions.map((q, idx) => (
                              <td key={q.code} className="py-2 px-2 text-center font-mono text-xs text-[#583682] border-r border-[#e6e1eb]">
                                {colAverages[idx]}
                              </td>
                            ))}
                            <td className="py-2 px-3 text-center font-mono text-xs text-white bg-[#583682] border-r border-[#482b6b]">
                              {totalOverallAvg}
                            </td>
                            <td className="py-2 px-2 text-center text-[10px] text-[#706a7c]">
                              Summary
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* VIEW B: VARIABLE VIEW (IBM SPSS STANDARD) */}
            {spssViewMode === 'variable' && (
              <div className="border border-[#e6e1eb] rounded-[10px] overflow-hidden bg-white shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[#f6f2fa] border-b border-[#e6e1eb]">
                      <tr>
                        <th className="py-2.5 px-3 font-bold text-[#583682] border-r border-[#e6e1eb]">Name</th>
                        <th className="py-2.5 px-3 font-bold text-[#583682] border-r border-[#e6e1eb]">Type</th>
                        <th className="py-2.5 px-3 font-bold text-[#583682] text-center border-r border-[#e6e1eb]">Width</th>
                        <th className="py-2.5 px-3 font-bold text-[#583682] text-center border-r border-[#e6e1eb]">Decimals</th>
                        <th className="py-2.5 px-3 font-bold text-[#583682] border-r border-[#e6e1eb]">Label</th>
                        <th className="py-2.5 px-3 font-bold text-[#583682] border-r border-[#e6e1eb]">Values</th>
                        <th className="py-2.5 px-3 font-bold text-[#583682] text-center border-r border-[#e6e1eb]">Missing</th>
                        <th className="py-2.5 px-3 font-bold text-[#583682] text-center border-r border-[#e6e1eb]">Align</th>
                        <th className="py-2.5 px-3 font-bold text-[#583682] text-center">Measure</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e6e1eb] font-mono text-[11px]">
                      {questions.map((q) => (
                        <tr key={q.code} className="hover:bg-[#faf8fd]">
                          <td className="py-2 px-3 font-bold text-[#583682] border-r border-[#e6e1eb]">{q.code}</td>
                          <td className="py-2 px-3 text-[#24212b] border-r border-[#e6e1eb]">Numeric</td>
                          <td className="py-2 px-3 text-center border-r border-[#e6e1eb]">8</td>
                          <td className="py-2 px-3 text-center border-r border-[#e6e1eb]">0</td>
                          <td className="py-2 px-3 font-sans text-xs text-[#24212b] border-r border-[#e6e1eb] max-w-sm truncate" title={q.text}>
                            {q.text}
                          </td>
                          <td className="py-2 px-3 text-[#595562] border-r border-[#e6e1eb] text-[10px]">
                            {`{1, STS}...{5, SS}`}
                          </td>
                          <td className="py-2 px-3 text-center border-r border-[#e6e1eb]">None</td>
                          <td className="py-2 px-3 text-center border-r border-[#e6e1eb]">Right</td>
                          <td className="py-2 px-3 text-center font-bold text-[#583682]">Scale</td>
                        </tr>
                      ))}
                      {/* Total Variable */}
                      <tr className="bg-[#f8f5fc] font-bold">
                        <td className="py-2 px-3 font-bold text-[#583682] border-r border-[#e6e1eb]">TOTAL</td>
                        <td className="py-2 px-3 text-[#24212b] border-r border-[#e6e1eb]">Numeric</td>
                        <td className="py-2 px-3 text-center border-r border-[#e6e1eb]">8</td>
                        <td className="py-2 px-3 text-center border-r border-[#e6e1eb]">0</td>
                        <td className="py-2 px-3 font-sans text-xs text-[#583682] border-r border-[#e6e1eb]">
                          Total Skor Instrumen {activePractice.variable_name || 'MBG'}
                        </td>
                        <td className="py-2 px-3 text-[#595562] border-r border-[#e6e1eb] text-[10px]">None</td>
                        <td className="py-2 px-3 text-center border-r border-[#e6e1eb]">None</td>
                        <td className="py-2 px-3 text-center border-r border-[#e6e1eb]">Right</td>
                        <td className="py-2 px-3 text-center font-bold text-[#583682]">Scale</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Instruction Guide Box for SPSS */}
            <div className="p-5 bg-[#f8f6fc] border border-[#cfc2df] rounded-[10px] space-y-3 mt-4">
              <h4 className="text-xs font-bold text-[#583682] uppercase tracking-wider">
                Panduan Praktikum: 3 Langkah Membuka & Mengolah di IBM SPSS Statistics
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-[#352148]">
                <div className="p-3 bg-white border border-[#e6e1eb] rounded-[6px]">
                  <span className="font-bold text-[#583682] block mb-1">1. Buka Data / Tempel</span>
                  <p className="text-[11px] text-[#595562] leading-relaxed">
                    Unduh file CSV lalu buka via <b>File &gt; Open &gt; Data</b> di SPSS, atau klik <b>"Salin Tabulasi"</b> di atas lalu langsung <i>Paste (Ctrl+V)</i> pada Data View SPSS.
                  </p>
                </div>

                <div className="p-3 bg-white border border-[#e6e1eb] rounded-[6px]">
                  <span className="font-bold text-[#583682] block mb-1">2. Jalankan Sintaks (.SPS)</span>
                  <p className="text-[11px] text-[#595562] leading-relaxed">
                    Buka file sintaks di SPSS via <b>File &gt; Open &gt; Syntax</b> (atau tempel di Syntax Editor), lalu tekan <b>Run &gt; All</b>. Semua variabel akan terlabel rapi.
                  </p>
                </div>

                <div className="p-3 bg-white border border-[#e6e1eb] rounded-[6px]">
                  <span className="font-bold text-[#583682] block mb-1">3. Uji Statistik Valid & Reliabel</span>
                  <p className="text-[11px] text-[#595562] leading-relaxed">
                    Pilih <b>Analyze &gt; Correlate &gt; Bivariate</b> untuk Uji Validitas, atau <b>Analyze &gt; Scale &gt; Reliability Analysis</b> untuk Uji Reliabilitas Cronbach's Alpha.
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-2 flex items-center justify-between border-t border-[#e6e1eb]">
              <Button
                variant="secondary"
                onClick={() => setActiveTab('fill')}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
                className="text-xs"
              >
                Isi Kuesioner Responden Lagi
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const nextNum = respondents.length + 1;
                  setCurrentRespId(`Resp_${String(nextNum).padStart(2, '0')}`);
                  const initial: Record<string, number> = {};
                  questions.forEach((q) => {
                    initial[q.code] = 4;
                  });
                  setFillAnswers(initial);
                  setActiveTab('fill');
                }}
                className="text-xs font-bold"
              >
                Tambah Jawaban Responden
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // RENDER LIST OF PRACTICES
  // ==========================================
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#e6e1eb] mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#24212b]">
            Latihan SPSS
          </h1>
          <p className="text-xs text-[#595562] mt-0.5">
            Penyusunan kuesioner skala Likert, pengisian manual responden, dan ekspor tabulasi IBM SPSS.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
          className="text-xs font-bold"
        >
          Buat Latihan Kuesioner
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-white border border-[#e6e1eb] rounded-[8px] animate-pulse p-5" />
          ))}
        </div>
      ) : practices.length === 0 ? (
        <div className="p-12 text-center bg-white border border-[#e6e1eb] rounded-[8px]">
          <BarChart3 className="w-12 h-12 text-[#d8cde6] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#24212b] mb-1">Belum Ada Lembar Latihan SPSS</h3>
          <p className="text-xs text-[#595562] max-w-md mx-auto mb-4">
            Mulai praktikum Anda dengan membuat instrumen kuesioner baru atau gunakan template master yang tersedia.
          </p>
          <Button variant="primary" onClick={() => setIsCreateModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />} className="text-xs">Buat Latihan Pertama</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {practices.map((p) => (
            <div
              key={p.id}
              className="group bg-white border border-[#e6e1eb] hover:border-[#583682] rounded-[10px] p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Badge variant={p.is_template ? 'purple' : 'neutral'}>
                    {p.is_template ? 'Template Master' : 'Latihan Saya'}
                  </Badge>
                  <span className="text-[11px] font-mono font-bold text-[#583682] bg-[#f6f2fa] px-2 py-0.5 rounded">
                    {p.variable_name || 'MBG'}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-[#24212b] mb-1.5 line-clamp-2">
                  {p.title}
                </h3>
                <p className="text-xs text-[#595562] line-clamp-2 mb-4 leading-relaxed">
                  {p.description || 'Tidak ada deskripsi tambahan.'}
                </p>

                <div className="flex items-center gap-4 text-[11px] text-[#706a7c] pb-4 border-b border-[#f1edf5]">
                  <span><b>{p.question_count || 0}</b> Butir Soal</span>
                  <span>•</span>
                  <span><b>{p.respondent_count || 0}</b> Responden</span>
                </div>
              </div>

              <div className="pt-4 flex items-center gap-2">
                {p.is_template ? (
                  <Button
                    variant="primary"
                    onClick={() => handleUseTemplate(p)}
                    className="w-full text-xs font-bold"
                  >
                    Gunakan Template Ini
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="primary"
                      onClick={() => handleOpenPractice(p)}
                      className="flex-1 text-xs"
                    >
                      Buka Lembar Kerja
                    </Button>
                    <button
                      onClick={() => handleDelete(p.id, p.title)}
                      className="p-2 text-[#9a3440] hover:bg-[#faebee] rounded-[6px] transition cursor-pointer"
                      title="Hapus latihan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: BUAT LATIHAN BARU */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Buat Instrumen Kuesioner SPSS Baru"
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setIsCreateModalOpen(false)} className="text-xs">
              Batal
            </Button>
            <Button
              type="submit"
              form="create-spss-form"
              variant="primary"
              isLoading={creating}
              className="text-xs font-bold"
            >
              Buat Instrumen
            </Button>
          </div>
        }
      >
        <form id="create-spss-form" onSubmit={handleCreateNew} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Topik / Judul Kuesioner <span className="text-[#9a3440]">*</span>
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Contoh: Survei Kualitas Pelayanan Publik (FIA UNIRA)"
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Kode Singkat Variabel
              </label>
              <input
                type="text"
                value={newVarName}
                onChange={(e) => setNewVarName(e.target.value.toUpperCase())}
                placeholder="Contoh: VAR atau X1"
                className="w-full text-xs font-mono font-bold text-[#583682] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Skala Pengukuran
              </label>
              <div className="w-full text-xs font-bold text-[#595562] bg-[#f6f2fa] border border-[#d8cde6] rounded-[6px] px-3 py-2 select-none">
                Likert 1 s/d 5 (Baku)
              </div>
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
              placeholder="Tujuan instrumen penelitian kuesioner..."
              className="w-full text-xs text-[#24212b] bg-white border border-[#d8cde6] rounded-[6px] px-3 py-2 outline-none focus:border-[#583682]"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
