import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertTriangle, FiCheckCircle, FiInfo, FiX, FiXCircle } from 'react-icons/fi';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
  }, [removeToast]);

  const iconFor = (type) => {
    switch (type) {
      case 'success':
        return <FiCheckCircle className="text-success fs-5 flex-shrink-0 mt-1" />;
      case 'error':
        return <FiXCircle className="text-danger fs-5 flex-shrink-0 mt-1" />;
      case 'warning':
        return <FiAlertTriangle className="text-warning fs-5 flex-shrink-0 mt-1" />;
      default:
        return <FiInfo className="text-info fs-5 flex-shrink-0 mt-1" />;
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-stack">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`toast-item ${toast.type}`}
            >
              {iconFor(toast.type)}
              <div className="flex-grow-1 small lh-sm">{toast.message}</div>
              <button
                type="button"
                className="btn btn-sm p-0 text-secondary border-0 bg-transparent"
                onClick={() => removeToast(toast.id)}
                aria-label="Close notification"
              >
                <FiX />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
