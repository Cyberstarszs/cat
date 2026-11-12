import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
  className?: string;
}

export function getPaginationPages(currentPage: number, totalPages: number): (number | '...')[] {
  if (totalPages <= 7) {
    return Array.from({ length: Math.max(1, totalPages) }, (_, i) => i + 1);
  }

  const pages: (number | '...')[] = [1];
  if (currentPage > 3) {
    pages.push('...');
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (currentPage < totalPages - 2) {
    pages.push('...');
  }
  pages.push(totalPages);
  return pages;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  itemLabel = 'data',
  className = '',
}) => {
  if (totalItems <= 0) return null;

  const validTotalPages = Math.max(1, totalPages);
  const fromIndex = (currentPage - 1) * pageSize + 1;
  const toIndex = Math.min(totalItems, currentPage * pageSize);
  const pageNumbers = getPaginationPages(currentPage, validTotalPages);

  return (
    <div
      className={`px-6 py-4 bg-[#faf9fc] border-t border-[#e6e1eb] flex flex-col sm:flex-row items-center justify-between gap-4 ${className}`}
    >
      <div className="flex items-center gap-3 text-xs text-[#595562]">
        <span>
          Menampilkan <span className="font-semibold text-[#24212b]">{fromIndex}</span> -{' '}
          <span className="font-semibold text-[#24212b]">{toIndex}</span> dari{' '}
          <span className="font-semibold text-[#24212b]">{totalItems}</span> {itemLabel}
        </span>

        {onPageSizeChange && (
          <div className="flex items-center gap-1.5 ml-2 pl-3 border-l border-[#e6e1eb]">
            <span>Baris:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="text-xs bg-white border border-[#e6e1eb] rounded px-1.5 py-0.5 text-[#24212b] outline-none font-semibold cursor-pointer"
              title="Jumlah baris per halaman"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        {/* First Page */}
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage <= 1}
          className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-[#f6f2fa] hover:text-[#583682] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          title="Halaman Pertama"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>

        {/* Previous Page */}
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-[#f6f2fa] hover:text-[#583682] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          title="Halaman Sebelumnya"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Page Numbers */}
        {pageNumbers.map((pNum, idx) => {
          if (pNum === '...') {
            return (
              <span key={`ellipsis-${idx}`} className="px-2 py-1 text-xs text-gray-400 font-semibold select-none">
                ...
              </span>
            );
          }

          const isCurrent = pNum === currentPage;
          return (
            <button
              key={`page-${pNum}`}
              type="button"
              onClick={() => onPageChange(Number(pNum))}
              className={`min-w-[32px] h-[32px] px-2 rounded text-xs font-bold transition cursor-pointer ${
                isCurrent
                  ? 'bg-[#583682] text-white shadow-xs'
                  : 'border border-[#e6e1eb] bg-white text-[#595562] hover:bg-[#eae2f5]/50 hover:text-[#583682]'
              }`}
            >
              {pNum}
            </button>
          );
        })}

        {/* Next Page */}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(validTotalPages, currentPage + 1))}
          disabled={currentPage >= validTotalPages}
          className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-[#f6f2fa] hover:text-[#583682] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          title="Halaman Berikutnya"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Last Page */}
        <button
          type="button"
          onClick={() => onPageChange(validTotalPages)}
          disabled={currentPage >= validTotalPages}
          className="p-1.5 rounded border border-[#e6e1eb] bg-white text-[#595562] hover:bg-[#f6f2fa] hover:text-[#583682] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          title="Halaman Terakhir"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
