import React from 'react';
import {
  Calendar, HelpCircle, BarChart3, Target, ShieldCheck,
  PlusCircle, Users, Terminal, Database, User, X, Activity
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, user, isMobileOpen = false, onCloseMobile }) {
  const isAdmin = user?.role === 'admin';

  const studentNavItems = [
    { id: 'plan', label: 'Study Plan Feed', icon: Calendar },
    { id: 'mcq', label: 'Mock Tests & Drills', icon: HelpCircle },
    { id: 'coding', label: 'Coding Arena (LeetCode)', icon: Terminal },
    { id: 'sql', label: 'SQL Arena (5 Dialects)', icon: Database },
    { id: 'analytics', label: 'My Aptitude Analytics', icon: BarChart3 },
    { id: 'profile', label: 'My Profile', icon: User },
  ];

  const adminNavItems = [
    { id: 'admin-composer', label: 'Create Custom Test', icon: PlusCircle },
    { id: 'admin-tests', label: 'Manage Tests & Marks', icon: ShieldCheck },
    { id: 'admin-banks', label: 'CSV Banks & Atlas Sync', icon: Database },
    { id: 'admin-students', label: 'Students & Access Codes', icon: Users },
    { id: 'admin-activity', label: 'Daily & Monthly Activity', icon: Activity },
    { id: 'analytics', label: 'Student Analytics', icon: BarChart3 },
    { id: 'mcq', label: 'Preview Tests Hub', icon: HelpCircle },
    { id: 'sql', label: 'SQL Arena (5 Dialects)', icon: Database },
    { id: 'profile', label: 'Admin Profile', icon: User },
  ];

  const navItems = isAdmin ? adminNavItems : studentNavItems;

  const handleNavClick = (tabId) => {
    setActiveTab(tabId);
    onCloseMobile?.();
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="mobile-nav-overlay"
          onClick={() => onCloseMobile?.()}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${isMobileOpen ? 'open' : ''}`}>
        <div>
          <div className="brand-header" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="brand-logo" style={isAdmin ? { background: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)' } : undefined}>P</div>
              <div>
                <div className="brand-title">PrepareYourSelf</div>
                <div className="brand-tag" style={isAdmin ? { color: '#E879F9' } : undefined}>
                  {isAdmin ? 'Admin Control Portal' : 'Student Placement Portal'}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="mobile-sidebar-close"
              onClick={() => onCloseMobile?.()}
              aria-label="Close navigation menu"
            >
              <X size={18} />
            </button>
          </div>

          <ul className="nav-list">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <li
                  key={item.id}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleNavClick(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ul>
        </div>

      {isAdmin ? (
        <div className="glass-card" style={{ padding: '16px', borderRadius: '12px', border: '1px solid rgba(168, 85, 247, 0.3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <ShieldCheck size={16} color="#E879F9" />
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#E879F9' }}>ADMIN WORKSPACE</span>
          </div>
          <p style={{ fontSize: '13px', fontWeight: '600', color: '#F1F5F9' }}>Full Platform Control</p>
          <p style={{ fontSize: '11px', color: '#94A3B8', marginTop: '6px', lineHeight: '1.4' }}>
            Manage Free/Paid tests, question counts, marking schemes, timing & student access.
          </p>
        </div>
      ) : (
        <div className="glass-card" style={{ padding: '16px', borderRadius: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Target size={16} color="#3B82F6" />
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#60A5FA' }}>STUDENT WORKSPACE</span>
          </div>
          <p style={{ fontSize: '13px', fontWeight: '600', color: '#F1F5F9' }}>
            {user?.targetRole || 'Placement Preparation'}
          </p>
          <p style={{ fontSize: '11px', color: '#94A3B8', marginTop: '6px', lineHeight: '1.4' }}>
            Follow your AI Study Plan, take timed tests & track real Aptitude accuracy.
          </p>
        </div>
      )}
      </aside>
    </>
  );
}
