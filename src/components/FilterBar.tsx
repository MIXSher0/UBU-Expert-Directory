import { ChevronDown, RotateCcw, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { SortMode, TierFilter } from '../utils/expertUtils';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedTier: TierFilter;
  onTierChange: (tier: TierFilter) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  selectedFaculty: string;
  onFacultyChange: (faculty: string) => void;
  sortMode: SortMode;
  onSortChange: (mode: SortMode) => void;
  categories: string[];
  faculties: string[];
  tierCounts: {
    all: number;
    speaker: number;
    academic: number;
  };
  filteredCount: number;
  isSearching: boolean;
  loading: boolean;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

const TIER_LABELS: Record<TierFilter, string> = {
  all: 'ทั้งหมด',
  speaker: 'มีประวัติวิทยากร',
  academic: 'มีผลงานวิชาการ',
};

export function FilterBar({
  searchQuery,
  onSearchChange,
  selectedTier,
  onTierChange,
  selectedCategory,
  onCategoryChange,
  selectedFaculty,
  onFacultyChange,
  sortMode,
  onSortChange,
  categories,
  faculties,
  tierCounts,
  filteredCount,
  isSearching,
  loading,
  hasActiveFilters,
  onResetFilters,
}: FilterBarProps) {
  const [panelOpen, setPanelOpen] = useState(false);

  const activeFilterCount =
    (selectedCategory !== '' ? 1 : 0) +
    (selectedFaculty !== '' ? 1 : 0) +
    (selectedTier !== 'all' ? 1 : 0) +
    (sortMode !== 'tier' ? 1 : 0);

  const tierTabs: { id: TierFilter; label: string; count: number }[] = [
    { id: 'all', label: 'ทั้งหมด', count: tierCounts.all },
    { id: 'speaker', label: 'มีประวัติวิทยากร', count: tierCounts.speaker },
    { id: 'academic', label: 'มีผลงานวิชาการ', count: tierCounts.academic },
  ];

  return (
    <section
      aria-label="ค้นหาและคัดกรองวิทยากร"
      className="flex flex-col gap-3.5 rounded-[22px] border border-[#E5EBF5] bg-white p-4 shadow-[var(--ubu-shadow-md)] sm:p-5"
    >
      {/* Search Box + Collapsible Filter Toggle Button */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-stretch gap-2.5">
          <label className="flex min-h-[56px] min-w-0 flex-1 items-center gap-3 rounded-2xl border-2 border-[#21409A]/50 bg-gradient-to-r from-[#EEF3FF] via-[#FDF0F7] to-[#FEF9DB] px-4 py-1.5 shadow-[0_4px_14px_rgba(33,64,154,0.08)] transition-all focus-within:border-[#21409A] focus-within:from-[#E6EEFF] focus-within:via-[#FCEAF4] focus-within:to-[#FFF6CC] focus-within:ring-4 focus-within:ring-[#21409A]/15">
            <Search className="h-5 w-5 shrink-0 text-[#21409A]" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ค้นหาชื่อ-นามสกุล, คณะ, สาขาวิชา, ความเชี่ยวชาญ, ผลงาน หรือรหัสวิทยากร (เช่น การตลาด ดิจิทัล)..."
              aria-label="ค้นหาวิทยากร"
              className="min-w-0 flex-1 border-0 bg-transparent px-1 py-1.5 text-[0.95rem] text-slate-900 outline-none placeholder:text-slate-500 sm:text-base"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="ล้างคำค้นหา"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-slate-500 transition-colors hover:bg-[#FDF0F7] hover:text-[#E6007E]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <span
              aria-live="polite"
              className="hidden shrink-0 items-center whitespace-nowrap rounded-full border border-[#C6D8FF] bg-white/85 px-3 py-1 text-[0.8rem] font-semibold tabular-nums text-[#21409A] sm:inline-flex"
            >
              {loading ? '-- รายการ' : `${filteredCount.toLocaleString('th-TH')} รายการ`}
            </span>
          </label>

          {/* Collapsible Filter Toggle */}
          <button
            type="button"
            onClick={() => setPanelOpen((prev) => !prev)}
            aria-expanded={panelOpen}
            aria-controls="ubu-collapsible-filters"
            className={`inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-2xl border-[1.5px] px-4 text-[0.9rem] font-semibold shadow-xs transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21409A] sm:px-5 ${
              panelOpen
                ? 'border-[#21409A] bg-[#D8E5FF] text-[#1A337D] hover:bg-[#CADBFF]'
                : activeFilterCount > 0
                  ? 'border-[#F49AC9] bg-[#FCE7F3] text-[#C8006E] hover:border-[#E6007E] hover:bg-[#FAD6EA]'
                  : 'border-[#9BB4F0] bg-[#E8EFFE] text-[#21409A] hover:border-[#21409A] hover:bg-[#DCE7FF]'
            }`}
          >
            <SlidersHorizontal className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span>ตัวกรอง</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E6007E] px-1.5 text-[0.74rem] font-bold tabular-nums text-white">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown
              className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                panelOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Active Match Score Indicator */}
        {isSearching && (
          <div className="inline-flex w-fit flex-wrap items-center gap-1.5 rounded-xl border border-[#F9C2E0] bg-[#FDF0F7] px-3 py-1.5 text-[0.78rem] font-medium text-[#E6007E]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              จัดอันดับอัตโนมัติตาม Match Score (%): ความเชี่ยวชาญ +40/คำ · ผลงาน +30/คำ · ชื่อ +25/คำ · สาขา/หมวด +15/คำ
            </span>
          </div>
        )}

        {/* Compact Active-Filter Chips when filter drawer is collapsed */}
        {!panelOpen && activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[0.8rem]">
            <span className="text-slate-500">ตัวกรองที่ใช้งาน:</span>

            {selectedCategory && (
              <button
                type="button"
                onClick={() => onCategoryChange('')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D6E2FF] bg-[#EEF3FF] px-3 py-1 font-medium text-[#21409A] transition-colors hover:border-[#E6007E] hover:bg-[#FDF0F7] hover:text-[#E6007E]"
              >
                <span>หมวด: {selectedCategory}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            {selectedFaculty && (
              <button
                type="button"
                onClick={() => onFacultyChange('')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D6E2FF] bg-[#EEF3FF] px-3 py-1 font-medium text-[#21409A] transition-colors hover:border-[#E6007E] hover:bg-[#FDF0F7] hover:text-[#E6007E]"
              >
                <span>คณะ: {selectedFaculty}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            {selectedTier !== 'all' && (
              <button
                type="button"
                onClick={() => onTierChange('all')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F9C2E0] bg-[#FDF0F7] px-3 py-1 font-medium text-[#E6007E] transition-colors hover:bg-[#E6007E] hover:text-white"
              >
                <span>{TIER_LABELS[selectedTier]}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onResetFilters}
              className="ml-auto inline-flex items-center gap-1 font-medium text-[#E6007E] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ล้างทั้งหมด</span>
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Filter Controls Drawer */}
      {panelOpen && (
        <div
          id="ubu-collapsible-filters"
          className="flex flex-col gap-4 rounded-2xl border border-[#E5EBF5] bg-[#F8FAFC] p-4"
        >
          {/* Dropdown Row: Category + Faculty + Sort + Reset */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 md:items-end">
            <label className="flex min-w-0 flex-col gap-1.5 md:col-span-4">
              <span className="text-[0.8rem] font-medium text-[#21409A]">
                หมวดวิทยากรหลัก ({categories.length} หมวด)
              </span>
              <select
                value={selectedCategory}
                onChange={(e) => onCategoryChange(e.target.value)}
                aria-label="กรองตามหมวดวิทยากรหลัก"
                className="min-h-[42px] w-full rounded-xl border border-[#D6E2FF] bg-white px-3 py-1.5 text-[0.9rem] text-slate-900 outline-none transition-colors focus:border-[#21409A] focus:ring-3 focus:ring-[#21409A]/12"
              >
                <option value="">ทุกหมวดวิทยากรหลัก ({categories.length})</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 md:col-span-4">
              <span className="text-[0.8rem] font-medium text-[#21409A]">
                คณะ / วิทยาลัย / หน่วยงาน ({faculties.length} แห่ง)
              </span>
              <select
                value={selectedFaculty}
                onChange={(e) => onFacultyChange(e.target.value)}
                aria-label="กรองตามคณะ วิทยาลัย หรือหน่วยงาน"
                className="min-h-[42px] w-full rounded-xl border border-[#D6E2FF] bg-white px-3 py-1.5 text-[0.9rem] text-slate-900 outline-none transition-colors focus:border-[#21409A] focus:ring-3 focus:ring-[#21409A]/12"
              >
                <option value="">ทุกคณะ / หน่วยงาน ({faculties.length})</option>
                {faculties.map((faculty) => (
                  <option key={faculty} value={faculty}>
                    {faculty}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 md:col-span-2">
              <span className="text-[0.8rem] font-medium text-[#21409A]">เรียงลำดับ</span>
              <select
                value={sortMode}
                onChange={(e) => onSortChange(e.target.value as SortMode)}
                disabled={isSearching}
                aria-label="เรียงลำดับรายชื่อ"
                className="min-h-[42px] w-full rounded-xl border border-[#D6E2FF] bg-white px-3 py-1.5 text-[0.88rem] text-slate-900 outline-none transition-colors focus:border-[#21409A] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSearching ? (
                  <option value={sortMode}>Match Score สูงสุด</option>
                ) : (
                  <>
                    <option value="tier">ประวัติวิทยากรก่อน</option>
                    <option value="name_asc">ชื่อ ก–ฮ</option>
                    <option value="name_desc">ชื่อ ฮ–ก</option>
                    <option value="faculty_asc">คณะ ก–ฮ</option>
                  </>
                )}
              </select>
            </label>

            <div className="flex items-end md:col-span-2">
              <button
                type="button"
                onClick={onResetFilters}
                disabled={!hasActiveFilters}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#F9C2E0] bg-[#FDF0F7] px-3 py-2 text-[0.86rem] font-medium text-[#E6007E] transition-colors hover:border-[#E6007E] hover:bg-[#E6007E] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>ล้างตัวกรอง</span>
              </button>
            </div>
          </div>

          {/* Compact Speaker Tier Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF5] pt-3">
            <div
              className="flex flex-wrap items-center gap-2"
              role="tablist"
              aria-label="กรองตามประวัติและผลงาน"
            >
              {tierTabs.map((tab) => {
                const isActive = selectedTier === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onTierChange(tab.id)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3.5 py-1 text-[0.82rem] font-medium transition-colors ${
                      isActive
                        ? 'border-[#21409A] bg-[#21409A] text-white shadow-xs'
                        : 'border-[#E5EBF5] bg-white text-slate-600 hover:border-[#21409A] hover:text-[#21409A]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {!loading && (
                      <span
                        className={`text-[0.73rem] tabular-nums ${
                          isActive ? 'text-[#F4D03F]' : 'text-slate-400'
                        }`}
                      >
                        ({tab.count.toLocaleString('th-TH')})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              className="inline-flex min-h-[34px] items-center rounded-full border border-[#21409A]/35 bg-white px-3.5 py-1 text-[0.8rem] font-semibold text-[#21409A] transition-colors hover:bg-[#21409A] hover:text-white"
            >
              พับตัวกรองเก็บ
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
