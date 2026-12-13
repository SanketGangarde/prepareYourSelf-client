import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock, CheckCircle2, XCircle, RotateCcw, ArrowRight, ArrowLeft,
  Cpu, Sparkles, Lock, Play, ShieldAlert, FileText, Target, BookOpen,
  BarChart2, Key, ShieldCheck, Unlock, Code2, ExternalLink, Lightbulb, X
} from 'lucide-react';
import TestCodingIdeSection from '../components/TestCodingIdeSection';

const DIFFICULTIES = ['ALL', 'Easy', 'Medium', 'Hard'];

function getDifficultyBadgeClass(difficulty) {
  if (difficulty === 'Easy') return 'badge-emerald';
  if (difficulty === 'Hard') return 'badge-rose';
  return 'badge-amber';
}

export default function MCQMockTest({ initialSubject = 'ALL', user = null, onUserUpdate, onOpenAdmin }) {
  const [mode, setMode] = useState('tests'); // 'tests' | 'drill'
  const [savedTests, setSavedTests] = useState([]);
  const [dailyQuota, setDailyQuota] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hubFilter, setHubFilter] = useState('ALL'); // 'ALL' | 'FREE' | 'PAID'

  // Aptitude 1,100-Q, English 500-Q & Core CS 900-Q Bank Metadata
  const [aptitudeMeta, setAptitudeMeta] = useState({
    total: 0,
    topics: [],
    difficulties: { Easy: 0, Medium: 0, Hard: 0 }
  });
  const [englishMeta, setEnglishMeta] = useState({
    total: 0,
    topics: [],
    difficulties: { Easy: 0, Medium: 0, Hard: 0 }
  });
  const [technicalMeta, setTechnicalMeta] = useState({
    total: 0,
    topics: [],
    difficulties: { Easy: 0, Medium: 0, Hard: 0 }
  });

  // Redeem Access Code Modal
  const [unlockModalTest, setUnlockModalTest] = useState(null);
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemError, setRedeemError] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [redeemSuccess, setRedeemSuccess] = useState('');

  // Active Timed Test State (MCQ + optional DSA)
  const [activeTest, setActiveTest] = useState(null);
  const [testActive, setTestActive] = useState(false);
  const [activeSection, setActiveSection] = useState('mcq'); // 'mcq' | 'dsa'
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [dsaResponses, setDsaResponses] = useState({});
  const [revealedHints, setRevealedHints] = useState({});
  const [timeLeft, setTimeLeft] = useState(1800);
  const [testDurationSeconds, setTestDurationSeconds] = useState(1800);
  const [testResult, setTestResult] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [reviewFilter, setReviewFilter] = useState('ALL');

  // Self-Paced Topic Drill State (Aptitude, English & Core CS)
  const [drillSubject, setDrillSubject] = useState('aptitude'); // 'aptitude' | 'english' | 'technical'
  const [drillTopic, setDrillTopic] = useState('ALL');
  const [drillDifficulty, setDrillDifficulty] = useState('ALL');
  const [drillCount, setDrillCount] = useState(15);
  const [drillQuestions, setDrillQuestions] = useState([]);
  const [drillIndex, setDrillIndex] = useState(0);
  const [drillAnswers, setDrillAnswers] = useState({});
  const [drillLoading, setDrillLoading] = useState(false);
  const [drillFinished, setDrillFinished] = useState(false);
  const [drillStartedAt, setDrillStartedAt] = useState(null);

  const [now, setNow] = useState(Date.now());
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (initialSubject === 'Aptitude (C-CAT)') {
      setMode('tests');
    }
  }, [initialSubject]);

  useEffect(() => {
    fetchSavedTests();
    fetchDailyQuota();
    fetchAptitudeMeta();
    fetchEnglishMeta();
    fetchTechnicalMeta();
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [user?.id, user?.proAccess, user?.unlockedTests?.length]);

  useEffect(() => {
    let timer;
    if (testActive && timeLeft > 0 && !testResult) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && testActive && !testResult) {
      handleSubmitTest();
    }
    return () => clearInterval(timer);
  }, [testActive, timeLeft, testResult]);

  const fetchAptitudeMeta = async () => {
    try {
      const res = await fetch('/api/mcq/aptitude/meta');
      if (res.ok) setAptitudeMeta(await res.json());
    } catch (err) {
      console.error('Failed to fetch aptitude metadata:', err);
    }
  };

  const fetchEnglishMeta = async () => {
    try {
      const res = await fetch('/api/mcq/english/meta');
      if (res.ok) setEnglishMeta(await res.json());
    } catch (err) {
      console.error('Failed to fetch english metadata:', err);
    }
  };

  const fetchTechnicalMeta = async () => {
    try {
      const res = await fetch('/api/mcq/technical/meta');
      if (res.ok) setTechnicalMeta(await res.json());
    } catch (err) {
      console.error('Failed to fetch core CS metadata:', err);
    }
  };

  const fetchSavedTests = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/mcq/tests');
      if (res.ok) setSavedTests(await res.json());
    } catch (err) {
      console.error('Failed to fetch saved tests:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDailyQuota = async () => {
    try {
      const res = await fetch('/api/mcq/daily-quota');
      if (res.ok) setDailyQuota(await res.json());
    } catch (err) {
      console.error('Failed to fetch daily quota:', err);
    }
  };

  const handleStartTest = async (test) => {
    if (!test.isUnlocked) {
      setRedeemError('');
      setRedeemSuccess('');
      setRedeemCode('');
      setUnlockModalTest(test);
      return;
    }

    if (dailyQuota?.limitReached) {
      alert(
        'Demo Student daily IP limit reached (3/3 free tests used today from this IP). Register a free Student account for unlimited free tests, or get 1-Year Pro Pass for paid tests too.'
      );
      return;
    }

    setLoading(true);
    setSubmitError(null);
    setReviewFilter('ALL');
    try {
      const res = await fetch(`/api/mcq/tests/${test._id}`);
      const data = await res.json();
      if (res.ok) {
        if (data.isLocked) {
          alert(`Test is locked for re-attempt. Remaining time: ${formatRemainingTime(data.remainingCooldownMs)}`);
          return;
        }

        const hasMcqs = Array.isArray(data.questions) && data.questions.length > 0;
        const durationSecs = (data.durationMinutes || data.questions?.length || 30) * 60;
        const initDsa = {};
        if (Array.isArray(data.dsaQuestions)) {
          data.dsaQuestions.forEach((dq, idx) => {
            initDsa[idx] = {
              language: 'javascript',
              code: dq.starterCode?.javascript || '',
              codeByLang: { ...(dq.starterCode || {}) },
              lastRun: null,
              completed: false,
              notes: ''
            };
          });
        }
        setActiveTest(data);
        setTestActive(true);
        setActiveSection(hasMcqs ? 'mcq' : 'dsa');
        setCurrentIndex(0);
        setUserAnswers({});
        setDsaResponses(initDsa);
        setRevealedHints({});
        setTimeLeft(durationSecs);
        setTestDurationSeconds(durationSecs);
        setTestResult(null);
      } else if (res.status === 403 && data.requiresPayment) {
        setUnlockModalTest(test);
      } else if (res.status === 429 && data.dailyLimitReached) {
        if (data.dailyQuota) setDailyQuota(data.dailyQuota);
        alert(data.error || 'Daily test limit reached.');
      } else {
        alert(data.error || 'Could not load test details');
      }
    } catch (err) {
      alert('Failed to load test: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRedeemCode = async (e) => {
    e.preventDefault();
    setRedeemError('');
    setRedeemSuccess('');
    setRedeemLoading(true);

    try {
      const res = await fetch('/api/mcq/redeem-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: redeemCode })
      });
      const data = await res.json();
      if (res.ok) {
        setRedeemSuccess(data.message || 'Unlocked!');
        if (data.user && onUserUpdate) {
          onUserUpdate(data.user);
        }
        await fetchSavedTests();
        setTimeout(() => {
          setUnlockModalTest(null);
          setRedeemCode('');
          setRedeemSuccess('');
        }, 1200);
      } else {
        setRedeemError(data.error || 'Invalid access code.');
      }
    } catch (err) {
      setRedeemError('Network error. Please try again.');
    } finally {
      setRedeemLoading(false);
    }
  };

  const handleOptionSelect = (optionIdx) => {
    setUserAnswers({ ...userAnswers, [currentIndex]: optionIdx });
  };

  const handleSubmitTest = async () => {
    if (!activeTest) return;
    setLoading(true);
    setSubmitError(null);
    try {
      const timeTakenSeconds = Math.max(0, testDurationSeconds - timeLeft);
      const compactDsaResponses = {};
      Object.entries(dsaResponses || {}).forEach(([k, v]) => {
        compactDsaResponses[k] = {
          language: v?.language || 'javascript',
          code: v?.code || '',
          completed: Boolean(v?.completed),
          notes: v?.notes || ''
        };
      });
      const res = await fetch(`/api/mcq/tests/${activeTest._id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: userAnswers, dsaResponses: compactDsaResponses, timeTakenSeconds })
      });
      const data = await res.json();
      if (res.ok) {
        setTestResult(data);
        setTestActive(false);
        if (data.dailyQuota) setDailyQuota(data.dailyQuota);
        else fetchDailyQuota();
        fetchSavedTests();
      } else {
        if (res.status === 429 && data.dailyQuota) setDailyQuota(data.dailyQuota);
        setSubmitError(data.error || 'Failed to submit test');
      }
    } catch (err) {
      setSubmitError('Submission error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Self-paced Aptitude, English & Core CS Topic Drill handlers
  const DRILL_CONFIG = {
    aptitude: {
      meta: aptitudeMeta,
      fallbackTotal: 1100,
      fallbackTopics: 23,
      title: 'Aptitude Topic Drill Studio',
      subtitle: (topicsLen, total) => `Practice any of the ${topicsLen} quantitative & logical reasoning topics from the ${total}-question bank.`,
      practiceUrl: '/api/mcq/aptitude/practice',
      submitUrl: '/api/mcq/aptitude/drill-submit'
    },
    english: {
      meta: englishMeta,
      fallbackTotal: 500,
      fallbackTopics: 13,
      title: 'English & Verbal Drill Studio',
      subtitle: (topicsLen, total) => `Practice any of the ${topicsLen} English grammar & vocabulary topics from the ${total}-question bank.`,
      practiceUrl: '/api/mcq/english/practice',
      submitUrl: '/api/mcq/english/drill-submit'
    },
    technical: {
      meta: technicalMeta,
      fallbackTotal: 900,
      fallbackTopics: 6,
      title: 'Core CS & Technical Drill Studio',
      subtitle: (topicsLen, total) => `Practice any of the ${topicsLen} Core CS subjects (OS, Networking, DBMS, SQL, OOPs, HTML) from the ${total}-question bank.`,
      practiceUrl: '/api/mcq/technical/practice',
      submitUrl: '/api/mcq/technical/drill-submit'
    }
  };

  const activeDrillCfg = DRILL_CONFIG[drillSubject] || DRILL_CONFIG.aptitude;
  const activeDrillMeta = activeDrillCfg.meta;

  const handleStartDrill = async () => {
    setDrillLoading(true);
    setDrillFinished(false);
    setDrillAnswers({});
    setDrillIndex(0);
    try {
      const params = new URLSearchParams({
        topic: drillTopic,
        difficulty: drillDifficulty,
        limit: String(drillCount)
      });
      const res = await fetch(`${activeDrillCfg.practiceUrl}?${params.toString()}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.questions) && data.questions.length > 0) {
        setDrillQuestions(data.questions);
        setDrillStartedAt(Date.now());
      } else {
        alert('No questions matched the selected topic & difficulty filter.');
      }
    } catch (err) {
      alert('Failed to load practice drill: ' + err.message);
    } finally {
      setDrillLoading(false);
    }
  };

  const handleDrillAnswer = (optIdx) => {
    if (drillAnswers[drillIndex] !== undefined) return;
    setDrillAnswers({ ...drillAnswers, [drillIndex]: optIdx });
  };

  const handleFinishDrill = async () => {
    setDrillFinished(true);
    try {
      const timeTakenSeconds = drillStartedAt ? Math.round((Date.now() - drillStartedAt) / 1000) : 0;
      await fetch(activeDrillCfg.submitUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: drillTopic,
          difficulty: drillDifficulty,
          questions: drillQuestions,
          answers: drillAnswers,
          timeTakenSeconds
        })
      });
    } catch (err) {
      console.error('Failed to record drill analytics:', err);
    }
  };

  const formatRemainingTime = (remainingMs) => {
    if (!remainingMs || remainingMs <= 0) return '00:00:00';
    const totalSecs = Math.floor(remainingMs / 1000);
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hours.toString().padStart(2, '0')}h ${mins.toString().padStart(2, '0')}m ${secs.toString().padStart(2, '0')}s`;
  };

  const formatTimerMinSec = (seconds) => {
    const safe = Math.max(0, Math.floor(seconds || 0));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    if (hrs > 0) {
      return `${hrs}:${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const formatTimeSpent = (seconds) => {
    const safe = Math.max(0, Math.round(seconds || 0));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  const getLiveCooldown = (test) => {
    if (!test.lastAttemptedAt) return { isLocked: false, remainingMs: 0 };
    const COOLDOWN_MS = 24 * 60 * 60 * 1000;
    const lastTime = new Date(test.lastAttemptedAt).getTime();
    const elapsed = now - lastTime;
    if (elapsed < COOLDOWN_MS) {
      return { isLocked: true, remainingMs: COOLDOWN_MS - elapsed };
    }
    return { isLocked: false, remainingMs: 0 };
  };

  const filteredTests = useMemo(() => {
    if (hubFilter === 'FREE') return savedTests.filter(t => t.accessType !== 'paid');
    if (hubFilter === 'PAID') return savedTests.filter(t => t.accessType === 'paid');
    return savedTests;
  }, [savedTests, hubFilter]);

  const topicBreakdown = useMemo(() => {
    if (!testResult?.feedback) return [];
    const map = new Map();
    for (const item of testResult.feedback) {
      const label = item.topicTag || item.subject || 'General';
      if (!map.has(label)) map.set(label, { topic: label, correct: 0, total: 0 });
      const entry = map.get(label);
      entry.total++;
      if (item.isCorrect) entry.correct++;
    }
    return Array.from(map.values())
      .map(e => ({ ...e, pct: Math.round((e.correct / e.total) * 100) }))
      .sort((a, b) => a.pct - b.pct);
  }, [testResult]);

  const filteredReviewItems = useMemo(() => {
    if (!testResult?.feedback) return [];
    if (reviewFilter === 'INCORRECT') return testResult.feedback.filter(f => !f.isCorrect);
    if (reviewFilter === 'CORRECT') return testResult.feedback.filter(f => f.isCorrect);
    return testResult.feedback;
  }, [testResult, reviewFilter]);

  const drillStats = useMemo(() => {
    let correct = 0;
    let answered = 0;
    drillQuestions.forEach((q, idx) => {
      if (drillAnswers[idx] !== undefined) {
        answered++;
        if (drillAnswers[idx] === q.correctOption) correct++;
      }
    });
    return {
      correct,
      answered,
      total: drillQuestions.length,
      accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0
    };
  }, [drillQuestions, drillAnswers]);

  const activeQuestion = activeTest?.questions?.[currentIndex];
  const dsaList = activeTest?.dsaQuestions || [];
  const hasMcqSection = (activeTest?.questions?.length || 0) > 0;
  const hasAptSection = Boolean(activeTest?.questions?.some(q => q.section === 'Aptitude' || q.subject === 'Aptitude (C-CAT)' || q.subject === 'Aptitude'));
  const hasEngSection = Boolean(activeTest?.questions?.some(q => q.section === 'English' || q.subject === 'English'));
  const hasTechSection = Boolean(activeTest?.questions?.some(q => q.section !== 'Aptitude' && q.subject !== 'Aptitude (C-CAT)' && q.subject !== 'Aptitude' && q.section !== 'English' && q.subject !== 'English'));
  const hasDsaSection = dsaList.length > 0;
  const currentDrillQ = drillQuestions[drillIndex];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Mode Switcher Bar */}
      {!testActive && !testResult && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              className={`btn ${mode === 'tests' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setMode('tests')}
            >
              <FileText size={16} />
              <span>Mock Tests Hub ({savedTests.length})</span>
            </button>
            <button
              className={`btn ${mode === 'drill' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setMode('drill')}
              style={mode === 'drill' ? { background: 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)', border: 'none' } : {}}
            >
              <Target size={16} />
              <span>Topic Practice Drill ({(aptitudeMeta.total || 1100) + (englishMeta.total || 500) + (technicalMeta.total || 900)} Qs)</span>
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {!isAdmin && (
              <button
                className="btn btn-outline"
                style={{ padding: '7px 14px', fontSize: '12px', borderColor: 'rgba(245, 158, 11, 0.4)', color: '#FBBF24' }}
                onClick={() => {
                  setRedeemError('');
                  setRedeemSuccess('');
                  setRedeemCode('');
                  setUnlockModalTest({ _id: 'PRO_ALL', title: 'Redeem Access Code', price: 0 });
                }}
              >
                <Key size={14} />
                <span>Redeem Access Code</span>
              </button>
            )}
            {isAdmin && onOpenAdmin && (
              <button
                className="btn btn-primary"
                style={{ padding: '8px 16px', fontSize: '12px', background: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)', border: 'none' }}
                onClick={onOpenAdmin}
              >
                <ShieldCheck size={15} />
                <span>Open Admin Test Builder</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODE 1: MOCK TESTS HUB ==================== */}
      {mode === 'tests' && !testActive && !testResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '14px' }}>
              <div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                  <span className="badge badge-purple">PLACEMENT TESTS</span>
                  <span className="badge badge-emerald">FREE & PAID ACCESS</span>
                </div>
                <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#FFF' }}>Placement Practice Tests Hub</h2>
                <p style={{ fontSize: '13px', color: '#94A3B8', marginTop: '4px' }}>
                  {isAdmin
                    ? 'Previewing all published & hidden tests. Use Admin Test Builder to create Free/Paid tests and configure section counts.'
                    : 'Attempt Free tests right away or unlock Paid tests using an Admin-issued Access Code.'}
                </p>
              </div>

              {/* Free / Paid Filter Pills */}
              <div style={{ display: 'flex', gap: '8px' }}>
                {[
                  { id: 'ALL', label: `All (${savedTests.length})` },
                  { id: 'FREE', label: `Free (${savedTests.filter(t => t.accessType !== 'paid').length})` },
                  { id: 'PAID', label: `Paid (${savedTests.filter(t => t.accessType === 'paid').length})` }
                ].map(f => (
                  <button
                    key={f.id}
                    className={`btn ${hubFilter === f.id ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '6px 14px', fontSize: '12px' }}
                    onClick={() => setHubFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {dailyQuota && (
              <div
                style={{
                  background: dailyQuota.limitReached
                    ? 'rgba(244, 63, 94, 0.12)'
                    : dailyQuota.isUnlimited
                      ? 'rgba(16, 185, 129, 0.10)'
                      : 'rgba(59, 130, 246, 0.10)',
                  border: `1px solid ${
                    dailyQuota.limitReached
                      ? 'rgba(244, 63, 94, 0.35)'
                      : dailyQuota.isUnlimited
                        ? 'rgba(16, 185, 129, 0.30)'
                        : 'rgba(59, 130, 246, 0.25)'
                  }`,
                  borderRadius: '10px',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  fontSize: '13px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span className={`badge ${dailyQuota.isUnlimited ? 'badge-emerald' : dailyQuota.limitReached ? 'badge-rose' : 'badge-amber'}`}>
                    {dailyQuota.label}
                  </span>
                  <span style={{ color: '#E2E8F0', fontWeight: '600' }}>
                    {dailyQuota.isUnlimited
                      ? (dailyQuota.canTakePaidTests
                          ? 'Unlimited Free & Paid tests active.'
                          : 'Unlimited Free tests active.')
                      : dailyQuota.limitReached
                        ? `Demo IP daily limit reached (${dailyQuota.usedToday}/${dailyQuota.dailyLimit} free tests used today).`
                        : `${dailyQuota.usedToday}/${dailyQuota.dailyLimit} free tests used today from this IP • ${dailyQuota.remainingToday} remaining.`}
                  </span>
                </div>
                {!dailyQuota.isUnlimited ? (
                  <span style={{ fontSize: '12px', color: '#94A3B8' }}>
                    Register free for unlimited free tests, or get 1-Year Pro Pass for paid tests too.
                  </span>
                ) : !dailyQuota.canTakePaidTests ? (
                  <span style={{ fontSize: '12px', color: '#94A3B8' }}>
                    Unlock Paid tests via 1-Year Pro Pass (Admin approval / Access Code).
                  </span>
                ) : null}
              </div>
            )}
          </div>

          {/* Saved Tests Grid */}
          <div className="glass-card">
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#F1F5F9', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={20} color="#60A5FA" />
              <span>Available Tests ({filteredTests.length})</span>
            </h3>

            {loading && savedTests.length === 0 ? (
              <p style={{ color: '#94A3B8' }}>Loading tests archive...</p>
            ) : filteredTests.length === 0 ? (
              <div style={{ background: '#121824', padding: '40px', borderRadius: '16px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <Cpu size={36} color="#C084FC" style={{ marginBottom: '12px' }} />
                <h4 style={{ fontSize: '18px', fontWeight: '700', color: '#FFF', marginBottom: '8px' }}>No Tests Found</h4>
                <p style={{ fontSize: '13px', color: '#94A3B8', marginBottom: '16px' }}>
                  {isAdmin ? 'Create a new Free or Paid test in the Admin Console.' : 'No tests match this filter yet.'}
                </p>
                {isAdmin && onOpenAdmin && (
                  <button className="btn btn-primary" onClick={onOpenAdmin}>
                    <Sparkles size={16} />
                    <span>Create Test in Admin Console</span>
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '16px' }}>
                {filteredTests.map(test => {
                  const cooldown = getLiveCooldown(test);
                  const isCooldownLocked = cooldown.isLocked;
                  const isPaid = test.accessType === 'paid';
                  const isPaywallLocked = isPaid && !test.isUnlocked;
                  const createdLabel = test.createdAt
                    ? `${new Date(test.createdAt).toLocaleDateString()} ${new Date(test.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : `Archived Test #${test.testNumber}`;

                  return (
                    <div
                      key={test._id}
                      style={{
                        background: '#121824',
                        borderRadius: '16px',
                        padding: '20px',
                        border: `1px solid ${isPaywallLocked ? 'rgba(245, 158, 11, 0.38)' : isCooldownLocked ? 'rgba(244, 63, 94, 0.3)' : 'var(--border-color)'}`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '16px',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '10px' }}>
                          <span style={{ fontSize: '17px', fontWeight: '800', color: '#FFF', lineHeight: '1.3' }}>{test.title}</span>
                          <span className={`badge ${isPaid ? (test.isUnlocked ? 'badge-emerald' : 'badge-amber') : 'badge-emerald'}`} style={{ flexShrink: 0 }}>
                            {isPaid ? (test.isUnlocked ? `UNLOCKED (₹${test.price})` : `PAID • ₹${test.price}`) : 'FREE'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
                          <span className="badge badge-blue">{test.subject}</span>
                          <span className="badge badge-purple">{test.mcqCount ?? test.questionCount} MCQs</span>
                          {test.dsaCount > 0 && (
                            <span className="badge badge-emerald">{test.dsaCount} Coding</span>
                          )}
                          <span className="badge badge-amber">{test.totalMarks ?? test.maxMarks ?? test.questionCount} Marks</span>
                          <span className="badge badge-blue">{test.durationMinutes || 30} Mins</span>
                          {!test.isPublished && <span className="badge badge-rose">HIDDEN</span>}
                          {test.attemptsCount > 0 ? (
                            <span className={`badge ${test.passed === null ? 'badge-blue' : test.passed ? 'badge-emerald' : 'badge-rose'}`}>
                              {test.latestMarksObtained ?? test.latestScore}/{test.totalMarks ?? test.maxMarks ?? (test.mcqCount ?? test.questionCount)} Marks ({test.latestPercentage}%)
                            </span>
                          ) : (
                            <span className="badge badge-amber">Unattempted</span>
                          )}
                        </div>

                        <div style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '6px' }}>
                          Marking: +{test.markingScheme?.aptitudeMarks ?? 1} Apt
                          {test.englishCount > 0 ? ` • +${test.markingScheme?.englishMarks ?? 1} Eng` : ''}
                          {(test.technicalCount > 0 || (!test.aptitudeCount && !test.englishCount)) ? ` • +${test.markingScheme?.technicalMarks ?? 1} Tech` : ''}
                          {test.dsaCount > 0 ? ` • +${test.markingScheme?.dsaMarks ?? 10} Coding` : ''}
                          {' • '}
                          {test.markingScheme?.negativeMarks > 0 ? `-${test.markingScheme.negativeMarks} Neg` : 'No Negative'}
                          {test.markingScheme?.passingType === 'marks' ? ` • Pass ≥ ${test.markingScheme.passingValue} Marks` : ''}
                          {test.markingScheme?.passingType === 'percentage' ? ` • Pass ≥ ${test.markingScheme.passingValue}%` : ''}
                        </div>

                        <p style={{ fontSize: '12px', color: '#94A3B8' }}>
                          {test.createdAt ? `Created: ${createdLabel}` : createdLabel}
                        </p>
                      </div>

                      <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '14px' }}>
                        {isPaywallLocked ? (
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FBBF24', fontSize: '12px', fontWeight: '700', marginBottom: '10px' }}>
                              <Lock size={14} />
                              <span>Paid Test — Unlock with Access Code or Admin Approval</span>
                            </div>
                            <button
                              className="btn btn-primary"
                              style={{ width: '100%', background: 'linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)', border: 'none' }}
                              onClick={() => handleStartTest(test)}
                            >
                              <Key size={15} />
                              <span>Unlock Paid Test (₹{test.price})</span>
                            </button>
                          </div>
                        ) : isCooldownLocked ? (
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FB7185', fontSize: '13px', fontWeight: '700', marginBottom: '8px' }}>
                              <Lock size={15} />
                              <span>24h Re-attempt Cooldown</span>
                            </div>
                            <div style={{ background: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.2)', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', color: '#FDA4AF', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                              <span>Available in:</span>
                              <strong style={{ fontFamily: 'monospace', fontSize: '13px' }}>{formatRemainingTime(cooldown.remainingMs)}</strong>
                            </div>
                            <button className="btn btn-outline" style={{ width: '100%', opacity: 0.5, cursor: 'not-allowed' }} disabled>
                              <Lock size={14} />
                              <span>Locked for 24 Hours</span>
                            </button>
                          </div>
                        ) : dailyQuota?.limitReached ? (
                          <button className="btn btn-outline" style={{ width: '100%', opacity: 0.6, cursor: 'not-allowed' }} disabled>
                            <Lock size={14} />
                            <span>Daily Limit Reached ({dailyQuota.usedToday}/{dailyQuota.dailyLimit})</span>
                          </button>
                        ) : (
                          <button
                            className="btn btn-primary"
                            style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                            onClick={() => handleStartTest(test)}
                          >
                            <Play size={16} />
                            <span>{test.attemptsCount > 0 ? 'Re-attempt Test' : `Start Test (${test.questionCount} Qs)`}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODE 2: APTITUDE & ENGLISH TOPIC DRILL ==================== */}
      {mode === 'drill' && !testActive && !testResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {drillQuestions.length === 0 ? (
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                    <span className="badge badge-blue">INSTANT EXPLANATIONS</span>
                    <span className="badge badge-emerald">SELF-PACED DRILL</span>
                  </div>
                  <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#FFF' }}>
                    {activeDrillCfg.title}
                  </h2>
                  <p style={{ fontSize: '13px', color: '#94A3B8', marginTop: '4px' }}>
                    {activeDrillCfg.subtitle(
                      activeDrillMeta.topics.length || activeDrillCfg.fallbackTopics,
                      activeDrillMeta.total || activeDrillCfg.fallbackTotal
                    )}
                  </p>
                </div>

                <button
                  className="btn btn-primary"
                  onClick={handleStartDrill}
                  disabled={drillLoading}
                  style={{ background: 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)', border: 'none' }}
                >
                  <Play size={16} />
                  <span>{drillLoading ? 'Loading Questions...' : `Start ${drillCount}-Question Drill`}</span>
                </button>
              </div>

              {/* Subject Switcher: Aptitude vs English vs Core CS */}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                <button
                  className={`btn ${drillSubject === 'aptitude' ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '8px 16px', fontSize: '13px' }}
                  onClick={() => { setDrillSubject('aptitude'); setDrillTopic('ALL'); }}
                >
                  Aptitude (C-CAT) • {aptitudeMeta.total || 1100} Qs ({aptitudeMeta.topics.length || 23} Topics)
                </button>
                <button
                  className={`btn ${drillSubject === 'english' ? 'btn-primary' : 'btn-outline'}`}
                  style={{
                    padding: '8px 16px',
                    fontSize: '13px',
                    ...(drillSubject === 'english' ? { background: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)', border: 'none' } : {})
                  }}
                  onClick={() => { setDrillSubject('english'); setDrillTopic('ALL'); }}
                >
                  English & Verbal • {englishMeta.total || 500} Qs ({englishMeta.topics.length || 13} Topics)
                </button>
                <button
                  className={`btn ${drillSubject === 'technical' ? 'btn-primary' : 'btn-outline'}`}
                  style={{
                    padding: '8px 16px',
                    fontSize: '13px',
                    ...(drillSubject === 'technical' ? { background: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', border: 'none' } : {})
                  }}
                  onClick={() => { setDrillSubject('technical'); setDrillTopic('ALL'); }}
                >
                  Core CS / Technical • {technicalMeta.total || 900} Qs ({technicalMeta.topics.length || 6} Subjects)
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label className="form-label" style={{ marginBottom: '6px' }}>Difficulty</label>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {DIFFICULTIES.map(d => (
                      <button
                        key={d}
                        className={`btn ${drillDifficulty === d ? 'btn-primary' : 'btn-outline'}`}
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                        onClick={() => setDrillDifficulty(d)}
                      >
                        {d === 'ALL' ? 'All Levels' : d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="form-label" style={{ marginBottom: '6px' }}>Questions Per Drill</label>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[10, 15, 20, 30].map(cnt => (
                      <button
                        key={cnt}
                        className={`btn ${drillCount === cnt ? 'btn-primary' : 'btn-outline'}`}
                        style={{ padding: '6px 14px', fontSize: '12px' }}
                        onClick={() => setDrillCount(cnt)}
                      >
                        {cnt} Qs
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="form-label" style={{ marginBottom: '10px', display: 'block' }}>
                  Select Topic ({drillTopic === 'ALL' ? 'All Topics Mixed' : drillTopic})
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <button
                    className={`btn ${drillTopic === 'ALL' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '7px 14px', fontSize: '12px' }}
                    onClick={() => setDrillTopic('ALL')}
                  >
                    All Topics ({activeDrillMeta.total || activeDrillCfg.fallbackTotal})
                  </button>
                  {activeDrillMeta.topics.map(t => (
                    <button
                      key={t.name}
                      className={`btn ${drillTopic === t.name ? 'btn-primary' : 'btn-outline'}`}
                      style={{ padding: '7px 14px', fontSize: '12px' }}
                      onClick={() => setDrillTopic(t.name)}
                    >
                      {t.name} ({t.count})
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : !drillFinished && currentDrillQ ? (
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', paddingBottom: '16px', marginBottom: '20px', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="badge badge-blue">Q {drillIndex + 1} / {drillQuestions.length}</span>
                  {currentDrillQ.topicTag && <span className="badge badge-purple">{currentDrillQ.topicTag}</span>}
                  {currentDrillQ.difficulty && (
                    <span className={`badge ${getDifficultyBadgeClass(currentDrillQ.difficulty)}`}>{currentDrillQ.difficulty}</span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="badge badge-emerald">
                    Score: {drillStats.correct}/{drillStats.answered} ({drillStats.accuracy}%)
                  </span>
                  <button
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                    onClick={() => setDrillQuestions([])}
                  >
                    Exit Drill
                  </button>
                </div>
              </div>

              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#FFF', marginBottom: currentDrillQ.testCases ? '14px' : '22px', lineHeight: '1.5' }}>
                {currentDrillQ.question}
              </h3>

              {currentDrillQ.testCases && (
                <div style={{
                  background: '#0A0D14',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  marginBottom: '18px',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  color: '#A7F3D0',
                  lineHeight: '1.5'
                }}>
                  <strong style={{ color: '#34D399' }}>Example Test Cases: </strong>
                  {currentDrillQ.testCases}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                {currentDrillQ.options.map((opt, optIdx) => {
                  const chosen = drillAnswers[drillIndex];
                  const isAnswered = chosen !== undefined;
                  const isCorrectOpt = optIdx === currentDrillQ.correctOption;
                  const isSelected = chosen === optIdx;

                  let borderColor = 'var(--border-color)';
                  let bg = 'var(--bg-surface)';
                  if (isAnswered) {
                    if (isCorrectOpt) {
                      borderColor = 'rgba(16, 185, 129, 0.7)';
                      bg = 'rgba(16, 185, 129, 0.12)';
                    } else if (isSelected) {
                      borderColor = 'rgba(244, 63, 94, 0.7)';
                      bg = 'rgba(244, 63, 94, 0.12)';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      className={`option-btn ${isSelected ? 'selected' : ''}`}
                      style={{ borderColor, background: bg }}
                      onClick={() => handleDrillAnswer(optIdx)}
                      disabled={isAnswered}
                    >
                      <span>{String.fromCharCode(65 + optIdx)}. {opt}</span>
                      {isAnswered && isCorrectOpt && <CheckCircle2 size={18} color="#10B981" />}
                      {isAnswered && isSelected && !isCorrectOpt && <XCircle size={18} color="#F43F5E" />}
                    </button>
                  );
                })}
              </div>

              {drillAnswers[drillIndex] !== undefined && (
                <div style={{
                  background: '#0A0D14',
                  border: `1px solid ${drillAnswers[drillIndex] === currentDrillQ.correctOption ? 'rgba(16, 185, 129, 0.4)' : 'rgba(244, 63, 94, 0.4)'}`,
                  borderRadius: '12px',
                  padding: '16px',
                  marginBottom: '24px'
                }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', marginBottom: '6px', color: drillAnswers[drillIndex] === currentDrillQ.correctOption ? '#34D399' : '#FB7185' }}>
                    {drillAnswers[drillIndex] === currentDrillQ.correctOption
                      ? '✓ Correct!'
                      : `✗ Incorrect — Correct Answer: ${String.fromCharCode(65 + currentDrillQ.correctOption)}. ${currentDrillQ.options[currentDrillQ.correctOption]}`}
                  </div>
                  <p style={{ fontSize: '13px', color: '#E2E8F0', lineHeight: '1.6' }}>
                    <strong>Explanation:</strong> {currentDrillQ.explanation}
                  </p>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  className="btn btn-outline"
                  disabled={drillIndex === 0}
                  onClick={() => setDrillIndex(prev => prev - 1)}
                >
                  <ArrowLeft size={16} />
                  <span>Previous</span>
                </button>

                {drillIndex < drillQuestions.length - 1 ? (
                  <button
                    className="btn btn-primary"
                    onClick={() => setDrillIndex(prev => prev + 1)}
                  >
                    <span>Next Question</span>
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <button className="btn btn-success" onClick={handleFinishDrill}>
                    <CheckCircle2 size={16} />
                    <span>Finish Drill</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="glass-card" style={{ borderLeft: '4px solid #10B981' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <span className="badge badge-emerald" style={{ marginBottom: '6px' }}>DRILL COMPLETE</span>
                  <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#FFF' }}>
                    Score: {drillStats.correct} / {drillStats.total} ({Math.round((drillStats.correct / drillStats.total) * 100)}%)
                  </h2>
                  <p style={{ fontSize: '13px', color: '#94A3B8', marginTop: '4px' }}>
                    Topic: {drillTopic === 'ALL' ? 'All Topics' : drillTopic} • Difficulty: {drillDifficulty === 'ALL' ? 'All Levels' : drillDifficulty}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" onClick={handleStartDrill}>
                    <RotateCcw size={16} />
                    <span>Practice Fresh Set</span>
                  </button>
                  <button className="btn btn-outline" onClick={() => setDrillQuestions([])}>
                    <BookOpen size={16} />
                    <span>Change Topic</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== ACTIVE QUIZ & HYBRID DSA VIEW ==================== */}
      {testActive && !testResult && activeTest && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Persistent Exam Timing & Marking Scheme Banner */}
          <div className="glass-card" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderLeft: '4px solid #3B82F6' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="badge badge-purple">{activeTest.title}</span>
              <span className="badge badge-amber">Total Marks: {activeTest.totalMarks ?? activeTest.maxMarks ?? activeTest.questions?.length}</span>
              <span className="badge badge-blue">Duration: {activeTest.durationMinutes || 30} Mins</span>
              <span className="badge badge-emerald">
                {[
                  hasAptSection ? `+${activeTest.markingScheme?.aptitudeMarks ?? 1} Apt` : null,
                  hasEngSection ? `+${activeTest.markingScheme?.englishMarks ?? 1} Eng` : null,
                  hasTechSection ? `+${activeTest.markingScheme?.technicalMarks ?? 1} Tech` : null,
                  hasDsaSection ? `+${activeTest.markingScheme?.dsaMarks ?? 10} Coding` : null
                ].filter(Boolean).join(' / ')}
              </span>
              {activeTest.markingScheme?.negativeMarks > 0 && (
                <span className="badge badge-rose">-{activeTest.markingScheme.negativeMarks} Wrong MCQ</span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              {hasMcqSection && hasDsaSection && (
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className={`btn ${activeSection === 'mcq' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                    onClick={() => setActiveSection('mcq')}
                  >
                    <FileText size={14} />
                    <span>Section A: MCQs ({activeTest.questions.length})</span>
                  </button>
                  <button
                    className={`btn ${activeSection === 'dsa' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                    onClick={() => setActiveSection('dsa')}
                  >
                    <Code2 size={14} />
                    <span>Section B: Coding ({dsaList.length})</span>
                  </button>
                </div>
              )}

              <div className="stat-chip" style={{ color: timeLeft < 300 ? '#FB7185' : '#60A5FA', borderColor: timeLeft < 300 ? 'rgba(244, 63, 94, 0.4)' : 'rgba(59, 130, 246, 0.3)', fontWeight: '700' }}>
                <Clock size={16} />
                <span>Time Left: {formatTimerMinSec(timeLeft)}</span>
              </div>
            </div>
          </div>

          {/* MCQ Section */}
          {activeSection === 'mcq' && hasMcqSection && activeQuestion && (
            <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '24px' }}>
              <div className="glass-card">
                {submitError && (
                  <div style={{ background: 'rgba(244, 63, 94, 0.15)', border: '1px solid #F43F5E', color: '#FDA4AF', padding: '12px 16px', borderRadius: '10px', marginBottom: '16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldAlert size={18} color="#F43F5E" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '20px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span className="badge badge-blue">Question {currentIndex + 1} of {activeTest.questions.length}</span>
                    {activeQuestion.section && <span className="badge badge-emerald">{activeQuestion.section}</span>}
                    {activeQuestion.topicTag && <span className="badge badge-blue">{activeQuestion.topicTag}</span>}
                    {activeQuestion.difficulty && (
                      <span className={`badge ${getDifficultyBadgeClass(activeQuestion.difficulty)}`}>
                        {activeQuestion.difficulty}
                      </span>
                    )}
                  </div>

                  <span className="badge badge-amber">
                    +{activeQuestion.section === 'Aptitude' || activeQuestion.subject === 'Aptitude (C-CAT)'
                      ? (activeTest.markingScheme?.aptitudeMarks ?? 1)
                      : (activeQuestion.section === 'English' || activeQuestion.subject === 'English')
                        ? (activeTest.markingScheme?.englishMarks ?? 1)
                        : (activeQuestion.section === 'DSA' || activeQuestion.subject === 'DSA')
                          ? (activeTest.markingScheme?.dsaMcqMarks ?? 1)
                          : (activeTest.markingScheme?.technicalMarks ?? 1)} Mark(s)
                  </span>
                </div>

                <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#FFF', marginBottom: activeQuestion.testCases ? '14px' : '24px', lineHeight: '1.5' }}>
                  {activeQuestion.question}
                </h3>

                {activeQuestion.testCases && (
                  <div style={{
                    background: '#0A0D14',
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                    borderRadius: '10px',
                    padding: '10px 14px',
                    marginBottom: '20px',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    color: '#A7F3D0',
                    lineHeight: '1.5'
                  }}>
                    <strong style={{ color: '#34D399' }}>Example Test Cases: </strong>
                    {activeQuestion.testCases}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '32px' }}>
                  {activeQuestion.options.map((opt, optIdx) => {
                    const isSelected = userAnswers[currentIndex] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        className={`option-btn ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleOptionSelect(optIdx)}
                      >
                        <span>{String.fromCharCode(65 + optIdx)}. {opt}</span>
                        {isSelected && <CheckCircle2 size={18} color="#60A5FA" />}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    className="btn btn-outline"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex(prev => prev - 1)}
                  >
                    <ArrowLeft size={16} />
                    <span>Previous</span>
                  </button>

                  {currentIndex < activeTest.questions.length - 1 ? (
                    <button
                      className="btn btn-primary"
                      onClick={() => setCurrentIndex(prev => prev + 1)}
                    >
                      <span>Next Question</span>
                      <ArrowRight size={16} />
                    </button>
                  ) : hasDsaSection ? (
                    <button className="btn btn-primary" onClick={() => setActiveSection('dsa')}>
                      <span>Proceed to DSA Section ({dsaList.length})</span>
                      <ArrowRight size={16} />
                    </button>
                  ) : (
                    <button className="btn btn-success" onClick={handleSubmitTest} disabled={loading}>
                      <CheckCircle2 size={16} />
                      <span>{loading ? 'Evaluating...' : 'Submit Test'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="glass-card" style={{ height: 'fit-content' }}>
                <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#FFF', marginBottom: '12px' }}>
                  Question Palette ({activeTest.questions.length})
                </h4>
                <p style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '16px' }}>
                  Answered: {Object.keys(userAnswers).length} / {activeTest.questions.length}
                </p>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', marginBottom: '24px' }}>
                  {activeTest.questions.map((_, idx) => {
                    const isAnswered = userAnswers[idx] !== undefined;
                    const isCurrent = idx === currentIndex;
                    return (
                      <div
                        key={idx}
                        className={`palette-pill ${isAnswered ? 'answered' : ''} ${isCurrent ? 'current' : ''}`}
                        style={{ padding: '8px 0', fontSize: '12px', fontWeight: '600' }}
                        onClick={() => setCurrentIndex(idx)}
                      >
                        {idx + 1}
                      </div>
                    );
                  })}
                </div>

                <button className="btn btn-success" style={{ width: '100%' }} onClick={handleSubmitTest} disabled={loading}>
                  <CheckCircle2 size={16} />
                  <span>{loading ? 'Submitting...' : 'Submit Complete Test'}</span>
                </button>
              </div>
            </div>
          )}

          {/* DSA Live Coding Section */}
          {activeSection === 'dsa' && hasDsaSection && (
            <TestCodingIdeSection
              testId={activeTest._id}
              dsaList={dsaList}
              languages={activeTest.codingLanguages}
              dsaMarks={activeTest.markingScheme?.dsaMarks ?? 10}
              dsaResponses={dsaResponses}
              onChangeResponse={(idx, updated) => setDsaResponses(prev => ({ ...prev, [idx]: updated }))}
              hasMcqSection={hasMcqSection}
              onBackToMcqs={() => setActiveSection('mcq')}
              onSubmitTest={handleSubmitTest}
              submitting={loading}
            />
          )}
        </div>
      )}

      {/* ==================== TEST EVALUATION & REVIEW VIEW ==================== */}
      {testResult && (
        <div className="glass-card" style={{ borderLeft: `4px solid ${testResult.passed === null ? '#3B82F6' : testResult.passed ? '#10B981' : '#F43F5E'}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap' }}>
                {testResult.passed === null ? (
                  <span className="badge badge-blue">SCORE RECORDED ({testResult.percentage}%)</span>
                ) : (
                  <span className={`badge ${testResult.passed ? 'badge-emerald' : 'badge-rose'}`}>
                    {testResult.passed
                      ? (testResult.passingType === 'marks'
                          ? `PASSED (≥ ${testResult.passingValue} Marks)`
                          : `PASSED (≥ ${testResult.passingValue || testResult.passingPercentage}%)`)
                      : (testResult.passingType === 'marks'
                          ? `BELOW PASS MARK (${testResult.passingValue} Marks)`
                          : `BELOW PASS MARK (${testResult.passingValue || testResult.passingPercentage}%)`)}
                  </span>
                )}
                <span className="badge badge-blue">
                  Time Taken: {formatTimeSpent(testResult.timeTakenSeconds)} / {testResult.durationMinutes || 30}m
                </span>
              </div>
              <h2 style={{ fontSize: '26px', fontWeight: '800', color: '#FFF' }}>
                Marks: {testResult.marksObtained ?? testResult.score} / {testResult.totalMarks ?? testResult.maxMarks ?? testResult.total} ({testResult.percentage}%)
              </h2>
              <p style={{ fontSize: '13px', color: '#94A3B8', marginTop: '4px' }}>
                MCQs Correct: {testResult.score} / {testResult.total}
                {testResult.dsaMaxMarks > 0 ? ` • Coding Marks: ${testResult.dsaMarksObtained} / ${testResult.dsaMaxMarks}` : ''}
                {testResult.negativeMarksDeducted > 0 ? ` • Negative Deducted: -${testResult.negativeMarksDeducted}` : ''}
              </p>
            </div>

            <button className="btn btn-outline" onClick={() => { setTestResult(null); setActiveTest(null); fetchSavedTests(); }}>
              <ArrowLeft size={16} />
              <span>Back to Saved Tests Hub</span>
            </button>
          </div>

          {/* Marks Summary Cards */}
          <div className="grid-4" style={{ marginBottom: '20px' }}>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '700' }}>TOTAL MARKS</div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: '#FBBF24', marginTop: '4px' }}>
                {testResult.marksObtained ?? testResult.score} / {testResult.maxMarks ?? testResult.total}
              </div>
            </div>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '700' }}>MCQ SECTION</div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: '#60A5FA', marginTop: '4px' }}>
                {testResult.mcqMarksObtained ?? testResult.score} / {testResult.mcqMaxMarks ?? testResult.total}
              </div>
            </div>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '700' }}>CODING SECTION</div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: '#34D399', marginTop: '4px' }}>
                {testResult.dsaMarksObtained ?? 0} / {testResult.dsaMaxMarks ?? 0}
              </div>
            </div>
            <div style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '700' }}>NEGATIVE DEDUCTED</div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: testResult.negativeMarksDeducted > 0 ? '#FB7185' : '#94A3B8', marginTop: '4px' }}>
                -{testResult.negativeMarksDeducted ?? 0}
              </div>
            </div>
          </div>

          <div style={{ background: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '16px', borderRadius: '12px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Lock size={20} color="#F43F5E" />
            <div>
              <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#FFF' }}>24-Hour Re-attempt Lock Active</h4>
              <p style={{ fontSize: '12px', color: '#FDA4AF', marginTop: '2px' }}>
                This test has been saved. You can re-attempt this same test after 24 hours.
              </p>
            </div>
          </div>

          {topicBreakdown.length > 1 && (
            <div style={{ background: '#121824', padding: '18px', borderRadius: '14px', border: '1px solid var(--border-color)', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <BarChart2 size={18} color="#60A5FA" />
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#F1F5F9' }}>Topic-Wise Accuracy Breakdown</h3>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                {topicBreakdown.map(tb => (
                  <div key={tb.topic} style={{ background: '#0A0D14', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '600', marginBottom: '6px' }}>
                      <span style={{ color: '#E2E8F0' }}>{tb.topic}</span>
                      <span style={{ color: tb.pct >= 70 ? '#34D399' : tb.pct >= 40 ? '#FBBF24' : '#FB7185' }}>
                        {tb.correct}/{tb.total} ({tb.pct}%)
                      </span>
                    </div>
                    <div style={{ height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{
                        width: `${tb.pct}%`,
                        height: '100%',
                        background: tb.pct >= 70 ? '#10B981' : tb.pct >= 40 ? '#F59E0B' : '#F43F5E'
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {testResult.feedback?.length > 0 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#F1F5F9' }}>
                  Detailed {testResult.total}-Question Breakdown & Explanations
                </h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[
                    { id: 'ALL', label: `All (${testResult.feedback?.length || 0})` },
                    { id: 'INCORRECT', label: `Incorrect (${testResult.feedback?.filter(f => !f.isCorrect).length || 0})` },
                    { id: 'CORRECT', label: `Correct (${testResult.feedback?.filter(f => f.isCorrect).length || 0})` }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      className={`btn ${reviewFilter === tab.id ? 'btn-primary' : 'btn-outline'}`}
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      onClick={() => setReviewFilter(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                {filteredReviewItems.map((item) => (
                  <div
                    key={item.questionId}
                    style={{
                      background: '#121824',
                      padding: '20px',
                      borderRadius: '14px',
                      border: `1px solid ${item.isCorrect ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '10px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {item.isCorrect ? <CheckCircle2 size={20} color="#10B981" /> : <XCircle size={20} color="#F43F5E" />}
                        <span style={{ fontSize: '15px', fontWeight: '700', color: '#FFF' }}>
                          {item.questionId + 1}. {item.question}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <span className={`badge ${item.marksAwarded > 0 ? 'badge-emerald' : item.marksAwarded < 0 ? 'badge-rose' : 'badge-amber'}`}>
                          {item.marksAwarded > 0 ? `+${item.marksAwarded}` : item.marksAwarded ?? (item.isCorrect ? 1 : 0)} / {item.maxMarks ?? 1} mk
                        </span>
                        {item.topicTag && <span className="badge badge-blue">{item.topicTag}</span>}
                        {item.difficulty && <span className={`badge ${getDifficultyBadgeClass(item.difficulty)}`}>{item.difficulty}</span>}
                        <span className="badge badge-purple">{item.subject}</span>
                      </div>
                    </div>

                    <div style={{ background: '#0A0D14', padding: '14px', borderRadius: '8px', marginTop: '12px', fontSize: '13px', color: '#94A3B8' }}>
                      <p style={{ color: item.isCorrect ? '#34D399' : '#FB7185', fontWeight: '600', marginBottom: '4px' }}>
                        {item.isCorrect
                          ? `✓ Correct Answer: ${String.fromCharCode(65 + item.correctOption)}. ${item.correctOptionText || ''}`
                          : `✗ Your Answer: ${item.selectedOption >= 0 ? `${String.fromCharCode(65 + item.selectedOption)}. ${item.selectedOptionText || ''}` : 'Not Answered'}  |  Correct Answer: ${String.fromCharCode(65 + item.correctOption)}. ${item.correctOptionText || ''}`}
                      </p>
                      <p style={{ color: '#E2E8F0', marginTop: '6px' }}>
                        <strong>Explanation:</strong> {item.explanation}
                      </p>
                      {item.testCases && (
                        <p style={{ color: '#A7F3D0', marginTop: '6px', fontFamily: 'monospace', fontSize: '12px' }}>
                          <strong style={{ color: '#34D399' }}>Test Cases:</strong> {item.testCases}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {Array.isArray(testResult.dsaFeedback) && testResult.dsaFeedback.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#F1F5F9' }}>Coding Round Results (Auto-Judged)</h3>
              {testResult.dsaFeedback.map((df, i) => (
                <div
                  key={i}
                  style={{
                    background: '#121824',
                    padding: '16px',
                    borderRadius: '12px',
                    border: `1px solid ${df.completed ? 'rgba(16, 185, 129, 0.35)' : (df.marksAwarded > 0 ? 'rgba(245, 158, 11, 0.35)' : 'var(--border-color)')}`
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ color: '#FFF' }}>{df.title}</strong>
                      {df.isCodingArena && df.language && (
                        <span className="badge badge-blue" style={{ fontSize: '11px' }}>{df.language}</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span className="badge badge-amber">
                        +{df.marksAwarded ?? 0} / {df.maxMarks ?? 10} Marks
                      </span>
                      {df.isCodingArena ? (
                        <span className={`badge ${df.verdict === 'Accepted' ? 'badge-emerald' : (df.passedCount > 0 ? 'badge-amber' : 'badge-rose')}`}>
                          {df.verdict} ({df.passedCount ?? 0}/{df.totalCount ?? 0} Cases)
                        </span>
                      ) : (
                        <span className={`badge ${df.completed ? 'badge-emerald' : 'badge-amber'}`}>
                          {df.completed ? 'Marked Solved' : 'Attempted / Pending'}
                        </span>
                      )}
                    </div>
                  </div>
                  {df.isCodingArena && df.runtimeMs > 0 && (
                    <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: df.compileError ? '6px' : '0' }}>
                      Total Execution Time: {df.runtimeMs} ms across all visible &amp; hidden judge cases.
                    </div>
                  )}
                  {df.compileError && (
                    <pre style={{
                      background: 'rgba(244, 63, 94, 0.1)',
                      color: '#FDA4AF',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      whiteSpace: 'pre-wrap',
                      margin: '6px 0 0 0'
                    }}>
                      {df.compileError}
                    </pre>
                  )}
                  {df.notes && <p style={{ fontSize: '13px', color: '#CBD5E1', marginBottom: '6px' }}><strong>Your Notes:</strong> {df.notes}</p>}
                  {df.solutionApproach && <p style={{ fontSize: '13px', color: '#34D399' }}><strong>Optimal Approach:</strong> {df.solutionApproach}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== PAID TEST UNLOCK / REDEEM CODE MODAL ==================== */}
      {unlockModalTest && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(5, 9, 17, 0.72)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2500,
          padding: '20px'
        }}>
          <div className="glass-card" style={{ width: '440px', maxWidth: '100%', position: 'relative', border: '1px solid rgba(245, 158, 11, 0.45)' }}>
            <button
              onClick={() => setUnlockModalTest(null)}
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <div style={{ padding: '10px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.15)' }}>
                <Key size={22} color="#FBBF24" />
              </div>
              <div>
                <span className="badge badge-amber">PAID TEST ACCESS</span>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#FFF', marginTop: '4px' }}>
                  {unlockModalTest.title}
                </h3>
              </div>
            </div>

            <p style={{ fontSize: '13px', color: '#94A3B8', lineHeight: '1.5', marginBottom: '16px' }}>
              {unlockModalTest.price > 0
                ? `This test is marked as Paid (₹${unlockModalTest.price}) by Admin. Enter an Admin-issued Access Code below, or ask Admin to unlock your account.`
                : 'Enter an Admin-issued Access Code to unlock a Paid Test or activate Pro Pass.'}
            </p>

            {redeemError && (
              <div style={{ background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.35)', color: '#FB7185', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', marginBottom: '12px' }}>
                {redeemError}
              </div>
            )}
            {redeemSuccess && (
              <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#34D399', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', marginBottom: '12px' }}>
                ✓ {redeemSuccess}
              </div>
            )}

            <form onSubmit={handleRedeemCode} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Enter Access Code (e.g. PY-A1B2C3)"
                value={redeemCode}
                onChange={e => setRedeemCode(e.target.value.toUpperCase())}
                style={{ fontFamily: 'monospace', letterSpacing: '1px', textTransform: 'uppercase' }}
                required
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={redeemLoading}
                style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)', border: 'none' }}
              >
                <Unlock size={16} />
                <span>{redeemLoading ? 'Verifying Code...' : 'Redeem & Unlock'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
