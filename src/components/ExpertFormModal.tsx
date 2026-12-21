import { AlertCircle, Check, ExternalLink, FileSpreadsheet, Loader2, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Expert } from '../types/expert';
import { isValidHttpUrl } from '../utils/expertUtils';
import { buildGoogleSheetRowUrl } from '../utils/storageSync';

export interface ExpertFormValues {
  fullName: string;
  academicRank: string;
  faculty: string;
  department: string;
  category: string;
  expertise: string;
  works: string;
  education: string;
  email: string;
  officePhone: string;
  profileUrl: string;
  photoUrl: string;
}

interface ExpertFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialExpert: Expert | null;
  faculties: string[];
  categories: string[];
  sheetUrl: string;
  sheetGid?: string | number | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: ExpertFormValues) => Promise<void>;
  onToast?: (message: string, tone?: 'success' | 'error') => void;
}

function toInitialValues(expert: Expert | null): ExpertFormValues {
  const clean = (val?: string) => {
    if (!val) return '';
    const t = val.trim();
    return t === '-' || t === '—' ? '' : t;
  };
  return {
    fullName: clean(expert?.fullName),
    academicRank: clean(expert?.academicRank),
    faculty: clean(expert?.faculty),
    department: clean(expert?.department),
    category: clean(expert?.category),
    expertise: clean(expert?.expertise),
    works: clean(expert?.works),
    education: clean(expert?.education),
    email: clean(expert?.email),
    officePhone: clean(expert?.officePhone),
    profileUrl: clean(expert?.profileUrl),
    photoUrl: clean(expert?.photoUrl),
  };
}

export function ExpertFormModal({
  open,
  mode,
  initialExpert,
  faculties,
  categories,
  sheetUrl,
  sheetGid,
  saving,
  onClose,
  onSubmit,
}: ExpertFormModalProps) {
  const [values, setValues] = useState<ExpertFormValues>(() => toInitialValues(initialExpert));
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValues(toInitialValues(mode === 'edit' ? initialExpert : null));
      setFormError(null);
    }
  }, [open, mode, initialExpert]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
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
  }, [open, saving, onClose]);

  if (!open) return null;

  const sheetRowUrl = buildGoogleSheetRowUrl(
    sheetUrl,
    mode === 'edit' ? initialExpert : null,
    sheetGid,
  );
  const rowNumber = mode === 'edit' ? initialExpert?.rowNumber : undefined;

  const updateField = (field: keyof ExpertFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (formError) setFormError(null);
  };

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    if (!values.fullName.trim()) {
      setFormError('กรุณาระบุชื่อ-นามสกุลของวิทยากร');
      return;
    }
    if (!values.faculty.trim()) {
      setFormError('กรุณาระบุคณะ / วิทยาลัย / หน่วยงาน');
      return;
    }
    if (!values.category.trim()) {
      setFormError('กรุณาระบุหมวดวิทยากรหลัก');
      return;
    }
    if (values.profileUrl.trim() && !isValidHttpUrl(values.profileUrl.trim())) {
      setFormError('ลิงก์โปรไฟล์ต้องขึ้นต้นด้วย https:// หรือ http://');
      return;
    }
    if (values.photoUrl.trim() && !isValidHttpUrl(values.photoUrl.trim())) {
      setFormError('ลิงก์รูปโปรไฟล์ต้องขึ้นต้นด้วย https:// หรือ http://');
      return;
    }

    await onSubmit({
      fullName: values.fullName.trim(),
      academicRank: values.academicRank.trim() || '-',
      faculty: values.faculty.trim(),
      department: values.department.trim() || '-',
      category: values.category.trim(),
      expertise: values.expertise.trim() || '-',
      works: values.works.trim() || '-',
      education: values.education.trim() || '-',
      email: values.email.trim() || '-',
      officePhone: values.officePhone.trim() || '-',
      profileUrl: values.profileUrl.trim() || '-',
      photoUrl: values.photoUrl.trim(),
    });
  };

  const inputClass =
    'sk-well-input min-h-[42px] w-full rounded-xl px-3.5 py-2 text-[0.92rem] text-[#1F2633] outline-none placeholder:text-[#8A8273]';
  const textareaClass =
    'sk-well-input w-full rounded-xl px-3.5 py-2.5 text-[0.92rem] leading-relaxed text-[#1F2633] outline-none placeholder:text-[#8A8273] resize-y';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ubu-expert-form-title"
      onClick={() => !saving && onClose()}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 backdrop-blur-[4px] sm:items-center sm:p-5"
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="sk-paper-panel relative flex max-h-[92dvh] w-full max-w-[800px] flex-col overflow-hidden rounded-t-[22px] text-[#1F2633] shadow-[var(--ubu-shadow-lg)] sm:max-h-[calc(100dvh-40px)] sm:rounded-[22px]"
      >
        {/* INCAS Glossy Header Band */}
        <div className="ubu-incas-banner flex shrink-0 items-center justify-between gap-3 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <span className="block text-[0.68rem] font-bold tracking-[0.14em] text-white/95">
              {mode === 'edit' ? 'INCAS UBU · EDIT EXPERT' : 'INCAS UBU · ADD EXPERT'}
            </span>
            <h2
              id="ubu-expert-form-title"
              className="mt-0.5 truncate text-[1.12rem] font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)] sm:text-[1.2rem]"
            >
              {mode === 'edit' ? 'แก้ไขข้อมูลวิทยากร' : 'เพิ่มข้อมูลวิทยากรใหม่'}
            </h2>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="ปิดหน้าต่างแบบฟอร์ม"
            className="sk-btn-ivory inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#1E3B91] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleFormSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            {/* Google Sheet Direct Link & Antigravity Prompt Quick Bar */}
            <div className="sk-paper-inset mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span className="text-[0.84rem] font-semibold text-[#1E3B91]">
                    เชื่อมต่อ Google Sheet
                  </span>
                  {rowNumber && (
                    <span className="rounded-full border border-[#BBD0F7] bg-[#EEF4FF] px-2 py-0.5 font-mono text-[0.7rem] font-semibold text-[#1E3B91]">
                      แถวที่ {rowNumber}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[0.76rem] text-[#6E675A]">
                  เปิดดูหรือแก้ไขข้อมูลวิทยากรในไฟล์ Google Sheet โดยตรง
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={sheetRowUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sk-btn-ivory inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.78rem] font-semibold text-emerald-800"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span>{rowNumber ? `เปิดชีต (แถว ${rowNumber})` : 'เปิด Google Sheet'}</span>
                  <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-[0.84rem] font-medium text-[#21409A]">
                  ชื่อ-นามสกุล <strong className="text-[#E6007E]">*</strong>
                </span>
                <input
                  type="text"
                  required
                  maxLength={250}
                  value={values.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="เช่น ผศ.ดร.สมชาย ใจดี"
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[0.84rem] font-medium text-[#21409A]">
                  ตำแหน่งทางวิชาการ / ตำแหน่งงาน
                </span>
                <input
                  type="text"
                  maxLength={160}
                  value={values.academicRank}
                  onChange={(e) => updateField('academicRank', e.target.value)}
                  placeholder="เช่น ผู้ช่วยศาสตราจารย์ / อาจารย์"
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[0.84rem] font-medium text-[#21409A]">
                  คณะ / วิทยาลัย / หน่วยงาน <strong className="text-[#E6007E]">*</strong>
                </span>
                <input
                  type="text"
                  required
                  list="ubu-form-faculty-list"
                  maxLength={250}
                  value={values.faculty}
                  onChange={(e) => updateField('faculty', e.target.value)}
                  placeholder="เลือกหรือพิมพ์ชื่อคณะ / หน่วยงาน"
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[0.84rem] font-medium text-[#21409A]">
                  ภาควิชา / สาขาวิชา
                </span>
                <input
                  type="text"
                  maxLength={200}
                  value={values.department}
                  onChange={(e) => updateField('department', e.target.value)}
                  placeholder="ระบุภาควิชาหรือสาขาวิชา"
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-[0.84rem] font-medium text-[#21409A]">
                  หมวดวิทยากรหลัก <strong className="text-[#E6007E]">*</strong>
                </span>
                <input
                  type="text"
                  required
                  list="ubu-form-category-list"
                  maxLength={120}
                  value={values.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  placeholder="เลือกหรือระบุหมวดวิทยากรหลัก เช่น AI และดิจิทัล"
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-[0.84rem] font-medium text-[#21409A]">
                  ความเชี่ยวชาญ / สาขาที่สอน
                </span>
                <textarea
                  rows={3}
                  maxLength={3000}
                  value={values.expertise}
                  onChange={(e) => updateField('expertise', e.target.value)}
                  placeholder="ระบุความเชี่ยวชาญหรือหัวข้อที่สามารถบรรยายได้ (คั่นด้วยจุลภาค ,)"
                  className={textareaClass}
                />
              </label>

              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-[0.84rem] font-medium text-[#21409A]">
                  ผลงาน / ประวัติการเป็นวิทยากร
                </span>
                <textarea
                  rows={3}
                  maxLength={5000}
                  value={values.works}
                  onChange={(e) => updateField('works', e.target.value)}
                  placeholder="ระบุประวัติการเป็นวิทยากร บรรยาย อบรม หรือผลงานวิจัยเด่น"
                  className={textareaClass}
                />
                <small className="text-[0.76rem] text-slate-500">
                  คำสำคัญเช่น “วิทยากร”, “บรรยาย”, “อบรม”, “workshop” จะช่วยให้ระบบติดป้ายมีประวัติวิทยากรอัตโนมัติ
                </small>
              </label>

              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-[0.84rem] font-medium text-[#21409A]">วุฒิการศึกษา</span>
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={values.education}
                  onChange={(e) => updateField('education', e.target.value)}
                  placeholder="ระบุวุฒิการศึกษา (สามารถคั่นแต่ละระดับด้วยเครื่องหมาย ;)"
                  className={textareaClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[0.84rem] font-medium text-[#21409A]">อีเมลติดต่อ</span>
                <input
                  type="text"
                  maxLength={320}
                  value={values.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="name@ubu.ac.th"
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[0.84rem] font-medium text-[#21409A]">
                  เบอร์สำนักงาน / ภายใน
                </span>
                <input
                  type="tel"
                  maxLength={60}
                  value={values.officePhone}
                  onChange={(e) => updateField('officePhone', e.target.value)}
                  placeholder="เช่น 045-353000 ต่อ 1234"
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[0.84rem] font-medium text-[#21409A]">ลิงก์โปรไฟล์</span>
                <input
                  type="url"
                  maxLength={500}
                  value={values.profileUrl}
                  onChange={(e) => updateField('profileUrl', e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[0.84rem] font-medium text-[#21409A]">ลิงก์รูปโปรไฟล์</span>
                <input
                  type="url"
                  maxLength={500}
                  value={values.photoUrl}
                  onChange={(e) => updateField('photoUrl', e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </label>
            </div>

            <datalist id="ubu-form-faculty-list">
              {faculties.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
            <datalist id="ubu-form-category-list">
              {categories.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>

            {formError && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-[0.86rem] font-medium text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[#DED5C3] bg-gradient-to-b from-[#F8F3E7] to-[#EFE8D7] px-5 py-3.5 sm:px-6">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="sk-btn-ivory inline-flex min-h-[40px] items-center justify-center rounded-full px-5 py-2 text-[0.88rem] font-semibold disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="sk-btn-blue inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-5 py-2 text-[0.88rem] font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>กำลังบันทึก...</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>{mode === 'edit' ? 'บันทึกการแก้ไข' : 'เพิ่มวิทยากร'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
