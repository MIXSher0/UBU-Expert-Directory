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
      {/* Polite Did-You-Mean Ivory Paper Banner */}
      <div className="sk-paper-panel flex flex-col items-center gap-3.5 rounded-[22px] px-6 py-8 text-center">
        <div className="sk-medallion-pink inline-flex h-[56px] w-[56px] items-center justify-center rounded-full text-[#E6007E]">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-1">
          <h3 className="text-[1.12rem] font-semibold text-[#1E3B91]">
            {trimmedQuery
              ? `ไม่พบรายชื่อวิทยากรที่ตรงกับคำว่า “${trimmedQuery}” โดยตรง`
              : 'ไม่พบรายชื่อวิทยากรที่ตรงกับตัวกรองที่เลือก'}
          </h3>
          <p className="mx-auto max-w-[560px] text-[0.9rem] text-[#5D6470]">
            อาจมีการพิมพ์คำตกหล่นหรือเลือกเงื่อนไขเฉพาะเจาะจงเกินไป ลองเลือกคำค้นหาใกล้เคียงจากคลังข้อมูลด้านล่าง หรือดูวิทยากรแนะนำที่เกี่ยวข้องครับ
          </p>
        </div>

        {/* Clickable Glossy Fuzzy Suggestions */}
        {suggestions.length > 0 && (
          <div className="sk-paper-inset mt-1 flex w-full max-w-[780px] flex-col items-center gap-3 rounded-2xl px-4 py-4">
            <div className="inline-flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#D80075]">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>คำค้นหาที่ใกล้เคียง (คลิกเพื่อค้นหา)</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {suggestions.map((item) => (
                <button
                  key={`${item.source}-${item.normalized}`}
                  type="button"
                  onClick={() => onSelectSuggestion(item.term)}
                  className="sk-btn-pink inline-flex min-h-[36px] items-center gap-2 rounded-full px-3.5 py-1.5 text-[0.85rem] font-medium"
                >
                  <Search className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />
                  <span>{item.term}</span>
                  <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-[0.68rem] font-semibold text-[#1E3B91]">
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
            className="sk-btn-pearl mt-1 inline-flex min-h-[40px] items-center gap-2 rounded-full px-5 py-2 text-[0.88rem] font-semibold"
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
            <div className="sk-medallion-blue flex h-9 w-9 items-center justify-center rounded-xl text-[#21409A]">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-[1.04rem] font-semibold text-[#1E3B91] drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
                วิทยากรแนะนำในหมวดใกล้เคียง
              </h4>
              <p className="text-[0.82rem] text-[#5D6470]">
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
