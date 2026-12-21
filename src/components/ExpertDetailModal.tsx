import {
  Award,
  BookOpen,
  Building2,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  FileSpreadsheet,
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
import { buildGoogleSheetRowUrl } from '../utils/storageSync';
import { ExpertAvatar } from './ExpertAvatar';
import { HighlightText } from './HighlightText';

interface ExpertDetailModalProps {
  expert: Expert | null;
  matchPercent?: number;
  searchTokens: string[];
  profileUrlCounts: Map<string, number>;
  sheetUrl: string;
  sheetGid?: string | number | null;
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
  sheetUrl,
  sheetGid,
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
  const sheetRowUrl = buildGoogleSheetRowUrl(sheetUrl, expert, sheetGid);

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
        className="sk-paper-panel relative flex max-h-[92dvh] w-full max-w-[760px] flex-col overflow-hidden rounded-t-[22px] text-[#1F2633] shadow-[var(--ubu-shadow-lg)] sm:max-h-[calc(100dvh-40px)] sm:rounded-[22px]"
      >
        {/* Official INCAS Glossy Gradient Header Band */}
        <div className="ubu-incas-banner flex shrink-0 items-center justify-between gap-3.5 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <span className="block text-[0.68rem] font-bold tracking-[0.14em] text-white/95">
              INCAS UBU · EXPERT PROFILE
            </span>
            <h2
              id="sd-detail-title"
              className="mt-0.5 truncate text-[1.12rem] font-semibold leading-snug text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)] sm:text-[1.18rem]"
            >
              ประวัติและความเชี่ยวชาญวิทยากร
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="sk-btn-ivory inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#1E3B91] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Detail Body */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Hero identity */}
          <div className="flex flex-col items-start gap-4 border-b border-[#E2D9C6] pb-5 sm:flex-row">
            <ExpertAvatar fullName={expert.fullName} photoUrl={expert.photoUrl} size="lg" />

            <div className="min-w-0 flex-1">
              {(showMatchScore || tier === 2 || tier === 1) && (
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  {showMatchScore && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#EEB0D2] bg-gradient-to-b from-[#FFF3FA] to-[#FCE2F0] px-2.5 py-0.5 text-[0.74rem] font-semibold tabular-nums text-[#D20073] shadow-xs">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{matchPercent}% Match</span>
                    </span>
                  )}
                  {tier === 2 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#EEB0D2] bg-gradient-to-b from-[#FFF3FA] to-[#FCE2F0] px-2.5 py-0.5 text-[0.72rem] font-semibold text-[#C8006E] shadow-xs">
                      <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>มีประวัติวิทยากร</span>
                    </span>
                  )}
                  {tier === 1 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#BACDF5] bg-gradient-to-b from-[#F7FAFF] to-[#E2EBFF] px-2.5 py-0.5 text-[0.72rem] font-semibold text-[#1E3B91] shadow-xs">
                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>มีผลงานวิชาการ</span>
                    </span>
                  )}
                </div>
              )}

              <h3 className="break-words text-[1.24rem] font-semibold leading-snug text-[#1B347D] sm:text-[1.35rem]">
                <HighlightText text={expert.fullName} tokens={searchTokens} />
              </h3>

              {hasText(expert.academicRank) && (
                <p className="mt-0.5 text-[0.93rem] text-[#6E675A]">
                  <HighlightText text={expert.academicRank} tokens={searchTokens} />
                </p>
              )}

              <div className="mt-2 flex items-start gap-1.5 text-[0.93rem] font-medium text-[#1E3B91]">
                <Building2 className="mt-1 h-[17px] w-[17px] shrink-0 text-[#E6007E]" aria-hidden="true" />
                <span className="min-w-0 break-words">
                  <HighlightText
                    text={hasText(expert.faculty) ? expert.faculty : 'มหาวิทยาลัยอุบลราชธานี'}
                    tokens={searchTokens}
                  />
                  {hasText(expert.department) && (
                    <span className="font-normal text-[#4F5663]">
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
              <h4 className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#1E3B91]">
                <Layers className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
                <span>หมวดหมู่วิทยากรหลัก</span>
              </h4>
              <div className="sk-paper-inset flex flex-wrap gap-2 rounded-xl px-3.5 py-2.5">
                <span className="sk-tag-gold inline-flex items-center rounded-full px-3 py-1 text-[0.82rem] font-semibold text-[#1E3B91]">
                  <HighlightText text={expert.category} tokens={searchTokens} />
                </span>
              </div>
            </div>
          )}

          {/* Expertise */}
          {hasText(expert.expertise) && (
            <div className="flex flex-col gap-1.5">
              <h4 className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#1E3B91]">
                <Sparkles className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
                <span>ความเชี่ยวชาญ / สาขาที่สอน</span>
              </h4>
              <div className="sk-paper-inset break-words whitespace-pre-line rounded-xl px-4 py-3 text-[0.94rem] leading-relaxed text-[#2C3442]">
                <HighlightText text={expert.expertise} tokens={searchTokens} />
              </div>
            </div>
          )}

          {/* Works / Speaking Experience */}
          {hasText(expert.works) && (
            <div className="flex flex-col gap-1.5">
              <h4 className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#1E3B91]">
                <Award className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
                <span>ผลงาน / ประวัติการเป็นวิทยากร</span>
              </h4>
              <div className="sk-paper-inset rounded-xl px-4 py-3 text-[0.94rem] leading-relaxed text-[#2C3442]">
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
              <h4 className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-[#1E3B91]">
                <GraduationCap className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
                <span>วุฒิการศึกษา</span>
              </h4>
              <div className="sk-paper-inset rounded-xl px-4 py-3 text-[0.94rem] leading-relaxed text-[#2C3442]">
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
            <h4 className="text-[0.85rem] font-semibold text-[#1E3B91]">
              ช่องทางการติดต่อและโปรไฟล์
            </h4>

            {bareEmail || hasPhone || profileKind ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {bareEmail && (
                  <div className="sk-paper-inset flex min-w-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5">
                    <a
                      href={`mailto:${bareEmail}`}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-[#1E3B91] transition-colors hover:text-[#D80075]"
                    >
                      <Mail className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      <span className="flex min-w-0 flex-col">
                        <small className="text-[0.74rem] font-normal text-[#6E675A]">
                          อีเมลติดต่อ
                        </small>
                        <span className="break-all text-[0.88rem] font-medium text-[#1E3B91]">
                          {expert.email}
                        </span>
                      </span>
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      aria-label="คัดลอกอีเมล"
                      className="sk-btn-pink inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[0.76rem] font-medium"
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
                      className="sk-paper-inset flex min-w-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[#1E3B91] transition-colors hover:border-[#21409A]"
                    >
                      <Phone className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      <span className="flex min-w-0 flex-col">
                        <small className="text-[0.74rem] font-normal text-[#6E675A]">
                          เบอร์สำนักงาน / ภายใน
                        </small>
                        <span className="break-words text-[0.9rem] font-medium text-[#1E3B91]">
                          {expert.officePhone}
                        </span>
                      </span>
                    </a>
                  ) : (
                    <div className="sk-paper-inset flex min-w-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[#1E3B91]">
                      <Phone className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      <span className="flex min-w-0 flex-col">
                        <small className="text-[0.74rem] font-normal text-[#6E675A]">
                          เบอร์สำนักงาน / ภายใน
                        </small>
                        <span className="break-words text-[0.9rem] font-medium text-[#1E3B91]">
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
                    className="sk-btn-pearl flex min-w-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 sm:col-span-2"
                  >
                    <ExternalLink className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span className="flex min-w-0 flex-col">
                      <small className="text-[0.74rem] font-normal text-[#5D6470]">
                        {profileKind === 'directory'
                          ? 'ทำเนียบบุคลากรของคณะ / หน่วยงาน'
                          : 'ลิงก์โปรไฟล์คณะ / หน่วยงาน'}
                      </small>
                      <span className="truncate text-[0.9rem] font-semibold text-[#1E3B91]">
                        {profileKind === 'directory'
                          ? 'เปิดดูทำเนียบรวมคณะ (เปิดแท็บใหม่)'
                          : 'เปิดดูหน้าโปรไฟล์คณะ / หน่วยงาน (เปิดแท็บใหม่)'}
                      </span>
                    </span>
                  </a>
                )}
              </div>
            ) : (
              <div className="sk-paper-inset rounded-xl px-3.5 py-3 text-[0.88rem] text-[#6E675A]">
                ไม่มีข้อมูลช่องทางติดต่อในระบบ
              </div>
            )}
          </div>

          {formattedUpdated && (
            <div className="flex items-center gap-1.5 text-[0.8rem] text-[#6E675A]">
              <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#21409A]" aria-hidden="true" />
              <span>อัปเดตข้อมูลล่าสุด: {formattedUpdated}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#DED5C3] bg-gradient-to-b from-[#F8F3E7] to-[#EFE8D7] px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(expert)}
                className="sk-btn-pearl inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[0.86rem] font-semibold"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>แก้ไขข้อมูล</span>
              </button>
            )}
            <a
              href={sheetRowUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={
                expert.rowNumber
                  ? `เปิดข้อมูลแถวที่ ${expert.rowNumber} ใน Google Sheet`
                  : 'เปิดไฟล์ Google Sheet'
              }
              className="sk-btn-ivory inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[0.84rem] font-semibold text-emerald-800"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>{expert.rowNumber ? `Google Sheet (แถว ${expert.rowNumber})` : 'Google Sheet'}</span>
              <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
            </a>
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(expert)}
                className="sk-btn-danger inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[0.86rem] font-semibold"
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
                className="sk-btn-ivory inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[0.86rem] font-semibold text-[#1E3B91]"
              >
                <ExternalLink className="h-4 w-4 text-[#21409A]" />
                <span>{profileKind === 'directory' ? 'ทำเนียบรวมคณะ' : 'โปรไฟล์หน่วยงาน'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="sk-btn-blue inline-flex min-h-[40px] items-center justify-center rounded-full px-5 py-2 text-[0.88rem] font-semibold"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
