import { AlertCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { CategoryStat, ExecutiveDashboard } from './components/ExecutiveDashboard';
import { ExpertCard } from './components/ExpertCard';
import { ExpertCardSkeleton } from './components/ExpertCardSkeleton';
import { ExpertDetailModal } from './components/ExpertDetailModal';
import { ExpertFormModal, ExpertFormValues } from './components/ExpertFormModal';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { NoResultsFuzzyPanel } from './components/NoResultsFuzzyPanel';
import { Pagination } from './components/Pagination';
import { SheetSettingsModal } from './components/SheetSettingsModal';
import { Expert, ExpertApiResponse } from './types/expert';
import { exportExpertsToExcel } from './utils/excelExport';
import {
  buildSearchVocabulary,
  classifySpeakerTier,
  DEFAULT_PAGE_SIZE,
  findFuzzySuggestions,
  findRecommendedExperts,
  getSearchTokens,
  hasText,
  isValidHttpUrl,
  PAGE_SIZE_OPTIONS,
  scoreExpertMatch,
  SortMode,
  TierFilter,
} from './utils/expertUtils';
import {
  countPendingOverrides,
  createEmptyOverrides,
  generateNextExpertId,
  loadOverridesForApi,
  loadSheetConfig,
  LocalExpertOverrides,
  mergeExpertsWithOverrides,
  postExpertMutation,
  saveOverridesForApi,
  saveSheetConfig,
  SheetConfig,
} from './utils/storageSync';

interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

interface RankedExpert {
  expert: Expert;
  rawScore: number;
  matchPercent: number;
}

const THAI_COLLATOR = new Intl.Collator('th');

export default function App() {
  const [sheetConfig, setSheetConfig] = useState<SheetConfig>(() => loadSheetConfig());
  const [sheetGid, setSheetGid] = useState<string | number | null>(null);
  const [apiExperts, setApiExperts] = useState<Expert[]>([]);
  const [overrides, setOverrides] = useState<LocalExpertOverrides>(() =>
    loadOverridesForApi(loadSheetConfig().apiUrl),
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTier, setSelectedTier] = useState<TierFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedFaculty, setSelectedFaculty] = useState<string>('');
  const [sortMode, setSortMode] = useState<SortMode>('tier');
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedModal, setSelectedModal] = useState<{
    expert: Expert;
    matchPercent?: number;
  } | null>(null);
  const [formModal, setFormModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    expert: Expert | null;
  }>({ open: false, mode: 'create', expert: null });
  const [savingExpert, setSavingExpert] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<Expert | null>(null);
  const [deletingExpert, setDeletingExpert] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [syncingPending, setSyncingPending] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const resultsRef = useRef<HTMLElement | null>(null);
  const toastIdRef = useRef<number>(1);
  const initialApiUrlRef = useRef<string>(sheetConfig.apiUrl);

  const experts = useMemo(
    () => mergeExpertsWithOverrides(apiExperts, overrides),
    [apiExperts, overrides],
  );
  const pendingLocalCount = useMemo(() => countPendingOverrides(overrides), [overrides]);

  const pushToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const fetchExperts = useCallback(
    async (targetApiUrl: string, isManualRefresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(targetApiUrl.trim(), {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload = (await response.json()) as ExpertApiResponse;
        if (payload.status !== 'success' || !Array.isArray(payload.data)) {
          throw new Error('รูปแบบข้อมูลจากเซิร์ฟเวอร์ไม่ถูกต้อง');
        }
        setSheetGid(payload.sheetGid ?? null);
        setApiExperts(payload.data);
        if (isManualRefresh) {
          pushToast(
            `อัปเดตฐานข้อมูลเรียบร้อยแล้ว (${payload.data.length.toLocaleString('th-TH')} ราย)`,
            'success',
          );
        }
      } catch (err) {
        console.error('Failed to fetch experts:', err);
        setError('ไม่สามารถเชื่อมต่อฐานข้อมูลวิทยากรได้ในขณะนี้ กรุณาตรวจสอบลิงก์ API หรือลองใหม่อีกครั้ง');
        if (isManualRefresh) {
          pushToast('ไม่สามารถรีเฟรชข้อมูลได้ในขณะนี้', 'error');
        }
      } finally {
        setLoading(false);
      }
    },
    [pushToast],
  );

  useEffect(() => {
    fetchExperts(initialApiUrlRef.current, false);
  }, [fetchExperts]);

  const faculties = useMemo(() => {
    const set = new Set<string>();
    experts.forEach((expert) => {
      if (hasText(expert.faculty)) {
        set.add(expert.faculty.trim());
      }
    });
    return Array.from(set).sort((a, b) => THAI_COLLATOR.compare(a, b));
  }, [experts]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    experts.forEach((expert) => {
      if (hasText(expert.category)) {
        set.add(expert.category.trim());
      }
    });
    return Array.from(set).sort((a, b) => THAI_COLLATOR.compare(a, b));
  }, [experts]);

  const categoryStats = useMemo<CategoryStat[]>(() => {
    if (experts.length === 0) return [];
    const counts = new Map<string, number>();
    experts.forEach((expert) => {
      if (hasText(expert.category)) {
        const key = expert.category.trim();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({
        name,
        count,
        percent: Math.max(1, Math.round((count / experts.length) * 100)),
      }))
      .sort((a, b) => b.count - a.count || THAI_COLLATOR.compare(a.name, b.name));
  }, [experts]);

  const profileUrlCounts = useMemo(() => {
    const counts = new Map<string, number>();
    experts.forEach((expert) => {
      if (isValidHttpUrl(expert.profileUrl)) {
        const url = expert.profileUrl.trim();
        counts.set(url, (counts.get(url) ?? 0) + 1);
      }
    });
    return counts;
  }, [experts]);

  const tierCounts = useMemo(() => {
    let speaker = 0;
    let academic = 0;
    experts.forEach((expert) => {
      const tier = classifySpeakerTier(expert.works);
      if (tier === 2) speaker += 1;
      else if (tier === 1) academic += 1;
    });
    return {
      all: experts.length,
      speaker,
      academic,
    };
  }, [experts]);

  const vocabulary = useMemo(() => buildSearchVocabulary(experts), [experts]);
  const searchTokens = useMemo(() => getSearchTokens(searchQuery), [searchQuery]);
  const isSearching = searchTokens.length > 0;

  // Smart Keyword Ranking + Filter Pipeline
  const rankedExperts = useMemo<RankedExpert[]>(() => {
    const results: RankedExpert[] = [];

    for (const expert of experts) {
      if (selectedTier !== 'all') {
        const tier = classifySpeakerTier(expert.works);
        if (selectedTier === 'speaker' && tier !== 2) continue;
        if (selectedTier === 'academic' && tier !== 1) continue;
      }

      if (selectedCategory && expert.category?.trim() !== selectedCategory) {
        continue;
      }

      if (selectedFaculty && expert.faculty?.trim() !== selectedFaculty) {
        continue;
      }

      if (isSearching) {
        const score = scoreExpertMatch(expert, searchQuery, searchTokens);
        if (!score.matched) continue;
        results.push({
          expert,
          rawScore: score.rawScore,
          matchPercent: score.matchPercent,
        });
      } else {
        results.push({
          expert,
          rawScore: 0,
          matchPercent: 0,
        });
      }
    }

    results.sort((a, b) => {
      // When searching, ALWAYS rank highest Match Score first
      if (isSearching) {
        if (b.rawScore !== a.rawScore) return b.rawScore - a.rawScore;
        if (b.matchPercent !== a.matchPercent) return b.matchPercent - a.matchPercent;
        const tierDiff = classifySpeakerTier(b.expert.works) - classifySpeakerTier(a.expert.works);
        if (tierDiff !== 0) return tierDiff;
        return THAI_COLLATOR.compare(a.expert.fullName || '', b.expert.fullName || '');
      }

      if (sortMode === 'tier') {
        const tierDiff = classifySpeakerTier(b.expert.works) - classifySpeakerTier(a.expert.works);
        if (tierDiff !== 0) return tierDiff;
        return THAI_COLLATOR.compare(a.expert.fullName || '', b.expert.fullName || '');
      }
      if (sortMode === 'name_asc') {
        return THAI_COLLATOR.compare(a.expert.fullName || '', b.expert.fullName || '');
      }
      if (sortMode === 'name_desc') {
        return THAI_COLLATOR.compare(b.expert.fullName || '', a.expert.fullName || '');
      }
      const facDiff = THAI_COLLATOR.compare(a.expert.faculty || '', b.expert.faculty || '');
      if (facDiff !== 0) return facDiff;
      return THAI_COLLATOR.compare(a.expert.fullName || '', b.expert.fullName || '');
    });

    return results;
  }, [
    experts,
    selectedTier,
    selectedCategory,
    selectedFaculty,
    isSearching,
    searchQuery,
    searchTokens,
    sortMode,
  ]);

  // Fuzzy Did-You-Mean suggestions & 4 recommended experts when 0 results
  const fuzzySuggestions = useMemo(() => {
    if (loading || error || rankedExperts.length > 0 || experts.length === 0) return [];
    const basis = searchQuery.trim() || selectedCategory || selectedFaculty || '';
    return findFuzzySuggestions(basis, vocabulary, 5);
  }, [
    loading,
    error,
    rankedExperts.length,
    experts.length,
    searchQuery,
    selectedCategory,
    selectedFaculty,
    vocabulary,
  ]);

  const recommendedExperts = useMemo(() => {
    if (loading || error || rankedExperts.length > 0 || experts.length === 0) return [];
    const basis = searchQuery.trim() || selectedCategory || selectedFaculty || '';
    return findRecommendedExperts(experts, basis, fuzzySuggestions, 4);
  }, [
    loading,
    error,
    rankedExperts.length,
    experts,
    searchQuery,
    selectedCategory,
    selectedFaculty,
    fuzzySuggestions,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedTier, selectedCategory, selectedFaculty, sortMode, pageSize]);

  const totalPages = Math.max(1, Math.ceil(rankedExperts.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedExperts = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return rankedExperts.slice(start, start + pageSize);
  }, [rankedExperts, safePage, pageSize]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedTier !== 'all' ||
    selectedCategory !== '' ||
    selectedFaculty !== '' ||
    sortMode !== 'tier';

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedTier('all');
    setSelectedCategory('');
    setSelectedFaculty('');
    setSortMode('tier');
    setCurrentPage(1);
  };

  const handleGoHome = () => {
    handleResetFilters();
    setSelectedModal(null);
    setFormModal({ open: false, mode: 'create', expert: null });
    setDeleteTarget(null);
    setSettingsOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectFuzzySuggestion = (term: string) => {
    setSearchQuery(term);
    setSelectedCategory('');
    setSelectedFaculty('');
    setSelectedTier('all');
    setCurrentPage(1);
  };

  const handleDashboardCategorySelect = (category: string) => {
    setSelectedCategory(category);
    setCurrentPage(1);
    if (category) {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePageChange = (page: number) => {
    const bounded = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(bounded);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenAdd = () => {
    setFormModal({ open: true, mode: 'create', expert: null });
  };

  const handleOpenEdit = (expert: Expert) => {
    setFormModal({ open: true, mode: 'edit', expert });
  };

  const handleSaveExpert = async (values: ExpertFormValues) => {
    setSavingExpert(true);
    try {
      const mode = formModal.mode;
      const targetId =
        mode === 'edit' && formModal.expert
          ? formModal.expert.id
          : generateNextExpertId(experts);

      const expertPayload: Expert = {
        id: targetId,
        fullName: values.fullName,
        academicRank: values.academicRank,
        faculty: values.faculty,
        department: values.department,
        category: values.category,
        expertise: values.expertise,
        works: values.works,
        education: values.education,
        email: values.email,
        officePhone: values.officePhone,
        profileUrl: values.profileUrl,
        photoUrl: values.photoUrl,
        updatedAt: new Date().toISOString(),
        rowNumber: mode === 'edit' ? formModal.expert?.rowNumber : undefined,
        sheetGid: mode === 'edit' ? formModal.expert?.sheetGid : undefined,
      };

      const action = mode === 'edit' ? 'update' : 'create';
      const syncResult = await postExpertMutation(sheetConfig.apiUrl, action, {
        id: targetId,
        data: expertPayload,
      });

      const resolvedId = syncResult.expert?.id?.trim() || targetId;
      const finalExpert: Expert = {
        ...expertPayload,
        id: resolvedId,
        rowNumber: syncResult.rowNumber ?? syncResult.expert?.rowNumber ?? expertPayload.rowNumber,
        sheetGid: syncResult.expert?.sheetGid ?? expertPayload.sheetGid,
      };

      if (syncResult.synced) {
        setApiExperts((prev) => {
          if (mode === 'create') {
            return [finalExpert, ...prev.filter((item) => item.id !== resolvedId)];
          }
          const exists = prev.some((item) => item.id === resolvedId);
          return exists
            ? prev.map((item) => (item.id === resolvedId ? finalExpert : item))
            : [finalExpert, ...prev];
        });

        setOverrides((prev) => {
          const nextUpdated = { ...prev.updated };
          delete nextUpdated[targetId];
          delete nextUpdated[resolvedId];
          const next: LocalExpertOverrides = {
            created: prev.created.filter((item) => item.id !== targetId && item.id !== resolvedId),
            updated: nextUpdated,
            deleted: prev.deleted.filter((id) => id !== targetId && id !== resolvedId),
          };
          saveOverridesForApi(sheetConfig.apiUrl, next);
          return next;
        });

        pushToast(
          mode === 'edit'
            ? `บันทึกการแก้ไข ${finalExpert.fullName} ลง Google Sheet สำเร็จ`
            : `เพิ่มข้อมูล ${finalExpert.fullName} ลง Google Sheet สำเร็จ`,
          'success',
        );
      } else {
        setOverrides((prev) => {
          let next: LocalExpertOverrides;
          if (mode === 'create') {
            next = {
              created: [finalExpert, ...prev.created.filter((item) => item.id !== resolvedId)],
              updated: prev.updated,
              deleted: prev.deleted.filter((id) => id !== resolvedId),
            };
          } else {
            const isLocalCreated = prev.created.some((item) => item.id === resolvedId);
            if (isLocalCreated) {
              const nextUpdated = { ...prev.updated };
              delete nextUpdated[resolvedId];
              next = {
                created: prev.created.map((item) => (item.id === resolvedId ? finalExpert : item)),
                updated: nextUpdated,
                deleted: prev.deleted.filter((id) => id !== resolvedId),
              };
            } else {
              next = {
                created: prev.created,
                updated: { ...prev.updated, [resolvedId]: finalExpert },
                deleted: prev.deleted.filter((id) => id !== resolvedId),
              };
            }
          }
          saveOverridesForApi(sheetConfig.apiUrl, next);
          return next;
        });

        pushToast(
          'บันทึกสำรองในเบราว์เซอร์แล้ว (ปลายทาง Apps Script ยังไม่รองรับ POST — ดูวิธีเปิดใช้งานที่ปุ่มตั้งค่าลิงก์ชีต)',
          'success',
        );
      }

      if (selectedModal && selectedModal.expert.id === targetId) {
        setSelectedModal({ ...selectedModal, expert: finalExpert });
      }
      setFormModal({ open: false, mode: 'create', expert: null });
    } finally {
      setSavingExpert(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeletingExpert(true);
    try {
      const syncResult = await postExpertMutation(sheetConfig.apiUrl, 'delete', {
        id: target.id,
      });

      if (syncResult.synced) {
        setApiExperts((prev) => prev.filter((item) => item.id !== target.id));
        setOverrides((prev) => {
          const nextUpdated = { ...prev.updated };
          delete nextUpdated[target.id];
          const next: LocalExpertOverrides = {
            created: prev.created.filter((item) => item.id !== target.id),
            updated: nextUpdated,
            deleted: prev.deleted.filter((id) => id !== target.id),
          };
          saveOverridesForApi(sheetConfig.apiUrl, next);
          return next;
        });
        pushToast(`ลบข้อมูล ${target.fullName} ออกจาก Google Sheet แล้ว`, 'success');
      } else {
        const existsInApi = apiExperts.some((item) => item.id === target.id);
        setOverrides((prev) => {
          const nextUpdated = { ...prev.updated };
          delete nextUpdated[target.id];
          const nextDeleted = existsInApi
            ? Array.from(new Set([...prev.deleted, target.id]))
            : prev.deleted.filter((id) => id !== target.id);
          const next: LocalExpertOverrides = {
            created: prev.created.filter((item) => item.id !== target.id),
            updated: nextUpdated,
            deleted: nextDeleted,
          };
          saveOverridesForApi(sheetConfig.apiUrl, next);
          return next;
        });
        pushToast(`ลบข้อมูล ${target.fullName} และบันทึกสำรองในเบราว์เซอร์แล้ว`, 'success');
      }

      if (selectedModal?.expert.id === target.id) {
        setSelectedModal(null);
      }
      setDeleteTarget(null);
    } finally {
      setDeletingExpert(false);
    }
  };

  const handleExportExcel = (scope: 'filtered' | 'all') => {
    const list = scope === 'filtered' ? rankedExperts.map((r) => r.expert) : experts;
    if (list.length === 0) {
      pushToast('ไม่มีข้อมูลสำหรับส่งออกเป็นไฟล์ Excel', 'error');
      return;
    }
    try {
      const { fileName, count } = exportExpertsToExcel(list, scope);
      pushToast(
        `ส่งออกไฟล์ ${fileName} เรียบร้อยแล้ว (${count.toLocaleString('th-TH')} รายการ)`,
        'success',
      );
    } catch (err) {
      console.error('Excel export failed:', err);
      pushToast('ไม่สามารถสร้างไฟล์ Excel ได้ กรุณาลองใหม่อีกครั้ง', 'error');
    }
  };

  const handleSaveSheetConfig = (nextConfig: SheetConfig) => {
    const apiChanged = nextConfig.apiUrl !== sheetConfig.apiUrl;
    saveSheetConfig(nextConfig);
    setSheetConfig(nextConfig);
    if (apiChanged) {
      setOverrides(loadOverridesForApi(nextConfig.apiUrl));
      setSelectedModal(null);
      void fetchExperts(nextConfig.apiUrl, true);
    } else {
      pushToast('บันทึกลิงก์ Google Sheet เรียบร้อยแล้ว', 'success');
    }
  };

  const handleClearLocalOverrides = () => {
    const empty = createEmptyOverrides();
    setOverrides(empty);
    saveOverridesForApi(sheetConfig.apiUrl, empty);
    pushToast('ล้างข้อมูลสำรองในเบราว์เซอร์เรียบร้อยแล้ว', 'success');
  };

  const handleSyncPendingToSheet = async () => {
    if (syncingPending || pendingLocalCount === 0) return;
    setSyncingPending(true);
    try {
      let syncedCount = 0;
      let failedCount = 0;

      const remainingCreated: Expert[] = [];
      for (const item of overrides.created) {
        const res = await postExpertMutation(sheetConfig.apiUrl, 'create', {
          id: item.id,
          data: item,
        });
        if (res.synced) {
          syncedCount += 1;
        } else {
          failedCount += 1;
          remainingCreated.push(item);
        }
      }

      const remainingUpdated: Record<string, Expert> = {};
      for (const [id, item] of Object.entries(overrides.updated)) {
        const res = await postExpertMutation(sheetConfig.apiUrl, 'update', {
          id,
          data: item,
        });
        if (res.synced) {
          syncedCount += 1;
        } else {
          failedCount += 1;
          remainingUpdated[id] = item;
        }
      }

      const remainingDeleted: string[] = [];
      for (const id of overrides.deleted) {
        const res = await postExpertMutation(sheetConfig.apiUrl, 'delete', { id });
        if (res.synced) {
          syncedCount += 1;
        } else {
          failedCount += 1;
          remainingDeleted.push(id);
        }
      }

      const nextOverrides: LocalExpertOverrides = {
        created: remainingCreated,
        updated: remainingUpdated,
        deleted: remainingDeleted,
      };
      setOverrides(nextOverrides);
      saveOverridesForApi(sheetConfig.apiUrl, nextOverrides);

      if (syncedCount > 0) {
        await fetchExperts(sheetConfig.apiUrl, false);
        if (failedCount === 0) {
          pushToast(`ซิงค์ข้อมูลขึ้น Google Sheet สำเร็จทั้งหมด ${syncedCount} รายการ`, 'success');
        } else {
          pushToast(
            `ซิงค์สำเร็จ ${syncedCount} รายการ (ยังค้างอีก ${failedCount} รายการ)`,
            'error',
          );
        }
      } else {
        pushToast(
          'ปลายทาง Apps Script ยังไม่รองรับ POST — คัดลอก Prompt สั่ง Antigravity ด้านล่างเพื่อเปิดใช้งานก่อนครับ',
          'error',
        );
      }
    } finally {
      setSyncingPending(false);
    }
  };

  const rangeStart = rankedExperts.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, rankedExperts.length);

  return (
    <div className="ubu-academy-canvas flex min-h-dvh flex-col text-slate-900 antialiased">
      <a
        href="#sd-results"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-2 focus:z-[2000] focus:rounded-full focus:bg-[#21409A] focus:px-4 focus:py-2.5 focus:text-white"
      >
        ข้ามไปยังรายชื่อวิทยากร
      </a>

      <Header
        totalCount={experts.length}
        filteredCount={rankedExperts.length}
        sheetUrl={sheetConfig.sheetUrl}
        pendingLocalCount={pendingLocalCount}
        loading={loading}
        onRefresh={() => fetchExperts(sheetConfig.apiUrl, true)}
        onGoHome={handleGoHome}
        onOpenAdd={handleOpenAdd}
        onExportExcel={handleExportExcel}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-7 px-6 py-8 pb-16 sm:px-10">
        {/* 1. Top Executive Dashboard */}
        <ExecutiveDashboard
          totalExperts={experts.length}
          totalFaculties={faculties.length}
          totalCategories={categories.length}
          filteredCount={rankedExperts.length}
          categoryStats={categoryStats}
          selectedCategory={selectedCategory}
          onSelectCategory={handleDashboardCategorySelect}
          loading={loading}
        />

        {/* 2. Search & Collapsible Filter Bar */}
        <FilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedTier={selectedTier}
          onTierChange={setSelectedTier}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          selectedFaculty={selectedFaculty}
          onFacultyChange={setSelectedFaculty}
          sortMode={sortMode}
          onSortChange={setSortMode}
          categories={categories}
          faculties={faculties}
          tierCounts={tierCounts}
          filteredCount={rankedExperts.length}
          isSearching={isSearching}
          loading={loading}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
        />

        {/* 3. 4-Column Expert Grid / Fuzzy Did-You-Mean Results */}
        <section
          id="sd-results"
          ref={resultsRef}
          aria-label="ผลลัพธ์รายชื่อวิทยากร"
          className="flex scroll-mt-[116px] flex-col gap-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[1.18rem] font-semibold leading-snug text-[#1E3B91] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] sm:text-[1.28rem]">
                {isSearching ? 'ผลลัพธ์การค้นหา (จัดอันดับตาม Match Score)' : 'รายชื่อวิทยากร'}
              </h2>
              <p aria-live="polite" className="text-[0.88rem] text-[#5D6470]">
                {loading
                  ? 'กำลังโหลดข้อมูลรายชื่อวิทยากร...'
                  : error
                    ? 'ไม่สามารถโหลดรายชื่อวิทยากรได้'
                    : rankedExperts.length === 0
                      ? 'ไม่พบวิทยากรที่ตรงกับเงื่อนไขโดยตรง — แสดงคำค้นหาใกล้เคียงและวิทยากรแนะนำด้านล่าง'
                      : `แสดง ${rangeStart.toLocaleString('th-TH')}–${rangeEnd.toLocaleString('th-TH')} จากทั้งหมด ${rankedExperts.length.toLocaleString('th-TH')} รายการ`}
              </p>
            </div>

            {!loading && !error && rankedExperts.length > 0 && (
              <label className="inline-flex items-center gap-2.5 text-[0.86rem] font-medium text-[#4F5663]">
                <span>แสดงต่อหน้า</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  aria-label="จำนวนรายการต่อหน้า"
                  className="sk-select-pearl min-h-[38px] cursor-pointer rounded-full px-4 py-1 text-[0.86rem] font-semibold tabular-nums outline-none focus:ring-3 focus:ring-[#21409A]/15"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size} className="bg-[#FFFDF8] text-[#1F2633]">
                      {size} รายการ
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {loading ? (
            <ExpertCardSkeleton count={8} />
          ) : error ? (
            <div className="sk-paper-panel flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-[22px] px-5 py-8 text-center">
              <div className="sk-medallion-pink inline-flex h-[54px] w-[54px] items-center justify-center rounded-full text-rose-600">
                <AlertCircle className="h-[26px] w-[26px]" />
              </div>
              <h3 className="text-[1.12rem] font-semibold text-[#1E3B91]">
                เกิดข้อผิดพลาดในการโหลดข้อมูล
              </h3>
              <p className="max-w-[480px] text-[0.92rem] text-[#5D6470]">{error}</p>
              <button
                type="button"
                onClick={() => fetchExperts(sheetConfig.apiUrl, false)}
                className="sk-btn-blue mt-1 inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-[0.92rem] font-semibold"
              >
                <RefreshCw className="h-4 w-4" />
                <span>ลองโหลดใหม่อีกครั้ง</span>
              </button>
            </div>
          ) : paginatedExperts.length === 0 ? (
            <NoResultsFuzzyPanel
              searchQuery={searchQuery}
              suggestions={fuzzySuggestions}
              recommendedExperts={recommendedExperts}
              hasActiveFilters={hasActiveFilters}
              onSelectSuggestion={handleSelectFuzzySuggestion}
              onResetFilters={handleResetFilters}
              onSelectExpert={(expert) => setSelectedModal({ expert })}
              onEditExpert={handleOpenEdit}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {paginatedExperts.map(({ expert, matchPercent }) => (
                  <ExpertCard
                    key={expert.id}
                    expert={expert}
                    searchTokens={searchTokens}
                    matchPercent={isSearching ? matchPercent : undefined}
                    onSelect={(item, score) =>
                      setSelectedModal({ expert: item, matchPercent: score })
                    }
                    onEdit={handleOpenEdit}
                  />
                ))}
              </div>

              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </section>
      </main>

      <footer className="mt-auto border-t border-[#CFC4AD] bg-gradient-to-b from-[#FAF5E9] to-[#EFE8D7] py-5 text-[0.82rem] text-[#5D6470] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
        <div className="mx-auto flex w-full max-w-[1160px] flex-col items-start justify-between gap-2 px-6 sm:flex-row sm:items-center sm:px-10">
          <span className="font-semibold text-[#1E3B91]">
            ศูนย์นวัตกรรมบริการวิชาการ · มหาวิทยาลัยอุบลราชธานี (INCAS UBU)
          </span>
          <span>UBU Expert Directory · ฐานข้อมูลวิทยากรและผู้เชี่ยวชาญ</span>
        </div>
      </footer>

      <ExpertDetailModal
        expert={selectedModal?.expert ?? null}
        matchPercent={selectedModal?.matchPercent}
        searchTokens={searchTokens}
        profileUrlCounts={profileUrlCounts}
        sheetUrl={sheetConfig.sheetUrl}
        sheetGid={sheetGid}
        onClose={() => setSelectedModal(null)}
        onEdit={(expert) => {
          setSelectedModal(null);
          handleOpenEdit(expert);
        }}
        onDelete={(expert) => setDeleteTarget(expert)}
        onToast={pushToast}
      />

      <ExpertFormModal
        open={formModal.open}
        mode={formModal.mode}
        initialExpert={formModal.expert}
        faculties={faculties}
        categories={categories}
        sheetUrl={sheetConfig.sheetUrl}
        sheetGid={sheetGid}
        saving={savingExpert}
        onClose={() => !savingExpert && setFormModal({ open: false, mode: 'create', expert: null })}
        onSubmit={handleSaveExpert}
        onToast={pushToast}
      />

      <DeleteConfirmModal
        expert={deleteTarget}
        deleting={deletingExpert}
        onCancel={() => !deletingExpert && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <SheetSettingsModal
        open={settingsOpen}
        config={sheetConfig}
        pendingLocalCount={pendingLocalCount}
        syncingPending={syncingPending}
        onClose={() => setSettingsOpen(false)}
        onSaveConfig={handleSaveSheetConfig}
        onSyncPendingToSheet={handleSyncPendingToSheet}
        onClearLocalOverrides={handleClearLocalOverrides}
        onToast={pushToast}
      />

      {/* Non-blocking Glossy Toast Alerts */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="true"
          className="fixed bottom-4 right-4 z-[1200] flex max-w-[min(360px,calc(100vw-32px))] flex-col gap-2"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`rounded-xl px-4 py-2.5 text-[0.88rem] font-medium shadow-[var(--ubu-shadow-lg)] ${
                toast.tone === 'error' ? 'sk-btn-danger' : 'sk-btn-blue'
              }`}
            >
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
