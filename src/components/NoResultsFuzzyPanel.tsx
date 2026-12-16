import { RotateCcw, Search, SearchX, Sparkles, Users } from 'lucide-react';
import { Expert } from '../types/expert';
import { VocabularyTerm } from '../utils/expertUtils';
import { ExpertCard } from './ExpertCard';

interface NoResultsFuzzyPanelProps {
  searchQuery: string;
  suggestions: VocabularyTerm[];
  recommendedExperts: Expert[];
  hasActiveFilters: boolean;
  onSelectSuggestion: (term: string) => void;
  onResetFilters: () => void;
  onSelectExpert: (expert: Expert) => void;
  onEditExpert?: (expert: Expert) => void;
}

const SOURCE_LABELS: Record<VocabularyTerm['source'], string> = {
  expertise: 'ความเชี่ยวชาญ',
  category: 'หมวดหมู่',
  faculty: 'คณะ/หน่วยงาน',
};

export function NoResultsFuzzyPanel({
  searchQuery,
  suggestions,
  recommendedExperts,
  hasActiveFilters,
  onSelectSuggestion,
  onResetFilters,
  onSelectExpert,
  onEditExpert,
}: NoResultsFuzzyPanelProps) {
  const trimmedQuery = searchQuery.trim();

  return (
    <div className="flex flex-col gap-6">
      {/* Polite Did-You-Mean Banner */}
      <div className="flex flex-col items-center gap-3.5 rounded-[22px] border border-dashed border-[#F9C2E0] bg-white px-6 py-8 text-center shadow-[var(--ubu-shadow-sm)]">
        <div className="inline-flex h-[54px] w-[54px] items-center justify-center rounded-full border border-[#F9C2E0] bg-[#FDF0F7] text-[#E6007E]">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-1">
          <h3 className="text-[1.12rem] font-semibold text-[#21409A]">
            {trimmedQuery
              ? `ไม่พบรายชื่อวิทยากรที่ตรงกับคำว่า “${trimmedQuery}” โดยตรง`
              : 'ไม่พบรายชื่อวิทยากรที่ตรงกับตัวกรองที่เลือก'}
          </h3>
          <p className="mx-auto max-w-[560px] text-[0.9rem] text-slate-600">
            อาจมีการพิมพ์คำตกหล่นหรือเลือกเงื่อนไขเฉพาะเจาะจงเกินไป ลองเลือกคำค้นหาใกล้เคียงจากคลังข้อมูลด้านล่าง หรือดูวิทยากรแนะนำที่เกี่ยวข้องครับ
          </p>
        </div>

        {/* Clickable Fuzzy Suggestions (UBU Magenta Pills) */}
        {suggestions.length > 0 && (
          <div className="mt-1 flex w-full max-w-[780px] flex-col items-center gap-3 rounded-2xl border border-[#E5EBF5] bg-[#F8FAFC] px-4 py-4">
            <div className="inline-flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#E6007E]">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>คำค้นหาที่ใกล้เคียง (คลิกเพื่อค้นหา)</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {suggestions.map((item) => (
                <button
                  key={`${item.source}-${item.normalized}`}
                  type="button"
                  onClick={() => onSelectSuggestion(item.term)}
                  className="group/sug inline-flex min-h-[36px] items-center gap-2 rounded-full border border-[#F9C2E0] bg-[#FDF0F7] px-3.5 py-1.5 text-[0.86rem] font-medium text-[#E6007E] transition-all hover:-translate-y-0.5 hover:border-[#E6007E] hover:bg-[#E6007E] hover:text-white hover:shadow-sm"
                >
                  <Search className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
                  <span>{item.term}</span>
                  <span className="rounded-full bg-white px-1.5 py-0.5 text-[0.68rem] font-normal text-[#21409A] group-hover/sug:bg-white/20 group-hover/sug:text-white">
                    {SOURCE_LABELS[item.source]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-1 inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#D6E2FF] bg-[#EEF3FF] px-5 py-2 text-[0.88rem] font-medium text-[#21409A] transition-colors hover:border-[#21409A] hover:bg-[#21409A] hover:text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>ล้างคำค้นหาและตัวกรองทั้งหมด</span>
          </button>
        )}
      </div>

      {/* 4 Recommended Experts in Related Fields */}
      {recommendedExperts.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D6E2FF] bg-[#EEF3FF] text-[#21409A]">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-[1.04rem] font-semibold text-[#21409A]">
                วิทยากรแนะนำในหมวดใกล้เคียง
              </h4>
              <p className="text-[0.82rem] text-slate-500">
                คัดสรร {recommendedExperts.length} ท่านที่มีความเชี่ยวชาญหรือหน่วยงานใกล้เคียงกับคำค้นหาของคุณ
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recommendedExperts.map((expert) => (
              <ExpertCard
                key={expert.id}
                expert={expert}
                searchTokens={[]}
                onSelect={(selected) => onSelectExpert(selected)}
                onEdit={onEditExpert}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
