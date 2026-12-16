import { RefreshCw } from 'lucide-react';

interface HeaderProps {
  totalCount: number;
  loading: boolean;
  onRefresh: () => void;
}

export function Header({ totalCount, loading, onRefresh }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 bg-white/95 shadow-[0_2px_12px_rgba(33,64,154,0.06)] backdrop-blur-md">
      {/* INCAS Royal Blue Top Institutional Strip */}
      <div className="bg-[#21409A] text-white">
        <div className="mx-auto flex w-full max-w-[1160px] flex-wrap items-center justify-between gap-2 px-6 py-1.5 text-[0.76rem] sm:px-10">
          <span className="font-medium tracking-wide text-white/95">
            ศูนย์นวัตกรรมบริการวิชาการ · มหาวิทยาลัยอุบลราชธานี
          </span>
          <span className="hidden text-white/80 sm:inline">
            UBU Expert Directory · ระบบค้นหาฐานข้อมูลวิทยากรและคณาจารย์
          </span>
        </div>
      </div>

      {/* Main White UBU Academy Navigation Bar */}
      <div className="border-b border-[#E5EBF5]">
        <div className="mx-auto flex min-h-[70px] w-full max-w-[1160px] flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-6 py-2.5 sm:flex-nowrap sm:px-10">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full border border-[#E5EBF5] bg-white p-1.5 shadow-[var(--ubu-shadow-sm)] sm:h-[50px] sm:w-[50px]">
              <img
                src="/assets/aistudio/OIP_3c4da936.webp"
                alt="ตราสัญลักษณ์ UBU Academy มหาวิทยาลัยอุบลราชธานี"
                className="block h-full w-full object-contain"
              />
            </span>

            <div className="flex min-w-0 flex-col">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[1.12rem] font-bold tracking-tight text-[#21409A] sm:text-[1.22rem]">
                  UBU
                </span>
                <span className="text-[1.12rem] font-bold tracking-tight text-[#E6007E] sm:text-[1.22rem]">
                  ACADEMY
                </span>
              </div>
              <span className="hidden truncate text-[0.77rem] leading-snug text-slate-500 sm:block">
                ฐานข้อมูลวิทยากรและคณาจารย์ มหาวิทยาลัยอุบลราชธานี
              </span>
            </div>

            <span
              aria-live="polite"
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-[#D6E2FF] bg-[#EEF3FF] px-3 py-1 text-[0.8rem] font-semibold tabular-nums text-[#21409A]"
            >
              {loading && totalCount === 0 ? '-- ราย' : `${totalCount.toLocaleString('th-TH')} ราย`}
            </span>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-[#21409A] px-5 py-2 text-[0.88rem] font-medium text-white shadow-xs transition-colors hover:bg-[#1A337D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21409A] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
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
