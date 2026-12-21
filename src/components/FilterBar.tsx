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
      className="sk-paper-panel flex flex-col gap-3.5 rounded-[22px] p-4 sm:p-5"
    >
      {/* Debossed Search Well + Glossy Collapsible Filter Toggle */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-stretch gap-2.5">
          <label className="sk-well-search flex min-h-[56px] min-w-0 flex-1 items-center gap-3 rounded-2xl px-4 py-1.5">
            <Search className="h-5 w-5 shrink-0 text-[#21409A]" aria-hidden="true" />
            <input
              type="text"
              inputMode="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ค้นหาชื่อ-นามสกุล, คณะ, สาขาวิชา, ความเชี่ยวชาญ, ผลงาน หรือรหัสวิทยากร (เช่น การตลาด ดิจิทัล)..."
              aria-label="ค้นหาวิทยากร"
              className="min-w-0 flex-1 border-0 bg-transparent px-1 py-1.5 text-[0.95rem] text-[#1F2633] outline-none placeholder:text-[#787061] sm:text-base"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="ล้างคำค้นหา"
                className="sk-btn-pearl inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#21409A]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <span
              aria-live="polite"
              className="sk-btn-ivory hidden shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1 text-[0.78rem] font-semibold tabular-nums text-[#21409A] sm:inline-flex"
            >
              {loading ? '-- รายการ' : `${filteredCount.toLocaleString('th-TH')} รายการ`}
            </span>
          </label>

          {/* Glossy Collapsible Filter Toggle */}
          <button
            type="button"
            onClick={() => setPanelOpen((prev) => !prev)}
            aria-expanded={panelOpen}
            aria-controls="ubu-collapsible-filters"
            className={`inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-2xl px-4 text-[0.9rem] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21409A] sm:px-5 ${
              panelOpen
                ? 'sk-btn-blue'
                : activeFilterCount > 0
                  ? 'sk-btn-pink'
                  : 'sk-btn-pearl'
            }`}
          >
            <SlidersHorizontal className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span>ตัวกรอง</span>
            {activeFilterCount > 0 && (
              <span
                className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[0.74rem] font-bold tabular-nums ${
                  panelOpen || activeFilterCount > 0
                    ? 'bg-white text-[#E6007E] shadow-xs'
                    : 'bg-[#E6007E] text-white'
                }`}
              >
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
          <div className="inline-flex w-fit flex-wrap items-center gap-1.5 rounded-xl border border-[#EFB8D6] bg-gradient-to-b from-[#FFF3F9] to-[#FCE6F2] px-3 py-1.5 text-[0.78rem] font-medium text-[#C8006E] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(184,0,99,0.08)]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              จัดอันดับอัตโนมัติตาม Match Score (%): ความเชี่ยวชาญ +40/คำ · ผลงาน +30/คำ · ชื่อ +25/คำ · สาขา/หมวด +15/คำ
            </span>
          </div>
        )}

        {/* Compact Active-Filter Chips when filter drawer is collapsed */}
        {!panelOpen && activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[0.8rem]">
            <span className="font-medium text-[#6B6558]">ตัวกรองที่ใช้งาน:</span>

            {selectedCategory && (
              <button
                type="button"
                onClick={() => onCategoryChange('')}
                className="sk-btn-pearl inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium"
              >
                <span>หมวด: {selectedCategory}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            {selectedFaculty && (
              <button
                type="button"
                onClick={() => onFacultyChange('')}
                className="sk-btn-pearl inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium"
              >
                <span>คณะ: {selectedFaculty}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            {selectedTier !== 'all' && (
              <button
                type="button"
                onClick={() => onTierChange('all')}
                className="sk-btn-pink inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium"
              >
                <span>{TIER_LABELS[selectedTier]}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onResetFilters}
              className="ml-auto inline-flex items-center gap-1 font-semibold text-[#D80075] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ล้างทั้งหมด</span>
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Recessed Filter Controls Drawer */}
      {panelOpen && (
        <div
          id="ubu-collapsible-filters"
          className="sk-paper-inset flex flex-col gap-4 rounded-2xl p-4"
        >
          {/* Dropdown Row: Category + Faculty + Sort + Reset */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 md:items-end">
            <label className="flex min-w-0 flex-col gap-1.5 md:col-span-4">
              <span className="text-[0.8rem] font-semibold text-[#1E3B91]">
                หมวดวิทยากรหลัก ({categories.length} หมวด)
              </span>
              <select
                value={selectedCategory}
                onChange={(e) => onCategoryChange(e.target.value)}
                aria-label="กรองตามหมวดวิทยากรหลัก"
                className="sk-well-input min-h-[42px] w-full rounded-xl px-3 py-1.5 text-[0.9rem] text-[#1F2633] outline-none"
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
              <span className="text-[0.8rem] font-semibold text-[#1E3B91]">
                คณะ / วิทยาลัย / หน่วยงาน ({faculties.length} แห่ง)
              </span>
              <select
                value={selectedFaculty}
                onChange={(e) => onFacultyChange(e.target.value)}
                aria-label="กรองตามคณะ วิทยาลัย หรือหน่วยงาน"
                className="sk-well-input min-h-[42px] w-full rounded-xl px-3 py-1.5 text-[0.9rem] text-[#1F2633] outline-none"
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
              <span className="text-[0.8rem] font-semibold text-[#1E3B91]">เรียงลำดับ</span>
              <select
                value={sortMode}
                onChange={(e) => onSortChange(e.target.value as SortMode)}
                disabled={isSearching}
                aria-label="เรียงลำดับรายชื่อ"
                className="sk-well-input min-h-[42px] w-full rounded-xl px-3 py-1.5 text-[0.88rem] text-[#1F2633] outline-none disabled:cursor-not-allowed disabled:opacity-70"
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
                className="sk-btn-pink inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[0.86rem] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>ล้างตัวกรอง</span>
              </button>
            </div>
          </div>

          {/* Glossy Speaker Tier Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCD3BF] pt-3">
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
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 text-[0.82rem] font-medium ${
                      isActive ? 'sk-btn-blue' : 'sk-btn-ivory'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {!loading && (
                      <span
                        className={`text-[0.73rem] tabular-nums ${
                          isActive ? 'text-[#F4D03F]' : 'text-[#7A7263]'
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
              className="sk-btn-ivory inline-flex min-h-[34px] items-center rounded-full px-3.5 py-1 text-[0.8rem] font-semibold"
            >
              พับตัวกรองเก็บ
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
