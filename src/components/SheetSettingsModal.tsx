import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  CloudUpload,
  Code2,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  Loader2,
  RotateCcw,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { isValidHttpUrl } from '../utils/expertUtils';
import {
  APPS_SCRIPT_DOPOST_SNIPPET,
  DEFAULT_API_URL,
  DEFAULT_SHEET_URL,
  SheetConfig,
  testAppsScriptApiUrl,
} from '../utils/storageSync';

interface SheetSettingsModalProps {
  open: boolean;
  config: SheetConfig;
  pendingLocalCount: number;
  syncingPending?: boolean;
  onClose: () => void;
  onSaveConfig: (nextConfig: SheetConfig) => void;
  onSyncPendingToSheet?: () => Promise<void>;
  onClearLocalOverrides: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function SheetSettingsModal({
  open,
  config,
  pendingLocalCount,
  syncingPending = false,
  onClose,
  onSaveConfig,
  onSyncPendingToSheet,
  onClearLocalOverrides,
  onToast,
}: SheetSettingsModalProps) {
  const [sheetUrl, setSheetUrl] = useState(config.sheetUrl);
  const [apiUrl, setApiUrl] = useState(config.apiUrl);
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [showSnippet, setShowSnippet] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useEffect(() => {
    if (open) {
      setSheetUrl(config.sheetUrl);
      setApiUrl(config.apiUrl);
      setError(null);
      setTestResult(null);
      setCopiedSnippet(false);
    }
  }, [open, config]);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  const handleTestApi = async () => {
    setTesting(true);
    setTestResult(null);
    setError(null);
    const result = await testAppsScriptApiUrl(apiUrl);
    setTestResult({ ok: result.ok, message: result.message });
    setTesting(false);
  };

  const handleResetDefaults = () => {
    setSheetUrl(DEFAULT_SHEET_URL);
    setApiUrl(DEFAULT_API_URL);
    setError(null);
    setTestResult(null);
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_DOPOST_SNIPPET);
      setCopiedSnippet(true);
      onToast('คัดลอกโค้ด doPost สำหรับ Apps Script แล้ว', 'success');
      window.setTimeout(() => setCopiedSnippet(false), 2500);
    } catch {
      onToast('ไม่สามารถคัดลอกโค้ดอัตโนมัติได้', 'error');
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanSheet = sheetUrl.trim();
    const cleanApi = apiUrl.trim();

    if (!isValidHttpUrl(cleanSheet)) {
      setError('ลิงก์เปิด Google Sheet ต้องขึ้นต้นด้วย https:// หรือ http://');
      return;
    }
    if (!isValidHttpUrl(cleanApi)) {
      setError('ลิงก์ Apps Script API ต้องขึ้นต้นด้วย https:// หรือ http://');
      return;
    }

    onSaveConfig({
      sheetUrl: cleanSheet,
      apiUrl: cleanApi,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ubu-sheet-settings-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 backdrop-blur-[4px] sm:items-center sm:p-5"
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="sk-paper-panel relative flex max-h-[92dvh] w-full max-w-[680px] flex-col overflow-hidden rounded-t-[22px] text-[#1F2633] shadow-[var(--ubu-shadow-lg)] sm:max-h-[calc(100dvh-40px)] sm:rounded-[22px]"
      >
        {/* INCAS Glossy Header Band */}
        <div className="ubu-incas-banner flex shrink-0 items-center justify-between gap-3 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <span className="block text-[0.68rem] font-bold tracking-[0.14em] text-white/95">
              DATA SOURCE · GOOGLE SHEETS & APPS SCRIPT
            </span>
            <h2
              id="ubu-sheet-settings-title"
              className="mt-0.5 truncate text-[1.12rem] font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)] sm:text-[1.18rem]"
            >
              ตั้งค่าลิงก์ Google Sheet และ API ดึงข้อมูล
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างตั้งค่า"
            className="sk-btn-ivory inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#1E3B91]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5 sm:px-6">
            {/* 1. Google Sheet Direct Link */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="ubu-setting-sheet-url"
                  className="flex items-center gap-1.5 text-[0.86rem] font-semibold text-[#21409A]"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>ลิงก์เปิดไฟล์ Google Sheet</span>
                </label>
                {isValidHttpUrl(sheetUrl) && (
                  <a
                    href={sheetUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[0.78rem] font-medium text-[#21409A] hover:text-[#E6007E] hover:underline"
                  >
                    <span>ทดสอบเปิดชีต</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
              <input
                id="ubu-setting-sheet-url"
                type="url"
                value={sheetUrl}
                onChange={(e) => {
                  setSheetUrl(e.target.value);
                  setError(null);
                }}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="sk-well-input min-h-[42px] w-full rounded-xl px-3.5 py-2 font-mono text-[0.82rem] text-[#1F2633] outline-none"
              />
              <small className="text-[0.76rem] text-[#6E675A]">
                ใช้สำหรับปุ่ม “เปิด Google Sheet” บนหน้าเว็บเพื่อเปิดดูหรือจัดการสเปรดชีตโดยตรง
              </small>
            </div>

            {/* 2. Apps Script Web App API URL */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="ubu-setting-api-url"
                  className="flex items-center gap-1.5 text-[0.86rem] font-semibold text-[#1E3B91]"
                >
                  <Link2 className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
                  <span>ลิงก์ Apps Script Web App API (GET / POST)</span>
                </label>
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestApi}
                  className="sk-btn-pearl inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.76rem] font-semibold disabled:opacity-50"
                >
                  {testing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>กำลังทดสอบ...</span>
                    </>
                  ) : (
                    <>
                      <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>ทดสอบเชื่อมต่อ API</span>
                    </>
                  )}
                </button>
              </div>
              <input
                id="ubu-setting-api-url"
                type="url"
                value={apiUrl}
                onChange={(e) => {
                  setApiUrl(e.target.value);
                  setError(null);
                  setTestResult(null);
                }}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="sk-well-input min-h-[42px] w-full rounded-xl px-3.5 py-2 font-mono text-[0.82rem] text-[#1F2633] outline-none"
              />
              <small className="text-[0.76rem] text-[#6E675A]">
                ใช้สำหรับดึงข้อมูลวิทยากรทั้งหมด (GET) และส่งคำสั่งเพิ่ม/แก้ไข/ลบวิทยากร (POST)
              </small>

              {testResult && (
                <div
                  className={`mt-1 flex items-center gap-2 rounded-xl border px-3 py-2 text-[0.82rem] font-medium ${
                    testResult.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>

            {/* 3. Browser Backup Status */}
            <div className="sk-paper-inset flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
              <div className="min-w-0">
                <p className="text-[0.84rem] font-semibold text-[#1E3B91]">
                  ข้อมูลสำรองในเบราว์เซอร์ (Local Backup)
                </p>
                <p className="text-[0.78rem] text-[#5D6470]">
                  {pendingLocalCount > 0
                    ? `มีรายการเพิ่ม/แก้ไข/ลบที่เก็บสำรองไว้ในเครื่องจำนวน ${pendingLocalCount} รายการ`
                    : 'ไม่มีรายการแก้ไขค้างในเครื่อง ข้อมูลทั้งหมดตรงกับ API ล่าสุด'}
                </p>
              </div>
              {pendingLocalCount > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {onSyncPendingToSheet && (
                    <button
                      type="button"
                      disabled={syncingPending}
                      onClick={() => void onSyncPendingToSheet()}
                      className="sk-btn-blue inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.78rem] font-semibold disabled:opacity-60"
                    >
                      {syncingPending ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>กำลังซิงค์...</span>
                        </>
                      ) : (
                        <>
                          <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>ซิงค์ขึ้น Google Sheet</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={syncingPending}
                    onClick={onClearLocalOverrides}
                    className="sk-btn-danger inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.78rem] font-semibold disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>ล้างข้อมูลสำรอง</span>
                  </button>
                </div>
              )}
            </div>

            {/* 4. Optional Copyable Apps Script doPost Helper */}
            <div className="sk-paper-inset rounded-2xl p-3.5">
              <button
                type="button"
                onClick={() => setShowSnippet((prev) => !prev)}
                aria-expanded={showSnippet}
                className="flex w-full items-center justify-between gap-2 text-left text-[0.84rem] font-semibold text-[#1E3B91]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Code2 className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
                  <span>โค้ด doPost(e) สำหรับวางเพิ่มใน Apps Script (เพื่อให้บันทึกตรงลงชีต)</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#6E675A] transition-transform ${
                    showSnippet ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {showSnippet && (
                <div className="mt-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.76rem] text-[#6E675A]">
                      วางฟังก์ชันนี้ในไฟล์ Code.gs แล้วกด Deploy เป็นเวอร์ชันใหม่ (สิทธิ์ Anyone)
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySnippet}
                      className="sk-btn-pink inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[0.75rem] font-medium"
                    >
                      {copiedSnippet ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>คัดลอกแล้ว</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>คัดลอกโค้ด</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="max-h-48 overflow-auto rounded-xl border border-slate-800 bg-slate-900 p-3 font-mono text-[0.73rem] leading-relaxed text-slate-100 shadow-inner">
                    <code>{APPS_SCRIPT_DOPOST_SNIPPET}</code>
                  </pre>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-[0.86rem] font-medium text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#DED5C3] bg-gradient-to-b from-[#F8F3E7] to-[#EFE8D7] px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="sk-btn-ivory inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.82rem] font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>คืนค่าเริ่มต้น</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="sk-btn-ivory inline-flex min-h-[40px] items-center justify-center rounded-full px-4 py-2 text-[0.88rem] font-semibold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="sk-btn-blue inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-5 py-2 text-[0.88rem] font-semibold"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>บันทึกและโหลดข้อมูล</span>
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
