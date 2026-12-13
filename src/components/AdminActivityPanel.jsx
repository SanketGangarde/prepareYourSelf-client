import React, { useState, useEffect } from 'react';
import {
  Activity, Users, Clock, Calendar, RefreshCw, Crown, Laptop, TrendingUp
} from 'lucide-react';

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function AdminActivityPanel() {
  const todayDefault = getTodayStr();
  const [selectedDate, setSelectedDate] = useState(todayDefault);
  const [selectedMonth, setSelectedMonth] = useState(todayDefault.slice(0, 7));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'monthly'

  const fetchActivity = async (dateVal = selectedDate, monthVal = selectedMonth) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (dateVal) params.set('date', dateVal);
      if (monthVal) params.set('month', monthVal);
      const res = await fetch(`/api/analytics/admin/activity?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to load activity analytics.');
      } else {
        setData(json);
      }
    } catch (err) {
      setError('Failed to reach server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivity(selectedDate, selectedMonth);
  }, [selectedDate, selectedMonth]);

  const formatTimeOnly = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const todaySummary = data?.todaySummary || {
    uniqueUsers: 0,
    registeredStudents: 0,
    demoGuests: 0,
    totalLogins: 0,
    totalActiveHours: 0,
    totalActiveFormatted: '0m'
  };
  const monthlySummary = data?.monthlySummary || {
    uniqueMonthlyUsers: 0,
    registeredStudents: 0,
    demoGuests: 0,
    totalLogins: 0,
    totalActiveHours: 0,
    totalActiveFormatted: '0m'
  };

  const dailyUsers = data?.dailyUsers || [];
  const monthlyUsers = data?.monthlyUsers || [];
  const dailyTrend = data?.dailyTrend || [];
  const monthlyHistory = data?.monthlyHistory || [];

  const maxTrendUsers = Math.max(1, ...dailyTrend.map(d => d.uniqueUsers));
  const maxMonthUsers = Math.max(1, ...monthlyHistory.map(m => m.uniqueUsers));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Controls & Filters */}
      <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <span className="badge badge-purple" style={{ marginBottom: '6px' }}>LIVE ENGAGEMENT TRACKER</span>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#FFF' }}>
            Daily Logins, Active Hours & Monthly Users
          </h2>
          <p style={{ fontSize: '12px', color: '#94A3B8', marginTop: '3px' }}>
            Tracks unique people logged in per day, active study hours (active visible tab heartbeats), and Monthly Active Users (MAU).
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <label style={{ fontSize: '11px', color: '#94A3B8', display: 'block', marginBottom: '3px' }}>Day</label>
            <input
              type="date"
              className="form-input"
              style={{ padding: '7px 10px', fontSize: '13px', width: 'auto' }}
              value={selectedDate}
              onChange={(e) => {
                const v = e.target.value;
                setSelectedDate(v);
                if (v) setSelectedMonth(v.slice(0, 7));
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: '11px', color: '#94A3B8', display: 'block', marginBottom: '3px' }}>Month</label>
            <input
              type="month"
              className="form-input"
              style={{ padding: '7px 10px', fontSize: '13px', width: 'auto' }}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            />
          </div>
          <button
            className="btn btn-outline"
            style={{ marginTop: '16px', padding: '8px 12px' }}
            onClick={() => fetchActivity(selectedDate, selectedMonth)}
            title="Refresh Activity"
          >
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="glass-card" style={{ borderColor: 'rgba(244, 63, 94, 0.4)', color: '#FDA4AF', background: 'rgba(244, 63, 94, 0.1)' }}>
          {error}
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid-4">
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#60A5FA', fontSize: '12px', fontWeight: '700' }}>
            <Users size={16} />
            <span>LOGGED IN ({selectedDate})</span>
          </div>
          <div style={{ fontSize: '30px', fontWeight: '800', color: '#FFF', marginTop: '8px' }}>
            {todaySummary.uniqueUsers}
          </div>
          <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
            {todaySummary.registeredStudents} Students • {todaySummary.demoGuests} Demo
          </div>
        </div>

        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#34D399', fontSize: '12px', fontWeight: '700' }}>
            <Clock size={16} />
            <span>ACTIVE TIME ({selectedDate})</span>
          </div>
          <div style={{ fontSize: '30px', fontWeight: '800', color: '#34D399', marginTop: '8px' }}>
            {todaySummary.totalActiveFormatted}
          </div>
          <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
            {todaySummary.totalActiveHours} hrs • {todaySummary.totalLogins} logins
          </div>
        </div>

        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#E879F9', fontSize: '12px', fontWeight: '700' }}>
            <Calendar size={16} />
            <span>MONTHLY USERS ({selectedMonth})</span>
          </div>
          <div style={{ fontSize: '30px', fontWeight: '800', color: '#E879F9', marginTop: '8px' }}>
            {monthlySummary.uniqueMonthlyUsers}
          </div>
          <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
            {monthlySummary.registeredStudents} Students • {monthlySummary.demoGuests} Demo
          </div>
        </div>

        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#FBBF24', fontSize: '12px', fontWeight: '700' }}>
            <TrendingUp size={16} />
            <span>MONTHLY HOURS ({selectedMonth})</span>
          </div>
          <div style={{ fontSize: '30px', fontWeight: '800', color: '#FBBF24', marginTop: '8px' }}>
            {monthlySummary.totalActiveFormatted}
          </div>
          <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
            {monthlySummary.totalActiveHours} hrs • {monthlySummary.totalLogins} logins
          </div>
        </div>
      </div>

      {/* 14-Day Daily Logins & 6-Month MAU Trend */}
      <div className="grid-2">
        <div className="glass-card">
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#FFF', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={17} color="#60A5FA" />
            <span>Last 14 Days — Daily Users & Hours</span>
          </h3>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '130px', paddingTop: '10px', overflowX: 'auto' }}>
            {dailyTrend.map(d => {
              const heightPct = d.uniqueUsers > 0 ? Math.max(12, Math.round((d.uniqueUsers / maxTrendUsers) * 100)) : 4;
              const isSelected = d.dateKey === selectedDate;
              return (
                <button
                  key={d.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(d.dateKey)}
                  title={`${d.dateKey}: ${d.uniqueUsers} users • ${d.totalActiveFormatted} (${d.totalLogins} logins)`}
                  style={{
                    flex: '1 0 22px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  <span style={{ fontSize: '10px', color: d.uniqueUsers > 0 ? '#E2E8F0' : '#475569', fontWeight: '700' }}>
                    {d.uniqueUsers}
                  </span>
                  <div style={{
                    width: '100%',
                    height: `${heightPct}%`,
                    minHeight: '4px',
                    borderRadius: '6px 6px 2px 2px',
                    background: isSelected
                      ? 'linear-gradient(180deg, #F59E0B, #EA580C)'
                      : d.uniqueUsers > 0
                        ? 'linear-gradient(180deg, #3B82F6, #6366F1)'
                        : 'rgba(255,255,255,0.06)'
                  }} />
                  <span style={{ fontSize: '9px', color: isSelected ? '#FBBF24' : '#64748B' }}>
                    {d.dateKey.slice(5)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="glass-card">
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#FFF', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={17} color="#E879F9" />
            <span>Last 6 Months — Monthly Active Users (MAU)</span>
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {monthlyHistory.map(m => {
              const barPct = m.uniqueUsers > 0 ? Math.max(6, Math.round((m.uniqueUsers / maxMonthUsers) * 100)) : 0;
              const isSelected = m.monthKey === selectedMonth;
              return (
                <div
                  key={m.monthKey}
                  onClick={() => setSelectedMonth(m.monthKey)}
                  style={{ cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                    <span style={{ color: isSelected ? '#E879F9' : '#CBD5E1', fontWeight: '700' }}>{m.monthKey}</span>
                    <span style={{ color: '#94A3B8' }}>
                      <strong style={{ color: '#FFF' }}>{m.uniqueUsers}</strong> users • {m.totalActiveFormatted} ({m.totalActiveHours}h)
                    </span>
                  </div>
                  <div style={{ height: '7px', background: 'rgba(255,255,255,0.06)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${barPct}%`,
                      height: '100%',
                      background: isSelected ? 'linear-gradient(90deg, #C084FC, #EC4899)' : 'linear-gradient(90deg, #8B5CF6, #3B82F6)'
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mode Switch: Daily vs Monthly User Details */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#FFF' }}>
            {viewMode === 'daily'
              ? `Users Active on ${selectedDate} (${dailyUsers.length})`
              : `Monthly Users in ${selectedMonth} (${monthlyUsers.length})`}
          </h3>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className={`btn ${viewMode === 'daily' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '7px 14px', fontSize: '12px' }}
              onClick={() => setViewMode('daily')}
            >
              Daily Log ({dailyUsers.length})
            </button>
            <button
              className={`btn ${viewMode === 'monthly' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '7px 14px', fontSize: '12px' }}
              onClick={() => setViewMode('monthly')}
            >
              Monthly Users ({monthlyUsers.length})
            </button>
          </div>
        </div>

        {loading && !data ? (
          <p style={{ color: '#94A3B8', fontSize: '13px' }}>Loading user activity...</p>
        ) : viewMode === 'daily' ? (
          dailyUsers.length === 0 ? (
            <p style={{ color: '#94A3B8', fontSize: '13px' }}>No student/demo logins recorded for {selectedDate} yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {dailyUsers.map(u => (
                <div
                  key={u.userKey}
                  style={{
                    background: '#121824',
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ color: '#FFF', fontSize: '14px' }}>{u.name}</strong>
                      <span style={{ color: '#94A3B8', fontSize: '12px' }}>({u.email || u.userKey})</span>
                      {u.isGuest ? (
                        <span className="badge badge-amber">DEMO</span>
                      ) : u.proAccess ? (
                        <span className="badge badge-amber" style={{ gap: '3px' }}><Crown size={10} /> PRO</span>
                      ) : (
                        <span className="badge badge-blue">STUDENT</span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span>First: {formatTimeOnly(u.firstSeenAt)}</span>
                      <span>• Last active: {formatTimeOnly(u.lastSeenAt)}</span>
                      {u.lastDevice && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          • <Laptop size={11} /> {u.lastDevice}
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="badge badge-purple">{u.loginCount} {u.loginCount === 1 ? 'login' : 'logins'}</span>
                    <span className="badge badge-emerald" style={{ fontSize: '12px' }}>
                      <Clock size={11} style={{ marginRight: '4px' }} />
                      {u.activeFormatted} ({u.activeHours}h)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          monthlyUsers.length === 0 ? (
            <p style={{ color: '#94A3B8', fontSize: '13px' }}>No users active in {selectedMonth} yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {monthlyUsers.map(u => (
                <div
                  key={u.userKey}
                  style={{
                    background: '#121824',
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ color: '#FFF', fontSize: '14px' }}>{u.name}</strong>
                      <span style={{ color: '#94A3B8', fontSize: '12px' }}>({u.email || u.userKey})</span>
                      {u.isGuest ? (
                        <span className="badge badge-amber">DEMO</span>
                      ) : u.proAccess ? (
                        <span className="badge badge-amber" style={{ gap: '3px' }}><Crown size={10} /> PRO</span>
                      ) : (
                        <span className="badge badge-blue">STUDENT</span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                      Active Days: <strong style={{ color: '#CBD5E1' }}>{u.activeDaysCount}</strong> • Total Logins: <strong style={{ color: '#CBD5E1' }}>{u.totalLogins}</strong> • Last Seen: {u.lastSeenAt ? new Date(u.lastSeenAt).toLocaleDateString() : '—'}
                    </div>
                  </div>

                  <span className="badge badge-emerald" style={{ fontSize: '12px' }}>
                    <Clock size={11} style={{ marginRight: '4px' }} />
                    {u.activeFormatted} ({u.activeHours}h)
                  </span>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
