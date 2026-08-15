import React from 'react';
import { AlertTriangle, CheckCircle, Info, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  if (!toast) return null;

  const styles = {
    success: { badge: 'cyber-badge-green', Icon: CheckCircle },
    error:   { badge: 'cyber-badge-pink',  Icon: AlertTriangle },
    info:    { badge: 'cyber-badge-cyan',  Icon: Info },
  };

  const s = styles[toast.type] || styles.info;
  const Icon = s.Icon;

  return (
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-50">
      <div className={`cyber-badge ${s.badge} py-3 px-5 flex items-center gap-3 text-sm shadow-lg`}>
        <Icon size={18} />
        <span role={toast.type === 'error' ? 'alert' : 'status'} className="font-medium">{toast.message}</span>
        <button aria-label="Dismiss notice" onClick={onClose} className="ml-2 p-1 hover:opacity-75">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
