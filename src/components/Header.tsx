import { RefreshCw } from 'lucide-react';
import { ManagementActionBar } from './ManagementActionBar';

interface HeaderProps {
  totalCount: number;
  filteredCount: number;
  sheetUrl: string;
  pendingLocalCount: number;
  loading: boolean;
  onRefresh: () => void;
  onGoHome: () => void;
  onOpenAdd: () => void;
  onExportExcel: (scope: 'filtered' | 'all') => void;
  onOpenSettings: () => void;
}

export function Header({
  totalCount,
  filteredCount,
  sheetUrl,
  pendingLocalCount,
  loading,
  onRefresh,
  onGoHome,
  onOpenAdd,
  onExportExcel,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-50">
      {/* INCAS Glossy Royal Blue Top Institutional Strip */}
      <div className="sk-top-strip text-white">
        <div className="mx-auto flex w-full max-w-[1160px] flex-wrap items-center justify-between gap-2 px-6 py-1.5 text-[0.76rem] sm:px-10">
          <span className="font-medium tracking-wide text-white/95 drop-shadow-[0_-1px_0_rgba(12,24,64,0.45)]">
            ศูนย์นวัตกรรมบริการวิชาการ · มหาวิทยาลัยอุบลราชธานี
          </span>
          <span className="hidden text-white/85 sm:inline">
            UBU Expert Directory · ระบบค้นหาฐานข้อมูลวิทยากรและคณาจารย์
          </span>
        </div>
      </div>

      {/* Main Warm Ivory Beveled INCAS UBU Navigation Bar */}
      <div className="sk-header-bar">
        <div className="mx-auto flex min-h-[72px] w-full max-w-[1160px] flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-6 py-2.5 sm:flex-nowrap sm:px-10">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              title="กลับสู่หน้าหลัก"
              aria-label="กลับสู่หน้าหลัก INCAS UBU"
              className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-xl text-left transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21409A]"
            >
              <span className="sk-logo-plaque inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-xl p-1 transition-transform group-hover:scale-[1.03] group-active:scale-[0.98] sm:h-[54px] sm:w-[54px]">
                <img
                  src="/assets/aistudio/________________1_7bb6e962.png"
                  alt="ตราสัญลักษณ์ INCAS UBU มหาวิทยาลัยอุบลราชธานี"
                  className="block h-full w-full object-contain"
                />
              </span>

              <div className="flex min-w-0 flex-col">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[1.15rem] font-bold tracking-tight text-[#1E3B91] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)] sm:text-[1.26rem]">
                    INCAS
                  </span>
                  <span className="text-[1.15rem] font-bold tracking-tight text-[#D80075] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)] sm:text-[1.26rem]">
                    UBU
                  </span>
                </div>
                <span className="hidden truncate text-[0.77rem] leading-snug text-[#5D6470] sm:block">
                  ฐานข้อมูลวิทยากรและคณาจารย์ มหาวิทยาลัยอุบลราชธานี
                </span>
              </div>
            </button>

            <span
              aria-live="polite"
              className="sk-paper-inset inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1 text-[0.78rem] font-semibold tabular-nums text-[#21409A]"
            >
              {loading && totalCount === 0 ? '-- ราย' : `${totalCount.toLocaleString('th-TH')} ราย`}
            </span>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            <ManagementActionBar
              totalCount={totalCount}
              filteredCount={filteredCount}
              sheetUrl={sheetUrl}
              pendingLocalCount={pendingLocalCount}
              loading={loading}
              onOpenAdd={onOpenAdd}
              onExportExcel={onExportExcel}
              onOpenSettings={onOpenSettings}
            />

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="sk-btn-blue inline-flex min-h-[38px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-[0.85rem] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21409A] disabled:cursor-not-allowed disabled:opacity-60 sm:px-5"
            >
              <RefreshCw className={`h-4 w-4 shrink-0 ${loading ? 'animate-spin' : ''}`} />
              <span>รีเฟรชข้อมูล</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
