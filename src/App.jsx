import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import AuthModal from './components/AuthModal';
import StudyPlan from './pages/StudyPlan';
import MCQMockTest from './pages/MCQMockTest';
import CodingArena from './pages/CodingArena';
import SqlArena from './pages/SqlArena';
import Analytics from './pages/Analytics';
import AdminDashboard from './pages/AdminDashboard';
import AdminActivityPanel from './components/AdminActivityPanel';
import Profile from './pages/Profile';

export default function App() {
  const [activeTab, setActiveTab] = useState('plan');
  const [mcqSubject, setMcqSubject] = useState('ALL');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Passport User Auth State
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const handleSessionReplaced = (message) => {
    setUser(null);
    setAuthNotice(message || 'You were logged out because your account signed in on another device.');
    setIsAuthOpen(true);
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        return { ok: res.ok, status: res.status, data };
      })
      .then(({ data }) => {
        if (data?.user) {
          setUser(data.user);
          setAuthNotice('');
          setIsAuthOpen(false);
          if (data.user.role === 'admin') {
            setActiveTab('admin-composer');
          } else {
            setActiveTab('plan');
          }
        } else if (data?.code === 'SESSION_REPLACED') {
          handleSessionReplaced(data.error);
        } else {
          setUser(null);
          setIsAuthOpen(true);
        }
      })
      .catch(() => {
        setIsAuthOpen(true);
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, []);

  // Single-device monitor: intercept any 401 SESSION_REPLACED response & poll lightly on focus/interval
  useEffect(() => {
    if (!user?.id) return;

    const nativeFetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
      const response = await nativeFetch(...args);
      if (response.status === 401) {
        try {
          const cloned = response.clone();
          const data = await cloned.json();
          if (data?.code === 'SESSION_REPLACED') {
            handleSessionReplaced(data.error);
          }
        } catch (err) {}
      }
      return response;
    };

    const verifyActiveSession = async () => {
      try {
        const res = await nativeFetch('/api/auth/me');
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          if (data?.code === 'SESSION_REPLACED') {
            handleSessionReplaced(data.error);
          } else {
            setUser(null);
            setIsAuthOpen(true);
          }
        } else if (!data?.user) {
          setUser(null);
          setIsAuthOpen(true);
        }
      } catch (err) {}
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        verifyActiveSession();
      }
    };

    window.addEventListener('focus', verifyActiveSession);
    document.addEventListener('visibilitychange', handleVisibility);
    const timer = setInterval(verifyActiveSession, 15000);

    return () => {
      window.fetch = nativeFetch;
      window.removeEventListener('focus', verifyActiveSession);
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(timer);
    };
  }, [user?.id]);

  // Active time heartbeat (counts active visible engagement in 60s intervals)
  useEffect(() => {
    if (!user?.id || user?.role === 'admin') return;

    const sendHeartbeat = () => {
      fetch('/api/auth/heartbeat', { method: 'POST', keepalive: true }).catch(() => {});
    };

    if (document.visibilityState === 'visible') {
      sendHeartbeat();
    }

    const hbTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
      }
    }, 60000);

    const onVisChange = () => {
      sendHeartbeat();
    };
    const onPageHide = () => {
      sendHeartbeat();
    };

    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      clearInterval(hbTimer);
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [user?.id, user?.role]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      setIsAuthOpen(true);
      window.location.reload();
    } catch (err) {}
  };

  const handleStartMCQTest = (subject) => {
    setMcqSubject(subject);
    setActiveTab('mcq');
  };

  const handleOpenCodingArena = () => {
    setActiveTab('coding');
  };

  const isUnauthenticated = authChecked && !user;
  const isAdmin = user?.role === 'admin';
  const isAdminActivityTab = activeTab === 'admin-activity';
  const isAdminTab = activeTab.startsWith('admin-') && !isAdminActivityTab;
  const adminSubTab =
    activeTab === 'admin-tests' ? 'tests'
    : activeTab === 'admin-banks' ? 'banks'
    : activeTab === 'admin-students' ? 'students'
    : 'composer';

  return (
    <div style={{ position: 'relative', minHeight: '100vh', overflow: 'hidden' }}>
      
      <div
        className="app-container"
        style={{
          filter: isUnauthenticated ? 'blur(2.5px) brightness(0.9)' : 'none',
          pointerEvents: isUnauthenticated ? 'none' : 'auto',
          userSelect: isUnauthenticated ? 'none' : 'auto',
          transition: 'filter 0.4s ease, opacity 0.4s ease',
          opacity: isUnauthenticated ? 0.92 : 1
        }}
      >
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          user={user}
          isMobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <div className="main-wrapper">
          <TopBar
            activeTab={activeTab}
            user={user}
            onOpenAuth={() => setIsAuthOpen(true)}
            onLogout={handleLogout}
            onOpenProfile={() => {
              setActiveTab('profile');
              setMobileNavOpen(false);
            }}
            onToggleMobileNav={() => setMobileNavOpen(prev => !prev)}
          />

          <main className="content-body">
            {/* Student-Only Views */}
            {user && !isAdmin && activeTab === 'plan' && (
              <StudyPlan
                key={user.id}
                onStartMCQTest={handleStartMCQTest}
                onOpenCodingArena={handleOpenCodingArena}
              />
            )}

            {user && !isAdmin && activeTab === 'coding' && (
              <CodingArena key={user.id} user={user} />
            )}

            {/* Shared Views (Role-aware behavior inside components) */}
            {user && activeTab === 'sql' && (
              <SqlArena key={user.id} user={user} />
            )}

            {user && activeTab === 'mcq' && (
              <MCQMockTest
                key={user.id}
                initialSubject={mcqSubject}
                user={user}
                onUserUpdate={(updatedUser) => setUser(updatedUser)}
                onOpenAdmin={() => setActiveTab('admin-composer')}
              />
            )}

            {user && activeTab === 'analytics' && (
              <Analytics
                key={user.id}
                user={user}
                onOpenTests={() => setActiveTab('mcq')}
              />
            )}

            {user && activeTab === 'profile' && (
              <Profile
                key={user.id}
                user={user}
                onUserUpdate={(updatedUser) => setUser(updatedUser)}
                onOpenAuth={() => setIsAuthOpen(true)}
                onLogout={handleLogout}
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}

            {/* Admin-Only Views */}
            {isAdmin && isAdminActivityTab && (
              <AdminActivityPanel />
            )}

            {isAdmin && isAdminTab && (
              <AdminDashboard
                forcedSubTab={adminSubTab}
                onSubTabChange={(sub) => setActiveTab(`admin-${sub}`)}
                onOpenTestsHub={() => setActiveTab('mcq')}
              />
            )}
          </main>
        </div>
      </div>

      <AuthModal
        isOpen={isAuthOpen || isUnauthenticated}
        isMandatory={isUnauthenticated}
        notice={authNotice}
        onClose={() => {
          if (!isUnauthenticated) setIsAuthOpen(false);
        }}
        onAuthSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setAuthNotice('');
          setIsAuthOpen(false);
          setActiveTab(loggedInUser?.role === 'admin' ? 'admin-composer' : 'plan');
        }}
      />
    </div>
  );
}
