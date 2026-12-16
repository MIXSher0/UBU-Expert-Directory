import {
  BookOpen,
  Building2,
  ChevronRight,
  Globe,
  Mail,
  Mic,
  Pencil,
  Phone,
  Sparkles,
} from 'lucide-react';
import { KeyboardEvent } from 'react';
import { Expert } from '../types/expert';
import {
  classifySpeakerTier,
  extractBareEmail,
  hasText,
  isValidHttpUrl,
} from '../utils/expertUtils';
import { ExpertAvatar } from './ExpertAvatar';
import { HighlightText } from './HighlightText';

interface ExpertCardProps {
  expert: Expert;
  searchTokens: string[];
  matchPercent?: number;
  onSelect: (expert: Expert, matchPercent?: number) => void;
  onEdit?: (expert: Expert) => void;
}

export function ExpertCard({
  expert,
  searchTokens,
  matchPercent,
  onSelect,
  onEdit,
}: ExpertCardProps) {
  const tier = classifySpeakerTier(expert.works);
  const hasRank = hasText(expert.academicRank);
  const hasExpertise = hasText(expert.expertise);
  const hasCategory = hasText(expert.category);
  const hasEmail = Boolean(extractBareEmail(expert.email));
  const hasPhone = hasText(expert.officePhone);
  const hasProfile = isValidHttpUrl(expert.profileUrl);
  const showMatchScore = typeof matchPercent === 'number' && matchPercent > 0;

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(expert, matchPercent);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(expert, matchPercent)}
      onKeyDown={handleKeyDown}
      aria-label={`ดูข้อมูลวิทยากร ${expert.fullName}`}
      className="group relative flex min-w-0 cursor-pointer flex-col gap-3 rounded-2xl border border-[#E5EBF5] bg-white p-4 shadow-[var(--ubu-shadow-sm)] transition-all duration-200 hover:-translate-y-1 hover:border-[#21409A] hover:shadow-[var(--ubu-shadow-md)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21409A]"
    >
      {/* Top Row: Avatar + Top-Right UBU Magenta Match Score & Speaker Badge */}
      <div className="flex items-start justify-between gap-2">
        <ExpertAvatar fullName={expert.fullName} photoUrl={expert.photoUrl} size="sm" />

        <div className="flex flex-col items-end gap-1">
          {showMatchScore && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#F9C2E0] bg-[#FDF0F7] px-2.5 py-0.5 text-[0.72rem] font-semibold tabular-nums leading-snug text-[#E6007E] shadow-xs">
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{matchPercent}% Match</span>
            </span>
          )}

          {tier === 2 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#F9C2E0] bg-[#FDF0F7] px-2 py-0.5 text-[0.67rem] font-semibold leading-snug text-[#E6007E]">
              <Mic className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>มีประวัติวิทยากร</span>
            </span>
          ) : tier === 1 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D6E2FF] bg-[#EEF3FF] px-2 py-0.5 text-[0.67rem] font-medium leading-snug text-[#21409A]">
              <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>มีผลงานวิชาการ</span>
            </span>
          ) : null}
        </div>
      </div>

      {/* Academic Rank + Full Name */}
      <div className="min-w-0">
        {hasRank && (
          <p className="line-clamp-1 text-[0.78rem] font-normal leading-snug text-slate-500">
            <HighlightText text={expert.academicRank} tokens={searchTokens} />
          </p>
        )}
        <h3 className="mt-0.5 break-words text-[0.98rem] font-semibold leading-snug text-[#21409A] transition-colors group-hover:text-[#E6007E]">
          <HighlightText text={expert.fullName} tokens={searchTokens} />
        </h3>
      </div>

      {/* Faculty */}
      <div className="flex items-start gap-1.5 text-[0.82rem] font-medium leading-snug text-slate-700">
        <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#21409A]" aria-hidden="true" />
        <span className="line-clamp-2 min-w-0 break-words">
          <HighlightText
            text={hasText(expert.faculty) ? expert.faculty : 'มหาวิทยาลัยอุบลราชธานี'}
            tokens={searchTokens}
          />
        </span>
      </div>

      {/* Main Category Badge (Soft Sunshine Yellow + Royal Blue) */}
      {hasCategory && (
        <div className="flex flex-wrap gap-1">
          <span className="inline-flex max-w-full items-center truncate rounded-full border border-[#F7E48B] bg-[#FEF9DB] px-2.5 py-0.5 text-[0.72rem] font-semibold leading-snug text-[#21409A]">
            <HighlightText text={expert.category} tokens={searchTokens} />
          </span>
        </div>
      )}

      {/* Expertise 2-line Summary */}
      {hasExpertise ? (
        <p className="line-clamp-2 text-[0.83rem] leading-relaxed text-slate-600">
          <HighlightText text={expert.expertise} tokens={searchTokens} />
        </p>
      ) : (
        <p className="line-clamp-2 text-[0.8rem] italic text-slate-400">
          คลิกเพื่อดูข้อมูลเพิ่มเติม
        </p>
      )}

      {/* Compact Footer */}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#E5EBF5] pt-2.5">
        <div className="flex min-w-0 items-center gap-2 text-[0.75rem] text-slate-400">
          {hasEmail && (
            <span title="มีอีเมลติดต่อ" className="inline-flex items-center text-[#21409A]">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
          {hasPhone && (
            <span title="มีเบอร์สำนักงาน" className="inline-flex items-center text-[#21409A]">
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
          {hasProfile && (
            <span title="มีลิงก์โปรไฟล์" className="inline-flex items-center text-[#21409A]">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
          {!hasEmail && !hasPhone && !hasProfile && (
            <span className="truncate font-mono text-[0.7rem] text-slate-400">{expert.id}</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {onEdit && (
            <button
              type="button"
              title={`แก้ไขข้อมูล ${expert.fullName}`}
              aria-label={`แก้ไขข้อมูล ${expert.fullName}`}
              onClick={(e) => {
                e.stopPropagation();
                onEdit(expert);
              }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-transparent text-slate-400 transition-colors hover:border-[#D6E2FF] hover:bg-[#EEF3FF] hover:text-[#21409A] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#21409A]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <span className="inline-flex shrink-0 items-center gap-0.5 text-[0.8rem] font-medium text-[#21409A] transition-colors group-hover:text-[#E6007E]">
            <span>ดูโปรไฟล์</span>
            <ChevronRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </article>
  );
}
