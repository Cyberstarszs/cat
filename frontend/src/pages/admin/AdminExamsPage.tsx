import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SubtestsManagerView } from './AdminSubtestsPage';
import { examService, questionService } from '../../services';
import { Exam, ExamCategory, Question, ExamQuestionRule } from '../../types';
import { useToast } from '../../context/ToastContext';
import { alert } from '../../utils/alert';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { CardSkeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorAlert } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import {
  Plus,
  Minus,
  Edit2,
  Trash2,
  Sliders,
  Clock,
  Award,
  FileText,
  Search,
  Copy,
  Info,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Shuffle,
  Calendar,
  ListChecks,
  CheckSquare,
  Sparkles,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Check,
  X,
} from 'lucide-react';

export const AdminExamsPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'exams' | 'subtests'>(
    tabParam === 'subtests' || tabParam === 'categories' ? 'subtests' : 'exams'
  );

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'subtests' || t === 'categories') {
      setActiveTab('subtests');
    } else {
      setActiveTab('exams');
    }
  }, [searchParams]);

  const handleTabChange = (tab: 'exams' | 'subtests') => {
    setActiveTab(tab);
    if (tab === 'subtests') {
      setSearchParams({ tab: 'subtests' });
    } else {
      setSearchParams({});
    }
  };

  const [exams, setExams] = useState<Exam[]>([]);
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  // Exam Modal (Create / Edit)
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [examYear, setExamYear] = useState<string>(String(new Date().getFullYear()));
  const [availableYears, setAvailableYears] = useState<string[]>([]);
  const [passingScore, setPassingScore] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [examStatus, setExamStatus] = useState<'active' | 'draft'>('active');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [savingExam, setSavingExam] = useState(false);

  // Rules Modal (Configure Questions per Category)
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [activeExamForRules, setActiveExamForRules] = useState<Exam | null>(null);
  const [rulesCategories, setRulesCategories] = useState<ExamCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [questionCount, setQuestionCount] = useState<number | string>(10);
  const [savingRule, setSavingRule] = useState(false);

  // Inline Rule Edit State
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [editRuleCount, setEditRuleCount] = useState<number | string>(10);
  const [savingRuleEdit, setSavingRuleEdit] = useState(false);

  // Copy exam state
  const [copyingId, setCopyingId] = useState<string | null>(null);

  // Manual Question Picker State
  const [questionPickerOpen, setQuestionPickerOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<
    | { type: 'new'; categoryId: string; categoryName: string; initialCount: number }
    | { type: 'existing'; rule: ExamQuestionRule }
    | null
  >(null);
  const [pickerQuestions, setPickerQuestions] = useState<Question[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerSelectedIds, setPickerSelectedIds] = useState<string[]>([]);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerDifficultyFilter, setPickerDifficultyFilter] = useState<'all' | '1' | '2' | '3'>('all');
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);

  // New rule manual selection (if configured before adding)
  const [newRuleSelectedQuestionIds, setNewRuleSelectedQuestionIds] = useState<string[] | null>(null);

  const fetchExamsAndCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const [examsData, catData, yearsData] = await Promise.all([
        examService.getExams(),
        examService.getCategories(),
        questionService.getQuestionYears().catch(() => []),
      ]);
      setExams(examsData);
      setCategories(catData);
      if (yearsData && yearsData.length > 0) {
        setAvailableYears(yearsData.map(String));
      } else {
        const current = new Date().getFullYear();
        setAvailableYears([String(current), String(current - 1), String(current + 1)]);
      }
      if (catData.length > 0 && !selectedCategory) {
        setSelectedCategory(catData[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data ujian dan kategori.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExamsAndCategories();
  }, []);

  const openCreateExam = () => {
    setEditingExam(null);
    const currentYear = new Date().getFullYear();
    setExamYear(String(currentYear));
    setTitle('');
    setCode(`EXAM-${currentYear}-${Date.now().toString().slice(-4)}`);
    setDescription('');
    setPassingScore(0);
    setDurationMinutes(90);
    setExamStatus('active');
    setShuffleQuestions(true);
    setShuffleOptions(true);
    setExamModalOpen(true);
  };

  const openEditExam = (ex: Exam) => {
    setEditingExam(ex);
    setExamYear(String(ex.year || new Date().getFullYear()));
    setTitle(ex.title);
    setCode(ex.code);
    setDescription(ex.description || '');
    setPassingScore(ex.passing_score);
    setDurationMinutes(ex.duration_minutes);
    setExamStatus(ex.status === 'draft' ? 'draft' : 'active');
    setShuffleQuestions(ex.shuffle_questions ?? true);
    setShuffleOptions(ex.shuffle_options ?? true);
    setExamModalOpen(true);
  };

  const openRulesModal = async (ex: Exam) => {
    try {
      const detailed = await examService.getExamById(ex.id);
      setActiveExamForRules(detailed);
      setEditingRuleId(null);
      setNewRuleSelectedQuestionIds(null);
      setQuestionPickerOpen(false);

      // Ambil kategori dengan stok aktif khusus tahun ujian yang bersangkutan
      const examYearTarget = detailed.year || ex.year || String(new Date().getFullYear());
      const specificCats = await examService.getCategories({ year: examYearTarget });
      setRulesCategories(specificCats);

      // Auto-select first available category that is not yet assigned
      const assignedIds = new Set((detailed.rules || []).map((r) => r.category_id));
      const unassigned = specificCats.filter((c) => !assignedIds.has(c.id));

      if (unassigned.length > 0) {
        // Prioritas pilih subtes yang memiliki stok soal > 0 pada tahun ujian yang bersangkutan
        const withStock = unassigned.find((c) => Number(c.active_question_count ?? c.question_count ?? 0) > 0);
        const chosen = withStock || unassigned[0];
        setSelectedCategory(chosen.id);
        const stock = Number(chosen.active_question_count ?? chosen.question_count ?? 0);
        setQuestionCount(stock);
      } else if (specificCats.length > 0) {
        setSelectedCategory(specificCats[0].id);
        const stock = Number(specificCats[0].active_question_count ?? specificCats[0].question_count ?? 0);
        setQuestionCount(stock);
      } else {
        setSelectedCategory('');
        setQuestionCount(0);
      }

      setRulesModalOpen(true);
    } catch (err: any) {
      showToast(err.message || 'Gagal memuat aturan soal ujian.', 'error');
    }
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) {
      showToast('Judul dan kode ujian wajib diisi.', 'warning');
      return;
    }
    if (Number(durationMinutes) <= 0) {
      showToast('Durasi pengerjaan ujian harus lebih dari 0 menit.', 'warning');
      return;
    }
    setSavingExam(true);
    try {
      if (editingExam) {
        await examService.updateExam(editingExam.id, {
          title: title.trim(),
          code: code.trim().toUpperCase(),
          description: description.trim(),
          year: String(examYear).trim(),
          passing_score: Number(passingScore),
          duration_minutes: Number(durationMinutes),
          status: examStatus,
          shuffle_questions: shuffleQuestions,
          shuffle_options: shuffleOptions,
        });
        alert.toast(`Paket ujian "${title.trim()}" berhasil diperbarui!`, 'success');
      } else {
        await examService.createExam({
          title: title.trim(),
          code: code.trim().toUpperCase(),
          description: description.trim(),
          year: String(examYear).trim(),
          passing_score: Number(passingScore),
          duration_minutes: Number(durationMinutes),
          status: examStatus,
          shuffle_questions: shuffleQuestions,
          shuffle_options: shuffleOptions,
        } as any);
        alert.toast(`Paket ujian baru "${title.trim()}" berhasil dibuat!`, 'success');
      }
      setExamModalOpen(false);
      fetchExamsAndCategories();
    } catch (err: any) {
      alert.error('Gagal Menyimpan Ujian', err?.response?.data?.message || err.message || 'Periksa kelengkapan form.');
    } finally {
      setSavingExam(false);
    }
  };

  const handleCopyExam = async (ex: Exam) => {
    setCopyingId(ex.id);
    try {
      const copied = await examService.copyExam(ex.id);
      alert.toast(`Ujian berhasil disalin menjadi "${copied.title || 'Salinan Ujian'}"!`, 'success');
      fetchExamsAndCategories();
    } catch (err: any) {
      alert.error('Gagal Menyalin Ujian', err?.response?.data?.message || err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setCopyingId(null);
    }
  };

  // Categories not yet assigned to active exam in Rules Modal
  const availableCategoriesForExam = useMemo(() => {
    const sourceCats = rulesCategories.length > 0 ? rulesCategories : categories;
    if (!activeExamForRules?.rules) return sourceCats;
    const assignedIds = new Set(activeExamForRules.rules.map((r) => r.category_id));
    return sourceCats.filter((c) => !assignedIds.has(c.id));
  }, [rulesCategories, categories, activeExamForRules]);

  // Selected category object & its real available stock in Question Bank
  const selectedCatData = useMemo(() => {
    const sourceCats = rulesCategories.length > 0 ? rulesCategories : categories;
    return sourceCats.find((c) => c.id === selectedCategory);
  }, [rulesCategories, categories, selectedCategory]);

  const availableStock = useMemo(() => {
    if (!selectedCatData) return 0;
    return Number(selectedCatData.active_question_count ?? selectedCatData.question_count ?? 0);
  }, [selectedCatData]);

  // Otomatis isi questionCount dengan availableStock saat subtes dipilih atau pertama kali modal dibuka
  useEffect(() => {
    if (rulesModalOpen && availableStock > 0 && (questionCount === 0 || questionCount === '0' || questionCount === '')) {
      setQuestionCount(availableStock);
    }
  }, [rulesModalOpen, availableStock, selectedCategory]);

  const handleCategorySelectChange = (catId: string) => {
    setSelectedCategory(catId);
    setNewRuleSelectedQuestionIds(null);
    const sourceCats = rulesCategories.length > 0 ? rulesCategories : categories;
    const cat = sourceCats.find((c) => c.id === catId);
    const stock = Number(cat?.active_question_count ?? cat?.question_count ?? 0);
    setQuestionCount(stock);
  };

  const cleanStemText = (stem?: string) => {
    if (!stem) return 'Tidak ada teks soal.';
    return stem.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  };

  const renderDifficultyBadge = (difficulty?: string | number) => {
    const diff = Number(difficulty);
    if (diff === 1) {
      return (
        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          Mudah
        </span>
      );
    }
    if (diff === 2) {
      return (
        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          Sedang
        </span>
      );
    }
    if (diff === 3) {
      return (
        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
          Sulit
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-50 text-gray-600 border border-gray-200">
        Standar
      </span>
    );
  };

  const openQuestionPickerForNewRule = async () => {
    if (!activeExamForRules || !selectedCategory) return;
    const cat = availableCategoriesForExam.find((c) => c.id === selectedCategory);
    if (!cat) return;

    const examYearTarget = activeExamForRules.year || String(new Date().getFullYear());
    setPickerTarget({
      type: 'new',
      categoryId: cat.id,
      categoryName: cat.name,
      initialCount: Number(questionCount) || availableStock,
    });
    setPickerSelectedIds(newRuleSelectedQuestionIds ? [...newRuleSelectedQuestionIds] : []);
    setPickerSearch('');
    setPickerDifficultyFilter('all');
    setExpandedQuestionId(null);
    setQuestionPickerOpen(true);
    setPickerLoading(true);

    try {
      const questions = await questionService.getQuestions({
        category_id: cat.id,
        year: examYearTarget,
        status: 'active',
        limit: 5000,
      });
      setPickerQuestions(
        questions.filter(
          (q) => q.status === 'active' && String(q.year).trim() === String(examYearTarget).trim()
        )
      );
    } catch (err: any) {
      showToast(err.message || 'Gagal mengambil butir soal dari bank soal.', 'error');
    } finally {
      setPickerLoading(false);
    }
  };

  const openQuestionPickerForExistingRule = async (rule: ExamQuestionRule) => {
    if (!activeExamForRules) return;
    const examYearTarget = activeExamForRules.year || String(new Date().getFullYear());
    setPickerTarget({
      type: 'existing',
      rule,
    });
    setPickerSelectedIds(rule.selected_question_ids ? [...rule.selected_question_ids] : []);
    setPickerSearch('');
    setPickerDifficultyFilter('all');
    setExpandedQuestionId(null);
    setQuestionPickerOpen(true);
    setPickerLoading(true);

    try {
      const questions = await questionService.getQuestions({
        category_id: rule.category_id,
        year: examYearTarget,
        status: 'active',
        limit: 5000,
      });
      setPickerQuestions(
        questions.filter(
          (q) => q.status === 'active' && String(q.year).trim() === String(examYearTarget).trim()
        )
      );
    } catch (err: any) {
      showToast(err.message || 'Gagal mengambil butir soal dari bank soal.', 'error');
    } finally {
      setPickerLoading(false);
    }
  };

  const togglePickerQuestion = (id: string) => {
    setPickerSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectRandomQuestions = (countToPick: number) => {
    if (pickerQuestions.length === 0) return;
    const shuffled = [...pickerQuestions].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, Math.min(countToPick, pickerQuestions.length));
    setPickerSelectedIds(chosen.map((q) => q.id));
    showToast(`Otomatis memilih ${chosen.length} butir soal secara acak. Anda dapat menyesuaikannya.`, 'info');
  };

  const selectAllPickerQuestions = () => {
    setPickerSelectedIds(pickerQuestions.map((q) => q.id));
  };

  const clearPickerSelection = () => {
    setPickerSelectedIds([]);
  };

  const handleSavePickerSelection = async () => {
    if (!activeExamForRules || !pickerTarget) return;

    if (pickerTarget.type === 'new') {
      if (pickerSelectedIds.length > 0) {
        setNewRuleSelectedQuestionIds(pickerSelectedIds);
        setQuestionCount(pickerSelectedIds.length);
        showToast(
          `${pickerSelectedIds.length} butir soal spesifik telah dipilih secara manual. Klik "Tambahkan Subtes ke Ujian" untuk menyimpan.`,
          'success'
        );
      } else {
        setNewRuleSelectedQuestionIds(null);
        showToast('Subtes dikembalikan ke mode pemilihan otomatis oleh sistem.', 'info');
      }
      setQuestionPickerOpen(false);
      return;
    }

    if (pickerTarget.type === 'existing') {
      const rule = pickerTarget.rule;
      const count = pickerSelectedIds.length > 0 ? pickerSelectedIds.length : (rule.question_count || 10);
      const isManual = pickerSelectedIds.length > 0;

      try {
        await examService.updateRule(
          activeExamForRules.id,
          rule.id,
          count,
          isManual ? pickerSelectedIds : null
        );

        showToast(
          isManual
            ? `Berhasil menyimpan ${pickerSelectedIds.length} butir soal manual untuk subtes "${rule.category_name}"!`
            : `Subtes "${rule.category_name}" berhasil dikembalikan ke pemilihan otomatis oleh sistem.`,
          'success'
        );

        const updated = await examService.getExamById(activeExamForRules.id);
        setActiveExamForRules(updated);

        const examYearTarget = activeExamForRules.year || new Date().getFullYear();
        const specificCats = await examService.getCategories({ year: examYearTarget });
        setRulesCategories(specificCats);
        fetchExamsAndCategories();

        setQuestionPickerOpen(false);
      } catch (err: any) {
        showToast(err.message || 'Gagal menyimpan pilihan butir soal.', 'error');
      }
    }
  };

  const filteredPickerQuestions = useMemo(() => {
    return pickerQuestions.filter((q) => {
      if (pickerDifficultyFilter !== 'all') {
        const diffNum = String(q.difficulty || '');
        if (diffNum !== pickerDifficultyFilter) return false;
      }
      if (pickerSearch.trim()) {
        const term = pickerSearch.toLowerCase();
        const codeMatch = q.code?.toLowerCase().includes(term);
        const stemMatch = (q.stem || '').toLowerCase().includes(term);
        return Boolean(codeMatch || stemMatch);
      }
      return true;
    });
  }, [pickerQuestions, pickerDifficultyFilter, pickerSearch]);

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExamForRules) return;

    if (!selectedCategory) {
      showToast('Pilih kategori subtes terlebih dahulu.', 'warning');
      return;
    }

    const examYearTarget = activeExamForRules.year || new Date().getFullYear();

    if (availableStock <= 0) {
      showToast(
        `Subtes "${selectedCatData?.name}" belum memiliki butir soal aktif di Bank Soal untuk Tahun ${examYearTarget} (Stok: 0). Silakan isi atau impor naskah soal terlebih dahulu.`,
        'error'
      );
      return;
    }

    if (!questionCount || Number(questionCount) <= 0) {
      showToast('Jumlah butir soal yang ditarik harus minimal 1.', 'warning');
      return;
    }

    const numCount = Number(questionCount);
    // STRICT VALIDATION: Question count cannot exceed available bank stock for this year!
    if (numCount > availableStock) {
      showToast(
        `Jumlah butir soal yang ditarik (${numCount}) tidak boleh melebihi stok yang tersedia di Bank Soal Tahun ${examYearTarget} (${availableStock} butir).`,
        'error'
      );
      return;
    }

    setSavingRule(true);
    try {
      await examService.addRule(activeExamForRules.id, selectedCategory, numCount, newRuleSelectedQuestionIds);
      showToast(`Berhasil menambahkan alokasi ${numCount} soal "${selectedCatData?.name}" ke paket ujian!`, 'success');
      setNewRuleSelectedQuestionIds(null);
      const updated = await examService.getExamById(activeExamForRules.id);
      setActiveExamForRules(updated);

      // Refresh specific categories for this exam year
      const specificCats = await examService.getCategories({ year: examYearTarget });
      setRulesCategories(specificCats);

      // Refresh selection to next unassigned category (prioritaskan yang memiliki stok > 0)
      const assignedIds = new Set((updated.rules || []).map((r) => r.category_id));
      const unassigned = specificCats.filter((c) => !assignedIds.has(c.id));
      if (unassigned.length > 0) {
        const withStock = unassigned.find((c) => Number(c.active_question_count ?? c.question_count ?? 0) > 0);
        const nextCat = withStock || unassigned[0];
        setSelectedCategory(nextCat.id);
        const nextStock = Number(nextCat.active_question_count ?? nextCat.question_count ?? 0);
        setQuestionCount(nextStock);
      }
      fetchExamsAndCategories();
    } catch (err: any) {
      showToast(err.message || 'Gagal menambahkan aturan komposisi soal.', 'error');
    } finally {
      setSavingRule(false);
    }
  };

  const handleUpdateRuleCount = async (ruleId: string, ruleCatId: string, ruleCatName?: string) => {
    if (!activeExamForRules) return;
    if (editRuleCount === '' || Number(editRuleCount) <= 0) {
      showToast('Jumlah butir soal harus minimal 1.', 'warning');
      return;
    }

    const examYearTarget = activeExamForRules.year || new Date().getFullYear();
    const sourceCats = rulesCategories.length > 0 ? rulesCategories : categories;
    const cat = sourceCats.find((c) => c.id === ruleCatId || c.name === ruleCatName);
    const currentRule = activeExamForRules.rules?.find((r) => r.id === ruleId);
    const currentRuleCount = currentRule?.question_count || 0;
    const isRuleManual = Boolean(currentRule?.selected_question_ids && currentRule.selected_question_ids.length > 0);

    const stock = Number(cat?.active_question_count ?? cat?.question_count ?? 0);
    let numEditCount = Number(editRuleCount);

    if (stock <= 0) {
      showToast(
        `Kategori ini belum memiliki stok butir soal aktif pada Bank Soal. Silakan unggah atau aktifkan soal terlebih dahulu.`,
        'warning'
      );
      return;
    }

    if (numEditCount > stock) {
      showToast(
        `Jumlah butir soal (${numEditCount}) melebihi stok yang tersedia (${stock} butir). Nilai disesuaikan ke maksimal ${stock} butir.`,
        'info'
      );
      numEditCount = stock;
      setEditRuleCount(stock);
    }

    setSavingRuleEdit(true);
    try {
      // Jika aturan ini sebelumnya manual dan alokasi soal diubah tanpa melalui picker,
      // reset selected_question_ids ke null agar rule tetap konsisten dalam mode acak sistem
      if (isRuleManual && currentRule?.selected_question_ids?.length !== numEditCount) {
        await examService.updateRule(activeExamForRules.id, ruleId, numEditCount, null);
        showToast(`Alokasi butir soal berhasil diperbarui menjadi ${numEditCount} soal (mode acak otomatis sistem).`, 'success');
      } else {
        await examService.updateRule(activeExamForRules.id, ruleId, numEditCount);
        showToast(`Alokasi butir soal berhasil diperbarui menjadi ${numEditCount} soal!`, 'success');
      }
      setEditingRuleId(null);
      const updated = await examService.getExamById(activeExamForRules.id);
      setActiveExamForRules(updated);

      const specificCats = await examService.getCategories({ year: examYearTarget });
      setRulesCategories(specificCats);
      fetchExamsAndCategories();
    } catch (err: any) {
      showToast(err.message || 'Gagal memperbarui jumlah butir soal.', 'error');
    } finally {
      setSavingRuleEdit(false);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!activeExamForRules) return;
    const examYearTarget = activeExamForRules.year || new Date().getFullYear();
    try {
      await examService.deleteRule(activeExamForRules.id, ruleId);
      showToast('Aturan subtes berhasil dihapus dari ujian.', 'success');
      const updated = await examService.getExamById(activeExamForRules.id);
      setActiveExamForRules(updated);

      const specificCats = await examService.getCategories({ year: examYearTarget });
      setRulesCategories(specificCats);

      const assignedIds = new Set((updated.rules || []).map((r) => r.category_id));
      const unassigned = specificCats.filter((c) => !assignedIds.has(c.id));
      if (unassigned.length > 0) {
        setSelectedCategory(unassigned[0].id);
        const nextStock = Number(unassigned[0].active_question_count ?? unassigned[0].question_count ?? 0);
        setQuestionCount(nextStock);
      }
      fetchExamsAndCategories();
    } catch (err: any) {
      showToast(err.message || 'Gagal menghapus aturan.', 'error');
    }
  };

  const handleDeleteExam = async (ex: Exam) => {
    const confirmed = await alert.confirm({
      title: 'Hapus Paket Ujian?',
      text: `Apakah Anda yakin ingin menghapus paket ujian "${ex.title}" (${ex.code})? Seluruh aturan komposisi subtes di dalamnya akan ikut terhapus.`,
      confirmButtonText: 'Ya, Hapus Ujian',
      isDangerous: true,
    });
    if (!confirmed) return;

    try {
      await examService.deleteExam(ex.id);
      alert.toast(`Paket ujian "${ex.title}" berhasil dihapus.`, 'success');
      fetchExamsAndCategories();
    } catch (err: any) {
      alert.error('Gagal Menghapus Ujian', err?.response?.data?.message || err.message || 'Gagal menghapus ujian. Pastikan tidak ada sesi yang menggunakannya.');
    }
  };

  // Total questions in active exam rules
  const totalQuestionsInActiveExam = useMemo(() => {
    if (!activeExamForRules?.rules) return 0;
    return activeExamForRules.rules.reduce((acc, r) => acc + (Number(r.question_count) || 0), 0);
  }, [activeExamForRules]);

  const filteredExams = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return exams;
    return exams.filter(
      (ex) =>
        ex.title.toLowerCase().includes(term) ||
        ex.code.toLowerCase().includes(term) ||
        (ex.description && ex.description.toLowerCase().includes(term))
    );
  }, [exams, search]);

  return (
    <div className="space-y-6">
      {/* Tab Navigasi Minimalis: Paket Ujian vs Subtes Soal */}
      <div className="flex items-center gap-1 p-1 bg-[#f4effa] rounded-lg w-fit border border-[#e6e1eb]">
        <button
          type="button"
          onClick={() => handleTabChange('exams')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'exams'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Paket Ujian</span>
          <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#eae2f5] text-[#583682] font-semibold">
            {exams.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('subtests')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'subtests'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Subtes Soal</span>
          <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#eae2f5] text-[#583682] font-semibold">
            {categories.length}
          </span>
        </button>
      </div>

      {activeTab === 'subtests' ? (
        <SubtestsManagerView
          hideHeaderTitle={true}
          onCategoryChanged={fetchExamsAndCategories}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
            <div>
              <h1 className="font-display font-bold text-xl sm:text-2xl text-[#24212b]">
                Paket Ujian
              </h1>
              <p className="text-xs text-[#706a7c] mt-0.5">
                Kelola paket ujian, nilai kelulusan, dan komposisi subtes.
              </p>
            </div>

            <Button
              variant="primary"
              onClick={openCreateExam}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Buat Paket Ujian
            </Button>
          </div>

          {error && <ErrorAlert message={error} onRetry={fetchExamsAndCategories} />}

          {/* Search & Statistics Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="w-full sm:w-72">
              <Input
                placeholder="Cari kode atau judul ujian..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftIcon={<Search className="w-3.5 h-3.5 text-gray-400" />}
                className="h-9 text-xs"
              />
            </div>

            <div className="text-xs text-[#706a7c]">
              Menampilkan <strong>{filteredExams.length}</strong> dari <strong>{exams.length}</strong> paket ujian
            </div>
          </div>

          <Card hasShadow className="overflow-hidden p-0 border border-[#e6e1eb]">
            {loading ? (
              <div className="p-6">
                <CardSkeleton />
              </div>
            ) : filteredExams.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="Belum Ada Paket Ujian"
                  description="Buat paket ujian baru untuk memulai pelaksanaan ujian."
                  icon={<FileText className="w-8 h-8 text-[#583682]" />}
                  action={{ label: 'Buat Paket Ujian', onClick: openCreateExam }}
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#faf9fc] border-b border-[#e6e1eb] text-[#595562] uppercase tracking-wider font-bold">
                    <tr>
                      <th className="px-6 py-3.5">Kode</th>
                      <th className="px-6 py-3.5">Judul Ujian</th>
                      <th className="px-6 py-3.5">Komposisi Soal</th>
                      <th className="px-6 py-3.5">Kelulusan</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e1eb]">
                    {filteredExams
                      .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                      .map((ex) => {
                      const rulesCount = Number(ex.total_rules_count) || 0;
                      const sessionCount = Number(ex.session_count) || 0;

                      return (
                        <tr key={ex.id} className="hover:bg-[#faf9fc]/80 transition">
                          <td className="px-6 py-4 font-mono font-bold text-[#583682]">
                            <span className="bg-[#eae2f5] px-2 py-0.5 rounded">
                              {ex.code}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-[#24212b] text-sm">{ex.title}</span>
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#583682] bg-[#f6f2fa] px-2 py-0.5 rounded border border-[#cfc2df]">
                                <Calendar className="w-3 h-3 text-[#583682]" /> Th. {ex.year || new Date().getFullYear()}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#595562] truncate max-w-sm mt-0.5">
                              {ex.description || 'Tanpa deskripsi tambahan'}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              {ex.shuffle_questions !== false && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-[#583682] bg-[#f6f2fa] px-1.5 py-0.5 rounded border border-[#eae2f5]">
                                  <Shuffle className="w-3 h-3" /> Acak Soal
                                </span>
                              )}
                              {sessionCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                  <Calendar className="w-3 h-3" /> {sessionCount} Sesi Terjadwal
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Komposisi Soal */}
                          <td className="px-6 py-4">
                            {rulesCount > 0 ? (
                              <div>
                                <span className="font-bold text-[#24212b] text-xs">
                                  {rulesCount} Butir Soal
                                </span>
                                <div className="text-[10px] text-[#287a58] font-semibold mt-0.5 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> Siap diujikan
                                </div>
                              </div>
                            ) : (
                              <button
                                onClick={() => openRulesModal(ex)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-1 rounded border border-amber-200 transition"
                                title="Klik untuk menentukan jumlah butir soal per subtes"
                              >
                                <Sliders className="w-3 h-3" /> Atur Komposisi
                              </button>
                            )}
                          </td>

                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#eaf4ef] text-[#287a58]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Otomatis Lulus
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <Badge variant={ex.status === 'active' ? 'success' : 'neutral'}>
                              {ex.status === 'active' ? 'Aktif' : 'Draft'}
                            </Badge>
                          </td>

                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Atur Komposisi Soal */}
                              <button
                                onClick={() => openRulesModal(ex)}
                                className="p-1.5 text-[#583682] hover:bg-[#eae2f5] rounded transition"
                                title="Atur Komposisi Subtes & Jumlah Soal"
                              >
                                <Sliders className="w-4 h-4" />
                              </button>

                              {/* Salin / Duplikasi Ujian */}
                              <button
                                onClick={() => handleCopyExam(ex)}
                                disabled={copyingId === ex.id}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition"
                                title="Salin / Duplikasi Paket Ujian ini (FR-E04)"
                              >
                                <Copy className={`w-4 h-4 ${copyingId === ex.id ? 'animate-spin' : ''}`} />
                              </button>

                              {/* Ubah Ujian */}
                              <button
                                onClick={() => openEditExam(ex)}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition"
                                title="Ubah Konfigurasi Ujian"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              {/* Hapus Ujian */}
                              <button
                                onClick={() => handleDeleteExam(ex)}
                                className="p-1.5 text-red-500 hover:bg-red-50 rounded transition"
                                title="Hapus Paket Ujian"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Pagination
                currentPage={currentPage}
                totalPages={Math.max(1, Math.ceil(filteredExams.length / pageSize))}
                totalItems={filteredExams.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setCurrentPage(1);
                }}
                itemLabel="paket ujian"
              />
            </>
          )}
          </Card>
        </div>
      )}

      {/* Exam Create / Edit Modal */}
      <Modal
        isOpen={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        title={editingExam ? `Ubah Paket Ujian: ${editingExam.title}` : 'Buat Paket Ujian'}
        description="Atur kode, judul, tahun soal, dan nilai kelulusan."
        maxWidth="2xl"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="ghost" onClick={() => setExamModalOpen(false)} className="text-xs">
              Batal
            </Button>
            <Button
              type="submit"
              form="exam-form"
              variant="primary"
              isLoading={savingExam}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs"
            >
              {editingExam ? 'Simpan Perubahan' : 'Buat Paket Ujian'}
            </Button>
          </div>
        }
      >
        <form id="exam-form" onSubmit={handleSaveExam} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Kode Ujian"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Kode"
              className="uppercase font-mono"
            />

            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#583682]" />
                  Tahun / Batch Soal <span className="text-[#b63b48]">*</span>
                </span>
              </label>
              <input
                type="text"
                required
                value={examYear}
                onChange={(e) => setExamYear(e.target.value)}
                className="w-full h-[46px] px-3.5 bg-white border border-[#e6e1eb] rounded-[6px] text-xs font-bold text-[#24212b] outline-none focus:border-[#583682]"
                placeholder="Contoh: 2026 atau 2026 A"
              />
              <div className="flex items-center gap-1 mt-1 flex-wrap">
                {Array.from(
                  new Set([
                    String(new Date().getFullYear()),
                    ...availableYears.map((y) => String(y).trim()),
                  ])
                )
                  .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
                  .map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setExamYear(yr)}
                      className={`px-1.5 py-0.5 text-[10px] rounded font-semibold border transition ${
                        String(examYear).trim() === yr
                          ? 'bg-[#583682] text-white border-[#583682]'
                          : 'bg-[#faf9fc] text-[#595562] border-[#e6e1eb] hover:bg-[#eae2f5] hover:text-[#583682]'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#24212b] mb-1">
                Status Ujian <span className="text-[#b63b48]">*</span>
              </label>
              <select
                value={examStatus}
                onChange={(e) => setExamStatus(e.target.value as 'active' | 'draft')}
                className="w-full h-[46px] px-3.5 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none cursor-pointer"
              >
                <option value="active">Aktif</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <Input
            label="Judul Paket Ujian"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul"
          />

          <div className="p-3 bg-[#eaf4ef] rounded-[8px] border border-[#bce2cf] flex items-center gap-2.5 text-xs text-[#287a58]">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#287a58]" />
            <span><strong>Kebijakan Terkini:</strong> Tanpa ambang batas bawah kelulusan. Seluruh peserta yang menyelesaikan ujian otomatis dinyatakan lulus dan berhak atas sertifikat resmi.</span>
          </div>

          {/* Opsi Pengacakan Soal */}
          <div className="p-3 bg-[#faf9fc] rounded-[8px] border border-[#e6e1eb] space-y-2.5">
            <div className="text-xs font-bold text-[#583682] uppercase tracking-wider flex items-center gap-1.5">
              <Shuffle className="w-3.5 h-3.5" />
              Pengacakan Soal
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="w-4 h-4 text-[#583682] accent-[#583682] rounded cursor-pointer"
                />
                <span className="text-[#24212b]">Acak Urutan Soal</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="w-4 h-4 text-[#583682] accent-[#583682] rounded cursor-pointer"
                />
                <span className="text-[#24212b]">Acak Pilihan Jawaban (A-E)</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#24212b] mb-1.5">
              Deskripsi (Opsional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi"
              className="w-full p-3 bg-white border border-[#e6e1eb] rounded-[6px] text-xs text-[#24212b] outline-none focus:border-[#583682]"
            />
          </div>
        </form>
      </Modal>

      {/* Rules Modal (Questions per Category / Blueprint with Strict Stock Boundary) */}
      <Modal
        isOpen={rulesModalOpen}
        onClose={() => setRulesModalOpen(false)}
        title={`Atur Komposisi Soal: ${activeExamForRules?.title || ''}`}
        description={`Tentukan butir soal yang ditarik dari setiap subtes untuk naskah Tahun ${activeExamForRules?.year || new Date().getFullYear()}. Jumlah soal dibatasi ketat oleh stok soal aktif yang tersedia di Bank Soal pada tahun tersebut.`}
        maxWidth="3xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-[11px] text-[#595562]">
              Total Komposisi Paket: <strong className="text-[#583682]">{totalQuestionsInActiveExam} Butir Soal</strong>
            </span>
            <Button variant="secondary" onClick={() => setRulesModalOpen(false)} className="text-xs">
              Selesai & Tutup
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Summary Box: Identitas Ujian & Komposisi */}
          <div className="p-4 bg-[#f8f6fc] border border-[#cfc2df] rounded-[8px] grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div>
              <div className="text-[11px] text-[#595562]">Tahun Naskah</div>
              <div className="font-display font-bold text-lg text-[#583682] flex items-center justify-center gap-1 mt-0.5">
                <Calendar className="w-4 h-4 text-[#583682]" />
                {activeExamForRules?.year || new Date().getFullYear()}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#595562]">Total Butir Soal</div>
              <div className="font-display font-bold text-lg text-[#583682] mt-0.5">
                {totalQuestionsInActiveExam} <span className="text-xs font-normal">Soal</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#595562]">Passing Score</div>
              <div className="font-display font-bold text-lg text-[#24212b] mt-0.5">
                {activeExamForRules?.passing_score || 0}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#595562]">Subtes Terpasang</div>
              <div className="font-display font-bold text-lg text-[#287a58] mt-0.5">
                {activeExamForRules?.rules?.length || 0} <span className="text-xs font-normal">Subtes</span>
              </div>
            </div>
          </div>

          {/* Existing Rules List */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-[#24212b] mb-2 flex items-center justify-between">
              <span>Subtes Terpasang</span>
              <span className="text-[11px] text-[#595562] font-normal">
                {activeExamForRules?.rules?.length || 0} Subtes
              </span>
            </h4>

            {activeExamForRules?.rules && activeExamForRules.rules.length > 0 ? (
              <div className="divide-y divide-[#e6e1eb] border border-[#e6e1eb] rounded-[8px] bg-white overflow-hidden">
                {activeExamForRules.rules.map((rule) => {
                  const isEditingThis = editingRuleId === rule.id;
                  const sourceCats = rulesCategories.length > 0 ? rulesCategories : categories;
                  const catData = sourceCats.find((c) => c.id === rule.category_id || c.name === rule.category_name);
                  const ruleStock = Math.max(
                    Number(catData?.active_question_count ?? catData?.question_count ?? 0),
                    rule.question_count || 0
                  );
                  const isManual = Boolean(rule.selected_question_ids && rule.selected_question_ids.length > 0);

                  return (
                    <div key={rule.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <strong className="text-[#24212b] text-sm">
                            {rule.category_name || rule.category_id}
                          </strong>
                          {isManual ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#eae2f5] text-[#583682] border border-[#cfc2df]">
                              <CheckSquare className="w-3 h-3" />
                              Dipilih Manual ({rule.selected_question_ids?.length} Soal)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600 border border-gray-200">
                              <Shuffle className="w-3 h-3" />
                              Otomatis Sistem ({rule.question_count} Soal)
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-[#595562] mt-1 flex items-center gap-2 flex-wrap">
                          <span>
                            Jumlah:{' '}
                            <strong className="text-[#583682]">{rule.question_count} Soal</strong>
                          </span>
                          <span className="text-gray-300">•</span>
                          <span className="text-[#287a58] font-medium">
                            Stok Bank Soal: {ruleStock} Butir
                          </span>
                          {totalQuestionsInActiveExam > 0 && (
                            <>
                              <span className="text-gray-300">•</span>
                              <span className="text-gray-500">
                                {Math.round((rule.question_count / totalQuestionsInActiveExam) * 100)}% naskah
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
                        <button
                          type="button"
                          onClick={() => openQuestionPickerForExistingRule(rule)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#f8f6fc] hover:bg-[#eae2f5] text-[#583682] border border-[#d8cde6] rounded text-xs font-semibold transition cursor-pointer"
                          title="Pilih butir soal spesifik atau kembalikan ke otomatis"
                        >
                          <ListChecks className="w-3.5 h-3.5" />
                          <span>{isManual ? 'Ubah Soal Manual' : 'Pilih Soal Manual'}</span>
                        </button>

                        {isEditingThis ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={1}
                              max={ruleStock > 0 ? ruleStock : Math.max(1, rule.question_count)}
                              value={editRuleCount}
                              disabled={ruleStock <= 0 && rule.question_count <= 0}
                              onFocus={(e) => e.target.select()}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleUpdateRuleCount(rule.id, rule.category_id, rule.category_name);
                                } else if (e.key === 'Escape') {
                                  setEditingRuleId(null);
                                }
                              }}
                              onChange={(e) => {
                                const raw = e.target.value;
                                if (raw === '') {
                                  setEditRuleCount('');
                                  return;
                                }
                                const val = parseInt(raw, 10);
                                if (!isNaN(val)) setEditRuleCount(val);
                              }}
                              className="w-16 h-8 min-h-0 px-2 bg-white border border-[#583682] rounded text-xs text-center font-bold outline-none disabled:bg-gray-100 disabled:text-gray-400 focus:ring-1 focus:ring-[#583682]"
                            />
                            <button
                              onClick={() => handleUpdateRuleCount(rule.id, rule.category_id, rule.category_name)}
                              disabled={savingRuleEdit || (ruleStock <= 0 && rule.question_count <= 0)}
                              className="h-8 px-2.5 bg-[#287a58] hover:bg-[#206346] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded text-[11px] font-bold transition flex items-center justify-center cursor-pointer shadow-2xs"
                            >
                              Simpan
                            </button>
                            <button
                              onClick={() => setEditingRuleId(null)}
                              className="h-8 px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 rounded text-[11px] font-medium transition flex items-center justify-center cursor-pointer shadow-2xs"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingRuleId(rule.id);
                                setEditRuleCount(rule.question_count);
                              }}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition"
                              title={isManual ? "Ubah Alokasi Soal (Akan mereset pilihan manual ke acak otomatis)" : "Ubah Jumlah Soal"}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteRule(rule.id)}
                              className="p-1.5 text-red-500 hover:bg-red-50 rounded transition"
                              title="Hapus Subtes dari Ujian"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-[#595562] bg-[#faf9fc] p-4 rounded-[8px] border border-[#e6e1eb] text-center">
                Belum ada subtes. Tambahkan subtes di bawah untuk menyusun paket ujian.
              </div>
            )}
          </div>

          {/* Add New Rule Form */}
          {categories.length === 0 ? (
            <div className="p-4 bg-[#f8f6fc] border border-[#cfc2df] rounded-[8px] text-xs text-[#583682] space-y-2">
              <div className="font-bold flex items-center gap-1.5 text-sm">
                <Info className="w-4 h-4" /> Belum Ada Kategori Subtes
              </div>
              <p className="text-[#595562]">
                Tambahkan kategori subtes (seperti TWK, TIU, TKP) terlebih dahulu.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRulesModalOpen(false);
                  handleTabChange('subtests');
                }}
                className="px-3 py-1.5 bg-[#583682] text-white rounded text-xs font-bold hover:bg-[#352148] transition inline-flex items-center gap-1.5"
              >
                Buka Master Subtes <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : availableCategoriesForExam.length === 0 ? (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-[8px] text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Seluruh subtes ({categories.length} subtes) telah terpasang di paket ujian ini.</span>
            </div>
          ) : (
            <form onSubmit={handleAddRule} className="p-4 bg-white border border-[#e6e1eb] rounded-[8px] space-y-4">
              <h4 className="font-bold text-xs uppercase tracking-wider text-[#583682]">
                Tambah Subtes (Tahun {activeExamForRules?.year || new Date().getFullYear()})
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Dropdown Subtes */}
                <div>
                  <label className="block text-xs font-bold text-[#24212b] mb-1">
                    Pilih Subtes <span className="text-[#b63b48]">*</span>
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => handleCategorySelectChange(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#e6e1eb] rounded text-xs text-[#24212b] outline-none focus:border-[#583682]"
                  >
                    {availableCategoriesForExam.map((c) => {
                      const stock = Number(c.active_question_count ?? c.question_count ?? 0);
                      const targetYear = activeExamForRules?.year || new Date().getFullYear();
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.code}) — {stock > 0 ? `[Stok Bank Soal Th. ${targetYear}: ${stock} Soal Aktif]` : `[Stok Kosong Th. ${targetYear}: 0 Soal]`}
                        </option>
                      );
                    })}
                  </select>

                  {/* Stock status indicator badge */}
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {availableStock > 0 ? (
                      <span className="text-[11px] font-semibold text-[#287a58] flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Tersedia di Bank Soal Th. {activeExamForRules?.year || new Date().getFullYear()}: <strong>{availableStock} Butir Soal</strong>
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#b63b48] flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Stok Bank Soal Th. {activeExamForRules?.year || new Date().getFullYear()} Kosong (0 Butir).
                      </span>
                    )}
                  </div>
                </div>

                {/* Input Jumlah Butir Soal dengan Batas Maksimal Real-Time */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-[#24212b]">
                      Jumlah Butir Soal yang Ditarik <span className="text-[#b63b48]">*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-[#583682]">
                        Maksimal: {availableStock} Butir (Th. {activeExamForRules?.year || new Date().getFullYear()})
                      </span>
                      {availableStock > 0 && Number(questionCount) !== availableStock && (
                        <button
                          type="button"
                          onClick={() => setQuestionCount(availableStock)}
                          className="text-[10px] font-bold text-[#583682] bg-[#f0ecf4] hover:bg-[#e4dced] px-2 py-0.5 rounded border border-[#d8cde6] transition shadow-2xs"
                          title="Tarik seluruh stok yang tersedia"
                        >
                          Tarik Semua ({availableStock})
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => {
                        const current = Number(questionCount) || 0;
                        if (current > 1) setQuestionCount(current - 1);
                      }}
                      disabled={availableStock === 0 || Number(questionCount) <= 1}
                      className="w-10 h-10 flex items-center justify-center bg-gray-50 hover:bg-[#eae2f5] text-[#583682] border border-r-0 border-[#d8cde6] rounded-l font-bold text-base disabled:opacity-40 disabled:cursor-not-allowed transition"
                      title="Kurangi 1 butir"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      min={availableStock > 0 ? 1 : 0}
                      max={availableStock}
                      disabled={availableStock === 0}
                      value={questionCount}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === '') {
                          setQuestionCount('');
                          return;
                        }
                        const val = parseInt(raw, 10);
                        if (isNaN(val)) return;
                        if (val > availableStock) {
                          setQuestionCount(availableStock);
                        } else if (val < 0) {
                          setQuestionCount(0);
                        } else {
                          setQuestionCount(val);
                        }
                      }}
                      onBlur={() => {
                        if (questionCount === '' || Number(questionCount) < 1) {
                          setQuestionCount(availableStock > 0 ? availableStock : 0);
                        } else if (Number(questionCount) > availableStock) {
                          setQuestionCount(availableStock);
                        }
                      }}
                      className={`flex-1 h-10 min-h-0 px-3 border-y border-[#d8cde6] text-center text-sm text-[#24212b] outline-none font-bold ${
                        availableStock === 0
                          ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                          : 'bg-white focus:border-[#583682] focus:bg-purple-50/20'
                      }`}
                      placeholder={availableStock > 0 ? `1 - ${availableStock}` : '0'}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const current = Number(questionCount) || 0;
                        if (current < availableStock) setQuestionCount(current + 1);
                      }}
                      disabled={availableStock === 0 || Number(questionCount) >= availableStock}
                      className="w-10 h-10 flex items-center justify-center bg-gray-50 hover:bg-[#eae2f5] text-[#583682] border border-l-0 border-[#d8cde6] rounded-r font-bold text-base disabled:opacity-40 disabled:cursor-not-allowed transition"
                      title="Tambah 1 butir"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Preset Cepat / Quick selection chips */}
                  {availableStock > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="text-[10px] text-gray-500 font-medium">Pilihan Cepat:</span>
                      <button
                        type="button"
                        onClick={() => setQuestionCount(availableStock)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition border ${
                          Number(questionCount) === availableStock
                            ? 'bg-[#583682] text-white border-[#583682]'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        Semua ({availableStock})
                      </button>
                      {availableStock > 20 && (
                        <button
                          type="button"
                          onClick={() => setQuestionCount(20)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition border ${
                            Number(questionCount) === 20
                              ? 'bg-[#583682] text-white border-[#583682]'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          20
                        </button>
                      )}
                      {availableStock > 15 && (
                        <button
                          type="button"
                          onClick={() => setQuestionCount(15)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition border ${
                            Number(questionCount) === 15
                              ? 'bg-[#583682] text-white border-[#583682]'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          15
                        </button>
                      )}
                      {availableStock > 10 && (
                        <button
                          type="button"
                          onClick={() => setQuestionCount(10)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition border ${
                            Number(questionCount) === 10
                              ? 'bg-[#583682] text-white border-[#583682]'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          10
                        </button>
                      )}
                      {availableStock > 5 && (
                        <button
                          type="button"
                          onClick={() => setQuestionCount(5)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition border ${
                            Number(questionCount) === 5
                              ? 'bg-[#583682] text-white border-[#583682]'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          5
                        </button>
                      )}
                    </div>
                  )}

                  {/* Pilihan Butir Soal Tertentu (Manual vs Otomatis) */}
                  {availableStock > 0 && (
                    <div className="mt-2.5 p-2.5 rounded-lg border border-[#cfc2df] bg-[#fdfcff]">
                      {newRuleSelectedQuestionIds && newRuleSelectedQuestionIds.length > 0 ? (
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 text-xs text-[#583682] font-semibold">
                            <CheckSquare className="w-4 h-4 text-[#583682] shrink-0" />
                            <span>
                              <strong>{newRuleSelectedQuestionIds.length} butir soal</strong> dipilih secara manual
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={openQuestionPickerForNewRule}
                              className="text-[11px] font-bold text-[#583682] hover:underline cursor-pointer"
                            >
                              Ubah Pilihan
                            </button>
                            <span className="text-gray-300">•</span>
                            <button
                              type="button"
                              onClick={() => {
                                setNewRuleSelectedQuestionIds(null);
                                showToast('Mode dikembalikan ke pemilihan otomatis oleh sistem.', 'info');
                              }}
                              className="text-[11px] text-gray-500 hover:text-red-600 cursor-pointer"
                            >
                              Reset ke Otomatis
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] text-[#595562]">
                            Default: Sistem memilih butir soal secara acak otomatis.
                          </span>
                          <button
                            type="button"
                            onClick={openQuestionPickerForNewRule}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-[#583682] bg-[#f0ecf4] hover:bg-[#e4dced] border border-[#d8cde6] rounded transition cursor-pointer"
                          >
                            <ListChecks className="w-3.5 h-3.5" />
                            Pilih Soal Tertentu (Manual)
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="text-[10.5px] text-[#595562] mt-1.5 leading-relaxed">
                    {availableStock > 0 ? (
                      <span>
                        Otomatis terisi seluruh stok (<strong>{availableStock} butir</strong>). Anda tetap dapat mengubah angka ini sesuai kebutuhan paket ujian.
                      </span>
                    ) : (
                      <span className="text-[#b63b48]">
                        Subtes ini belum memiliki soal di Bank Soal. Silakan impor soal terlebih dahulu.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={savingRule}
                  disabled={availableStock === 0 || !questionCount || Number(questionCount) <= 0}
                  className="text-xs"
                >
                  {availableStock === 0 ? 'Stok Soal Kosong' : 'Tambahkan Subtes ke Ujian'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </Modal>

      {/* Manual Question Selection Modal */}
      {questionPickerOpen && (
        <div
          className="fixed inset-0 z-[60] overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 md:p-6 transition-all"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQuestionPickerOpen(false);
          }}
        >
          <div
            className="w-full max-w-4xl bg-white border border-[#e6e1eb] rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] sm:max-h-[88vh] animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-[#e6e1eb] bg-[#faf9fc] shrink-0">
              <div className="pr-3 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display font-bold text-sm sm:text-base md:text-lg text-[#24212b] truncate tracking-tight">
                    Pilih Butir Soal Spesifik
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#eae2f5] text-[#583682] border border-[#cfc2df]">
                    {pickerTarget?.type === 'new'
                      ? pickerTarget.categoryName
                      : pickerTarget?.rule.category_name}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#595562] mt-0.5 line-clamp-1">
                  Tahun Naskah: {activeExamForRules?.year || new Date().getFullYear()} • Tentukan butir soal spesifik yang akan dimasukkan ke paket ujian ini.
                </p>
              </div>
              <button
                onClick={() => setQuestionPickerOpen(false)}
                className="p-1.5 text-gray-400 hover:text-[#583682] hover:bg-[#eae2f5] rounded-lg transition shrink-0 cursor-pointer"
                aria-label="Tutup dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="px-4 py-4 sm:px-6 sm:py-4 overflow-y-auto overflow-x-hidden flex-1 text-xs leading-relaxed space-y-3.5">
              {/* Status & Mode Banner */}
              {pickerSelectedIds.length > 0 ? (
                <div className="p-3 bg-[#f8f6fc] border border-[#cfc2df] rounded-lg flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-[#583682] shrink-0" />
                    <div>
                      <span className="font-bold text-[#583682]">{pickerSelectedIds.length} Butir Soal Dipilih Manual</span>
                      <span className="text-[#595562] text-[11px] ml-2">
                        (Hanya soal-soal terpilih ini yang akan keluar pada sesi ujian peserta)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearPickerSelection}
                    className="text-[11px] font-bold text-gray-500 hover:text-red-600 underline shrink-0 cursor-pointer"
                  >
                    Batal Pilih / Jadikan Otomatis
                  </button>
                </div>
              ) : (
                <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-lg flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Shuffle className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div>
                      <span className="font-bold text-emerald-800">Mode Default: Otomatis oleh Sistem</span>
                      <span className="text-emerald-700 text-[11px] ml-2">
                        (Sistem akan mengundi butir soal secara acak saat peserta memulai ujian)
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded">
                    Acak Otomatis
                  </span>
                </div>
              )}

              {/* Toolbar: Search, Filters & Quick Actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
                <div className="flex items-center gap-2 flex-1">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Cari teks pertanyaan atau kode soal..."
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                      className="w-full h-8 pl-8 pr-3 text-xs bg-white border border-[#e6e1eb] rounded outline-none focus:border-[#583682]"
                    />
                  </div>

                  <select
                    value={pickerDifficultyFilter}
                    onChange={(e: any) => setPickerDifficultyFilter(e.target.value)}
                    className="h-8 px-2.5 text-xs bg-white border border-[#e6e1eb] rounded outline-none focus:border-[#583682]"
                  >
                    <option value="all">Semua Kesulitan</option>
                    <option value="1">Mudah</option>
                    <option value="2">Sedang</option>
                    <option value="3">Sulit</option>
                  </select>
                </div>

                {/* Quick selection buttons */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      const targetCount = pickerTarget?.type === 'new'
                        ? (Number(questionCount) || 10)
                        : (pickerTarget?.rule.question_count || 10);
                      selectRandomQuestions(targetCount);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#f0ecf4] hover:bg-[#e4dced] text-[#583682] border border-[#d8cde6] rounded text-[11px] font-bold transition cursor-pointer"
                    title="Pilih sejumlah butir soal secara acak otomatis"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#583682]" />
                    Pilih Acak ({pickerTarget?.type === 'new' ? (Number(questionCount) || 10) : (pickerTarget?.rule.question_count || 10)})
                  </button>
                  <button
                    type="button"
                    onClick={selectAllPickerQuestions}
                    className="px-2.5 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 rounded text-[11px] font-semibold transition cursor-pointer"
                  >
                    Pilih Semua ({pickerQuestions.length})
                  </button>
                </div>
              </div>

              {/* Questions List */}
              {pickerLoading ? (
                <div className="p-8 text-center text-xs text-[#595562] bg-[#faf9fc] rounded-lg border border-[#e6e1eb]">
                  Memuat butir soal dari bank soal...
                </div>
              ) : filteredPickerQuestions.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#595562] bg-[#faf9fc] rounded-lg border border-[#e6e1eb]">
                  Tidak ada butir soal yang cocok dengan filter pencarian.
                </div>
              ) : (
                <div className="max-h-[50vh] overflow-y-auto divide-y divide-[#e6e1eb] border border-[#e6e1eb] rounded-lg bg-white">
                  {filteredPickerQuestions.map((q, idx) => {
                    const isSelected = pickerSelectedIds.includes(q.id);
                    const isExpanded = expandedQuestionId === q.id;
                    const cleanStem = cleanStemText(q.stem);

                    return (
                      <div
                        key={q.id}
                        className={`p-3 transition ${
                          isSelected ? 'bg-purple-50/30' : 'hover:bg-gray-50/50'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <label className="flex items-center pt-0.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => togglePickerQuestion(q.id)}
                              className="w-4 h-4 text-[#583682] border-gray-300 rounded focus:ring-[#583682] cursor-pointer"
                            />
                          </label>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="font-bold text-xs text-[#24212b]">
                                #{idx + 1} {q.code ? `• ${q.code}` : ''}
                              </span>
                              {renderDifficultyBadge(q.difficulty)}
                              {q.year && (
                                <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded font-mono">
                                  Th. {q.year}
                                </span>
                              )}
                            </div>

                            <p
                              onClick={() => togglePickerQuestion(q.id)}
                              className="text-xs text-[#24212b] line-clamp-2 cursor-pointer font-medium leading-relaxed"
                            >
                              {cleanStem}
                            </p>

                            {/* Option preview toggle */}
                            {q.options && q.options.length > 0 && (
                              <div className="mt-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedQuestionId(isExpanded ? null : q.id)
                                  }
                                  className="text-[10px] font-semibold text-[#583682] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                                >
                                  {isExpanded ? (
                                    <>
                                      Sembunyikan Opsi Jawaban <ChevronUp className="w-3 h-3" />
                                    </>
                                  ) : (
                                    <>
                                      Lihat {q.options.length} Opsi Jawaban <ChevronDown className="w-3 h-3" />
                                    </>
                                  )}
                                </button>

                                {isExpanded && (
                                  <div className="mt-2 space-y-1 pl-2 border-l-2 border-[#cfc2df] py-1 bg-white/70 rounded-r">
                                    {q.options.map((opt, oIdx) => {
                                      const label = opt.label || String.fromCharCode(65 + oIdx);
                                      const optionText = opt.text || (opt as any).content || '';
                                      return (
                                        <div
                                          key={opt.id || oIdx}
                                          className={`text-[11px] flex items-start gap-1.5 ${
                                            opt.is_correct ? 'text-emerald-700 font-bold' : 'text-gray-600'
                                          }`}
                                        >
                                          <span className="font-mono">{label}.</span>
                                          <span>{cleanStemText(optionText)}</span>
                                          {opt.is_correct && (
                                            <span className="text-[10px] text-emerald-600 font-normal ml-1">
                                              (Kunci)
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-t border-[#e6e1eb] bg-[#faf9fc] shrink-0 flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  clearPickerSelection();
                }}
                className="text-xs font-semibold text-gray-600 hover:text-[#583682] transition cursor-pointer"
              >
                Reset ke Pemilihan Otomatis Sistem
              </button>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setQuestionPickerOpen(false)}
                  className="text-xs"
                >
                  Batal
                </Button>
                <Button
                  variant="primary"
                  onClick={handleSavePickerSelection}
                  className="text-xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  {pickerSelectedIds.length > 0
                    ? `Gunakan ${pickerSelectedIds.length} Soal Pilihan`
                    : 'Gunakan Mode Otomatis Sistem'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
