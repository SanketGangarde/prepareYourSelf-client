import React, { useState, useEffect, useMemo } from 'react';
import {
  Award, Flame, CheckCircle, BarChart2, TrendingUp, AlertCircle,
  BookOpen, Clock, Users, Target, Play, RefreshCw
} from 'lucide-react';

function formatDuration(seconds) {
  if (!seconds || seconds <= 0) return '—';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export default function Analytics({ user = null, onOpenTests }) {
  const isAdmin = user?.role === 'admin';
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [adminOverview, setAdminOverview] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [topicFilter, setTopicFilter] = useState('ATTEMPTED'); // 'ATTEMPTED' | 'WEAK' | 'ALL'

  useEffect(() => {
    loadAnalytics();
  }, [user?.id, selectedStudentId]);

  const loadAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      if (isAdmin) {
        const overviewRes = await fetch('/api/analytics/admin/overview');
        if (overviewRes.ok) {
          const ov = await overviewRes.json();
          setAdminOverview(ov);

          const targetId = selectedStudentId || ov.studentSummaries?.find(s => s.hasData)?.student?.id || ov.studentSummaries?.[0]?.student?.id || '';
          if (targetId) {
            if (!selectedStudentId) setSelectedStudentId(targetId);
            const repRes = await fetch(`/api/analytics?userId=${encodeURIComponent(targetId)}`);
            if (repRes.ok) setReport(await repRes.json());
          } else {
            setReport(null);
          }
        } else {
          setError('Could not load student analytics overview.');
        }
      } else {
        const res = await fetch('/api/analytics');
        if (res.ok) {
          setReport(await res.json());
        } else {
          const errData = await res.json().catch(() => ({}));
          setError(errData.error || 'Could not load your aptitude analytics.');
        }
      }
    } catch (err) {
      setError('Failed to connect to analytics service.');
    } finally {
      setLoading(false);
    }
  };

  const displayedTopics = useMemo(() => {
    if (!report?.topicMastery) return [];
    if (topicFilter === 'ATTEMPTED') {
      return report.topicMastery.filter(t => t.seen > 0).sort((a, b) => a.accuracy - b.accuracy || b.seen - a.seen);
    }
    if (topicFilter === 'WEAK') {
      return report.topicMastery.filter(t => t.seen > 0 && t.accuracy < 75).sort((a, b) => a.accuracy - b.accuracy);
    }
    return [...report.topicMastery].sort((a, b) => b.seen - a.seen || a.topic.localeCompare(b.topic));
  }, [report, topicFilter]);

  if (loading && !report && !adminOverview) {
    return <div className="glass-card" style={{ color: '#94A3B8' }}>Loading real Aptitude performance analytics...</div>;
  }

  if (error) {
    return (
      <div className="glass-card" style={{ borderLeft: '4px solid #F43F5E' }}>
        <p style={{ color: '#FB7185', fontSize: '14px' }}>{error}</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* ==================== ADMIN COHORT OVERVIEW ==================== */}
      {isAdmin && adminOverview && (
        <div className="glass-card" style={{ borderLeft: '4px solid #A855F7' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <div>
              <span className="badge badge-purple" style={{ marginBottom: '6px' }}>ADMIN STUDENT ANALYTICS</span>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#FFF' }}>
                Student Aptitude Performance ({adminOverview.activeStudents} Active / {adminOverview.totalStudents} Registered)
              </h2>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', maxWidth: '100%' }}>
              <select
                className="form-select"
                style={{ minWidth: '200px', maxWidth: '100%', flex: '1 1 220px' }}
                value={selectedStudentId}
                onChange={e => setSelectedStudentId(e.target.value)}
              >
                {adminOverview.studentSummaries.map(row => (
                  <option key={row.student.id} value={row.student.id}>
                    {row.student.name} ({row.totalAttempts} attempts • {row.overallScorePercentage}%)
                  </option>
                ))}
              </select>
              <button className="btn btn-outline" onClick={loadAnalytics} title="Refresh Analytics">
                <RefreshCw size={15} />
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: '#94A3B8', textAlign: 'left' }}>
                  <th style={{ padding: '10px 8px' }}>Student</th>
                  <th style={{ padding: '10px 8px' }}>Attempts</th>
                  <th style={{ padding: '10px 8px' }}>Aptitude Qs</th>
                  <th style={{ padding: '10px 8px' }}>Score %</th>
                  <th style={{ padding: '10px 8px' }}>Best %</th>
                  <th style={{ padding: '10px 8px' }}>Weakest Topic</th>
                  <th style={{ padding: '10px 8px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {adminOverview.studentSummaries.map(row => {
                  const isSelected = row.student.id === selectedStudentId;
                  return (
                    <tr
                      key={row.student.id}
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                        background: isSelected ? 'rgba(139, 92, 246, 0.1)' : 'transparent'
                      }}
                    >
                      <td style={{ padding: '10px 8px' }}>
                        <div style={{ fontWeight: '700', color: '#FFF' }}>{row.student.name}</div>
                        <div style={{ fontSize: '11px', color: '#64748B' }}>{row.student.email}</div>
                      </td>
                      <td style={{ padding: '10px 8px', color: '#CBD5E1' }}>
                        {row.totalAttempts} ({row.mockTestsCount}T / {row.drillsCount}D)
                      </td>
                      <td style={{ padding: '10px 8px', color: '#CBD5E1' }}>
                        {row.aptitudeCorrect} / {row.aptitudeQuestionsSeen}
                      </td>
                      <td style={{ padding: '10px 8px' }}>
                        <span className={`badge ${row.overallScorePercentage >= 70 ? 'badge-emerald' : row.hasData ? 'badge-amber' : 'badge-blue'}`}>
                          {row.hasData ? `${row.overallScorePercentage}%` : 'No data'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 8px', color: '#34D399', fontWeight: '600' }}>
                        {row.hasData ? `${row.bestScorePct}%` : '—'}
                      </td>
                      <td style={{ padding: '10px 8px', color: '#FB7185' }}>
                        {row.weakestTopic ? `${row.weakestTopic.topic} (${row.weakestTopic.accuracy}%)` : '—'}
                      </td>
                      <td style={{ padding: '10px 8px' }}>
                        <button
                          className={`btn ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                          style={{ padding: '5px 10px', fontSize: '11px' }}
                          onClick={() => setSelectedStudentId(row.student.id)}
                        >
                          {isSelected ? 'Viewing' : 'Inspect'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== EMPTY STATE (NO FAKE DATA) ==================== */}
      {report && !report.hasData && (
        <div className="glass-card" style={{ textAlign: 'center', padding: '44px 24px' }}>
          <Target size={42} color="#60A5FA" style={{ marginBottom: '14px' }} />
          <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#FFF', marginBottom: '8px' }}>
            {isAdmin ? `No Aptitude Data Yet for ${report.student?.name}` : 'No Aptitude Attempts Recorded Yet'}
          </h2>
          <p style={{ fontSize: '14px', color: '#94A3B8', maxWidth: '520px', margin: '0 auto 22px auto', lineHeight: '1.6' }}>
            Your analytics are 100% real and calculated directly from your completed Mock Tests and Aptitude Topic Drills. Complete your first test or drill to see score trends, topic accuracy, and weak areas.
          </p>
          {onOpenTests && !isAdmin && (
            <button className="btn btn-primary" onClick={onOpenTests}>
              <Play size={16} />
              <span>Go to Mock Tests & Topic Drills</span>
            </button>
          )}
        </div>
      )}

      {/* ==================== REAL APTITUDE REPORT ==================== */}
      {report && report.hasData && (
        <>
          {/* Inspecting Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Users size={18} color="#60A5FA" />
              <span style={{ fontSize: '15px', fontWeight: '700', color: '#FFF' }}>
                Aptitude Analysis for: {report.student?.name}
              </span>
              <span className="badge badge-blue">
                {report.mockTestsCount} Mock Tests • {report.drillsCount} Topic Drills
              </span>
            </div>
            <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={loadAnalytics}>
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>

          {/* 4 Real KPI Cards */}
          <div className="grid-4">
            <div className="glass-card" style={{ borderLeft: '4px solid #3B82F6' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#60A5FA' }}>OVERALL APTITUDE SCORE</span>
                <Award size={20} color="#3B82F6" />
              </div>
              <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#FFF' }}>{report.overallScorePercentage}%</h2>
              <p style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
                {report.aptitudeCorrect} correct out of {report.aptitudeQuestionsSeen} questions
              </p>
              <div style={{ marginTop: '10px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ width: `${report.overallScorePercentage}%`, height: '100%', background: 'linear-gradient(90deg, #3B82F6, #10B981)' }}></div>
              </div>
            </div>

            <div className="glass-card" style={{ borderLeft: '4px solid #8B5CF6' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#C084FC' }}>ATTEMPTED ACCURACY</span>
                <BarChart2 size={20} color="#8B5CF6" />
              </div>
              <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#FFF' }}>{report.overallAccuracy}%</h2>
              <p style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
                ✓ {report.aptitudeCorrect} • ✗ {report.aptitudeIncorrect} • Skipped {report.aptitudeUnanswered}
              </p>
            </div>

            <div className="glass-card" style={{ borderLeft: '4px solid #10B981' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#34D399' }}>BEST / AVG TEST SCORE</span>
                <TrendingUp size={20} color="#10B981" />
              </div>
              <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#FFF' }}>
                {report.bestScorePct}% <span style={{ fontSize: '16px', color: '#94A3B8', fontWeight: '600' }}>/ {report.averageScorePct}%</span>
              </h2>
              <p style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
                Latest: {report.latestScorePct}% • Across {report.totalAttempts} sessions
              </p>
            </div>

            <div className="glass-card" style={{ borderLeft: '4px solid #F59E0B' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#FBBF24' }}>COVERAGE & PACE</span>
                <Flame size={20} color="#F59E0B" />
              </div>
              <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#FFF' }}>
                {report.topicsCoveredCount} / {report.totalTopicsCount}
              </h2>
              <p style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
                Topics covered • {report.streakDays}d streak • {report.avgSecondsPerQuestion > 0 ? `${report.avgSecondsPerQuestion}s/Q` : 'Pace N/A'}
              </p>
            </div>
          </div>

          {/* Difficulty Breakdown + Recommendation & Strengths/Weaknesses */}
          <div className="grid-2">
            <div className="glass-card">
              <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#F1F5F9', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={18} color="#60A5FA" />
                <span>Difficulty-Wise Accuracy</span>
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {['Easy', 'Medium', 'Hard'].map(diff => {
                  const d = report.difficultyStats?.[diff] || { seen: 0, correct: 0, accuracy: 0 };
                  const color = diff === 'Easy' ? '#10B981' : diff === 'Medium' ? '#F59E0B' : '#F43F5E';
                  return (
                    <div key={diff}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                        <span style={{ color: '#FFF' }}>{diff}</span>
                        <span style={{ color: d.seen > 0 ? color : '#64748B' }}>
                          {d.seen > 0 ? `${d.accuracy}% (${d.correct}/${d.seen})` : '0 attempted'}
                        </span>
                      </div>
                      <div style={{ height: '8px', background: '#121824', borderRadius: '10px', overflow: 'hidden' }}>
                        <div style={{ width: `${d.accuracy}%`, height: '100%', background: color }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Strongest vs Weakest Highlights */}
              <div className="responsive-split-2" style={{ marginTop: '22px' }}>
                <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', padding: '12px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#34D399', marginBottom: '6px' }}>STRONGEST TOPICS</div>
                  {report.strongestTopics.length === 0 ? (
                    <div style={{ fontSize: '12px', color: '#64748B' }}>Keep practicing to unlock</div>
                  ) : report.strongestTopics.map(t => (
                    <div key={t.topic} style={{ fontSize: '12px', color: '#E2E8F0', marginBottom: '3px' }}>
                      {t.topic}: <strong>{t.accuracy}%</strong> ({t.correct}/{t.seen})
                    </div>
                  ))}
                </div>

                <div style={{ background: 'rgba(244, 63, 94, 0.08)', border: '1px solid rgba(244, 63, 94, 0.25)', padding: '12px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#FB7185', marginBottom: '6px' }}>NEEDS FOCUS</div>
                  {report.weakestTopics.length === 0 ? (
                    <div style={{ fontSize: '12px', color: '#64748B' }}>No weak topics found</div>
                  ) : report.weakestTopics.map(t => (
                    <div key={t.topic} style={{ fontSize: '12px', color: '#E2E8F0', marginBottom: '3px' }}>
                      {t.topic}: <strong>{t.accuracy}%</strong> ({t.correct}/{t.seen})
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recommendation & Attempt History */}
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#F1F5F9' }}>
                Score History & Personalized Insight
              </h3>

              <div style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', padding: '14px', borderRadius: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <AlertCircle size={17} color="#60A5FA" />
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#60A5FA' }}>DATA-DRIVEN RECOMMENDATION</span>
                </div>
                <p style={{ fontSize: '13px', color: '#CBD5E1', lineHeight: '1.5' }}>{report.recommendation}</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '290px', overflowY: 'auto' }}>
                {report.attemptHistory.map((att, idx) => (
                  <div key={att.id || idx} style={{ background: '#121824', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <CheckCircle size={17} color={att.percentage >= 70 ? '#10B981' : att.percentage >= 40 ? '#F59E0B' : '#F43F5E'} />
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: '600', color: '#FFF' }}>{att.title}</div>
                        <div style={{ fontSize: '11px', color: '#64748B' }}>
                          {att.source === 'topic_drill' ? 'Topic Drill' : 'Mock Test'} • {new Date(att.date).toLocaleDateString()} {new Date(att.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Time: {formatDuration(att.timeTakenSeconds)}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <span className={`badge ${att.percentage >= 70 ? 'badge-emerald' : att.percentage >= 40 ? 'badge-amber' : 'badge-rose'}`}>
                        {att.aptitudeCorrect}/{att.aptitudeTotal} ({att.percentage}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Topic-Wise Aptitude Mastery Matrix */}
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#F1F5F9', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookOpen size={20} color="#3B82F6" />
                <span>Aptitude Topic-Wise Mastery</span>
              </h3>

              <div style={{ display: 'flex', gap: '8px' }}>
                {[
                  { id: 'ATTEMPTED', label: `Attempted (${report.topicsCoveredCount})` },
                  { id: 'WEAK', label: `Needs Focus (${report.topicMastery.filter(t => t.seen > 0 && t.accuracy < 75).length})` },
                  { id: 'ALL', label: `All ${report.totalTopicsCount} Topics` }
                ].map(tab => (
                  <button
                    key={tab.id}
                    className={`btn ${topicFilter === tab.id ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                    onClick={() => setTopicFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {displayedTopics.length === 0 ? (
              <p style={{ color: '#94A3B8', fontSize: '13px' }}>No topics match this filter.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '14px' }}>
                {displayedTopics.map(item => {
                  const barColor = item.status === 'Strong' ? '#10B981' : item.status === 'Improving' ? '#F59E0B' : item.status === 'Needs Focus' ? '#F43F5E' : '#334155';
                  const badgeClass = item.status === 'Strong' ? 'badge-emerald' : item.status === 'Improving' ? 'badge-amber' : item.status === 'Needs Focus' ? 'badge-rose' : 'badge-blue';
                  return (
                    <div key={item.topic} style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#FFF' }}>{item.topic}</span>
                        <span className={`badge ${badgeClass}`} style={{ fontSize: '10px', padding: '2px 8px' }}>{item.status}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#94A3B8', marginBottom: '6px' }}>
                        <span>{item.seen > 0 ? `${item.correct} / ${item.seen} correct` : 'Not attempted'}</span>
                        <strong style={{ color: barColor }}>{item.seen > 0 ? `${item.accuracy}%` : '—'}</strong>
                      </div>
                      <div style={{ height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${item.accuracy}%`, height: '100%', background: barColor }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
