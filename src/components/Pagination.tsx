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
      className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[0.88rem] text-[#5D6470] sm:gap-2.5"
    >
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="sk-btn-ivory inline-flex min-h-[38px] items-center gap-1 rounded-full px-4 py-1.5 text-[0.86rem] font-semibold text-[#1E3B91] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span>ก่อนหน้า</span>
      </button>

      {/* Desktop page numbers */}
      <div className="hidden items-center gap-1.5 sm:flex">
        {pages.map((page, index) =>
          page === 'ellipsis' ? (
            <span key={`ellipsis-${index}`} className="px-1.5 text-[#8A8273]">
              …
            </span>
          ) : (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-current={page === currentPage ? 'page' : undefined}
              className={`min-h-[38px] min-w-[38px] rounded-full px-2.5 text-[0.86rem] font-semibold tabular-nums ${
                page === currentPage ? 'sk-btn-blue' : 'sk-btn-ivory text-[#1E3B91]'
              }`}
            >
              {page.toLocaleString('th-TH')}
            </button>
          ),
        )}
      </div>

      {/* Mobile compact page label */}
      <span className="sk-paper-inset rounded-full px-3 py-1 text-[0.84rem] font-semibold tabular-nums text-[#1E3B91] sm:hidden">
        หน้า {currentPage.toLocaleString('th-TH')} / {totalPages.toLocaleString('th-TH')}
      </span>

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="sk-btn-ivory inline-flex min-h-[38px] items-center gap-1 rounded-full px-4 py-1.5 text-[0.86rem] font-semibold text-[#1E3B91] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <span>ถัดไป</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
