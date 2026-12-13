import React, { useState, useEffect } from 'react';
import {
  User, ShieldCheck, Crown, Key, Lock, Eye, EyeOff, CheckCircle2,
  AlertCircle, Laptop, Calendar, Target, Award, BarChart3, Code2,
  FileText, Database, Users, PlusCircle, LogOut, Sparkles, Save
} from 'lucide-react';

const TARGET_ROLE_PRESETS = [
  'Software Engineer / SDE-1',
  'Full Stack Developer',
  'Backend Engineer',
  'Frontend Engineer',
  'Data Analyst / Data Scientist',
  'AI / ML Engineer',
  'DevOps / Cloud Engineer',
  'Platform Owner & Admin'
];

export default function Profile({
  user,
  onUserUpdate,
  onOpenAuth,
  onLogout,
  onNavigate
}) {
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit Profile state
  const [name, setName] = useState(user?.name || '');
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Software Engineer / SDE-1');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Change Password state (Student only)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState('');

  // Redeem Access Code state (Student only)
  const [redeemCode, setRedeemCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [redeemMsg, setRedeemMsg] = useState('');
  const [redeemErr, setRedeemErr] = useState('');

  const activeUser = profileData?.user || user;
  const isAdmin = activeUser?.role === 'admin';
  const isGuest = Boolean(activeUser?.isGuest);

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/profile');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load profile details.');
        return;
      }
      setProfileData(data);
      if (data.user) {
        setName(data.user.name || '');
        setTargetRole(data.user.targetRole || 'Software Engineer / SDE-1');
        onUserUpdate?.(data.user);
      }
    } catch (err) {
      setError('Failed to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [user?.id]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), targetRole: targetRole.trim() })
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileErr(data.error || 'Failed to save profile.');
      } else {
        setProfileMsg(data.message || 'Profile updated.');
        setProfileData(prev => (prev ? { ...prev, user: data.user } : prev));
        onUserUpdate?.(data.user);
      }
    } catch (err) {
      setProfileErr('Network error while saving profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg('');
    setPasswordErr('');
    if (newPassword !== confirmPassword) {
      setPasswordErr('New password and confirmation do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordErr('New password must be at least 8 characters.');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordErr(data.error || 'Failed to update password.');
      } else {
        setPasswordMsg(data.message || 'Password updated successfully.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setPasswordErr('Network error while updating password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRedeemCode = async (e) => {
    e.preventDefault();
    setRedeemMsg('');
    setRedeemErr('');
    if (!redeemCode.trim()) return;
    setRedeeming(true);
    try {
      const res = await fetch('/api/mcq/redeem-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: redeemCode.trim() })
      });
      const data = await res.json();
      if (!res.ok) {
        setRedeemErr(data.error || 'Invalid access code.');
      } else {
        setRedeemMsg(data.message || 'Access unlocked!');
        setRedeemCode('');
        if (data.user) onUserUpdate?.(data.user);
        await loadProfile();
      }
    } catch (err) {
      setRedeemErr('Failed to redeem code.');
    } finally {
      setRedeeming(false);
    }
  };

  const initials = (activeUser?.name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('');

  const dailyQuota = profileData?.dailyQuota;
  const studentStats = profileData?.studentStats;
  const adminStats = profileData?.adminStats;

  const formatDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatDateTime = (iso) => {
    if (!iso) return 'Current Session';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? 'Current Session'
      : `${d.toLocaleDateString()} at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const proProgressPct = activeUser?.proAccess && activeUser?.proDaysRemaining
    ? Math.min(100, Math.max(2, Math.round((activeUser.proDaysRemaining / 365) * 100)))
    : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1150px' }}>
      {error && (
        <div className="glass-card" style={{ borderColor: 'rgba(244, 63, 94, 0.4)', background: 'rgba(244, 63, 94, 0.1)', color: '#FDA4AF', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Identity Hero Card */}
      <div className="glass-card" style={{
        background: isAdmin
          ? 'linear-gradient(135deg, rgba(88, 28, 135, 0.25) 0%, rgba(15, 23, 42, 0.9) 65%)'
          : 'linear-gradient(135deg, rgba(30, 58, 138, 0.25) 0%, rgba(15, 23, 42, 0.9) 65%)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '18px',
                background: isAdmin
                  ? 'linear-gradient(135deg, #A855F7 0%, #EC4899 100%)'
                  : activeUser?.proAccess
                    ? 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)'
                    : 'linear-gradient(135deg, #3B82F6 0%, #6366F1 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '26px',
                fontWeight: '800',
                color: '#FFF',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)'
              }}
            >
              {initials}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                <span className={`badge ${isAdmin ? 'badge-purple' : isGuest ? 'badge-amber' : 'badge-blue'}`}>
                  {isAdmin ? 'ADMINISTRATOR' : isGuest ? 'DEMO GUEST' : 'STUDENT ACCOUNT'}
                </span>
                {isAdmin ? (
                  <span className="badge badge-emerald">FULL PLATFORM CONTROL</span>
                ) : activeUser?.proAccess ? (
                  <span className="badge badge-amber" style={{ gap: '4px' }}>
                    <Crown size={11} /> 1-YEAR PRO PASS {activeUser.proDaysRemaining ? `(${activeUser.proDaysRemaining}d left)` : ''}
                  </span>
                ) : activeUser?.proExpired ? (
                  <span className="badge badge-rose">PRO PASS EXPIRED</span>
                ) : (
                  <span className="badge badge-emerald">
                    {isGuest ? '3 FREE TESTS / DAY / IP' : 'UNLIMITED FREE TESTS'}
                  </span>
                )}
              </div>

              <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#FFF', marginBottom: '4px' }}>
                {activeUser?.name || 'User'}
              </h2>
              <div style={{ fontSize: '13px', color: '#94A3B8', display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span>{activeUser?.email}</span>
                <span>•</span>
                <span>Target: <strong style={{ color: '#E2E8F0' }}>{activeUser?.targetRole || 'Software Engineer / SDE-1'}</strong></span>
                <span>•</span>
                <span>Joined: {formatDate(activeUser?.createdAt)}</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {isGuest && (
              <button className="btn btn-primary" onClick={onOpenAuth}>
                <Sparkles size={15} />
                <span>Create Free Student Account</span>
              </button>
            )}
            <button className="btn btn-outline" onClick={onLogout}>
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Role-Specific Live Metrics */}
      {loading && !profileData ? (
        <div className="glass-card" style={{ color: '#94A3B8' }}>Loading live profile metrics...</div>
      ) : isAdmin && adminStats ? (
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#FFF', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} color="#E879F9" />
              <span>Admin Platform Snapshot</span>
            </h3>
            <span className={`badge ${adminStats.mongoConnected ? 'badge-emerald' : 'badge-amber'}`}>
              {adminStats.mongoConnected ? 'MongoDB Atlas / Cloud Live' : 'Local Fallback Store Active'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '16px' }}>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8' }}>Registered Students</div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#60A5FA', marginTop: '4px' }}>{adminStats.totalStudents}</div>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                {adminStats.activeProStudents} Active Pro • {adminStats.expiredProStudents} Expired
              </div>
            </div>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8' }}>Published & Draft Tests</div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#34D399', marginTop: '4px' }}>{adminStats.totalTests}</div>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                {adminStats.freeTests} Free • {adminStats.paidTests} Paid
              </div>
            </div>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8' }}>Attempts Logged</div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#E879F9', marginTop: '4px' }}>{adminStats.totalAttemptsLogged}</div>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>Across tests & drills</div>
            </div>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8' }}>Access Codes Issued</div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#FBBF24', marginTop: '4px' }}>{adminStats.accessCodesCount}</div>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>Paid & 1-Year Pro Pass</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" style={{ fontSize: '12px', padding: '8px 14px' }} onClick={() => onNavigate?.('admin-composer')}>
              <PlusCircle size={15} />
              <span>Create Custom Test</span>
            </button>
            <button className="btn btn-outline" style={{ fontSize: '12px', padding: '8px 14px' }} onClick={() => onNavigate?.('admin-students')}>
              <Users size={15} />
              <span>Approve Pro / Students</span>
            </button>
            <button className="btn btn-outline" style={{ fontSize: '12px', padding: '8px 14px' }} onClick={() => onNavigate?.('admin-banks')}>
              <Database size={15} />
              <span>CSV Banks & Atlas</span>
            </button>
            <button className="btn btn-outline" style={{ fontSize: '12px', padding: '8px 14px' }} onClick={() => onNavigate?.('analytics')}>
              <BarChart3 size={15} />
              <span>Cohort Analytics</span>
            </button>
          </div>
        </div>
      ) : studentStats ? (
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#FFF', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Award size={18} color="#60A5FA" />
              <span>My Progress Overview</span>
            </h3>
            {studentStats.streakDays > 0 && (
              <span className="badge badge-amber">{studentStats.streakDays}-Day Active Streak</span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '16px' }}>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8' }}>Mock Tests & Drills</div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#60A5FA', marginTop: '4px' }}>{studentStats.totalSessions}</div>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                {studentStats.mockTestsTaken} Mock Tests • {studentStats.drillsTaken} Drills
              </div>
            </div>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8' }}>Aptitude Accuracy</div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#34D399', marginTop: '4px' }}>{studentStats.aptitudeAccuracy}%</div>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                Best Test Score: {studentStats.bestScorePct}%
              </div>
            </div>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8' }}>Coding Arena Solved</div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#C084FC', marginTop: '4px' }}>
                {studentStats.codingSolved} <span style={{ fontSize: '14px', color: '#64748B' }}>/ {studentStats.codingTotal}</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>Accepted DSA submissions</div>
            </div>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8' }}>Daily Test Quota</div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: '#FBBF24', marginTop: '6px' }}>
                {dailyQuota?.isUnlimited ? 'Unlimited' : `${dailyQuota?.usedToday || 0} / ${dailyQuota?.dailyLimit || 3}`}
              </div>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                {dailyQuota?.canTakePaidTests ? 'Free + Paid Unlocked' : isGuest ? 'Per IP per day (Free only)' : 'Free tests unlimited'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" style={{ fontSize: '12px', padding: '8px 14px' }} onClick={() => onNavigate?.('mcq')}>
              <FileText size={15} />
              <span>Mock Tests & Drills</span>
            </button>
            <button className="btn btn-outline" style={{ fontSize: '12px', padding: '8px 14px' }} onClick={() => onNavigate?.('coding')}>
              <Code2 size={15} />
              <span>Coding Arena</span>
            </button>
            <button className="btn btn-outline" style={{ fontSize: '12px', padding: '8px 14px' }} onClick={() => onNavigate?.('analytics')}>
              <BarChart3 size={15} />
              <span>My Aptitude Analytics</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Two-column Details Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: '20px' }}>
        {/* Left: Edit Account Profile */}
        <div className="glass-card">
          <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#FFF', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={18} color="#60A5FA" />
            <span>{isAdmin ? 'Admin Profile Details' : 'Student Profile Details'}</span>
          </h3>
          <p style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '16px' }}>
            {isGuest
              ? 'Guest Demo sessions are temporary. Create a free Student account to save profile details and test history permanently.'
              : 'Update your display name and placement target role shown across the portal.'}
          </p>

          {profileErr && (
            <div style={{ background: 'rgba(244, 63, 94, 0.14)', border: '1px solid rgba(244, 63, 94, 0.35)', color: '#FDA4AF', padding: '10px 12px', borderRadius: '8px', fontSize: '12px', marginBottom: '12px' }}>
              {profileErr}
            </div>
          )}
          {profileMsg && (
            <div style={{ background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#34D399', padding: '10px 12px', borderRadius: '8px', fontSize: '12px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CheckCircle2 size={14} />
              <span>{profileMsg}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-input"
                value={name}
                disabled={isGuest}
                onChange={e => setName(e.target.value)}
                required
                minLength={2}
                maxLength={80}
              />
            </div>

            <div>
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-input"
                value={activeUser?.email || ''}
                disabled
                style={{ opacity: 0.7, cursor: 'not-allowed' }}
              />
              <span style={{ fontSize: '11px', color: '#64748B', display: 'block', marginTop: '4px' }}>
                {isAdmin ? 'Admin email is configured via server/.env (ADMIN_EMAIL).' : 'Account email cannot be changed after registration.'}
              </span>
            </div>

            <div>
              <label className="form-label">{isAdmin ? 'Admin Role Label' : 'Target Placement Role'}</label>
              <select
                className="form-select"
                disabled={isGuest}
                value={TARGET_ROLE_PRESETS.includes(targetRole) ? targetRole : '__custom__'}
                onChange={e => {
                  if (e.target.value !== '__custom__') setTargetRole(e.target.value);
                }}
                style={{ marginBottom: '8px' }}
              >
                {TARGET_ROLE_PRESETS.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
                {!TARGET_ROLE_PRESETS.includes(targetRole) && (
                  <option value="__custom__">Custom: {targetRole}</option>
                )}
              </select>
              <input
                type="text"
                className="form-input"
                disabled={isGuest}
                value={targetRole}
                onChange={e => setTargetRole(e.target.value)}
                placeholder="Or type a custom target role..."
                minLength={2}
                maxLength={80}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={isGuest || savingProfile}>
              <Save size={15} />
              <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </form>
        </div>

        {/* Right: Subscription / Access (Student) OR Security / Session (Both) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {!isAdmin && (
            <div className="glass-card">
              <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#FFF', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Crown size={18} color="#FBBF24" />
                <span>Plan, Subscription & Access Code</span>
              </h3>

              {activeUser?.proAccess ? (
                <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.35)', borderRadius: '12px', padding: '14px', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <strong style={{ color: '#FBBF24', fontSize: '14px' }}>1-Year Pro Pass Active</strong>
                    <span className="badge badge-amber">
                      {activeUser.proDaysRemaining ? `${activeUser.proDaysRemaining} days left` : 'Active'}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#CBD5E1', marginBottom: '8px' }}>
                    Approved: {formatDate(activeUser.proStartedAt)} • Expires: <strong>{formatDate(activeUser.proExpiresAt)}</strong>
                  </div>
                  {activeUser.proDaysRemaining && (
                    <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${proProgressPct}%`, height: '100%', background: 'linear-gradient(90deg, #F59E0B, #FBBF24)' }} />
                    </div>
                  )}
                  <p style={{ fontSize: '11px', color: '#94A3B8', marginTop: '8px' }}>
                    All Free & Paid mock tests are unlocked with unlimited daily attempts.
                  </p>
                </div>
              ) : (
                <div style={{ background: '#121824', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '14px', marginBottom: '14px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: activeUser?.proExpired ? '#FB7185' : '#60A5FA', marginBottom: '4px' }}>
                    {isGuest
                      ? 'Demo Guest Plan (3 Free Tests / Day / IP)'
                      : activeUser?.proExpired
                        ? `1-Year Pro Pass Expired (${formatDate(activeUser.proExpiresAt)})`
                        : 'Normal Free Student (Unlimited Free Tests)'}
                  </div>
                  <p style={{ fontSize: '12px', color: '#94A3B8', lineHeight: '1.5' }}>
                    {isGuest
                      ? 'Sign up for a free Student account for unlimited free tests, or ask Admin for 1-Year Pro Pass to unlock Paid tests.'
                      : 'You can take unlimited Free tests. Ask Admin for 1-Year Pro Pass approval or enter an Access Code below to unlock Paid tests.'}
                  </p>
                </div>
              )}

              {studentStats?.unlockedTestsDetail?.length > 0 && (
                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#CBD5E1', marginBottom: '6px' }}>
                    Individually Unlocked Paid Tests ({studentStats.unlockedTestsDetail.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {studentStats.unlockedTestsDetail.map(t => (
                      <span key={t._id} className="badge badge-emerald">{t.title}</span>
                    ))}
                  </div>
                </div>
              )}

              {!isGuest && (
                <form onSubmit={handleRedeemCode} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>Redeem Admin Access Code</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. PY-A1B2C3"
                      value={redeemCode}
                      onChange={e => setRedeemCode(e.target.value.toUpperCase())}
                    />
                    <button type="submit" className="btn btn-primary" disabled={redeeming || !redeemCode.trim()} style={{ whiteSpace: 'nowrap' }}>
                      <Key size={14} />
                      <span>{redeeming ? 'Checking...' : 'Redeem'}</span>
                    </button>
                  </div>
                  {redeemErr && <span style={{ fontSize: '12px', color: '#FB7185' }}>{redeemErr}</span>}
                  {redeemMsg && <span style={{ fontSize: '12px', color: '#34D399' }}>✓ {redeemMsg}</span>}
                </form>
              )}
            </div>
          )}

          {/* Security, Single-Device Session & Password Card */}
          <div className="glass-card">
            <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#FFF', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Lock size={18} color="#34D399" />
              <span>Security & Single-Device Session</span>
            </h3>

            <div style={{ background: '#121824', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '12px 14px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                <span style={{ fontSize: '12px', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Laptop size={14} color="#60A5FA" />
                  <span>Active Device: <strong style={{ color: '#F1F5F9' }}>{activeUser?.lastLoginDevice || 'Current Browser'}</strong></span>
                </span>
                <span className="badge badge-emerald">1-Device Lock Active</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Calendar size={12} />
                <span>Last Sign-In: {formatDateTime(activeUser?.lastLoginAt)}</span>
              </div>
            </div>

            {isAdmin ? (
              <div style={{ background: 'rgba(168, 85, 247, 0.1)', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '10px', padding: '12px', fontSize: '12px', color: '#E9D5FF', lineHeight: '1.5' }}>
                <strong>Owner Credential Protection:</strong> Admin login password is synced from <code>server/.env</code> (<code>ADMIN_PASSWORD</code>) on startup so you can never lock yourself out from the browser. Update <code>server/.env</code> and restart the server to rotate the Admin password.
              </div>
            ) : isGuest ? (
              <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                Guest Explorer accounts do not use passwords. Click <strong>Create Free Student Account</strong> above to set up your own login.
              </div>
            ) : (
              <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#E2E8F0' }}>Change Password</span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '4px 8px', fontSize: '11px' }}
                    onClick={() => setShowPasswords(v => !v)}
                  >
                    {showPasswords ? <EyeOff size={12} /> : <Eye size={12} />}
                    <span>{showPasswords ? 'Hide' : 'Show'}</span>
                  </button>
                </div>

                {passwordErr && (
                  <div style={{ background: 'rgba(244, 63, 94, 0.14)', border: '1px solid rgba(244, 63, 94, 0.35)', color: '#FDA4AF', padding: '8px 10px', borderRadius: '8px', fontSize: '12px' }}>
                    {passwordErr}
                  </div>
                )}
                {passwordMsg && (
                  <div style={{ background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#34D399', padding: '8px 10px', borderRadius: '8px', fontSize: '12px' }}>
                    ✓ {passwordMsg}
                  </div>
                )}

                <input
                  type={showPasswords ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  required
                />
                <input
                  type={showPasswords ? 'text' : 'password'}
                  className="form-input"
                  placeholder="New password (min 8 characters)"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                />
                <input
                  type={showPasswords ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                />

                <button type="submit" className="btn btn-outline" disabled={savingPassword}>
                  <Lock size={14} />
                  <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
