import React, { useState } from 'react';
import { LogIn, UserPlus, X, Lock, Mail, User, Sparkles, Eye, EyeOff, ShieldAlert, Compass } from 'lucide-react';

export default function AuthModal({ isOpen, isMandatory = false, notice = '', onClose, onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [targetRole, setTargetRole] = useState('Software Engineer / SDE-1');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  if (!isOpen) return null;

  const handleGuestLogin = async () => {
    setError('');
    setGuestLoading(true);
    try {
      const res = await fetch('/api/auth/guest', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.user) {
        onAuthSuccess(data.user);
        if (onClose) onClose();
        window.location.reload();
      } else {
        setError(data.error || 'Could not start guest session.');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setGuestLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const payload = isRegister
      ? { name, email, password, targetRole }
      : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.user) {
        onAuthSuccess(data.user);
        if (onClose) onClose();
        window.location.reload();
      } else {
        setError(data.error || 'Authentication failed. Check credentials.');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const iconWrapStyle = {
    position: 'absolute',
    top: '50%',
    left: '14px',
    transform: 'translateY(-50%)',
    pointerEvents: 'none',
    display: 'flex',
    alignItems: 'center'
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(5, 9, 17, 0.68)',
      backdropFilter: 'blur(6px)',
      WebkitBackdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflowY: 'auto',
      zIndex: 2000,
      padding: '24px 16px'
    }}>
      <div
        className="glass-card"
        style={{
          width: '440px',
          maxWidth: '100%',
          margin: 'auto',
          position: 'relative',
          border: '1px solid rgba(59, 130, 246, 0.35)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65), 0 0 32px rgba(59, 130, 246, 0.16)',
          background: 'linear-gradient(145deg, rgba(17, 24, 39, 0.96), rgba(11, 16, 28, 0.98))',
          borderRadius: '20px',
          padding: '28px'
        }}
      >
        {!isMandatory && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              padding: '6px',
              color: '#94A3B8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        )}

        {/* Header & Icon */}
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px auto',
            boxShadow: '0 10px 24px rgba(59, 130, 246, 0.35)'
          }}>
            <Lock size={24} color="#FFF" />
          </div>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 12px',
            background: 'rgba(59, 130, 246, 0.14)',
            border: '1px solid rgba(59, 130, 246, 0.3)',
            borderRadius: '20px',
            marginBottom: '10px'
          }}>
            <Sparkles size={12} color="#60A5FA" />
            <span style={{ fontSize: '11px', fontWeight: '700', color: '#60A5FA', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              PrepareYourSelf Portal
            </span>
          </div>

          <h2 style={{ fontSize: '23px', fontWeight: '800', color: '#FFF', letterSpacing: '-0.3px' }}>
            {isRegister ? 'Create Your Account' : 'Sign In'}
          </h2>
          <p style={{ fontSize: '13px', color: '#94A3B8', marginTop: '6px', lineHeight: '1.45' }}>
            {isRegister
              ? 'Register to access placement mock tests, drills, and AI study plans.'
              : 'Sign in with your email and password to continue.'}
          </p>
        </div>

        {notice && !error && (
          <div style={{
            background: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(245, 158, 11, 0.4)',
            padding: '10px 14px',
            borderRadius: '10px',
            color: '#FCD34D',
            fontSize: '12px',
            lineHeight: '1.45',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px'
          }}>
            <ShieldAlert size={16} color="#FBBF24" style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div style={{
            background: 'rgba(244, 63, 94, 0.14)',
            border: '1px solid rgba(244, 63, 94, 0.35)',
            padding: '10px 14px',
            borderRadius: '10px',
            color: '#FDA4AF',
            fontSize: '13px',
            marginBottom: '16px'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label className="form-label">Full Name</label>
              <div style={{ position: 'relative', width: '100%' }}>
                <span style={iconWrapStyle}><User size={16} color="#64748B" /></span>
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '42px' }}
                  placeholder="Rahul Sharma"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group" style={{ marginBottom: '14px' }}>
            <label className="form-label">Email Address</label>
            <div style={{ position: 'relative', width: '100%' }}>
              <span style={iconWrapStyle}><Mail size={16} color="#64748B" /></span>
              <input
                type="email"
                className="form-input"
                style={{ paddingLeft: '42px' }}
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: isRegister ? '14px' : '20px' }}>
            <label className="form-label">Password</label>
            <div style={{ position: 'relative', width: '100%' }}>
              <span style={iconWrapStyle}><Lock size={16} color="#64748B" /></span>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                style={{ paddingLeft: '42px', paddingRight: '42px' }}
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  top: '50%',
                  right: '12px',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '4px'
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {isRegister && (
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label className="form-label">Target Placement Goal</label>
              <select className="form-select" value={targetRole} onChange={e => setTargetRole(e.target.value)}>
                <option value="Software Engineer / SDE-1">Software Engineer / SDE-1</option>
                <option value="Frontend Engineer (React/JS)">Frontend Engineer (React/JS)</option>
                <option value="Backend Developer (Node/Java)">Backend Developer (Node/Java)</option>
                <option value="Full Stack Developer (MERN)">Full Stack Developer (MERN)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{
              width: '100%',
              height: '46px',
              fontSize: '14px',
              fontWeight: '700',
              borderRadius: '12px',
              border: 'none'
            }}
            disabled={loading || guestLoading}
          >
            {isRegister ? <UserPlus size={18} /> : <LogIn size={18} />}
            <span>
              {loading
                ? 'Authenticating...'
                : (isRegister ? 'Create Free Account' : 'Sign In')}
            </span>
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '16px 0' }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
          <span style={{ fontSize: '11px', color: '#64748B', fontWeight: '600', textTransform: 'uppercase' }}>or</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
        </div>

        <button
          type="button"
          className="btn btn-outline"
          onClick={handleGuestLogin}
          disabled={loading || guestLoading}
          style={{
            width: '100%',
            height: '42px',
            fontSize: '13px',
            fontWeight: '600',
            borderRadius: '12px',
            borderColor: 'rgba(148, 163, 184, 0.25)',
            color: '#CBD5E1'
          }}
        >
          <Compass size={16} color="#94A3B8" />
          <span>{guestLoading ? 'Starting Guest Session...' : 'Continue as Guest'}</span>
        </button>

        <p style={{ textAlign: 'center', fontSize: '11px', color: '#64748B', marginTop: '8px' }}>
          Try Free Mock Tests & Topic Drills without signing up.
        </p>

        <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '13px', color: '#94A3B8' }}>
          {isRegister ? 'Already have an account?' : 'New student here?'}{' '}
          <span
            style={{ color: '#60A5FA', cursor: 'pointer', fontWeight: '700' }}
            onClick={() => { setIsRegister(!isRegister); setError(''); }}
          >
            {isRegister ? 'Sign In' : 'Create Free Account'}
          </span>
        </div>
      </div>
    </div>
  );
}
