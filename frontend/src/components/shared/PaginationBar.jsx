import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

export default function PaginationBar({
  totalItems = 0,
  currentPage = 1,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const pageNumbers = [];
  for (let i = 1; i <= totalPages; i += 1) {
    if (i === 1 || i === totalPages || Math.abs(i - safePage) <= 1) {
      pageNumbers.push(i);
    } else if (pageNumbers[pageNumbers.length - 1] !== '...') {
      pageNumbers.push('...');
    }
  }

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-3 border-top">
      <div className="text-muted" style={{ fontSize: 13 }}>
        Hiển thị <strong>{startItem}</strong> - <strong>{endItem}</strong> trong tổng số{' '}
        <strong>{totalItems}</strong>
      </div>

      <div className="d-flex align-items-center gap-2">
        <div className="d-flex align-items-center gap-1">
          <button
            type="button"
            className="btn btn-sm btn-light border"
            disabled={safePage <= 1}
            onClick={() => onPageChange?.(safePage - 1)}
            aria-label="Trang trước"
          >
            <FiChevronLeft />
          </button>

          {pageNumbers.map((page, index) =>
            page === '...' ? (
              <span key={`dots-${index}`} className="px-2 text-muted small">
                ...
              </span>
            ) : (
              <button
                key={page}
                type="button"
                className={`btn btn-sm ${
                  page === safePage ? 'btn-primary' : 'btn-light border text-secondary'
                }`}
                style={{ minWidth: 32 }}
                onClick={() => onPageChange?.(page)}
              >
                {page}
              </button>
            ),
          )}

          <button
            type="button"
            className="btn btn-sm btn-light border"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange?.(safePage + 1)}
            aria-label="Trang sau"
          >
            <FiChevronRight />
          </button>
        </div>

        {onPageSizeChange && (
          <select
            className="form-select form-select-sm"
            style={{ width: 'auto', fontSize: 12.5 }}
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
          >
            <option value={5}>5 / trang</option>
            <option value={10}>10 / trang</option>
            <option value={20}>20 / trang</option>
          </select>
        )}
      </div>
    </div>
  );
}
