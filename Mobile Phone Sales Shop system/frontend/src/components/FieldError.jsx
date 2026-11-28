import React from 'react';
import { AlertCircle } from 'lucide-react';

/**
 * Unified inline validation error message component used across all forms
 */
export default function FieldError({ message }) {
  if (!message) return null;

  return (
    <div className="field-error-msg" role="alert">
      <AlertCircle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
      <span>{message}</span>
    </div>
  );
}
