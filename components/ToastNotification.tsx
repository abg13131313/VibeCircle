/**
 * Global Toast Notification System
 *
 * Usage from anywhere in the app:
 *   window.dispatchEvent(new CustomEvent('app:toast', {
 *     detail: { type: 'success' | 'error' | 'info' | 'warning', message: '...' }
 *   }));
 */

import React, { useState, useEffect, useCallback } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

const TOAST_DURATION = 4500; // ms before auto-dismiss

const TOAST_STYLES: Record<ToastType, { bg: string; border: string; icon: string; iconColor: string }> = {
  success: { bg: '#F0FDF4', border: '#86EFAC', icon: '✓', iconColor: '#16A34A' },
  error:   { bg: '#FEF2F2', border: '#FCA5A5', icon: '✕', iconColor: '#DC2626' },
  warning: { bg: '#FFFBEB', border: '#FCD34D', icon: '!', iconColor: '#D97706' },
  info:    { bg: '#EFF6FF', border: '#93C5FD', icon: 'i', iconColor: '#2563EB' },
};

const ToastNotification: React.FC = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: ToastType, message: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, TOAST_DURATION);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { type: ToastType; message: string };
      if (detail?.type && detail?.message) {
        addToast(detail.type, detail.message);
      }
    };
    window.addEventListener('app:toast', handler);
    return () => window.removeEventListener('app:toast', handler);
  }, [addToast]);

  if (toasts.length === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      pointerEvents: 'none',
    }}>
      {toasts.map(toast => {
        const style = TOAST_STYLES[toast.type];
        return (
          <div
            key={toast.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              background: style.bg,
              border: `1.5px solid ${style.border}`,
              borderRadius: '10px',
              padding: '12px 16px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
              maxWidth: '360px',
              pointerEvents: 'all',
              animation: 'slideInRight 0.25s ease',
            }}
          >
            <span style={{
              width: '22px',
              height: '22px',
              borderRadius: '50%',
              background: style.iconColor,
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: '800',
              fontSize: '12px',
              flexShrink: 0,
            }}>{style.icon}</span>
            <span style={{ flex: 1, fontSize: '13px', fontWeight: '600', color: '#1F2937', lineHeight: 1.4 }}>
              {toast.message}
            </span>
            <button
              onClick={() => removeToast(toast.id)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#9CA3AF',
                fontSize: '16px',
                padding: '0 2px',
                lineHeight: 1,
                flexShrink: 0,
              }}
            >×</button>
          </div>
        );
      })}
      <style>{`
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(32px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
};

/** Helper to fire a toast from anywhere */
export const showToast = (type: ToastType, message: string) => {
  window.dispatchEvent(new CustomEvent('app:toast', { detail: { type, message } }));
};

export default ToastNotification;
