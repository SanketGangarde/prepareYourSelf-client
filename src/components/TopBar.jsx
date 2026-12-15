import React from 'react';
import { User, LogIn, LogOut, Cpu, ShieldCheck, Crown, GraduationCap, Menu } from 'lucide-react';

export default function TopBar({ activeTab, user, onOpenAuth, onLogout, onOpenProfile, onToggleMobileNav }) {
  const isAdmin = user?.role === 'admin';

  const titles = {
    plan: { title: 'Personalized AI Study Plan', desc: 'Customize what to study, in how many days, and when to study with AI scheduling' },
    mcq: {
      title: isAdmin ? 'Student Tests Hub Preview' : 'Mock Tests & Aptitude Drills',
      desc: isAdmin ? 'Preview how Free & Paid tests appear to students' : 'Attempt Free & Unlocked Paid tests with real timer, marks & negative marking'
    },
    coding: {
      title: 'Coding Arena (LeetCode Practice)',
      desc: 'Write, run, and judge solutions in JS, Python, C++ & Java against curated problem test cases'
    },
    sql: {
      title: 'SQL Practice Arena (5 Dialects)',
      desc: 'Practice PostgreSQL, MySQL, MS SQL Server, Oracle SQL & SQLite on Employee & Department schemas'
    },
    analytics: {
      title: isAdmin ? 'Student Aptitude Cohort Analytics' : 'My Aptitude Performance Analytics',
      desc: isAdmin ? 'Inspect real test & drill scores across all registered students' : 'Track your real Aptitude score, topic accuracy, pace & weak areas'
    },
    profile: {
      title: isAdmin ? 'Admin Profile & Platform Snapshot' : 'My Profile & Subscription',
      desc: isAdmin ? 'Manage your admin profile, single-device session & platform summary' : 'Manage account details, 1-Year Pro Pass, access codes & password'
    },
    'admin-composer': { title: 'Create Custom Test (Admin)', desc: 'Configure Free/Paid access, Aptitude/English/Technical/DSA counts, timing & marking scheme' },
    'admin-tests': { title: 'Manage Tests, Pricing & Marks', desc: 'Edit test marks, negative marking, duration, Free/Paid status & visibility' },
    'admin-banks': { title: 'CSV Banks & MongoDB Atlas Sync', desc: 'Upload CSVs for Aptitude, English, Core CS, DSA MCQs & Coding Arena and sync to MongoDB Atlas' },
    'admin-students': { title: 'Student Access & Redeem Codes', desc: 'Grant Pro Pass, unlock paid tests for students & generate redeem codes' },
    'admin-activity': { title: 'Daily Logins, Active Hours & MAU', desc: 'Track how many people logged in today, active time spent, and monthly users' }
  };

  const current = titles[activeTab] || (isAdmin ? titles['admin-composer'] : titles.plan);

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleMobileNav}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="page-title-group">
          <h1>{current.title}</h1>
          <p>{current.desc}</p>
        </div>
      </div>

      <div className="top-stats">
        <div className="stat-chip hide-on-mobile" style={{ borderColor: 'rgba(139, 92, 246, 0.3)', color: '#C084FC' }}>
          <Cpu size={16} />
          <span>1,100+ Question Engine</span>
        </div>

        <div className="stat-chip hide-on-mobile" style={{ borderColor: isAdmin ? 'rgba(232, 121, 249, 0.35)' : 'rgba(59, 130, 246, 0.3)' }}>
          {isAdmin ? <ShieldCheck size={16} color="#E879F9" /> : <GraduationCap size={16} color="#60A5FA" />}
          <span>{isAdmin ? 'Administrator Mode' : 'Student Portal'}</span>
        </div>

        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div
              className="stat-chip"
              onClick={onOpenProfile}
              title="Open Profile"
              style={{
                cursor: onOpenProfile ? 'pointer' : 'default',
                borderColor: activeTab === 'profile'
                  ? 'rgba(139, 92, 246, 0.8)'
                  : isAdmin ? 'rgba(168, 85, 247, 0.5)' : (user.isGuest ? 'rgba(245, 158, 11, 0.4)' : 'rgba(59, 130, 246, 0.4)')
              }}
            >
              {isAdmin ? <ShieldCheck size={16} color="#E879F9" /> : <User size={16} color={user.isGuest ? '#FBBF24' : '#60A5FA'} />}
              <span className="user-chip-name">{user.name}</span>
              <span
                className={`badge ${isAdmin ? 'badge-purple' : (user.isGuest ? 'badge-amber' : 'badge-blue')}`}
                style={{ padding: '2px 7px', fontSize: '10px', marginLeft: '4px' }}
              >
                {isAdmin ? 'ADMIN' : (user.isGuest ? 'GUEST' : 'STUDENT')}
              </span>
              {!isAdmin && user.proAccess && (
                <span
                  className="badge badge-amber"
                  style={{ padding: '2px 7px', fontSize: '10px', gap: '3px' }}
                  title={user.proExpiresAt ? `1-Year Pro Pass expires on ${new Date(user.proExpiresAt).toLocaleDateString()}` : 'Pro Pass Active'}
                >
                  <Crown size={10} /> PRO{user.proDaysRemaining ? ` (${user.proDaysRemaining}d)` : ''}
                </span>
              )}
            </div>
            {user.isGuest && (
              <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={onOpenAuth}>
                <LogIn size={14} />
                <span>Sign In</span>
              </button>
            )}
            <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={onLogout} title="Logout">
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={onOpenAuth}>
            <LogIn size={15} />
            <span>Login / Register</span>
          </button>
        )}
      </div>
    </header>
  );
}
