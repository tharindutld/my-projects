import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

/**
 * Centered ToastAlert Modal component for feedback messages
 * Rendered via portal to document.body so ancestor transforms never break viewport centering
 */
export default function ToastAlert({ type = 'error', message, onClose, duration = 4000 }) {
  useEffect(() => {
    if (!message || !onClose) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, onClose, duration]);

  if (!message) return null;

  const isSuccess = type === 'success';

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        background: 'rgba(5, 10, 25, 0.5)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        animation: 'backdropFadeIn 0.2s ease-out forwards'
      }}
    >
      {/* Compact Centered Modal Card */}
      <div
        role="alert"
        onClick={(e) => e.stopPropagation()}
        className="toast-floating-alert"
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          padding: '20px 24px',
          borderRadius: '18px',
          background: isSuccess
            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.98) 0%, rgba(20, 83, 45, 0.98) 100%)'
            : 'linear-gradient(135deg, rgba(15, 23, 42, 0.98) 0%, rgba(127, 29, 29, 0.98) 100%)',
          border: isSuccess ? '1.5px solid rgba(34, 197, 94, 0.7)' : '1.5px solid rgba(239, 68, 68, 0.7)',
          color: isSuccess ? '#4ade80' : '#f87171',
          boxShadow: isSuccess
            ? '0 20px 45px rgba(34, 197, 94, 0.3), 0 0 24px rgba(0, 0, 0, 0.75)'
            : '0 20px 45px rgba(239, 68, 68, 0.3), 0 0 24px rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          maxWidth: '340px',
          width: '100%',
          textAlign: 'center',
          animation: 'toastPopIn 0.22s ease-out forwards'
        }}
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alert"
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: 'none',
              borderRadius: '50%',
              color: '#cbd5e1',
              cursor: 'pointer',
              width: '26px',
              height: '26px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={14} />
          </button>
        )}

        <div
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            display: 'inline-flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: isSuccess ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)'
          }}
        >
          {isSuccess ? (
            <CheckCircle2 size={24} style={{ color: '#4ade80' }} />
          ) : (
            <AlertCircle size={24} style={{ color: '#f87171' }} />
          )}
        </div>

        <div>
          <h5
            style={{
              color: isSuccess ? '#4ade80' : '#f87171',
              fontSize: '15.5px',
              fontWeight: '700',
              margin: '0 0 4px 0'
            }}
          >
            {isSuccess ? 'Success' : 'Attention'}
          </h5>
          <p style={{ color: '#f8fafc', fontSize: '13.5px', lineHeight: '1.45', margin: 0 }}>
            {message}
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
