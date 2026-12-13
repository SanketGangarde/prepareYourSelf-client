import React, { useState, useEffect } from 'react';
import {
  Calendar, Clock, Layers, Sparkles, CheckCircle2, ArrowRight,
  ChevronRight, X, Cpu, BookOpen, Target, Check
} from 'lucide-react';

const SUBJECT_OPTIONS = [
  'English', 'Aptitude (C-CAT)', 'OS', 'Networking', 'OOPs', 'DBMS', 'SQL', 'JS', 'React', 'HTML', 'CSS'
];

const STUDY_WINDOWS = [
  'Morning (6 AM - 12 PM)',
  'Afternoon (12 PM - 5 PM)',
  'Evening (5 PM - 10 PM)',
  'Night Owl (8 PM - 1 AM)',
  'Split (Morning + Evening)'
];

const GOAL_PRESETS = [
  'Master Quantitative Aptitude & Logical Reasoning',
  'Crack C-CAT & Core CS Placement Interviews',
  'Full Stack MERN + DSA Interview Prep',
  'Fast-Track SQL, DBMS & OS Revision'
];

export default function StudyPlan({ onStartMCQTest, onOpenCodingArena }) {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeDayIndex, setActiveDayIndex] = useState(1);

  // Update & Reschedule Modal Form State
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [formError, setFormError] = useState('');

  const [studyGoal, setStudyGoal] = useState('Crack C-CAT & Core CS Placement Interviews');
  const [totalDays, setTotalDays] = useState(14);
  const [dailyHours, setDailyHours] = useState(4);
  const [preferredWindow, setPreferredWindow] = useState('Evening (5 PM - 10 PM)');
  const [selectedSubjects, setSelectedSubjects] = useState(['Aptitude (C-CAT)', 'OS', 'DBMS', 'SQL', 'JS', 'React']);
  const [dsaLevel, setDsaLevel] = useState('Heap & Priority Queue 7-Day Mastery');
  const [currentLevel, setCurrentLevel] = useState('Intermediate');
  const [weakAreas, setWeakAreas] = useState('');

  useEffect(() => {
    fetchPlan();
  }, []);

  const fetchPlan = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/plan');
      if (res.ok) {
        const data = await res.json();
        setPlan(data);
        syncFormFromPlan(data);
      }
    } catch (err) {
      console.error('Failed to load study plan:', err);
    } finally {
      setLoading(false);
    }
  };

  const syncFormFromPlan = (p) => {
    if (!p) return;
    if (p.studyGoal) setStudyGoal(p.studyGoal);
    if (p.totalDays) setTotalDays(p.totalDays);
    if (p.dailyHours) setDailyHours(p.dailyHours);
    if (p.preferredWindow) setPreferredWindow(p.preferredWindow);
    if (Array.isArray(p.subjectFocus) && p.subjectFocus.length > 0) setSelectedSubjects(p.subjectFocus);
    if (p.dsaLevel) setDsaLevel(p.dsaLevel);
    if (p.currentLevel) setCurrentLevel(p.currentLevel);
    if (p.weakAreas !== undefined) setWeakAreas(p.weakAreas);
  };

  const toggleSubject = (subj) => {
    if (selectedSubjects.includes(subj)) {
      if (selectedSubjects.length === 1) return; // keep at least 1 subject
      setSelectedSubjects(selectedSubjects.filter(s => s !== subj));
    } else {
      setSelectedSubjects([...selectedSubjects, subj]);
    }
  };

  const handleOpenRescheduleModal = () => {
    setFormError('');
    if (plan) syncFormFromPlan(plan);
    setShowPlanForm(true);
  };

  const handleGeneratePlan = async (e) => {
    e.preventDefault();
    if (selectedSubjects.length === 0) {
      setFormError('Please select at least one subject to study.');
      return;
    }

    setFormError('');
    setGenerating(true);
    try {
      const res = await fetch('/api/plan/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studyGoal,
          totalDays: Number(totalDays),
          dailyHours: Number(dailyHours),
          preferredWindow,
          subjectFocus: selectedSubjects,
          dsaLevel,
          currentLevel,
          weakAreas,
          useAI: true
        })
      });
      const data = await res.json();
      if (res.ok && data.plan) {
        setPlan(data.plan);
        setActiveDayIndex(1);
        setShowPlanForm(false);
      } else {
        setFormError(data.error || 'Could not generate study plan.');
      }
    } catch (err) {
      setFormError('Failed to connect to planner service.');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleDayComplete = async (dayNumber) => {
    try {
      const res = await fetch(`/api/plan/days/${dayNumber}/toggle`, { method: 'PATCH' });
      const data = await res.json();
      if (res.ok && data.plan) {
        setPlan(data.plan);
      }
    } catch (err) {
      console.error('Failed to toggle day completion:', err);
    }
  };

  const heapRoadmapDays = [
    { day: 1, title: 'Day 1: Heap Fundamentals', topic: 'MinHeap/MaxHeap, Parent/Child Array Mapping' },
    { day: 2, title: 'Day 2: Heapify & Priority Queue', topic: 'O(N) Build Heap, Priority Queue Invariant' },
    { day: 3, title: 'Day 3: Top-K Pattern', topic: 'Kth Largest/Smallest, Top K Frequent (HashMap + Heap)' },
    { day: 4, title: 'Day 4: Two Heaps Pattern', topic: 'Find Median from Stream, Sliding Window Median' },
    { day: 5, title: 'Day 5: Heap + Greedy', topic: 'Task Scheduler, Meeting Rooms II, Reorganize String' },
    { day: 6, title: 'Day 6: K-Way Merge & Advanced', topic: 'Merge K Sorted Lists, K Closest Points to Origin' },
    { day: 7, title: 'Day 7: Heap Sort & Revision', topic: 'Heap Sort O(N log N), Pattern Revision Matrix' }
  ];

  const schedule = plan?.generatedSchedule || [];
  const activeDay = schedule.find(d => d.dayNumber === activeDayIndex) || schedule[0] || null;
  const completedDaysCount = schedule.filter(d => d.completed).length;
  const completionPct = schedule.length > 0 ? Math.round((completedDaysCount / schedule.length) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Plan Summary & Update CTA Card */}
      <div className="glass-card" style={{ borderLeft: '4px solid #8B5CF6' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
          <div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
              <span className="badge badge-purple">PERSONALIZED STUDY ENGINE</span>
              {plan?.aiGenerated ? (
                <span className="badge badge-emerald">AI GENERATED ({plan.aiProvider})</span>
              ) : (
                <span className="badge badge-blue">{plan?.aiProvider || 'SMART TIMETABLE'}</span>
              )}
              <span className="badge badge-amber">{plan?.totalDays || schedule.length} Days • {plan?.dailyHours || 4}h/Day</span>
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#FFF' }}>
              {plan?.studyGoal || 'Your Personalized Study Roadmap'}
            </h2>
            <p style={{ fontSize: '13px', color: '#CBD5E1', marginTop: '6px', maxWidth: '760px', lineHeight: '1.5' }}>
              {plan?.planOverview || 'Click Update & Re-plan Schedule to tell AI what you want to study, in how many days, and when you want to study.'}
            </p>
          </div>

          <button
            className="btn btn-primary"
            style={{ height: '46px', background: 'linear-gradient(135deg, #8B5CF6 0%, #3B82F6 100%)', border: 'none' }}
            onClick={handleOpenRescheduleModal}
          >
            <Sparkles size={16} />
            <span>Update & Re-plan Schedule</span>
          </button>
        </div>

        {/* Active Plan Metadata Chips & Progress */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '600' }}>When:</span>
            <span className="badge badge-blue">{plan?.preferredWindow || 'Evening (5 PM - 10 PM)'}</span>
            <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '600', marginLeft: '6px' }}>Subjects:</span>
            {(plan?.subjectFocus || selectedSubjects).map(subj => (
              <span key={subj} className="badge badge-purple">{subj}</span>
            ))}
          </div>

          <div style={{ minWidth: '210px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#94A3B8', marginBottom: '4px' }}>
              <span>Plan Progress</span>
              <strong style={{ color: '#34D399' }}>{completedDaysCount}/{schedule.length} Days ({completionPct}%)</strong>
            </div>
            <div style={{ height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{ width: `${completionPct}%`, height: '100%', background: 'linear-gradient(90deg, #3B82F6, #10B981)' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Daily Planned Schedule Feed (What to Study & When to Study) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#FFF', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={18} color="#60A5FA" />
            <span>Daily Timetable — What & When to Study</span>
          </h3>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', maxWidth: '100%' }}>
            {schedule.map(d => {
              const isSelected = activeDay?.dayNumber === d.dayNumber;
              return (
                <button
                  key={d.dayNumber}
                  onClick={() => setActiveDayIndex(d.dayNumber)}
                  className={`btn ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                  style={{
                    padding: '6px 12px',
                    fontSize: '12px',
                    borderColor: d.completed && !isSelected ? 'rgba(16, 185, 129, 0.45)' : undefined,
                    color: d.completed && !isSelected ? '#34D399' : undefined
                  }}
                >
                  {d.completed && <Check size={12} />}
                  <span>Day {d.dayNumber}</span>
                </button>
              );
            })}
          </div>
        </div>

        {loading && !plan ? (
          <div className="glass-card" style={{ color: '#94A3B8' }}>Loading your personalized study plan...</div>
        ) : activeDay ? (
          <div className="glass-card" style={{ borderLeft: `4px solid ${activeDay.completed ? '#10B981' : 'var(--accent-blue)'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap' }}>
                  <span className={`badge ${activeDay.completed ? 'badge-emerald' : 'badge-blue'}`}>
                    DAY {activeDay.dayNumber} • {activeDay.date}
                  </span>
                  {activeDay.completed && <span className="badge badge-emerald">COMPLETED</span>}
                </div>
                <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#FFF' }}>
                  {activeDay.theme || `Day ${activeDay.dayNumber} Study Plan`}
                </h3>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  className={`btn ${activeDay.completed ? 'btn-success' : 'btn-outline'}`}
                  onClick={() => handleToggleDayComplete(activeDay.dayNumber)}
                >
                  <CheckCircle2 size={16} />
                  <span>{activeDay.completed ? 'Completed' : 'Mark Day Done'}</span>
                </button>

                <button
                  className="btn btn-outline"
                  onClick={() => onStartMCQTest(activeDay.mcqTopics?.[0] || 'Aptitude (C-CAT)')}
                >
                  <span>Practice MCQs ({activeDay.targetMCQCount || 15} Qs)</span>
                  <ArrowRight size={16} />
                </button>

                <button
                  className="btn btn-primary"
                  onClick={() => onOpenCodingArena?.()}
                >
                  <span>Practice Coding ({activeDay.targetDSACount || 4} Problems)</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>

            {/* Time-Blocked Timetable Sessions (When + What to Study) */}
            {Array.isArray(activeDay.sessions) && activeDay.sessions.length > 0 && (
              <div style={{ marginBottom: '22px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#94A3B8', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Time-Blocked Study Schedule ({plan?.preferredWindow})
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {activeDay.sessions.map((sess, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#121824',
                        padding: '16px',
                        borderRadius: '14px',
                        border: '1px solid var(--border-color)',
                        display: 'grid',
                        gridTemplateColumns: 'minmax(175px, auto) 1fr',
                        gap: '16px',
                        alignItems: 'center'
                      }}
                    >
                      <div style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.25)', padding: '10px 12px', borderRadius: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#60A5FA', fontSize: '13px', fontWeight: '700' }}>
                          <Clock size={14} />
                          <span>{sess.timeSlot}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '3px' }}>
                          {sess.durationMins} mins • {sess.activityType || 'Study Session'}
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap' }}>
                          <span className="badge badge-purple">{sess.focusSubject}</span>
                        </div>
                        <p style={{ fontSize: '14px', color: '#F1F5F9', fontWeight: '600', lineHeight: '1.5' }}>
                          {sess.whatToStudy}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Summary Cards for MCQ & DSA */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              <div style={{ background: '#121824', padding: '18px', borderRadius: '14px', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                  <Layers size={18} color="#C084FC" />
                  <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#FFF' }}>
                    MCQ Focus ({activeDay.targetMCQCount} Qs)
                  </h4>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(activeDay.mcqTopics || []).map(t => (
                    <span key={t} className="badge badge-purple">{t}</span>
                  ))}
                </div>
              </div>

              <div style={{ background: '#121824', padding: '18px', borderRadius: '14px', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                  <Target size={18} color="#34D399" />
                  <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#FFF' }}>
                    DSA Target ({activeDay.targetDSACount} Problems)
                  </h4>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(activeDay.dsaTopics || []).map(t => (
                    <span key={t} className="badge badge-emerald">{t}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Featured 7-Day Heap Mastery Quick Reference */}
      <div className="glass-card" style={{ borderLeft: '4px solid #C084FC' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <span className="badge badge-purple" style={{ marginBottom: '6px' }}>FEATURED DSA ROADMAP</span>
            <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#FFF' }}>
              7-Day Heap & Priority Queue Mastery Roadmap
            </h3>
          </div>
          <button className="btn btn-outline" onClick={() => onOpenCodingArena?.()}>
            <span>Open Coding Arena</span>
            <ChevronRight size={16} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', marginTop: '14px' }}>
          {heapRoadmapDays.map((item) => (
            <div
              key={item.day}
              onClick={() => onOpenCodingArena?.()}
              style={{
                background: '#121824',
                border: '1px solid var(--border-color)',
                padding: '12px',
                borderRadius: '10px',
                cursor: 'pointer'
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: '700', color: '#C084FC' }}>{item.title}</div>
              <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '4px', lineHeight: '1.3' }}>
                {item.topic}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ==================== AI STUDY PLAN RESCHEDULE FORM MODAL ==================== */}
      {showPlanForm && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(5, 9, 17, 0.78)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2500,
          padding: '20px',
          overflowY: 'auto'
        }}>
          <div
            className="glass-card"
            style={{
              width: '720px',
              maxWidth: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              position: 'relative',
              border: '1px solid rgba(139, 92, 246, 0.45)',
              background: 'linear-gradient(145deg, rgba(17, 24, 39, 0.97), rgba(15, 23, 42, 0.99))'
            }}
          >
            <button
              onClick={() => !generating && setShowPlanForm(false)}
              style={{ position: 'absolute', top: '18px', right: '18px', background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <div style={{ padding: '10px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.18)' }}>
                <Cpu size={22} color="#C084FC" />
              </div>
              <div>
                <span className="badge badge-purple">AI STUDY PLAN BUILDER</span>
                <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#FFF', marginTop: '4px' }}>
                  Customize Your Personalized AI Study Plan
                </h2>
              </div>
            </div>

            {formError && (
              <div style={{ background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.35)', color: '#FB7185', padding: '10px 14px', borderRadius: '10px', fontSize: '13px', marginBottom: '14px' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleGeneratePlan} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>

              {/* 1. What do you want to study? */}
              <div>
                <label className="form-label">1. What do you want to study? (Your Goal)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., Crack Aptitude + OS/DBMS/SQL for campus placements"
                  value={studyGoal}
                  onChange={e => setStudyGoal(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                  {GOAL_PRESETS.map(preset => (
                    <button
                      type="button"
                      key={preset}
                      className="btn btn-outline"
                      style={{ padding: '4px 10px', fontSize: '11px' }}
                      onClick={() => setStudyGoal(preset)}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. In how many days + Daily Hours + Preferred Window */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
                <div>
                  <label className="form-label">2. In how many days? (1–60)</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    className="form-input"
                    value={totalDays}
                    onChange={e => setTotalDays(e.target.value)}
                    required
                  />
                  <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                    {[7, 14, 21, 30].map(d => (
                      <button
                        type="button"
                        key={d}
                        className={`btn ${Number(totalDays) === d ? 'btn-primary' : 'btn-outline'}`}
                        style={{ padding: '4px 9px', fontSize: '11px' }}
                        onClick={() => setTotalDays(d)}
                      >
                        {d}d
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="form-label">3. Daily Study Hours</label>
                  <select className="form-select" value={dailyHours} onChange={e => setDailyHours(Number(e.target.value))}>
                    <option value={2}>2 Hours / Day</option>
                    <option value={3}>3 Hours / Day</option>
                    <option value={4}>4 Hours / Day</option>
                    <option value={5}>5 Hours / Day</option>
                    <option value={6}>6 Hours / Day</option>
                    <option value={8}>8 Hours / Day</option>
                  </select>
                </div>

                <div>
                  <label className="form-label">4. When do you study? (Time Window)</label>
                  <select className="form-select" value={preferredWindow} onChange={e => setPreferredWindow(e.target.value)}>
                    {STUDY_WINDOWS.map(w => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 5. Select Subjects */}
              <div>
                <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
                  5. Select Subjects to Include ({selectedSubjects.length}/{SUBJECT_OPTIONS.length})
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {SUBJECT_OPTIONS.map(subj => {
                    const isSelected = selectedSubjects.includes(subj);
                    return (
                      <button
                        type="button"
                        key={subj}
                        onClick={() => toggleSubject(subj)}
                        className={`btn ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                      >
                        {isSelected ? `✓ ${subj}` : `+ ${subj}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. DSA Track, Current Level & Weak Areas */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                <div>
                  <label className="form-label">DSA Track</label>
                  <select className="form-select" value={dsaLevel} onChange={e => setDsaLevel(e.target.value)}>
                    <option value="Heap & Priority Queue 7-Day Mastery">Heap & Priority Queue (7-Day Mastery)</option>
                    <option value="Arrays, Hashing & Two Pointers">Arrays, Hashing & Two Pointers</option>
                    <option value="Trees, Graphs & Dynamic Programming">Trees, Graphs & Dynamic Programming</option>
                    <option value="Comprehensive Placement Track (All Topics)">Comprehensive Placement Track</option>
                  </select>
                </div>

                <div>
                  <label className="form-label">Current Level</label>
                  <select className="form-select" value={currentLevel} onChange={e => setCurrentLevel(e.target.value)}>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">Weak Topics / Extra Notes (Optional — AI also auto-reads your weakest Aptitude topics)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., Need extra practice on Probability, SQL Joins, and Recursion"
                  value={weakAreas}
                  onChange={e => setWeakAreas(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
                <button type="button" className="btn btn-outline" disabled={generating} onClick={() => setShowPlanForm(false)}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={generating}
                  style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #3B82F6 100%)', border: 'none' }}
                >
                  <Sparkles size={16} />
                  <span>{generating ? `AI Building ${totalDays}-Day Plan...` : `Generate Personalized ${totalDays}-Day AI Plan`}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
