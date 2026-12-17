import {
  ChevronDown,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  Settings2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isValidHttpUrl } from '../utils/expertUtils';

export interface ManagementActionBarProps {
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
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const validSheetUrl = isValidHttpUrl(sheetUrl) ? sheetUrl.trim() : null;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-controls="ubu-header-management-popover"
        className={`inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] px-4 py-2 text-[0.86rem] font-semibold shadow-xs transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21409A] ${
          menuOpen
            ? 'border-[#21409A] bg-[#D8E5FF] text-[#1A337D]'
            : 'border-[#9BB4F0] bg-[#E8EFFE] text-[#21409A] hover:border-[#21409A] hover:bg-[#DCE7FF]'
        }`}
      >
        <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>จัดการข้อมูล</span>
        {pendingLocalCount > 0 && (
          <span
            title={`มีข้อมูลสำรองในเบราว์เซอร์ ${pendingLocalCount} รายการ`}
            className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E6007E] px-1.5 text-[0.72rem] font-bold tabular-nums text-white"
          >
            {pendingLocalCount}
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
            menuOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {menuOpen && (
        <div
          id="ubu-header-management-popover"
          role="menu"
          aria-label="เมนูเครื่องมือจัดการฐานข้อมูล"
          className="absolute right-0 z-50 mt-2.5 w-[min(300px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#E5EBF5] bg-white p-2 shadow-[var(--ubu-shadow-lg)]"
        >
          {/* Group 1: Manage Experts */}
          <div className="px-2.5 pb-1.5 pt-1 text-[0.74rem] font-semibold text-slate-400">
            จัดการรายชื่อวิทยากร
          </div>
          <button
            type="button"
            role="menuitem"
            disabled={loading}
            onClick={() => {
              setMenuOpen(false);
              onOpenAdd();
            }}
            className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl bg-[#EEF3FF] px-3 py-2 text-left text-[0.87rem] font-semibold text-[#21409A] transition-colors hover:bg-[#21409A] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>เพิ่มวิทยากรใหม่</span>
          </button>

          {/* Group 2: Excel Export */}
          <div className="my-2 border-t border-[#E5EBF5]" />
          <div className="px-2.5 pb-1 text-[0.74rem] font-semibold text-slate-400">
            ส่งออกไฟล์ Excel (.xlsx)
          </div>
          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              role="menuitem"
              disabled={loading || filteredCount === 0}
              onClick={() => {
                setMenuOpen(false);
                onExportExcel('filtered');
              }}
              className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[0.85rem] font-medium text-slate-700 transition-colors hover:bg-[#EEF3FF] hover:text-[#21409A] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span className="inline-flex min-w-0 items-center gap-2">
                <Download className="h-4 w-4 shrink-0 text-[#21409A]" aria-hidden="true" />
                <span className="truncate">เฉพาะผลลัพธ์ที่กรองอยู่</span>
              </span>
              <span className="shrink-0 text-[0.78rem] font-semibold tabular-nums text-[#E6007E]">
                {filteredCount.toLocaleString('th-TH')} ราย
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={loading || totalCount === 0}
              onClick={() => {
                setMenuOpen(false);
                onExportExcel('all');
              }}
              className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[0.85rem] font-medium text-slate-700 transition-colors hover:bg-[#EEF3FF] hover:text-[#21409A] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span className="inline-flex min-w-0 items-center gap-2">
                <Download className="h-4 w-4 shrink-0 text-[#21409A]" aria-hidden="true" />
                <span className="truncate">ข้อมูลวิทยากรทั้งหมด</span>
              </span>
              <span className="shrink-0 text-[0.78rem] font-semibold tabular-nums text-[#21409A]">
                {totalCount.toLocaleString('th-TH')} ราย
              </span>
            </button>
          </div>

          {/* Group 3: Google Sheet & Settings */}
          <div className="my-2 border-t border-[#E5EBF5]" />
          <div className="px-2.5 pb-1 text-[0.74rem] font-semibold text-slate-400">
            การเชื่อมต่อ Google Sheet
          </div>
          <div className="flex flex-col gap-0.5">
            {validSheetUrl && (
              <a
                role="menuitem"
                href={validSheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[0.85rem] font-medium text-slate-700 transition-colors hover:bg-[#EEF3FF] hover:text-[#21409A]"
              >
                <span className="inline-flex min-w-0 items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span className="truncate">เปิด Google Sheet</span>
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onOpenSettings();
              }}
              className="flex min-h-[40px] w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[0.85rem] font-medium text-slate-700 transition-colors hover:bg-[#FDF0F7] hover:text-[#E6007E]"
            >
              <Settings2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>ตั้งค่าลิงก์ชีตและ API</span>
            </button>
          </div>

          {/* Optional Local Backup Notice */}
          {pendingLocalCount > 0 && (
            <>
              <div className="my-2 border-t border-[#E5EBF5]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSettings();
                }}
                className="flex w-full items-center justify-between gap-2 rounded-xl bg-[#FDF0F7] px-3 py-2 text-left text-[0.78rem] font-medium text-[#E6007E] transition-colors hover:bg-[#FCE2F0]"
              >
                <span>บันทึกสำรองในเครื่อง {pendingLocalCount} รายการ</span>
                <span className="shrink-0 underline">จัดการ</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
