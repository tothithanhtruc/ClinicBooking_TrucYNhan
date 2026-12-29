import { useEffect } from 'react';
import { FiX } from 'react-icons/fi';

export default function AdminModal({
  open,
  title,
  size = 'md',
  onClose,
  footer,
  children,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const dialogClass =
    size === 'lg' ? 'modal-lg' : size === 'xl' ? 'modal-xl' : '';

  return (
    <>
      <div
        className="modal fade show d-block"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)' }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose?.();
        }}
      >
        <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${dialogClass}`}>
          <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 14 }}>
            <div className="modal-header border-bottom px-4 py-3">
              <h5 className="modal-title fw-bold fs-6 mb-0">{title}</h5>
              <button
                type="button"
                className="admin-action-btn"
                onClick={onClose}
                aria-label="Đóng"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="modal-body px-4 py-3">{children}</div>

            {footer && (
              <div className="modal-footer border-top px-4 py-3 bg-light bg-opacity-50">
                {footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
