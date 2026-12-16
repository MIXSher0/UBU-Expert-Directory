import {
  ChevronDown,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  Settings2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isValidHttpUrl } from '../utils/expertUtils';

interface ManagementActionBarProps {
  totalCount: number;
  filteredCount: number;
  sheetUrl: string;
  pendingLocalCount: number;
  loading: boolean;
  onOpenAdd: () => void;
  onExportExcel: (scope: 'filtered' | 'all') => void;
  onOpenSettings: () => void;
}

export function ManagementActionBar({
  totalCount,
  filteredCount,
  sheetUrl,
  pendingLocalCount,
  loading,
  onOpenAdd,
  onExportExcel,
  onOpenSettings,
}: ManagementActionBarProps) {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!exportMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExportMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen]);

  const validSheetUrl = isValidHttpUrl(sheetUrl) ? sheetUrl.trim() : null;

  return (
    <section
      aria-label="แถบเครื่องมือจัดการข้อมูลและส่งออก"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5EBF5] bg-white px-4 py-3 shadow-[var(--ubu-shadow-sm)] sm:px-5"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2.5">
        <span className="text-[0.88rem] font-semibold text-[#21409A]">
          เครื่องมือจัดการฐานข้อมูล
        </span>

        {pendingLocalCount > 0 && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F9C2E0] bg-[#FDF0F7] px-2.5 py-0.5 text-[0.75rem] font-medium text-[#E6007E] transition-colors hover:bg-[#E6007E] hover:text-white"
          >
            <span>บันทึกสำรองในเครื่อง {pendingLocalCount} รายการ</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* 1. Add Expert */}
        <button
          type="button"
          onClick={onOpenAdd}
          disabled={loading}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#21409A] px-4 py-2 text-[0.86rem] font-medium text-white shadow-xs transition-colors hover:bg-[#1A337D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21409A] disabled:cursor-not-allowed disabled:opacity-55"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>เพิ่มวิทยากร</span>
        </button>

        {/* 2. Export Excel (.xlsx) Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setExportMenuOpen((prev) => !prev)}
            disabled={loading || totalCount === 0}
            aria-expanded={exportMenuOpen}
            aria-haspopup="menu"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#D6E2FF] bg-[#EEF3FF] px-4 py-2 text-[0.86rem] font-medium text-[#21409A] transition-colors hover:border-[#21409A] hover:bg-[#DCE7FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21409A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>ส่งออก Excel (.xlsx)</span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                exportMenuOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {exportMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-2xl border border-[#E5EBF5] bg-white p-1.5 shadow-[var(--ubu-shadow-lg)]"
            >
              <button
                type="button"
                role="menuitem"
                disabled={filteredCount === 0}
                onClick={() => {
                  setExportMenuOpen(false);
                  onExportExcel('filtered');
                }}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[0.85rem] text-slate-800 transition-colors hover:bg-[#EEF3FF] hover:text-[#21409A] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span className="font-medium">เฉพาะผลลัพธ์ที่กรองอยู่</span>
                <span className="rounded-full bg-[#FDF0F7] px-2 py-0.5 text-[0.73rem] font-semibold tabular-nums text-[#E6007E]">
                  {filteredCount.toLocaleString('th-TH')}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={totalCount === 0}
                onClick={() => {
                  setExportMenuOpen(false);
                  onExportExcel('all');
                }}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[0.85rem] text-slate-800 transition-colors hover:bg-[#EEF3FF] hover:text-[#21409A] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span className="font-medium">ข้อมูลวิทยากรทั้งหมด</span>
                <span className="rounded-full bg-[#EEF3FF] px-2 py-0.5 text-[0.73rem] font-semibold tabular-nums text-[#21409A]">
                  {totalCount.toLocaleString('th-TH')}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* 3. Open Google Sheet Direct Link */}
        {validSheetUrl && (
          <a
            href={validSheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E5EBF5] bg-white px-4 py-2 text-[0.86rem] font-medium text-slate-700 transition-colors hover:border-[#21409A] hover:bg-[#F8FAFC] hover:text-[#21409A]"
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>เปิด Google Sheet</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          </a>
        )}

        {/* 4. Configure Google Sheet & Apps Script API URLs */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E5EBF5] bg-white px-4 py-2 text-[0.86rem] font-medium text-slate-700 transition-colors hover:border-[#E6007E] hover:bg-[#FDF0F7] hover:text-[#E6007E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21409A]"
        >
          <Settings2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>ตั้งค่าลิงก์ชีต</span>
        </button>
      </div>
    </section>
  );
}
