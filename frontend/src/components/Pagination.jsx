import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({
    pagination,
    onPageChange,
    onPageSizeChange,
    loading = false,
}) {
    if (!pagination || pagination.totalRecords === 0) return null;

    const { currentPage, totalPages, totalRecords, pageSize } = pagination;
    const start = (currentPage - 1) * pageSize + 1;
    const end = Math.min(currentPage * pageSize, totalRecords);

    return (
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-3.5 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
                <span>
                    Showing <strong className="font-semibold text-slate-900">{start}–{end}</strong> of{" "}
                    <strong className="font-semibold text-slate-900">{totalRecords}</strong> records
                </span>
                {onPageSizeChange && (
                    <select
                        value={pageSize}
                        onChange={(e) => onPageSizeChange(Number(e.target.value))}
                        disabled={loading}
                        aria-label="Rows per page"
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none focus:border-indigo-500"
                    >
                        <option value={5}>5 / page</option>
                        <option value={10}>10 / page</option>
                        <option value={20}>20 / page</option>
                    </select>
                )}
            </div>

            <div className="flex items-center gap-2">
                <span className="mr-1 text-xs text-slate-500">
                    Page {currentPage} of {totalPages}
                </span>
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={loading || currentPage <= 1}
                    aria-label="Previous page"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                </button>
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={loading || currentPage >= totalPages}
                    aria-label="Next page"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                </button>
            </div>
        </div>
    );
}
