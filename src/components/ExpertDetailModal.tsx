import {
  Award,
  BookOpen,
  Building2,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  GraduationCap,
  Layers,
  Mail,
  Mic,
  Pencil,
  Phone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Expert } from '../types/expert';
import {
  classifySpeakerTier,
  extractBareEmail,
  formatThaiDate,
  getProfileLinkKind,
  hasText,
  splitSemicolonItems,
} from '../utils/expertUtils';
import { ExpertAvatar } from './ExpertAvatar';
import { HighlightText } from './HighlightText';

interface ExpertDetailModalProps {
  expert: Expert | null;
  matchPercent?: number;
  searchTokens: string[];
  profileUrlCounts: Map<string, number>;
  onClose: () => void;
  onEdit?: (expert: Expert) => void;
  onDelete?: (expert: Expert) => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function ExpertDetailModal({
  expert,
  matchPercent,
  searchTokens,
  profileUrlCounts,
  onClose,
  onEdit,
  onDelete,
  onToast,
}: ExpertDetailModalProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    setCopiedEmail(false);
  }, [expert?.id]);

  useEffect(() => {
    if (!expert) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [expert, onClose]);

  if (!expert) return null;

  const tier = classifySpeakerTier(expert.works);
  const bareEmail = extractBareEmail(expert.email);
  const hasPhone = hasText(expert.officePhone);
  const profileKind = getProfileLinkKind(expert.profileUrl, profileUrlCounts);
  const formattedUpdated = formatThaiDate(expert.updatedAt);
  const showMatchScore = typeof matchPercent === 'number' && matchPercent > 0;

  const educationItems = splitSemicolonItems(expert.education);
  const workItems = splitSemicolonItems(expert.works);
  const telHref = hasPhone ? expert.officePhone.replace(/[^0-9+]/g, '') : '';

  const handleCopyEmail = async () => {
    if (!bareEmail) return;
    try {
      await navigator.clipboard.writeText(bareEmail);
      setCopiedEmail(true);
      onToast(`คัดลอกอีเมล ${bareEmail} แล้ว`, 'success');
      window.setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      onToast('ไม่สามารถคัดลอกอีเมลอัตโนมัติได้', 'error');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sd-detail-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 backdrop-blur-[4px] sm:items-center sm:p-5"
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92dvh] w-full max-w-[760px] flex-col overflow-hidden rounded-t-[22px] border border-[#E5EBF5] bg-white text-slate-900 shadow-[var(--ubu-shadow-lg)] sm:max-h-[calc(100dvh-40px)] sm:rounded-[22px]"
      >
        {/* Official INCAS Gradient Header Band */}
        <div className="ubu-incas-banner flex shrink-0 items-center justify-between gap-3.5 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <span className="block text-[0.68rem] font-bold tracking-[0.14em] text-white/90">
              UBU ACADEMY · EXPERT PROFILE
            </span>
            <h2
              id="sd-detail-title"
              className="mt-0.5 truncate text-[1.12rem] font-semibold leading-snug text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)] sm:text-[1.18rem]"
            >
              ประวัติและความเชี่ยวชาญวิทยากร
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/50 bg-white/90 text-[#21409A] transition-colors hover:bg-white hover:text-[#E6007E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Detail Body */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Hero identity */}
          <div className="flex flex-col items-start gap-4 border-b border-[#E5EBF5] pb-5 sm:flex-row">
            <ExpertAvatar fullName={expert.fullName} photoUrl={expert.photoUrl} size="lg" />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {showMatchScore && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#F9C2E0] bg-[#FDF0F7] px-2.5 py-0.5 text-[0.74rem] font-semibold tabular-nums text-[#E6007E]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{matchPercent}% Match</span>
                  </span>
                )}
                {tier === 2 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#F9C2E0] bg-[#FDF0F7] px-2.5 py-0.5 text-[0.72rem] font-semibold text-[#E6007E]">
                    <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>มีประวัติวิทยากร</span>
                  </span>
                )}
                {tier === 1 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#D6E2FF] bg-[#EEF3FF] px-2.5 py-0.5 text-[0.72rem] font-semibold text-[#21409A]">
                    <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>มีผลงานวิชาการ</span>
                  </span>
                )}
                {hasText(expert.id) && (
                  <span className="inline-flex items-center rounded-full border border-[#E5EBF5] bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[0.72rem] text-slate-600">
                    <HighlightText text={expert.id} tokens={searchTokens} />
                  </span>
                )}
              </div>

              <h3 className="mt-1.5 break-words text-[1.24rem] font-semibold leading-snug text-[#21409A] sm:text-[1.35rem]">
                <HighlightText text={expert.fullName} tokens={searchTokens} />
              </h3>

              {hasText(expert.academicRank) && (
                <p className="mt-0.5 text-[0.93rem] text-slate-500">
                  <HighlightText text={expert.academicRank} tokens={searchTokens} />
                </p>
              )}

              <div className="mt-2 flex items-start gap-1.5 text-[0.93rem] font-medium text-[#21409A]">
                <Building2 className="mt-1 h-[17px] w-[17px] shrink-0 text-[#E6007E]" aria-hidden="true" />
                <span className="min-w-0 break-words">
                  <HighlightText
                    text={hasText(expert.faculty) ? expert.faculty : 'มหาวิทยาลัยอุบลราชธานี'}
                    tokens={searchTokens}
                  />
                  {hasText(expert.department) && (
                    <span className="font-normal text-slate-600">
                      {' · '}
                      <HighlightText text={expert.department} tokens={searchTokens} />
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Category */}
          {hasText(expert.category) && (
            <div className="flex flex-col gap-1.5">
              <h4 className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#21409A]">
                <Layers className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
                <span>หมวดหมู่วิทยากรหลัก</span>
              </h4>
              <div className="flex flex-wrap gap-2 rounded-xl border border-[#E5EBF5] bg-[#F8FAFC] px-3.5 py-2.5">
                <span className="inline-flex items-center rounded-full border border-[#F7E48B] bg-[#FEF9DB] px-3 py-1 text-[0.82rem] font-semibold text-[#21409A]">
                  <HighlightText text={expert.category} tokens={searchTokens} />
                </span>
              </div>
            </div>
          )}

          {/* Expertise */}
          {hasText(expert.expertise) && (
            <div className="flex flex-col gap-1.5">
              <h4 className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#21409A]">
                <Sparkles className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
                <span>ความเชี่ยวชาญ / สาขาที่สอน</span>
              </h4>
              <div className="break-words whitespace-pre-line rounded-xl border border-[#E5EBF5] bg-[#F8FAFC] px-4 py-3 text-[0.94rem] leading-relaxed text-slate-700">
                <HighlightText text={expert.expertise} tokens={searchTokens} />
              </div>
            </div>
          )}

          {/* Works / Speaking Experience */}
          {hasText(expert.works) && (
            <div className="flex flex-col gap-1.5">
              <h4 className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#21409A]">
                <Award className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
                <span>ผลงาน / ประวัติการเป็นวิทยากร</span>
              </h4>
              <div className="rounded-xl border border-[#E5EBF5] bg-[#F8FAFC] px-4 py-3 text-[0.94rem] leading-relaxed text-slate-700">
                {workItems.length > 1 ? (
                  <ul className="list-disc space-y-1.5 pl-4 marker:text-[#21409A]">
                    {workItems.map((item, idx) => (
                      <li key={idx} className="break-words">
                        <HighlightText text={item} tokens={searchTokens} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="break-words whitespace-pre-line">
                    <HighlightText text={expert.works} tokens={searchTokens} />
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Education */}
          {hasText(expert.education) && (
            <div className="flex flex-col gap-1.5">
              <h4 className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#21409A]">
                <GraduationCap className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
                <span>วุฒิการศึกษา</span>
              </h4>
              <div className="rounded-xl border border-[#E5EBF5] bg-[#F8FAFC] px-4 py-3 text-[0.94rem] leading-relaxed text-slate-700">
                {educationItems.length > 1 ? (
                  <ul className="list-disc space-y-1.5 pl-4 marker:text-[#21409A]">
                    {educationItems.map((item, idx) => (
                      <li key={idx} className="break-words">
                        <HighlightText text={item} tokens={searchTokens} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="break-words whitespace-pre-line">
                    <HighlightText text={expert.education} tokens={searchTokens} />
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Contact & External Links */}
          <div className="flex flex-col gap-2">
            <h4 className="text-[0.85rem] font-semibold text-[#21409A]">
              ช่องทางการติดต่อและโปรไฟล์
            </h4>

            {bareEmail || hasPhone || profileKind ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {bareEmail && (
                  <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-[#E5EBF5] bg-[#F8FAFC] px-3.5 py-2.5">
                    <a
                      href={`mailto:${bareEmail}`}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-[#21409A] transition-colors hover:text-[#E6007E]"
                    >
                      <Mail className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      <span className="flex min-w-0 flex-col">
                        <small className="text-[0.74rem] font-normal text-slate-500">
                          อีเมลติดต่อ
                        </small>
                        <span className="break-all text-[0.88rem] font-medium text-[#21409A]">
                          {expert.email}
                        </span>
                      </span>
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      aria-label="คัดลอกอีเมล"
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#F9C2E0] bg-[#FDF0F7] px-3 py-1.5 text-[0.76rem] font-medium text-[#E6007E] transition-colors hover:bg-[#E6007E] hover:text-white"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>คัดลอกแล้ว</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>คัดลอก</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {hasPhone &&
                  (telHref ? (
                    <a
                      href={`tel:${telHref}`}
                      className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E5EBF5] bg-[#F8FAFC] px-3.5 py-2.5 text-[#21409A] transition-colors hover:border-[#21409A] hover:bg-[#EEF3FF]"
                    >
                      <Phone className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      <span className="flex min-w-0 flex-col">
                        <small className="text-[0.74rem] font-normal text-slate-500">
                          เบอร์สำนักงาน / ภายใน
                        </small>
                        <span className="break-words text-[0.9rem] font-medium text-[#21409A]">
                          {expert.officePhone}
                        </span>
                      </span>
                    </a>
                  ) : (
                    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E5EBF5] bg-[#F8FAFC] px-3.5 py-2.5 text-[#21409A]">
                      <Phone className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      <span className="flex min-w-0 flex-col">
                        <small className="text-[0.74rem] font-normal text-slate-500">
                          เบอร์สำนักงาน / ภายใน
                        </small>
                        <span className="break-words text-[0.9rem] font-medium text-[#21409A]">
                          {expert.officePhone}
                        </span>
                      </span>
                    </div>
                  ))}

                {profileKind && (
                  <a
                    href={expert.profileUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#D6E2FF] bg-[#EEF3FF] px-3.5 py-2.5 text-[#21409A] transition-colors hover:border-[#21409A] hover:bg-[#DCE7FF] sm:col-span-2"
                  >
                    <ExternalLink className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span className="flex min-w-0 flex-col">
                      <small className="text-[0.74rem] font-normal text-slate-500">
                        {profileKind === 'directory'
                          ? 'ทำเนียบบุคลากรของคณะ / หน่วยงาน'
                          : 'ลิงก์โปรไฟล์คณะ / หน่วยงาน'}
                      </small>
                      <span className="truncate text-[0.9rem] font-medium text-[#21409A]">
                        {profileKind === 'directory'
                          ? 'เปิดดูทำเนียบรวมคณะ (เปิดแท็บใหม่)'
                          : 'เปิดดูหน้าโปรไฟล์คณะ / หน่วยงาน (เปิดแท็บใหม่)'}
                      </span>
                    </span>
                  </a>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#E5EBF5] bg-[#F8FAFC] px-3.5 py-3 text-[0.88rem] text-slate-500">
                ไม่มีข้อมูลช่องทางติดต่อในระบบ
              </div>
            )}
          </div>

          {formattedUpdated && (
            <div className="flex items-center gap-1.5 text-[0.8rem] text-slate-500">
              <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#21409A]" aria-hidden="true" />
              <span>อัปเดตข้อมูลล่าสุด: {formattedUpdated}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#E5EBF5] bg-[#F8FAFC] px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(expert)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#D6E2FF] bg-[#EEF3FF] px-4 py-2 text-[0.86rem] font-medium text-[#21409A] transition-colors hover:border-[#21409A] hover:bg-[#DCE7FF]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>แก้ไขข้อมูล</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(expert)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-[0.86rem] font-medium text-rose-700 transition-colors hover:border-rose-600 hover:bg-rose-600 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ลบข้อมูล</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {profileKind && (
              <a
                href={expert.profileUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#D6E2FF] bg-white px-4 py-2 text-[0.86rem] font-medium text-[#21409A] transition-colors hover:border-[#21409A] hover:bg-[#EEF3FF]"
              >
                <ExternalLink className="h-4 w-4 text-[#21409A]" />
                <span>{profileKind === 'directory' ? 'ทำเนียบรวมคณะ' : 'โปรไฟล์หน่วยงาน'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#21409A] px-5 py-2 text-[0.88rem] font-medium text-white shadow-xs transition-colors hover:bg-[#1A337D]"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
