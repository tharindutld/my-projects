import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  Mail,
  Phone,
  Lock,
  ArrowLeft,
  ShieldAlert,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ToastAlert from '../components/ToastAlert';
import FieldError from '../components/FieldError';

export default function LostPassword() {
  const location = useLocation();
  const { API_URL } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const isStaffPortal = searchParams.get('staff') === 'true';

  // Fields
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Validation & Status
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [toast, setToast] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setFieldErrors({});
    setError('');
    setSuccess('');
    setToast({ type: '', message: '' });
  }, [isStaffPortal]);

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (error) setError('');
  };

  const validateForm = () => {
    const errors = {};
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const minLength = isStaffPortal ? 6 : 8;

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!trimmedPhone) {
      errors.phone = 'Registered mobile number is required.';
    } else if (!/^0[0-9]{9}$/.test(trimmedPhone)) {
      errors.phone = 'Mobile number must be exactly 10 digits starting with 0.';
    }

    if (!newPassword) {
      errors.newPassword = 'New password is required.';
    } else if (newPassword.length < minLength) {
      errors.newPassword = `Password must be at least ${minLength} characters long.`;
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your new password.';
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'New passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) {
      setToast({ type: 'error', message: 'Please fix the highlighted errors in the form.' });
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isStaffPortal ? 'recover/staff' : 'recover/customer';
      const res = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim(),
          phone: phone.trim(),
          newPassword
        })
      });
      const data = await res.json();
      if (res.ok) {
        const msg = data.message || 'Password reset successfully! You can now sign in.';
        setSuccess(msg);
        setToast({ type: 'success', message: msg });
        setEmail('');
        setPhone('');
        setNewPassword('');
        setConfirmPassword('');
        setFieldErrors({});
      } else {
        const errMsg = data.message || 'Failed to reset password.';
        setError(errMsg);
        setToast({ type: 'error', message: errMsg });
      }
    } catch (err) {
      const errMsg = 'Failed to reach password recovery system.';
      setError(errMsg);
      setToast({ type: 'error', message: errMsg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="container animate-fade-in"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '70vh',
        padding: '40px 20px'
      }}
    >
      {toast.message && (
        <ToastAlert
          type={toast.type}
          message={toast.message}
          onClose={() => setToast({ type: '', message: '' })}
        />
      )}

      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '470px',
          padding: '40px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px'
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center' }}>
          <span
            style={{
              fontSize: '11.5px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              color: isStaffPortal ? '#38bdf8' : '#818cf8',
              background: isStaffPortal ? 'rgba(56, 189, 248, 0.14)' : 'rgba(99, 102, 241, 0.15)',
              border: isStaffPortal
                ? '1px solid rgba(56, 189, 248, 0.3)'
                : '1px solid rgba(99, 102, 241, 0.3)',
              padding: '4px 12px',
              borderRadius: '20px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              marginBottom: '12px'
            }}
          >
            <KeyRound size={14} />
            {isStaffPortal ? 'Staff Account Recovery' : 'Customer Account Recovery'}
          </span>

          <h2 style={{ fontSize: '28px', fontWeight: '800', margin: 0 }}>Reset Password</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '6px', marginBottom: 0 }}>
            Verify your registered email and mobile number to set a new password
          </p>
        </div>

        {/* Content */}
        {success ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'center' }}>
            <div className="form-status-banner form-status-success" style={{ justifyContent: 'center' }}>
              <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
              <span>{success}</span>
            </div>
            <Link
              to={isStaffPortal ? '/login?staff=true' : '/login'}
              className="glass-btn"
              style={{ width: '100%', borderRadius: '10px', textDecoration: 'none', textAlign: 'center' }}
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
          >
            {error && (
              <div className="form-status-banner form-status-error" role="alert">
                <ShieldAlert size={18} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: '600' }}>
                Email Address <span className="text-danger">*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  className={`glass-input ${fieldErrors.email ? 'input-error' : ''}`}
                  style={{ width: '100%', paddingLeft: '40px' }}
                  placeholder={isStaffPortal ? 'admin@store.com' : 'customer@gmail.com'}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  aria-invalid={!!fieldErrors.email}
                />
                <Mail
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: fieldErrors.email ? '#f87171' : 'var(--text-muted)'
                  }}
                />
              </div>
              <FieldError message={fieldErrors.email} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: '600' }}>
                Registered Mobile Number <span className="text-danger">*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  maxLength={10}
                  className={`glass-input ${fieldErrors.phone ? 'input-error' : ''}`}
                  style={{ width: '100%', paddingLeft: '40px' }}
                  placeholder="e.g. 0719108628"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10));
                    clearFieldError('phone');
                  }}
                  aria-invalid={!!fieldErrors.phone}
                />
                <Phone
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: fieldErrors.phone ? '#f87171' : 'var(--text-muted)'
                  }}
                />
              </div>
              <FieldError message={fieldErrors.phone} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: '600' }}>
                New Password <span className="text-danger">*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  className={`glass-input ${fieldErrors.newPassword ? 'input-error' : ''}`}
                  style={{ width: '100%', paddingLeft: '40px', paddingRight: '42px' }}
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    clearFieldError('newPassword');
                  }}
                  aria-invalid={!!fieldErrors.newPassword}
                />
                <Lock
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: fieldErrors.newPassword ? '#f87171' : 'var(--text-muted)'
                  }}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {fieldErrors.newPassword ? (
                <FieldError message={fieldErrors.newPassword} />
              ) : (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Must be at least {isStaffPortal ? 6 : 8} characters long.
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: '600' }}>
                Confirm New Password <span className="text-danger">*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  className={`glass-input ${fieldErrors.confirmPassword ? 'input-error' : ''}`}
                  style={{ width: '100%', paddingLeft: '40px', paddingRight: '42px' }}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  aria-invalid={!!fieldErrors.confirmPassword}
                />
                <Lock
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: fieldErrors.confirmPassword ? '#f87171' : 'var(--text-muted)'
                  }}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <FieldError message={fieldErrors.confirmPassword} />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="glass-btn"
              style={{ width: '100%', borderRadius: '10px', marginTop: '4px' }}
            >
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>

            <div style={{ textAlign: 'center', marginTop: '6px' }}>
              <Link
                to={isStaffPortal ? '/login?staff=true' : '/login'}
                style={{
                  fontSize: '13px',
                  color: 'var(--text-muted)',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <ArrowLeft size={14} /> Back to Login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
