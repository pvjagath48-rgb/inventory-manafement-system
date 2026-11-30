import React from 'react';
import { motion } from 'framer-motion';
import { FiAlertTriangle, FiBox, FiChevronLeft, FiChevronRight, FiSearch, FiX } from 'react-icons/fi';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <motion.div
      className="page-header d-flex justify-content-between align-items-end flex-wrap gap-3"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <div>
        <h2 className="mb-1">{title}</h2>
        {subtitle && <p className="text-secondary mb-0">{subtitle}</p>}
      </div>
      {actions && <div className="d-flex gap-2 flex-wrap">{actions}</div>}
    </motion.div>
  );
}

export function LoadingBox({ text = 'Loading...' }) {
  return (
    <div className="erp-card p-5 text-center">
      <span className="spinner-border text-primary me-2" />
      <span className="text-secondary">{text}</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="alert alert-danger d-flex align-items-center justify-content-between">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = 'No records found', text = 'Create a new record or adjust your filters.' }) {
  return (
    <div className="empty-state py-5">
      <FiSearch />
      <h5>{title}</h5>
      <p>{text}</p>
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, color = 'primary', note }) {
  return (
    <div className="stat-card">
      <div className="d-flex justify-content-between align-items-start gap-2">
        <div className="min-w-0">
          <div className="stat-label">{label}</div>
          <div className="stat-value tabular-nums">{value}</div>
          {note && <div className="stat-note small mt-1">{note}</div>}
        </div>
        {Icon && (
          <div className={`stat-icon-box text-${color} bg-${color}-soft`}>
            <Icon />
          </div>
        )}
      </div>
    </div>
  );
}

export function Modal({ open, title, children, onClose, size = '' }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop-custom" onClick={onClose}>
      <div className={`modal-panel ${size}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-panel-header">
          <h5 className="mb-0">{title}</h5>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close">
            <FiX />
          </button>
        </div>
        <div className="modal-panel-body">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title = 'Confirm action',
  message,
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
  busy = false,
  onCancel,
  onConfirm
}) {
  if (!open) return null;
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <div className="d-flex align-items-start gap-3 mb-4">
        <div className="stat-icon-box text-warning flex-shrink-0">
          <FiAlertTriangle />
        </div>
        <p className="mb-0 pt-1 text-secondary">{message}</p>
      </div>
      <div className="d-flex justify-content-end gap-2">
        <button type="button" className="btn btn-light" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button
          type="button"
          className={`btn btn-${confirmVariant}`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? 'Processing...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search...' }) {
  return (
    <div className="search-box">
      <FiSearch />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function PaginationBar({ page = 0, totalPages = 0, totalElements = 0, onPageChange }) {
  if (!totalPages || totalPages <= 1) {
    return totalElements > 0 ? (
      <div className="d-flex justify-content-between align-items-center mt-3 small text-secondary">
        <span>Showing {totalElements} record{totalElements === 1 ? '' : 's'}</span>
      </div>
    ) : null;
  }

  return (
    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3 pt-3 border-top border-secondary border-opacity-10">
      <span className="small text-secondary">
        Page {page + 1} of {totalPages} ({totalElements} total)
      </span>
      <div className="d-flex gap-1">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
        >
          <FiChevronLeft /> Prev
        </button>
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
        >
          Next <FiChevronRight />
        </button>
      </div>
    </div>
  );
}

export function ProductThumb({ src, alt }) {
  const [failed, setFailed] = React.useState(false);
  if (!src || failed) {
    return (
      <div className="product-thumb-fallback">
        <FiBox />
      </div>
    );
  }
  return <img src={src} alt={alt} className="product-thumb" onError={() => setFailed(true)} />;
}

export function StockBadge({ status }) {
  const cls =
    status === 'OUT_OF_STOCK'
      ? 'bg-danger'
      : status === 'LOW_STOCK'
        ? 'bg-warning text-dark'
        : 'bg-success';
  return <span className={`badge ${cls}`}>{(status || 'IN_STOCK').replaceAll('_', ' ')}</span>;
}
