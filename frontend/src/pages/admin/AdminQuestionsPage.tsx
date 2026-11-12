import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { questionService, examService } from '../../services';
import { QuestionImportView } from './AdminImportQuestionsPage';
import { Question, ExamCategory } from '../../types';
import { useToast } from '../../context/ToastContext';
import { alert } from '../../utils/alert';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { CardSkeleton, Skeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorAlert } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import {
  Plus,
  Eye,
  Edit2,
  Sliders,
  CheckCircle2,
  HelpCircle,
  Search,
  AlertTriangle,
  RotateCcw,
  Calendar,
  ArrowLeft,
  ArrowRight,
  Folder,
  Layers,
  Upload,
  BookOpen,
  Trash2,
} from 'lucide-react';

export const AdminQuestionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [availableYears, setAvailableYears] = useState<string[]>([]);

  // Pagination for questions table
  const [questionsPage, setQuestionsPage] = useState(1);
  const [questionsPageSize, setQuestionsPageSize] = useState(10);
  // Tab Terpadu: 'library' (Pustaka Soal) vs 'import' (Fitur Impor Soal)
  const tabQuery = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'library' | 'import'>(
    tabQuery === 'import' ? 'import' : 'library'
  );

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'import') {
      setActiveTab('import');
    } else {
      setActiveTab('library');
    }
  }, [searchParams]);

  const handleTabChange = (tab: 'library' | 'import') => {
    setActiveTab(tab);
    if (tab === 'import') {
      setSearchParams({ tab: 'import' });
    } else {
      setSearchParams(selectedYear ? { year: selectedYear } : {});
    }
  };

  // Selected Year for card drill-down navigation
  const yearQuery = searchParams.get('year');
  const [selectedYear, setSelectedYear] = useState<string | null>(
    yearQuery ? yearQuery.trim() : null
  );

  // Bulk Selection & Deletion State
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  useEffect(() => {
    const q = searchParams.get('year');
    if (q && q.trim()) {
      setSelectedYear(q.trim());
    } else {
      setSelectedYear(null);
    }
  }, [searchParams]);

  useEffect(() => {
    setQuestionsPage(1);
  }, [search, selectedCategoryFilter, selectedYear]);

  const handleSelectYear = (yr: string) => {
    const trimmed = yr.trim();
    setSelectedYear(trimmed);
    setSelectedQuestionIds([]);
    setSearchParams({ year: trimmed });
    setSearch('');
    setSelectedCategoryFilter('');
  };

  const handleBackToYears = () => {
    setSelectedYear(null);
    setSelectedQuestionIds([]);
    setSearchParams({});
    setSearch('');
    setSelectedCategoryFilter('');
  };

  // Create Question Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [qCode, setQCode] = useState('');
  const [qCategory, setQCategory] = useState('');
  const [qYear, setQYear] = useState<string>(String(new Date().getFullYear()));
  const [qStem, setQStem] = useState('');
  const [qWeight, setQWeight] = useState(1);
  const [qDifficulty, setQDifficulty] = useState<number>(1);
  const [qExplanation, setQExplanation] = useState<string>('');
  const [options, setOptions] = useState([
    { label: 'A', text: '', is_correct: true },
    { label: 'B', text: '', is_correct: false },
    { label: 'C', text: '', is_correct: false },
    { label: 'D', text: '', is_correct: false },
    { label: 'E', text: '', is_correct: false },
  ]);
  const [savingQuestion, setSavingQuestion] = useState(false);

  // Preview Modal (FR-Q07)
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Key Correction Modal (FR-Q08)
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [activeQuestionForCorrection, setActiveQuestionForCorrection] = useState<Question | null>(null);
  const [correctionType, setCorrectionType] = useState<'key_changed' | 'also_accept' | 'annulled'>('key_changed');
  const [newCorrectOptionId, setNewCorrectOptionId] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [simulatedImpact, setSimulatedImpact] = useState<any>(null);
  const [simulating, setSimulating] = useState(false);
  const [applyingCorrection, setApplyingCorrection] = useState(false);


  // Edit Question (Create New Version) State
  const [editQuestionModalOpen, setEditQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [editQStem, setEditQStem] = useState('');
  const [editQWeight, setEditQWeight] = useState(1);
  const [editQDifficulty, setEditQDifficulty] = useState<number>(1);
  const [editQExplanation, setEditQExplanation] = useState<string>('');
  const [editOptions, setEditOptions] = useState([
    { label: 'A', text: '', is_correct: true },
    { label: 'B', text: '', is_correct: false },
    { label: 'C', text: '', is_correct: false },
    { label: 'D', text: '', is_correct: false },
    { label: 'E', text: '', is_correct: false },
  ]);
  const [savingNewVersion, setSavingNewVersion] = useState(false);

  const openEditQuestionModal = async (q: Question) => {
    try {
      const detailed = await questionService.getQuestionById(q.id);
      setEditingQuestion(detailed);
      setEditQStem(detailed.stem || '');
      setEditQWeight(detailed.weight || 1);
      setEditQDifficulty(Number(detailed.difficulty) || 1);
      setEditQExplanation(detailed.explanation || '');
      
      const opts = detailed.options && detailed.options.length >= 2
        ? detailed.options.map((o: any, idx: number) => ({
            label: o.label || String.fromCharCode(65 + idx),
            text: o.text || o.option_text || '',
            is_correct: !!o.is_correct,
          }))
        : [
            { label: 'A', text: '', is_correct: true },
            { label: 'B', text: '', is_correct: false },
            { label: 'C', text: '', is_correct: false },
            { label: 'D', text: '', is_correct: false },
            { label: 'E', text: '', is_correct: false },
          ];
      
      setEditOptions(opts);
      setEditQuestionModalOpen(true);
    } catch (err: any) {
      showToast(err.message || 'Gagal memuat detail butir soal untuk diedit.', 'error');
    }
  };

  const handleEditOptionCorrectChange = (index: number) => {
    setEditOptions((prev) =>
      prev.map((opt, i) => ({
        ...opt,
        is_correct: i === index,
      }))
    );
  };

  const handleEditOptionTextChange = (index: number, text: string) => {
    setEditOptions((prev) =>
      prev.map((opt, i) => (i === index ? { ...opt, text } : opt))
    );
  };

  const handleSaveNewVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;
    if (!editQStem.trim()) {
      showToast('Teks pertanyaan wajib diisi.', 'warning');
      return;
    }
    const hasEmptyOption = editOptions.some((o) => !o.text.trim());
    if (hasEmptyOption) {
      showToast('Semua pilihan opsi jawaban wajib diisi.', 'warning');
      return;
    }
    const correctCount = editOptions.filter((o) => o.is_correct).length;
    if (correctCount !== 1) {
      showToast('Tentukan satu opsi sebagai kunci jawaban benar.', 'warning');
      return;
    }

    setSavingNewVersion(true);
    try {
      await questionService.createNewVersion(editingQuestion.id, {
        stem: editQStem.trim(),
        weight: Number(editQWeight),
        difficulty: Number(editQDifficulty),
        explanation: editQExplanation.trim() || null,
        options: editOptions.map((o, idx) => ({
          label: o.label,
          position: idx + 1,
          text: o.text.trim(),
          option_text: o.text.trim(),
          is_correct: o.is_correct,
        } as any)),
      });
      showToast(`Versi baru butir soal ${editingQuestion.code || ''} berhasil diterbitkan!`, 'success');
      setEditQuestionModalOpen(false);
      fetchQuestionsAndCategories();
    } catch (err: any) {
      showToast(err.message || 'Gagal menyimpan versi baru soal.', 'error');
    } finally {
      setSavingNewVersion(false);
    }
  };

  const handleDeleteQuestion = async (q: Question) => {
    const qCodeName = q.code || `Q-${q.id.slice(0, 8)}`;
    const confirmed = await alert.confirm({
      title: 'Hapus / Arsipkan Soal?',
      text: `Apakah Anda yakin ingin menghapus butir soal "${qCodeName}"? Soal ini akan diarsipkan dan tidak akan ditarik pada sesi ujian baru.`,
      confirmButtonText: 'Ya, Hapus Butir Soal',
      isDangerous: true,
    });
    if (!confirmed) return;

    try {
      await questionService.deleteQuestion(q.id);
      setSelectedQuestionIds((prev) => prev.filter((id) => id !== q.id));
      alert.toast(`Butir soal "${qCodeName}" berhasil dihapus.`, 'success');
      fetchQuestionsAndCategories();
    } catch (err: any) {
      alert.error('Gagal Menghapus Soal', err?.response?.data?.message || err.message || 'Terjadi kesalahan sistem.');
    }
  };

  const handleDeleteYear = async (year: string, totalCount?: number) => {
    const confirmed = await alert.confirm({
      title: `Hapus Semua Soal Tahun ${year}?`,
      text: `Anda akan menghapus ${totalCount && totalCount > 0 ? `${totalCount} butir ` : ''}soal pada tahun/batch akademik ${year}. Soal yang dihapus akan diarsipkan dan tidak ditarik pada sesi ujian baru.`,
      confirmButtonText: `Ya, Hapus Soal Tahun ${year}`,
      isDangerous: true,
    });
    if (!confirmed) return;

    try {
      const res = await questionService.deleteQuestionsByYear(year);
      alert.toast(res.message || `Semua soal tahun ${year} berhasil dihapus.`, 'success');
      setSelectedQuestionIds([]);
      if (selectedYear === year) {
        handleBackToYears();
      }
      fetchQuestionsAndCategories();
    } catch (err: any) {
      alert.error('Gagal Menghapus Soal Tahun', err?.response?.data?.message || err.message || 'Terjadi kesalahan sistem.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedQuestionIds.length === 0) return;
    const count = selectedQuestionIds.length;
    const confirmed = await alert.confirm({
      title: `Hapus ${count} Butir Soal Terpilih?`,
      text: `Apakah Anda yakin ingin menghapus ${count} butir soal yang dipilih? Soal-soal ini akan diarsipkan dan tidak ditarik pada sesi ujian baru.`,
      confirmButtonText: `Ya, Hapus ${count} Soal`,
      isDangerous: true,
    });
    if (!confirmed) return;

    setBulkDeleting(true);
    try {
      const res = await questionService.deleteQuestionsBulk(selectedQuestionIds);
      alert.toast(res.message || `${count} butir soal berhasil dihapus.`, 'success');
      setSelectedQuestionIds([]);
      fetchQuestionsAndCategories();
    } catch (err: any) {
      alert.error('Gagal Menghapus Soal Terpilih', err?.response?.data?.message || err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setBulkDeleting(false);
    }
  };

  // Edit Question Year Modal
  const [editYearModalOpen, setEditYearModalOpen] = useState(false);
  const [activeQuestionForEdit, setActiveQuestionForEdit] = useState<Question | null>(null);
  const [editYearValue, setEditYearValue] = useState<string>(String(new Date().getFullYear()));
  const [savingEditYear, setSavingEditYear] = useState(false);

  const fetchQuestionsAndCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const [qData, cData, yData] = await Promise.all([
        questionService.getQuestions({ limit: 1000 } as any),
        examService.getCategories(),
        questionService.getQuestionYears().catch(() => []),
      ]);
      setQuestions(qData);
      setCategories(cData);
      const distinctYears = Array.from(
        new Set([
          ...(yData || []).map((y: any) => String(y).trim()),
          ...qData.map((q) => String(q.year).trim()).filter(Boolean),
          String(new Date().getFullYear()),
        ])
      ).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      setAvailableYears(distinctYears);
      if (cData.length > 0 && !qCategory) {
        setQCategory(cData[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Gagal memuat bank soal.');
    } finally {
      setLoading(false);
    }
  };

  const openEditYearModal = (q: Question) => {
    setActiveQuestionForEdit(q);
    setEditYearValue(q.year ? String(q.year).trim() : String(new Date().getFullYear()));
    setEditYearModalOpen(true);
  };

  const handleSaveEditYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuestionForEdit) return;
    setSavingEditYear(true);
    try {
      await questionService.updateQuestion(activeQuestionForEdit.id, {
        year: String(editYearValue).trim(),
      });
      showToast(
        `Tahun butir soal ${activeQuestionForEdit.code || ''} berhasil diperbarui menjadi ${editYearValue}!`,
        'success'
      );
      setEditYearModalOpen(false);
      fetchQuestionsAndCategories();
    } catch (err: any) {
      showToast(err.message || 'Gagal memperbarui tahun butir soal.', 'error');
    } finally {
      setSavingEditYear(false);
    }
  };

  useEffect(() => {
    fetchQuestionsAndCategories();
  }, []);

  const openCreateModal = (yearPreset?: string) => {
    setQCode(`Q-${Date.now().toString().slice(-4)}`);
    setQStem('');
    setQWeight(1);
    setQYear(yearPreset ? String(yearPreset).trim() : selectedYear ? String(selectedYear).trim() : String(new Date().getFullYear()));
    setOptions([
      { label: 'A', text: '', is_correct: true },
      { label: 'B', text: '', is_correct: false },
      { label: 'C', text: '', is_correct: false },
      { label: 'D', text: '', is_correct: false },
      { label: 'E', text: '', is_correct: false },
    ]);
    setCreateModalOpen(true);
  };

  const handleOptionCorrectChange = (index: number) => {
    setOptions((prev) =>
      prev.map((opt, i) => ({
        ...opt,
        is_correct: i === index,
      }))
    );
  };

  const handleOptionTextChange = (index: number, text: string) => {
    setOptions((prev) =>
      prev.map((opt, i) => (i === index ? { ...opt, text } : opt))
    );
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qCategory) {
      showToast('Subtes soal wajib dipilih.', 'warning');
      return;
    }
    if (!qStem.trim()) {
      showToast('Pertanyaan soal wajib diisi.', 'warning');
      return;
    }
    const hasEmptyOption = options.some((o) => !o.text.trim());
    if (hasEmptyOption) {
      showToast('Semua pilihan opsi A-E wajib diisi.', 'warning');
      return;
    }
    const correctCount = options.filter((o) => o.is_correct).length;
    if (correctCount !== 1) {
      showToast('Pilih tepat satu opsi sebagai kunci jawaban benar.', 'warning');
      return;
    }

    setSavingQuestion(true);
    try {
      await questionService.createQuestion({
        code: qCode.trim().toUpperCase(),
        category_id: qCategory,
        stem: qStem.trim(),
        weight: Number(qWeight),
        year: String(qYear).trim(),
        difficulty: Number(qDifficulty),
        explanation: qExplanation.trim() || null,
        options: options.map((o, idx) => ({
          label: o.label,
          position: idx + 1,
          text: o.text.trim(),
          option_text: o.text.trim(),
          is_correct: o.is_correct,
        } as any)),
      });
      alert.toast('Butir soal berhasil ditambahkan ke bank soal!', 'success');
      alert.toast('Butir soal berhasil ditambahkan ke bank soal!', 'success');
      setCreateModalOpen(false);
      fetchQuestionsAndCategories();
    } catch (err: any) {
      alert.error('Gagal Menambahkan Soal', err?.response?.data?.message || err.message || 'Periksa kelengkapan form.');
    } finally {
      setSavingQuestion(false);
    }
  };

  const openPreview = async (q: Question) => {
    setLoadingPreview(true);
    setPreviewModalOpen(true);
    try {
      const data = await questionService.previewQuestion(q.id);
      setPreviewData(data.question);
    } catch (err: any) {
      showToast(err.message || 'Gagal memuat pratinjau soal.', 'error');
      setPreviewModalOpen(false);
    } finally {
      setLoadingPreview(false);
    }
  };

  const openCorrectionModal = async (q: Question) => {
    try {
      const detailed = await questionService.getQuestionById(q.id);
      setActiveQuestionForCorrection(detailed);
      setCorrectionType('key_changed');
      setCorrectionReason('');
      setSimulatedImpact(null);
      if (detailed.options && detailed.options.length > 0) {
        setNewCorrectOptionId(detailed.options[0].id);
      }
      setCorrectionModalOpen(true);
    } catch (err: any) {
      showToast(err.message || 'Gagal memuat opsi soal untuk koreksi.', 'error');
    }
  };

  const handleSimulateImpact = async () => {
    if (!activeQuestionForCorrection?.current_version_id) return;
    setSimulating(true);
    try {
      const impact = await questionService.previewCorrection(
        activeQuestionForCorrection.current_version_id,
        correctionType,
        undefined,
        correctionType === 'annulled' ? undefined : newCorrectOptionId
      );
      setSimulatedImpact(impact);
      showToast('Simulasi dampak nilai berhasil dikalkulasi.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Gagal menghitung simulasi dampak.', 'error');
    } finally {
      setSimulating(false);
    }
  };

  const handleApplyCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuestionForCorrection?.current_version_id || !correctionReason.trim()) {
      showToast('Alasan koreksi wajib diisi.', 'warning');
      return;
    }

    setApplyingCorrection(true);
    try {
      await questionService.applyCorrection(
        activeQuestionForCorrection.current_version_id,
        correctionType,
        correctionReason.trim(),
        undefined,
        correctionType === 'annulled' ? undefined : newCorrectOptionId
      );
      alert.success(
        'Koreksi Kunci Jawaban Diterapkan',
        'Koreksi kunci jawaban resmi berhasil disimpan. Sistem secara otomatis telah menghitung ulang nilai seluruh peserta ujian terkait.'
      );
      setCorrectionModalOpen(false);
      fetchQuestionsAndCategories();
    } catch (err: any) {
      alert.error('Gagal Menerapkan Koreksi Kunci', err?.response?.data?.message || err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setApplyingCorrection(false);
    }
  };

  const currentYearStr = String(new Date().getFullYear());

  const yearStats = useMemo(() => {
    const years = Array.from(
      new Set([
        ...availableYears.map((y) => String(y).trim()),
        ...questions.map((q) => String(q.year).trim()).filter(Boolean),
        currentYearStr,
      ])
    ).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));

    return years.map((yr) => {
      const yearQuestions = questions.filter((q) => String(q.year).trim() === yr);
      const catCountMap = new Map<string, number>();
      for (const q of yearQuestions) {
        const catName = q.category_name || q.category_code || 'Subtes';
        catCountMap.set(catName, (catCountMap.get(catName) || 0) + 1);
      }
      const numPart = parseInt(yr, 10);
      const isPast = !isNaN(numPart) && numPart < Number(currentYearStr);
      return {
        year: yr,
        totalQuestions: yearQuestions.length,
        categoriesCount: catCountMap.size,
        categoryBreakdown: Array.from(catCountMap.entries()).map(([name, count]) => ({
          name,
          count,
        })),
        isCurrent: yr === currentYearStr,
        isPast,
      };
    });
  }, [availableYears, questions, currentYearStr]);

  const filteredQuestions = useMemo(() => {
    if (selectedYear === null) return [];
    return questions.filter((q) => {
      if (String(q.year).trim() !== String(selectedYear).trim()) return false;
      const code = (q.code || `Q-${q.id.slice(0, 8)}`).toLowerCase();
      const stem = (q.stem || '').toLowerCase();
      const term = search.trim().toLowerCase();
      const matchSearch =
        !term || code.includes(term) || stem.includes(term) || q.id.toLowerCase().includes(term);
      const matchCategory = selectedCategoryFilter ? q.category_id === selectedCategoryFilter : true;
      return matchSearch && matchCategory;
    });
  }, [questions, selectedYear, search, selectedCategoryFilter]);

  const isAllFilteredSelected = useMemo(() => {
    if (filteredQuestions.length === 0) return false;
    return filteredQuestions.every((q) => selectedQuestionIds.includes(q.id));
  }, [filteredQuestions, selectedQuestionIds]);

  const isSomeFilteredSelected = useMemo(() => {
    if (filteredQuestions.length === 0) return false;
    const hasSome = filteredQuestions.some((q) => selectedQuestionIds.includes(q.id));
    return hasSome && !isAllFilteredSelected;
  }, [filteredQuestions, selectedQuestionIds, isAllFilteredSelected]);

  const handleToggleSelectAll = (checked: boolean) => {
    if (checked) {
      const currentIds = new Set(selectedQuestionIds);
      filteredQuestions.forEach((q) => currentIds.add(q.id));
      setSelectedQuestionIds(Array.from(currentIds));
    } else {
      const filteredIdSet = new Set(filteredQuestions.map((q) => q.id));
      setSelectedQuestionIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    }
  };

  const handleToggleSelectQuestion = (id: string, checked: boolean) => {
    setSelectedQuestionIds((prev) =>
      checked ? [...prev, id] : prev.filter((item) => item !== id)
    );
  };

  return (
    <div className="space-y-6">
      {/* Tab Navigasi Minimalis: Bank Soal vs Impor Dokumen */}
      <div className="flex items-center gap-1 p-1 bg-[#f4effa] rounded-lg w-fit border border-[#e6e1eb]">
        <button
          type="button"
          onClick={() => handleTabChange('library')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'library'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Bank Soal</span>
          <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#eae2f5] text-[#583682] font-semibold">
            {questions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('import')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'import'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Impor Dokumen (.docx / .csv)</span>
        </button>
      </div>

      {activeTab === 'import' ? (
        <QuestionImportView
          hideHeaderTitle={true}
          onImportSuccess={() => {
            handleTabChange('library');
            fetchQuestionsAndCategories();
          }}
        />
      ) : (
        selectedYear === null ? (
        /* ==================== CARD TAHUN VIEW (MINIMALIST) ==================== */
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
            <div>
              <h1 className="font-display font-bold text-xl sm:text-2xl text-[#24212b]">
                Bank Soal per Tahun
              </h1>
              <p className="text-xs text-[#706a7c] mt-0.5">
                Kelola butir soal ujian dan kisi-kisi asesmen berdasarkan tahun akademik.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                onClick={() => openCreateModal()}
                leftIcon={<Plus className="w-4 h-4" />}
                className="text-xs font-bold"
              >
                Tambah Soal
              </Button>
            </div>
          </div>

          {error && <ErrorAlert message={error} onRetry={fetchQuestionsAndCategories} />}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white border border-[#e6e1eb] rounded-[10px] p-5 space-y-3">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-10 w-1/2" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {yearStats.map((stat) => (
                <div
                  key={stat.year}
                  onClick={() => handleSelectYear(stat.year)}
                  className="group relative bg-white border border-[#e6e1eb] hover:border-[#583682] rounded-[10px] p-5 shadow-2xs hover:shadow-sm transition cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    {/* Header: Judul Tahun & Badge Status */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display font-bold text-xl text-[#24212b] group-hover:text-[#583682] transition">
                            Tahun {stat.year}
                          </h3>
                          {stat.isCurrent ? (
                            <Badge variant="purple" className="text-[10px]">Aktif</Badge>
                          ) : stat.isPast ? (
                            <Badge variant="neutral" className="text-[10px]">Arsip</Badge>
                          ) : (
                            <Badge variant="info" className="text-[10px]">Batch {stat.year}</Badge>
                          )}
                        </div>
                        <span className="text-[11px] text-[#8a7f96]">FIA Universitas Madura</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteYear(stat.year, stat.totalQuestions);
                        }}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition opacity-0 group-hover:opacity-100"
                        title={`Hapus semua soal tahun ${stat.year}`}
                        aria-label="Hapus Tahun"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Metrik Bersih Tanpa Nested Boxes */}
                    <div className="py-3 border-y border-[#f0ebf5] flex items-baseline gap-2">
                      <span className="font-display font-bold text-2xl text-[#583682]">
                        {stat.totalQuestions}
                      </span>
                      <span className="text-xs text-[#706a7c]">
                        Butir Soal · <strong>{stat.categoriesCount}</strong> Subtes
                      </span>
                    </div>

                    {/* Subtes Pills */}
                    {stat.categoryBreakdown.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {stat.categoryBreakdown.slice(0, 3).map((cat) => (
                          <span
                            key={cat.name}
                            className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#f6f2fa] text-[#583682]"
                          >
                            {cat.name}: <strong>{cat.count}</strong>
                          </span>
                        ))}
                        {stat.categoryBreakdown.length > 3 && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-gray-100 text-gray-500">
                            +{stat.categoryBreakdown.length - 3}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 text-[11px] text-gray-400 italic">
                        Belum ada butir soal.
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-[#f0ebf5] flex items-center justify-between text-xs font-bold text-[#583682]">
                    <span>Buka Bank Soal</span>
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition" />
                  </div>
                </div>
              ))}

              {/* Card Tambah Tahun Baru Minimalis */}
              <div
                onClick={() => openCreateModal()}
                className="border-2 border-dashed border-[#d8cde6] hover:border-[#583682] bg-[#faf9fc]/60 hover:bg-[#faf9fc] rounded-[10px] p-5 text-center cursor-pointer transition flex flex-col items-center justify-center min-h-[190px] group"
              >
                <div className="w-10 h-10 rounded-full bg-[#eae2f5] text-[#583682] flex items-center justify-center mb-2.5 group-hover:scale-105 transition shadow-2xs">
                  <Plus className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-sm text-[#24212b] group-hover:text-[#583682] transition mb-0.5">
                  Tambah Tahun Baru
                </h3>
                <p className="text-[11px] text-[#706a7c] max-w-xs">
                  Buat butir soal untuk tahun akademik baru.
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ==================== DAFTAR SOAL PER TAHUN (MINIMALIST) ==================== */
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleBackToYears}
                className="p-2 border border-[#e6e1eb] hover:border-[#583682] hover:bg-[#eae2f5] rounded-lg text-[#583682] transition cursor-pointer shrink-0"
                title="Kembali ke Daftar Tahun"
                aria-label="Kembali"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display font-bold text-xl text-[#24212b]">
                    Bank Soal Tahun {selectedYear}
                  </h1>
                  {selectedYear === currentYearStr ? (
                    <Badge variant="purple" className="text-[10px]">Tahun Aktif</Badge>
                  ) : (
                    <Badge variant="neutral" className="text-[10px]">Batch {selectedYear}</Badge>
                  )}
                </div>
                <p className="text-xs text-[#706a7c] mt-0.5">
                  {filteredQuestions.length} butir soal terdaftar pada tahun akademik ini.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                onClick={() => openCreateModal(selectedYear)}
                leftIcon={<Plus className="w-4 h-4" />}
                className="text-xs font-bold"
              >
                Tambah Soal
              </Button>
              <Button
                variant="ghost"
                onClick={() => handleDeleteYear(selectedYear, filteredQuestions.length)}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200"
                title={`Hapus seluruh butir soal tahun ${selectedYear}`}
              >
                Hapus Semua
              </Button>
            </div>
          </div>

          {error && <ErrorAlert message={error} onRetry={fetchQuestionsAndCategories} />}

          {/* Filter Toolbar Minimalis */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto flex-1">
              <div className="w-full sm:w-72">
                <Input
                  placeholder="Cari kode atau pertanyaan..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  leftIcon={<Search className="w-3.5 h-3.5 text-gray-400" />}
                  className="h-9 text-xs"
                />
              </div>

              <div className="w-full sm:w-60">
                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682] cursor-pointer"
                >
                  <option value="">Semua Subtes ({categories.length})</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="text-xs text-[#706a7c]">
              Menampilkan <strong>{filteredQuestions.length}</strong> butir
            </div>
          </div>

          {/* Bulk Selection Bar Sleek */}
          {selectedQuestionIds.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#faf6fd] border border-[#e8ddf5] px-4 py-2.5 rounded-[8px] text-xs">
              <div className="flex items-center gap-2 text-[#583682] font-semibold">
                <CheckCircle2 className="w-4 h-4 text-[#583682]" />
                <span>
                  <strong>{selectedQuestionIds.length}</strong> butir soal dipilih
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={() => setSelectedQuestionIds([])}
                  className="text-xs h-7 px-2.5 text-[#595562] hover:text-[#24212b]"
                >
                  Batal
                </Button>
                <Button
                  variant="danger"
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                  isLoading={bulkDeleting}
                  leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  className="text-xs h-7 px-3 bg-red-600 hover:bg-red-700 text-white font-bold"
                >
                  Hapus ({selectedQuestionIds.length})
                </Button>
              </div>
            </div>
          )}

          {/* Table Card Minimalis */}
          <Card hasShadow className="overflow-hidden p-0 border border-[#e6e1eb]">
            {loading ? (
              <div className="p-6">
                <CardSkeleton />
              </div>
            ) : filteredQuestions.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title={`Belum Ada Soal di Tahun ${selectedYear}`}
                  description={`Belum ada butir soal yang tercatat untuk tahun ${selectedYear}. Silakan tulis butir soal baru atau impor berkas DOCX/CSV.`}
                  icon={<HelpCircle className="w-8 h-8 text-[#583682]" />}
                  action={{
                    label: `Tulis Soal Baru (Tahun ${selectedYear})`,
                    onClick: () => openCreateModal(selectedYear),
                  }}
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#faf9fc] border-b border-[#e6e1eb] text-[#595562] uppercase tracking-wider font-bold">
                    <tr>
                      <th className="px-4 py-3.5 w-12 text-center">
                        <input
                          type="checkbox"
                          checked={isAllFilteredSelected}
                          ref={(el) => {
                            if (el) el.indeterminate = isSomeFilteredSelected;
                          }}
                          onChange={(e) => handleToggleSelectAll(e.target.checked)}
                          className="w-4 h-4 rounded text-[#583682] focus:ring-[#583682] border-gray-300 cursor-pointer"
                          aria-label="Pilih semua soal"
                        />
                      </th>
                      <th className="px-4 py-3.5">Kode</th>
                      <th className="px-4 py-3.5">Subtes</th>
                      <th className="px-4 py-3.5">Pokok Soal (Stem)</th>
                      <th className="px-4 py-3.5">Bobot</th>
                      <th className="px-4 py-3.5">Versi</th>
                      <th className="px-4 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e1eb]">
                    {filteredQuestions
                      .slice((questionsPage - 1) * questionsPageSize, questionsPage * questionsPageSize)
                      .map((q) => (
                      <tr
                        key={q.id}
                        className={`hover:bg-[#faf9fc]/80 transition ${
                          selectedQuestionIds.includes(q.id) ? 'bg-[#faf6fd]' : ''
                        }`}
                      >
                        <td className="px-4 py-3.5 text-center">
                          <input
                            type="checkbox"
                            checked={selectedQuestionIds.includes(q.id)}
                            onChange={(e) => handleToggleSelectQuestion(q.id, e.target.checked)}
                            className="w-4 h-4 rounded text-[#583682] focus:ring-[#583682] border-gray-300 cursor-pointer"
                            aria-label={`Pilih butir soal ${q.code || q.id}`}
                          />
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-[#583682]">
                          {q.code || `Q-${q.id.slice(0, 8).toUpperCase()}`}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-[#24212b]">
                          {q.category_name || q.category_code || '-'}
                        </td>
                        <td className="px-4 py-3.5 max-w-md">
                          <div className="text-xs text-[#24212b] line-clamp-2 leading-relaxed">
                            {q.stem || 'Belum ada konten versi aktif'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[#24212b]">
                          {q.weight || 1.0} Poin
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#706a7c]">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            v{q.version_number ?? (q as any).version_no ?? 1}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* Pratinjau Soal */}
                            <button
                              type="button"
                              onClick={() => openPreview(q)}
                              className="p-1.5 text-[#706a7c] hover:text-[#583682] hover:bg-[#f6f2fa] rounded transition cursor-pointer"
                              title="Pratinjau Soal"
                              aria-label="Pratinjau"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {/* Edit Redaksi Soal (Buat Versi Baru) */}
                            <button
                              type="button"
                              onClick={() => openEditQuestionModal(q)}
                              className="p-1.5 text-[#706a7c] hover:text-[#583682] hover:bg-[#f6f2fa] rounded transition cursor-pointer"
                              title="Edit Soal (Versi Baru)"
                              aria-label="Edit"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {/* Ubah Tahun Soal */}
                            <button
                              type="button"
                              onClick={() => openEditYearModal(q)}
                              className="p-1.5 text-[#706a7c] hover:text-[#583682] hover:bg-[#f6f2fa] rounded transition cursor-pointer"
                              title="Pindahkan Tahun"
                              aria-label="Tahun"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                            </button>
                            {/* Koreksi Kunci Jawaban */}
                            <button
                              type="button"
                              onClick={() => openCorrectionModal(q)}
                              className="p-1.5 text-[#706a7c] hover:text-[#583682] hover:bg-[#f6f2fa] rounded transition cursor-pointer"
                              title="Koreksi Kunci Jawaban Resmi"
                              aria-label="Koreksi"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            {/* Hapus / Arsipkan Soal */}
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(q)}
                              className="p-1.5 text-[#706a7c] hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                              title="Hapus Soal"
                              aria-label="Hapus"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                currentPage={questionsPage}
                totalPages={Math.max(1, Math.ceil(filteredQuestions.length / questionsPageSize))}
                totalItems={filteredQuestions.length}
                pageSize={questionsPageSize}
                onPageChange={setQuestionsPage}
                onPageSizeChange={(newSize) => {
                  setQuestionsPageSize(newSize);
                  setQuestionsPage(1);
                }}
                itemLabel="butir soal"
              />
            </>
          )}
          </Card>
        </div>
      )
    )}

      {/* Create Question Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Tambah Butir Soal"
        description="Masukkan pertanyaan dan opsi jawaban A hingga E."
        maxWidth="2xl"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="ghost" onClick={() => setCreateModalOpen(false)} className="text-xs">
              Batal
            </Button>
            <Button
              type="submit"
              form="create-question-form"
              variant="primary"
              isLoading={savingQuestion}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs"
            >
              Simpan Soal
            </Button>
          </div>
        }
      >
        <form id="create-question-form" onSubmit={handleSaveQuestion} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Input
              label="Kode Soal"
              required
              value={qCode}
              onChange={(e) => setQCode(e.target.value.toUpperCase())}
              placeholder="Kode"
              className="font-mono uppercase"
            />
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Subtes <span className="text-[#b63b48]">*</span>
              </label>
              <select
                value={qCategory}
                onChange={(e) => setQCategory(e.target.value)}
                className="w-full h-[46px] px-3.5 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] cursor-pointer"
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Tingkat Kesulitan <span className="text-[#b63b48]">*</span>
              </label>
              <select
                value={qDifficulty}
                onChange={(e) => setQDifficulty(Number(e.target.value))}
                className="w-full h-[46px] px-3.5 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] cursor-pointer"
              >
                <option value={1}>1 - Mudah</option>
                <option value={2}>2 - Sedang</option>
                <option value={3}>3 - Sulit</option>
              </select>
            </div>
            <Input
              type="text"
              label="Tahun / Batch Soal"
              required
              value={qYear}
              onChange={(e) => setQYear(e.target.value)}
              placeholder="Contoh: 2026 atau 2026 A"
              helperText="Dapat berupa tahun (2026) atau varian batch (2026 A, 2026 B)."
            />
            <Input
              type="number"
              label="Bobot Nilai"
              required
              min={0.1}
              step={0.1}
              value={qWeight}
              onChange={(e) => setQWeight(Number(e.target.value))}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#24212b] mb-1.5">
              Pertanyaan Soal <span className="text-[#b63b48]">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={qStem}
              onChange={(e) => setQStem(e.target.value)}
              placeholder="Pertanyaan"
              className="w-full p-3 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682]"
            />
          </div>

          {/* Options A - E */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#24212b] mb-2">
              Pilihan Jawaban (Tandai lingkaran untuk kunci benar)
            </label>
            <div className="space-y-2.5">
              {options.map((opt, idx) => (
                <div key={opt.label} className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="correct_option"
                      checked={opt.is_correct}
                      onChange={() => handleOptionCorrectChange(idx)}
                      className="w-4 h-4 text-[#583682] accent-[#583682] cursor-pointer"
                    />
                    <span className="font-display font-bold text-xs text-[#583682] w-4">
                      {opt.label}.
                    </span>
                  </label>
                  <input
                    type="text"
                    required
                    value={opt.text}
                    onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                    placeholder={`Opsi ${opt.label}`}
                    className="flex-1 h-10 px-3 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#24212b] mb-1.5">
              Pembahasan / Penjelasan (Opsional)
            </label>
            <textarea
              rows={2}
              value={qExplanation}
              onChange={(e) => setQExplanation(e.target.value)}
              placeholder="Pembahasan materi atau uraian kunci jawaban..."
              className="w-full p-3 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682]"
            />
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        title="Pratinjau Soal"
        description="Tampilan butir soal pada layar peserta ujian."
        maxWidth="xl"
        footer={
          <div className="flex items-center justify-end w-full">
            <Button variant="secondary" onClick={() => setPreviewModalOpen(false)} className="text-xs">
              Tutup Pratinjau
            </Button>
          </div>
        }
      >
        {loadingPreview ? (
          <div className="space-y-4">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : previewData ? (
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <Badge variant="neutral">{previewData.category_name || 'Subtes'}</Badge>
              {previewData.year && <Badge variant="neutral">Tahun {previewData.year}</Badge>}
              <Badge variant="neutral">{previewData.weight || 1.0} Poin</Badge>
            </div>

            <div className="p-4 bg-[#faf9fc] rounded border border-[#e6e1eb] text-xs leading-relaxed text-[#24212b]">
              {previewData.stem}
            </div>

            <div className="space-y-2">
              {previewData.options?.map((opt: any) => (
                <div
                  key={opt.id}
                  className={`p-3 rounded border text-xs flex items-center justify-between ${
                    opt.is_correct
                      ? 'bg-[#eaf4ef] border-[#287a58] text-[#287a58] font-bold'
                      : 'bg-white border-[#e6e1eb] text-[#24212b]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-white border flex items-center justify-center font-bold text-xs shrink-0">
                      {opt.label}
                    </span>
                    <span>{opt.text}</span>
                  </div>
                  {opt.is_correct && <Badge variant="success">Kunci Benar</Badge>}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Key Correction Modal */}
      <Modal
        isOpen={correctionModalOpen}
        onClose={() => setCorrectionModalOpen(false)}
        title="Koreksi Kunci Jawaban"
        description="Penyesuaian kunci jawaban dan penilaian ulang."
        maxWidth="2xl"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="ghost" onClick={() => setCorrectionModalOpen(false)} className="text-xs">
              Batal
            </Button>
            <Button
              type="submit"
              form="correction-form"
              variant="primary"
              isLoading={applyingCorrection}
              className="text-xs bg-[#287a58] border-[#287a58] hover:bg-[#206346]"
            >
              Terapkan Koreksi
            </Button>
          </div>
        }
      >
        <form id="correction-form" onSubmit={handleApplyCorrection} className="space-y-6">
          <div className="p-3 bg-[#fdf6ec] border border-[#f6ddba] rounded text-xs text-[#a96817] leading-relaxed">
            <strong>Penilaian Ulang:</strong> Nilai seluruh peserta yang telah mengerjakan soal ini akan dihitung ulang secara otomatis.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">Jenis Koreksi</label>
              <select
                value={correctionType}
                onChange={(e) => setCorrectionType(e.target.value as any)}
                className="w-full h-10 px-3 bg-white border border-[#e6e1eb] rounded text-xs text-[#24212b]"
              >
                <option value="key_changed">Ganti Kunci Jawaban</option>
                <option value="also_accept">Terima Kunci Tambahan (Bonus)</option>
                <option value="annulled">Batalkan / Anulir Soal</option>
              </select>
            </div>

            {correctionType !== 'annulled' && (
              <div>
                <label className="block text-xs font-bold text-[#24212b] mb-1">Kunci Jawaban Baru</label>
                <select
                  value={newCorrectOptionId}
                  onChange={(e) => setNewCorrectOptionId(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-[#e6e1eb] rounded text-xs text-[#24212b]"
                >
                  {activeQuestionForCorrection?.options?.map((o, idx) => {
                    const label = o.label || String.fromCharCode(65 + ((o as any).position ? (o as any).position - 1 : idx));
                    const text = o.text || (o as any).option_text || '';
                    return (
                      <option key={o.id} value={o.id}>
                        Opsi {label} - {text.slice(0, 40)}...
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24212b] mb-1">
              Alasan Koreksi <span className="text-[#b63b48]">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Alasan"
              className="w-full p-3 bg-white border border-[#e6e1eb] rounded text-xs text-[#24212b] outline-none focus:border-[#583682]"
            />
          </div>

          {/* Simulation Preview Impact Button */}
          <div className="p-4 bg-[#faf9fc] rounded border border-[#e6e1eb] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#24212b]">
                Simulasi Perubahan Nilai Peserta
              </span>
              <Button
                type="button"
                variant="secondary"
                onClick={handleSimulateImpact}
                isLoading={simulating}
                className="text-xs min-h-[34px] px-3"
              >
                Cek Dampak
              </Button>
            </div>

            {simulatedImpact && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center pt-2">
                <div className="p-2 bg-white rounded border border-[#e6e1eb]">
                  <div className="font-bold text-sm text-[#583682]">{simulatedImpact.total_evaluated_attempts}</div>
                  <div className="text-[10px] text-[#595562]">Total Ujian</div>
                </div>
                <div className="p-2 bg-white rounded border border-[#e6e1eb]">
                  <div className="font-bold text-sm text-[#287a58]">+{simulatedImpact.students_improved}</div>
                  <div className="text-[10px] text-[#595562]">Skor Naik</div>
                </div>
                <div className="p-2 bg-white rounded border border-[#e6e1eb]">
                  <div className="font-bold text-sm text-[#287a58]">{simulatedImpact.newly_passing}</div>
                  <div className="text-[10px] text-[#595562]">Menjadi Lulus</div>
                </div>
                <div className="p-2 bg-white rounded border border-[#e6e1eb]">
                  <div className="font-bold text-sm text-[#b63b48]">{simulatedImpact.newly_failing}</div>
                  <div className="text-[10px] text-[#595562]">Menjadi Gagal</div>
                </div>
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Edit Year Modal */}
      <Modal
        isOpen={editYearModalOpen}
        onClose={() => setEditYearModalOpen(false)}
        title="Ubah Tahun Soal"
        description="Ubah tahun berlakunya butir soal ini."
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="ghost" onClick={() => setEditYearModalOpen(false)} className="text-xs">
              Batal
            </Button>
            <Button type="submit" form="edit-year-form" variant="primary" isLoading={savingEditYear} className="text-xs">
              Simpan Tahun
            </Button>
          </div>
        }
      >
        <form id="edit-year-form" onSubmit={handleSaveEditYear} className="space-y-4">
          <div className="p-3 bg-[#faf9fc] rounded border border-[#e6e1eb] text-xs text-[#595562]">
            <div className="font-bold text-[#24212b] mb-1">
              Kode: {activeQuestionForEdit?.code || `Q-${activeQuestionForEdit?.id.slice(0, 8)}`}
            </div>
            <p className="line-clamp-2 italic text-[#24212b]">{activeQuestionForEdit?.stem}</p>
          </div>

          <Input
            type="text"
            label="Tahun / Batch Soal"
            required
            value={editYearValue}
            onChange={(e) => setEditYearValue(e.target.value)}
            placeholder="Contoh: 2026 atau 2026 A"
            helperText="Soal akan terhubung ke paket ujian pada tahun/batch ini."
          />
        </form>
      </Modal>

      {/* Edit Question Modal */}
      <Modal
        isOpen={editQuestionModalOpen}
        onClose={() => setEditQuestionModalOpen(false)}
        title={`Edit Soal (${editingQuestion?.code || (editingQuestion?.id ? `Q-${editingQuestion.id.slice(0, 8).toUpperCase()}` : '')})`}
        description="Perubahan akan tersimpan sebagai versi baru tanpa mengubah hasil ujian lama."
        maxWidth="2xl"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="ghost" onClick={() => setEditQuestionModalOpen(false)} className="text-xs">
              Batal
            </Button>
            <Button type="submit" form="edit-question-form" variant="primary" isLoading={savingNewVersion} className="text-xs">
              Simpan Perubahan Soal
            </Button>
          </div>
        }
      >
        <form id="edit-question-form" onSubmit={handleSaveNewVersion} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">Kode Butir Soal</label>
              <input
                type="text"
                disabled
                value={editingQuestion?.code || (editingQuestion?.id ? `Q-${editingQuestion.id.slice(0, 8).toUpperCase()}` : '')}
                className="w-full h-10 px-3 bg-gray-100 border border-[#e6e1eb] rounded-[6px] text-xs font-mono text-gray-600 cursor-not-allowed uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">Subtes / Kategori</label>
              <input
                type="text"
                disabled
                value={editingQuestion?.category_name || (editingQuestion as any)?.category_code || '-'}
                className="w-full h-10 px-3 bg-gray-100 border border-[#e6e1eb] rounded-[6px] text-xs text-gray-600 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">Tingkat Kesulitan</label>
              <select
                value={editQDifficulty}
                onChange={(e) => setEditQDifficulty(Number(e.target.value))}
                className="w-full h-10 px-3 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682]"
              >
                <option value={1}>1 - Mudah</option>
                <option value={2}>2 - Sedang</option>
                <option value={3}>3 - Sulit</option>
              </select>
            </div>
            <Input
              type="number"
              label="Bobot Nilai (Poin)"
              required
              min={0.1}
              step={0.1}
              value={editQWeight}
              onChange={(e) => setEditQWeight(Number(e.target.value))}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#24212b] mb-1.5">
              Pokok Pertanyaan / Kasus (Stem) <span className="text-[#b63b48]">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={editQStem}
              onChange={(e) => setEditQStem(e.target.value)}
              placeholder="Pertanyaan"
              className="w-full p-3 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682]"
            />
          </div>

          {/* Options A - E */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#24212b] mb-2">
              Pilihan Jawaban (Pilih satu radio sebagai kunci benar)
            </label>
            <div className="space-y-2.5">
              {editOptions.map((opt, idx) => (
                <div key={opt.label || idx} className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="edit_correct_option"
                      checked={opt.is_correct}
                      onChange={() => handleEditOptionCorrectChange(idx)}
                      className="w-4 h-4 text-[#583682] accent-[#583682] cursor-pointer"
                    />
                    <span className="font-display font-bold text-xs text-[#583682] w-4">
                      {opt.label}.
                    </span>
                  </label>
                  <input
                    type="text"
                    required
                    value={opt.text}
                    onChange={(e) => handleEditOptionTextChange(idx, e.target.value)}
                    placeholder={`Opsi ${opt.label}`}
                    className="flex-1 h-10 px-3 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682]"
                  />
                  {opt.is_correct && (
                    <Badge variant="success" className="text-[10px] shrink-0">
                      Kunci Benar
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#24212b] mb-1.5">
              Pembahasan / Penjelasan (Opsional)
            </label>
            <textarea
              rows={2}
              value={editQExplanation}
              onChange={(e) => setEditQExplanation(e.target.value)}
              placeholder="Pembahasan materi atau uraian kunci jawaban..."
              className="w-full p-3 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682]"
            />
          </div>
        </form>
      </Modal>

    </div>
  );
};
