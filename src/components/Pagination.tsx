import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function getPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = getPageNumbers(currentPage, totalPages);

  return (
    <nav
      aria-label="แบ่งหน้ารายชื่อวิทยากร"
      className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[0.88rem] text-slate-600 sm:gap-2.5"
    >
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#E5EBF5] bg-white px-4 py-1.5 text-[0.86rem] font-medium text-[#21409A] shadow-xs transition-colors hover:border-[#21409A] hover:bg-[#EEF3FF] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span>ก่อนหน้า</span>
      </button>

      {/* Desktop page numbers */}
      <div className="hidden items-center gap-1.5 sm:flex">
        {pages.map((page, index) =>
          page === 'ellipsis' ? (
            <span key={`ellipsis-${index}`} className="px-1.5 text-slate-400">
              …
            </span>
          ) : (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-current={page === currentPage ? 'page' : undefined}
              className={`min-h-[38px] min-w-[38px] rounded-full border px-2.5 text-[0.86rem] font-medium tabular-nums transition-colors ${
                page === currentPage
                  ? 'border-[#21409A] bg-[#21409A] text-white shadow-xs'
                  : 'border-[#E5EBF5] bg-white text-[#21409A] hover:border-[#21409A] hover:bg-[#EEF3FF]'
              }`}
            >
              {page.toLocaleString('th-TH')}
            </button>
          ),
        )}
      </div>

      {/* Mobile compact page label */}
      <span className="px-2 text-[0.86rem] font-medium tabular-nums text-[#21409A] sm:hidden">
        หน้า {currentPage.toLocaleString('th-TH')} / {totalPages.toLocaleString('th-TH')}
      </span>

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#E5EBF5] bg-white px-4 py-1.5 text-[0.86rem] font-medium text-[#21409A] shadow-xs transition-colors hover:border-[#21409A] hover:bg-[#EEF3FF] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <span>ถัดไป</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
