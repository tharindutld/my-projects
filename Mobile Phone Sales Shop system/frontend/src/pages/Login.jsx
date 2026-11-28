import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Lock,
  Mail,
  User,
  Phone,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ToastAlert from '../components/ToastAlert';
import FieldError from '../components/FieldError';

export default function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, staffLogin, register, token, user } = useAuth();

  // Is staff query parameter
  const searchParams = new URLSearchParams(location.search);
  const isStaffPortal = searchParams.get('staff') === 'true';

  // Toggle mode
  const [isRegister, setIsRegister] = useState(false);

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration specific fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');

  // Validation & Status indicators
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [toast, setToast] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token && user) {
      if (user.role === 'Customer') {
        navigate('/');
      } else {
        navigate('/admin');
      }
    }
  }, [token, user, navigate]);

  // Reset form errors and register mode when switching between Customer & Staff portals
  useEffect(() => {
    setIsRegister(false);
    setFieldErrors({});
    setError('');
    setSuccess('');
    setToast({ type: '', message: '' });
    setShowPassword(false);
  }, [isStaffPortal]);

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (error) setError('');
  };

  const handleToggleMode = (registerMode) => {
    setIsRegister(registerMode);
    setFieldErrors({});
    setError('');
    setSuccess('');
    setToast({ type: '', message: '' });
    setShowPassword(false);
  };

  const validateForm = () => {
    const errors = {};
    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const nameRegex = /^[a-zA-Z\s]+$/;

    if (isRegister) {
      const trimmedFirst = firstName.trim();
      const trimmedLast = lastName.trim();
      const trimmedMobile = mobileNumber.trim();

      if (!trimmedFirst) {
        errors.firstName = 'First name is required.';
      } else if (!nameRegex.test(trimmedFirst) || trimmedFirst.length < 2 || trimmedFirst.length > 50) {
        errors.firstName = 'First name must contain only letters and spaces (2-50 characters).';
      }

      if (!trimmedLast) {
        errors.lastName = 'Last name is required.';
      } else if (!nameRegex.test(trimmedLast) || trimmedLast.length < 2 || trimmedLast.length > 50) {
        errors.lastName = 'Last name must contain only letters and spaces (2-50 characters).';
      }

      if (!trimmedEmail) {
        errors.email = 'Email address is required.';
      } else if (!emailRegex.test(trimmedEmail)) {
        errors.email = 'Please enter a valid email address.';
      }

      if (!trimmedMobile) {
        errors.mobileNumber = 'Mobile phone number is required.';
      } else if (!/^0[0-9]{9}$/.test(trimmedMobile)) {
        errors.mobileNumber = 'Mobile number must be exactly 10 digits starting with 0 (e.g. 0771234567).';
      }

      if (!password) {
        errors.password = 'Password is required.';
      } else if (password.length < 8) {
        errors.password = 'Password must be at least 8 characters long.';
      }
    } else {
      if (!trimmedEmail) {
        errors.email = 'Email address is required.';
      } else if (!emailRegex.test(trimmedEmail)) {
        errors.email = 'Please enter a valid email address.';
      }

      if (!password) {
        errors.password = 'Password is required.';
      }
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

    setLoading(true);

    try {
      if (isRegister) {
        const msg = await register(
          firstName.trim(),
          lastName.trim(),
          email.trim(),
          mobileNumber.trim(),
          password
        );
        const successMsg = `${msg} You can now log in.`;
        setSuccess(successMsg);
        setToast({ type: 'success', message: successMsg });
        setIsRegister(false);
        setFieldErrors({});
        setPassword('');
      } else {
        if (isStaffPortal) {
          await staffLogin(email.trim(), password);
          navigate('/admin');
        } else {
          await login(email.trim(), password);
          navigate('/');
        }
      }
    } catch (err) {
      const errMsg = err.message || 'Authentication failed. Please try again.';
      setError(errMsg);
      setToast({ type: 'error', message: errMsg });
    } finally {
      setLoading(false);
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
            <ShieldCheck size={14} />
            {isRegister
              ? 'New Customer Account'
              : isStaffPortal
                ? 'Staff Portal'
                : 'Customer Portal'}
          </span>

          <h2 style={{ fontSize: '28px', fontWeight: '800', margin: 0 }}>
            {isRegister
              ? 'Create Customer Account'
              : isStaffPortal
                ? 'Staff Secure Authorization'
                : 'Customer Access'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '6px', marginBottom: 0 }}>
            {isRegister
              ? 'Register to earn loyalty points and save configurations'
              : isStaffPortal
                ? 'Please input credentials assigned by the administrator'
                : 'Enter your credentials to continue shopping'}
          </p>
        </div>

        {/* Inline Status Banners */}
        {error && (
          <div className="form-status-banner form-status-error" role="alert">
            <ShieldAlert size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="form-status-banner form-status-success" role="status">
            <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
            <span>{success}</span>
          </div>
        )}

        {/* Form */}
        <form
          noValidate
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
        >
          {isRegister && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600' }}>
                  First Name <span className="text-danger">*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className={`glass-input ${fieldErrors.firstName ? 'input-error' : ''}`}
                    style={{ width: '100%', paddingLeft: '40px' }}
                    placeholder="John"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      clearFieldError('firstName');
                    }}
                    aria-invalid={!!fieldErrors.firstName}
                  />
                  <User
                    size={16}
                    style={{
                      position: 'absolute',
                      left: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: fieldErrors.firstName ? '#f87171' : 'var(--text-muted)'
                    }}
                  />
                </div>
                <FieldError message={fieldErrors.firstName} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600' }}>
                  Last Name <span className="text-danger">*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className={`glass-input ${fieldErrors.lastName ? 'input-error' : ''}`}
                    style={{ width: '100%', paddingLeft: '40px' }}
                    placeholder="Doe"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      clearFieldError('lastName');
                    }}
                    aria-invalid={!!fieldErrors.lastName}
                  />
                  <User
                    size={16}
                    style={{
                      position: 'absolute',
                      left: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: fieldErrors.lastName ? '#f87171' : 'var(--text-muted)'
                    }}
                  />
                </div>
                <FieldError message={fieldErrors.lastName} />
              </div>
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
                placeholder={isStaffPortal ? 'staff@mobilestore.com' : 'you@example.com'}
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

          {isRegister && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: '600' }}>
                Mobile Phone Number <span className="text-danger">*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  maxLength={10}
                  placeholder="e.g. 0771234567"
                  className={`glass-input ${fieldErrors.mobileNumber ? 'input-error' : ''}`}
                  style={{ width: '100%', paddingLeft: '40px' }}
                  value={mobileNumber}
                  onChange={(e) => {
                    setMobileNumber(e.target.value.replace(/[^0-9]/g, '').slice(0, 10));
                    clearFieldError('mobileNumber');
                  }}
                  aria-invalid={!!fieldErrors.mobileNumber}
                />
                <Phone
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: fieldErrors.mobileNumber ? '#f87171' : 'var(--text-muted)'
                  }}
                />
              </div>
              {fieldErrors.mobileNumber ? (
                <FieldError message={fieldErrors.mobileNumber} />
              ) : (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Exactly 10 digits starting with 0 (e.g. 0771234567)
                </span>
              )}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: '600' }}>
              Password <span className="text-danger">*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className={`glass-input ${fieldErrors.password ? 'input-error' : ''}`}
                style={{ width: '100%', paddingLeft: '40px', paddingRight: '42px' }}
                placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                aria-invalid={!!fieldErrors.password}
              />
              <Lock
                size={16}
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: fieldErrors.password ? '#f87171' : 'var(--text-muted)'
                }}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {fieldErrors.password ? (
              <FieldError message={fieldErrors.password} />
            ) : (
              isRegister && (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Must be at least 8 characters long.
                </span>
              )
            )}
            {!isRegister && (
              <div style={{ textAlign: 'right', marginTop: '4px' }}>
                <Link
                  to={isStaffPortal ? '/lost-password?staff=true' : '/lost-password'}
                  style={{ fontSize: '12.5px', color: '#94a3b8', textDecoration: 'none' }}
                >
                  Forgot password?
                </Link>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="glass-btn"
            style={{ width: '100%', borderRadius: '10px', marginTop: '4px' }}
          >
            {loading
              ? 'Verifying Security...'
              : isRegister
                ? 'Register Account'
                : 'Authorize Access'}{' '}
            <ArrowRight size={16} />
          </button>
        </form>

        {/* Footer toggles */}
        {!isStaffPortal && (
          <div style={{ textAlign: 'center', fontSize: '13.5px', color: 'var(--text-muted)' }}>
            {isRegister ? (
              <span>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleToggleMode(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary)',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  Log In
                </button>
              </span>
            ) : (
              <span>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleToggleMode(true)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary)',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  Register Here
                </button>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
