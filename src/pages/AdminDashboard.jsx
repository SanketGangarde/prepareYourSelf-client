import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, Sparkles, PlusCircle, Trash2, Lock, Unlock, Users,
  Key, Copy, Check, Eye, EyeOff, Code2, HelpCircle, Cpu, IndianRupee, Clock, Award, BookOpen, Database
} from 'lucide-react';
import AdminCsvAtlasPanel from '../components/AdminCsvAtlasPanel';

export default function AdminDashboard({ forcedSubTab, onSubTabChange, onOpenTestsHub }) {
  const [internalSubTab, setInternalSubTab] = useState(forcedSubTab || 'composer'); // 'composer' | 'tests' | 'students'
  const activeSubTab = forcedSubTab || internalSubTab;
  const setActiveSubTab = (tab) => {
    setInternalSubTab(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };
  const [meta, setMeta] = useState({
    aptitude: { total: 1100, topics: [], difficulties: { Easy: 0, Medium: 0, Hard: 0 } },
    english: { total: 500, topics: [], difficulties: { Easy: 0, Medium: 0, Hard: 0 } },
    technical: { total: 900, topics: [], difficulties: { Easy: 0, Medium: 0, Hard: 0 } },
    dsa: { total: 50, csvPresent: true, topics: [], difficulties: { Easy: 0, Medium: 0, Hard: 0 }, problems: [] },
    technicalSubjects: ['OS', 'Networking', 'OOPs', 'DBMS', 'SQL', 'JS', 'React', 'HTML', 'CSS']
  });
  const [tests, setTests] = useState([]);
  const [students, setStudents] = useState([]);
  const [accessCodes, setAccessCodes] = useState([]);
  const [statusMsg, setStatusMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [creating, setCreating] = useState(false);

  // Composer Form State
  const [title, setTitle] = useState('');
  const [accessType, setAccessType] = useState('free'); // 'free' | 'paid'
  const [price, setPrice] = useState(199);
  const [isPublished, setIsPublished] = useState(true);
  const [difficulty, setDifficulty] = useState('ALL');
  const [durationMinutes, setDurationMinutes] = useState(45);

  const [aptitudeCount, setAptitudeCount] = useState(20);
  const [aptitudeTopics, setAptitudeTopics] = useState([]);
  const [aptitudeTopicsInitialized, setAptitudeTopicsInitialized] = useState(false);

  const [englishCount, setEnglishCount] = useState(10);
  const [englishTopics, setEnglishTopics] = useState([]);
  const [englishTopicsInitialized, setEnglishTopicsInitialized] = useState(false);

  const [technicalCount, setTechnicalCount] = useState(10);
  const [technicalSubjects, setTechnicalSubjects] = useState(['OS', 'DBMS', 'SQL', 'JS']);

  const [dsaCount, setDsaCount] = useState(0);
  const [dsaTopic, setDsaTopic] = useState('ALL');
  const [dsaSelectionMode, setDsaSelectionMode] = useState('auto'); // 'auto' | 'specific'
  const [dsaProblemIds, setDsaProblemIds] = useState([]);

  // Marking Scheme & Timing State
  const [marksMode, setMarksMode] = useState('per_question'); // 'per_question' | 'custom_total'
  const [customTotalMarks, setCustomTotalMarks] = useState(100);
  const [aptitudeMarks, setAptitudeMarks] = useState(1);
  const [englishMarks, setEnglishMarks] = useState(1);
  const [technicalMarks, setTechnicalMarks] = useState(1);
  const [dsaMarks, setDsaMarks] = useState(10);
  const [negativeMarks, setNegativeMarks] = useState(0);
  const [passingType, setPassingType] = useState('none'); // 'none' | 'marks' | 'percentage'
  const [passingValue, setPassingValue] = useState(12);

  // Price, Duration & Marks editing maps for Manage Tests tab
  const [priceDrafts, setPriceDrafts] = useState({});
  const [durationDrafts, setDurationDrafts] = useState({});
  const [editingMarksTestId, setEditingMarksTestId] = useState(null);
  const [schemeDrafts, setSchemeDrafts] = useState({});

  // Access Code Form State
  const [codeScope, setCodeScope] = useState('PRO_ALL');
  const [codeMaxUses, setCodeMaxUses] = useState(10);
  const [codeLabel, setCodeLabel] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const flashSuccess = (msg) => {
    setErrorMsg(null);
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 5000);
  };

  const flashError = (msg) => {
    setStatusMsg(null);
    setErrorMsg(msg);
  };

  const loadAllAdminData = async () => {
    try {
      const [metaRes, testsRes, studRes] = await Promise.all([
        fetch('/api/mcq/admin/meta'),
        fetch('/api/mcq/tests'),
        fetch('/api/mcq/admin/students')
      ]);

      if (metaRes.ok) {
        const metaData = await metaRes.json();
        setMeta(metaData);
        if (!aptitudeTopicsInitialized && Array.isArray(metaData?.aptitude?.topics)) {
          setAptitudeTopics(metaData.aptitude.topics.map(t => t.name));
          setAptitudeTopicsInitialized(true);
        }
        if (!englishTopicsInitialized && Array.isArray(metaData?.english?.topics)) {
          setEnglishTopics(metaData.english.topics.map(t => t.name));
          setEnglishTopicsInitialized(true);
        }
      }
      if (testsRes.ok) {
        const tData = await testsRes.json();
        setTests(tData);
        const drafts = {};
        const durDrafts = {};
        const schDrafts = {};
        tData.forEach(t => {
          drafts[t._id] = t.price || 199;
          durDrafts[t._id] = t.durationMinutes || 30;
          schDrafts[t._id] = {
            aptitudeMarks: t.markingScheme?.aptitudeMarks ?? 1,
            englishMarks: t.markingScheme?.englishMarks ?? 1,
            technicalMarks: t.markingScheme?.technicalMarks ?? 1,
            dsaMarks: t.markingScheme?.dsaMarks ?? 10,
            negativeMarks: t.markingScheme?.negativeMarks ?? 0,
            passingType: t.markingScheme?.passingType ?? 'none',
            passingValue: t.markingScheme?.passingValue ?? 0,
            customTotalMarks: t.markingScheme?.customTotalMarks ?? ''
          };
        });
        setPriceDrafts(drafts);
        setDurationDrafts(durDrafts);
        setSchemeDrafts(schDrafts);
      }
      if (studRes.ok) {
        const sData = await studRes.json();
        setStudents(sData.students || []);
        setAccessCodes(sData.accessCodes || []);
      }
    } catch (err) {
      flashError('Failed to load admin console data.');
    }
  };

  const toggleTechSubject = (subj) => {
    if (technicalSubjects.includes(subj)) {
      setTechnicalSubjects(technicalSubjects.filter(s => s !== subj));
    } else {
      setTechnicalSubjects([...technicalSubjects, subj]);
    }
  };

  const toggleTopicFromList = (list, setList, topicName) => {
    setList(list.includes(topicName) ? list.filter(t => t !== topicName) : [...list, topicName]);
  };

  const handleCreateTest = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    if (Number(aptitudeCount) > 0 && aptitudeTopics.length === 0) {
      flashError('Please check at least one Aptitude topic (or set Aptitude questions to 0).');
      return;
    }
    if (Number(englishCount) > 0 && englishTopics.length === 0) {
      flashError('Please check at least one English topic (or set English questions to 0).');
      return;
    }
    if (Number(technicalCount) > 0 && technicalSubjects.length === 0) {
      flashError('Please check at least one Technical / CS subject (or set Technical questions to 0).');
      return;
    }

    setCreating(true);

    try {
      const res = await fetch('/api/mcq/admin/tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          accessType,
          price: accessType === 'paid' ? Number(price) : 0,
          isPublished,
          aptitudeCount: Number(aptitudeCount),
          aptitudeTopics,
          englishCount: Number(englishCount),
          englishTopics,
          technicalCount: Number(technicalCount),
          technicalSubjects,
          dsaCount: dsaSelectionMode === 'specific' ? dsaProblemIds.length : Number(dsaCount),
          dsaTopic,
          dsaProblemIds: dsaSelectionMode === 'specific' ? dsaProblemIds : [],
          difficulty,
          durationMinutes: Number(durationMinutes),
          markingScheme: {
            aptitudeMarks: safeNum(aptitudeMarks) || 1,
            englishMarks: safeNum(englishMarks) || 1,
            technicalMarks: safeNum(technicalMarks) || 1,
            dsaMarks: safeNum(dsaMarks) || 10,
            negativeMarks: Number(negativeMarks),
            passingType,
            passingValue: passingType === 'none' ? 0 : (safeNum(passingValue) || 1),
            customTotalMarks: marksMode === 'custom_total' && safeNum(customTotalMarks) > 0
              ? safeNum(customTotalMarks)
              : null
          }
        })
      });
      const data = await res.json();
      if (res.ok) {
        flashSuccess(data.message || 'Test created successfully!');
        setTitle('');
        await loadAllAdminData();
      } else {
        flashError(data.error || 'Failed to create test.');
      }
    } catch (err) {
      flashError('Error creating test: ' + err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateTest = async (testId, updates) => {
    try {
      const res = await fetch(`/api/mcq/admin/tests/${testId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (res.ok) {
        flashSuccess(data.message || 'Test updated.');
        await loadAllAdminData();
      } else {
        flashError(data.error || 'Failed to update test.');
      }
    } catch (err) {
      flashError(err.message);
    }
  };

  const handleDeleteTest = async (testId, testTitle) => {
    if (!window.confirm(`Delete "${testTitle}" permanently?`)) return;
    try {
      const res = await fetch(`/api/mcq/admin/tests/${testId}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        flashSuccess('Test deleted.');
        await loadAllAdminData();
      } else {
        flashError(data.error || 'Delete failed.');
      }
    } catch (err) {
      flashError(err.message);
    }
  };

  const handleUpdateStudentAccess = async (studentId, payload) => {
    try {
      const res = await fetch(`/api/mcq/admin/students/${studentId}/access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        flashSuccess('Student access updated.');
        await loadAllAdminData();
      } else {
        flashError(data.error || 'Failed to update student access.');
      }
    } catch (err) {
      flashError(err.message);
    }
  };

  const handleGenerateCode = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/mcq/admin/access-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope: codeScope,
          maxUses: Number(codeMaxUses),
          label: codeLabel
        })
      });
      const data = await res.json();
      if (res.ok) {
        flashSuccess(`Generated access code: ${data.accessCode.code}`);
        setCodeLabel('');
        await loadAllAdminData();
      } else {
        flashError(data.error || 'Could not generate access code.');
      }
    } catch (err) {
      flashError(err.message);
    }
  };

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const safeNum = (v) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0);
  const effectiveDsaCount = dsaSelectionMode === 'specific' ? dsaProblemIds.length : safeNum(dsaCount);
  const totalPreviewQuestions =
    safeNum(aptitudeCount) + safeNum(englishCount) + safeNum(technicalCount) + effectiveDsaCount;

  // Compute effective per-question weights & exact Total Marks
  const rawWeightSum =
    safeNum(aptitudeCount) * safeNum(aptitudeMarks) +
    safeNum(englishCount) * safeNum(englishMarks) +
    safeNum(technicalCount) * safeNum(technicalMarks) +
    effectiveDsaCount * safeNum(dsaMarks);

  const effectiveScale =
    marksMode === 'custom_total' && rawWeightSum > 0 && safeNum(customTotalMarks) > 0
      ? safeNum(customTotalMarks) / rawWeightSum
      : 1;

  const effectiveAptMarks = Number((safeNum(aptitudeMarks) * effectiveScale).toFixed(2));
  const effectiveEngMarks = Number((safeNum(englishMarks) * effectiveScale).toFixed(2));
  const effectiveTechMarks = Number((safeNum(technicalMarks) * effectiveScale).toFixed(2));
  const effectiveDsaMarks = Number((safeNum(dsaMarks) * effectiveScale).toFixed(2));

  const previewTotalMarks =
    marksMode === 'custom_total' && safeNum(customTotalMarks) > 0
      ? Number(safeNum(customTotalMarks).toFixed(2))
      : Number(rawWeightSum.toFixed(2));

  const formulaParts = [];
  if (safeNum(aptitudeCount) > 0) {
    formulaParts.push({ key: 'apt', count: safeNum(aptitudeCount), label: 'Apt', marks: effectiveAptMarks });
  }
  if (safeNum(englishCount) > 0) {
    formulaParts.push({ key: 'eng', count: safeNum(englishCount), label: 'Eng', marks: effectiveEngMarks });
  }
  if (safeNum(technicalCount) > 0) {
    formulaParts.push({ key: 'tech', count: safeNum(technicalCount), label: 'Tech', marks: effectiveTechMarks });
  }
  if (effectiveDsaCount > 0) {
    formulaParts.push({ key: 'dsa', count: effectiveDsaCount, label: 'Coding', marks: effectiveDsaMarks });
  }
  const recommendedDuration = Math.min(
    180,
    Math.max(10, safeNum(aptitudeCount) * 1 + safeNum(englishCount) * 1 + safeNum(technicalCount) * 1 + effectiveDsaCount * 20)
  );
  const paidTests = tests.filter(t => t.accessType === 'paid');

  const renderTopicCheckboxGrid = ({ topicsMeta, selectedList, setSelectedList, accentColor, labelText }) => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
        <label className="form-label" style={{ marginBottom: 0 }}>
          {labelText}
        </label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '4px 10px', fontSize: '11px' }}
            onClick={() => setSelectedList(topicsMeta.map(t => t.name))}
          >
            Select All ({topicsMeta.length})
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '4px 10px', fontSize: '11px' }}
            onClick={() => setSelectedList([])}
          >
            Clear All
          </button>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: '8px',
        maxHeight: '240px',
        overflowY: 'auto',
        padding: '10px',
        background: '#0A0D14',
        borderRadius: '10px',
        border: '1px solid var(--border-color)'
      }}>
        {topicsMeta.map(t => {
          const checked = selectedList.includes(t.name);
          return (
            <label
              key={t.name}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '8px 10px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: checked ? '600' : '500',
                color: checked ? '#F1F5F9' : '#94A3B8',
                background: checked ? `${accentColor}26` : 'rgba(255, 255, 255, 0.02)',
                border: `1px solid ${checked ? `${accentColor}73` : 'rgba(255, 255, 255, 0.06)'}`
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleTopicFromList(selectedList, setSelectedList, t.name)}
                  style={{ accentColor, width: '15px', height: '15px', cursor: 'pointer' }}
                />
                <span>{t.name}</span>
              </span>
              <span style={{ fontSize: '11px', color: checked ? '#E2E8F0' : '#64748B' }}>
                {t.count}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Top Admin Header & Sub-navigation */}
      <div className="glass-card" style={{ borderLeft: '4px solid #A855F7' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
          <div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap' }}>
              <span className="badge badge-purple">ADMIN CONTROL CENTER</span>
              <span className="badge badge-blue">{meta.aptitude.total} Aptitude Qs</span>
              <span className="badge badge-amber">{meta.english?.total || 500} English Qs</span>
              <span className="badge badge-blue">{meta.technical?.total || 900} Core CS Qs</span>
              <span className="badge badge-emerald">
                {meta.dsa.total} DSA Coding {meta.dsa.csvPresent ? '(CSV Loaded)' : '(Seed Pool)'}
              </span>
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#FFF' }}>
              Test Blueprint Builder & Access Management
            </h2>
            <p style={{ fontSize: '13px', color: '#94A3B8', marginTop: '4px' }}>
              Decide which tests are Free or Paid, customize exact Aptitude / English / Technical / DSA question counts, and manage student unlocks.
            </p>
          </div>

          {onOpenTestsHub && (
            <button className="btn btn-outline" onClick={onOpenTestsHub}>
              <span>Preview Student Tests Hub</span>
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
          <button
            className={`btn ${activeSubTab === 'composer' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveSubTab('composer')}
          >
            <PlusCircle size={16} />
            <span>Create Custom Test</span>
          </button>
          <button
            className={`btn ${activeSubTab === 'tests' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveSubTab('tests')}
          >
            <ShieldCheck size={16} />
            <span>Manage Tests & Pricing ({tests.length})</span>
          </button>
          <button
            className={`btn ${activeSubTab === 'banks' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveSubTab('banks')}
          >
            <Database size={16} />
            <span>CSV Banks & Atlas Sync</span>
          </button>
          <button
            className={`btn ${activeSubTab === 'students' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveSubTab('students')}
          >
            <Users size={16} />
            <span>Student Access & Codes ({students.length})</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#34D399', padding: '12px 16px', borderRadius: '12px', fontSize: '13px', fontWeight: '600' }}>
          ✓ {statusMsg}
        </div>
      )}

      {errorMsg && (
        <div style={{ background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.4)', color: '#FB7185', padding: '12px 16px', borderRadius: '12px', fontSize: '13px', fontWeight: '600' }}>
          ✗ {errorMsg}
        </div>
      )}

      {/* ==================== TAB 1: TEST COMPOSER ==================== */}
      {activeSubTab === 'composer' && (
        <form onSubmit={handleCreateTest} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#FFF', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={18} color="#C084FC" />
            <span>Compose New Test</span>
          </h3>

          {/* General Metadata & Free/Paid Config */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
            <div>
              <label className="form-label">Test Title (Optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="Auto-generated from sections if blank"
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="form-label">Access Type (Free or Paid)</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  className={`btn ${accessType === 'free' ? 'btn-success' : 'btn-outline'}`}
                  onClick={() => setAccessType('free')}
                >
                  <Unlock size={15} />
                  <span>Free</span>
                </button>
                <button
                  type="button"
                  className={`btn ${accessType === 'paid' ? 'btn-primary' : 'btn-outline'}`}
                  style={accessType === 'paid' ? { background: 'linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)', border: 'none' } : undefined}
                  onClick={() => setAccessType('paid')}
                >
                  <Lock size={15} />
                  <span>Paid</span>
                </button>
              </div>
            </div>

            {accessType === 'paid' && (
              <div>
                <label className="form-label">Price (₹ INR)</label>
                <input
                  type="number"
                  min="1"
                  max="99999"
                  className="form-input"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                />
              </div>
            )}

            <div>
              <label className="form-label">Duration (Minutes)</label>
              <input
                type="number"
                min="5"
                max="180"
                className="form-input"
                value={durationMinutes}
                onChange={e => setDurationMinutes(e.target.value)}
              />
            </div>

            <div>
              <label className="form-label">Difficulty Mix</label>
              <select className="form-select" value={difficulty} onChange={e => setDifficulty(e.target.value)}>
                <option value="ALL">Balanced Mix (Easy / Medium / Hard)</option>
                <option value="Easy">Easy Only</option>
                <option value="Medium">Medium Only</option>
                <option value="Hard">Hard Only</option>
              </select>
            </div>
          </div>

          {/* Section 1: Aptitude */}
          <div style={{ background: '#121824', padding: '18px', borderRadius: '14px', border: '1px solid rgba(139, 92, 246, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HelpCircle size={18} color="#C084FC" />
                <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#FFF' }}>Section 1: Aptitude (C-CAT) MCQs</h4>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="badge badge-purple">
                  {aptitudeTopics.length} / {meta.aptitude.topics.length} Topics Checked
                </span>
                <span className="badge badge-blue">
                  {meta.aptitude.topics
                    .filter(t => aptitudeTopics.includes(t.name))
                    .reduce((sum, t) => sum + t.count, 0)} Qs Available
                </span>
              </div>
            </div>

            <div style={{ marginBottom: '16px', maxWidth: '280px' }}>
              <label className="form-label">Number of Aptitude Questions (0–100)</label>
              <input
                type="number"
                min="0"
                max="100"
                className="form-input"
                value={aptitudeCount}
                onChange={e => setAptitudeCount(e.target.value)}
              />
            </div>

            {renderTopicCheckboxGrid({
              topicsMeta: meta.aptitude.topics,
              selectedList: aptitudeTopics,
              setSelectedList: setAptitudeTopics,
              accentColor: '#8B5CF6',
              labelText: 'Select Aptitude Topics (Checkboxes)'
            })}
          </div>

          {/* Section 2: English Grammar & Verbal Ability */}
          <div style={{ background: '#121824', padding: '18px', borderRadius: '14px', border: '1px solid rgba(245, 158, 11, 0.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookOpen size={18} color="#FBBF24" />
                <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#FFF' }}>Section 2: English Grammar & Verbal MCQs</h4>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="badge badge-amber">
                  {englishTopics.length} / {(meta.english?.topics || []).length} Topics Checked
                </span>
                <span className="badge badge-blue">
                  {(meta.english?.topics || [])
                    .filter(t => englishTopics.includes(t.name))
                    .reduce((sum, t) => sum + t.count, 0)} Qs Available
                </span>
              </div>
            </div>

            <div style={{ marginBottom: '16px', maxWidth: '280px' }}>
              <label className="form-label">Number of English Questions (0–100)</label>
              <input
                type="number"
                min="0"
                max="100"
                className="form-input"
                value={englishCount}
                onChange={e => setEnglishCount(e.target.value)}
              />
            </div>

            {renderTopicCheckboxGrid({
              topicsMeta: meta.english?.topics || [],
              selectedList: englishTopics,
              setSelectedList: setEnglishTopics,
              accentColor: '#F59E0B',
              labelText: 'Select English / Verbal Topics (Checkboxes)'
            })}
          </div>

          {/* Section 3: Technical / CS */}
          <div style={{ background: '#121824', padding: '18px', borderRadius: '14px', border: '1px solid rgba(59, 130, 246, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Cpu size={18} color="#60A5FA" />
                <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#FFF' }}>Section 3: Technical / CS MCQs</h4>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="badge badge-blue">{technicalSubjects.length} / {meta.technicalSubjects.length} Subjects Selected</span>
                <span className="badge badge-purple">
                  {(meta.technical?.topics || [])
                    .filter(t => technicalSubjects.includes(t.name))
                    .reduce((sum, t) => sum + t.count, 0)} Core CS CSV Qs
                </span>
              </div>
            </div>

            <div style={{ marginBottom: '16px', maxWidth: '280px' }}>
              <label className="form-label">Number of Technical Questions (0–100)</label>
              <input
                type="number"
                min="0"
                max="100"
                className="form-input"
                value={technicalCount}
                onChange={e => setTechnicalCount(e.target.value)}
              />
            </div>

            {renderTopicCheckboxGrid({
              topicsMeta: meta.technicalSubjects.map(subj => {
                const match = (meta.technical?.topics || []).find(t => t.name === subj);
                return { name: subj, count: match ? `${match.count} Qs` : 'Seed/AI' };
              }),
              selectedList: technicalSubjects,
              setSelectedList: setTechnicalSubjects,
              accentColor: '#3B82F6',
              labelText: 'Select Technical / CS Subjects (Checkboxes)'
            })}
          </div>

          {/* Section 4: Live Coding Round Problems (From Coding Arena / Atlas Bank) */}
          <div style={{ background: '#121824', padding: '18px', borderRadius: '14px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Code2 size={18} color="#34D399" />
                <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#FFF' }}>
                  Section 4: Live Coding Round Problems (Infosys / Placement IDE + Test Cases)
                </h4>
              </div>
              <span className="badge badge-emerald">
                {meta.dsa.total} Coding Arena Problems Available
              </span>
            </div>

            <p style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '14px' }}>
              Simulates an actual company coding assessment: students code inside the live JS / Python / C++ / Java IDE and are auto-graded against hidden + sample test cases.
            </p>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
              <button
                type="button"
                className={`btn ${dsaSelectionMode === 'auto' ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '6px 12px', fontSize: '12px' }}
                onClick={() => setDsaSelectionMode('auto')}
              >
                Auto-Sample by Count &amp; Topic
              </button>
              <button
                type="button"
                className={`btn ${dsaSelectionMode === 'specific' ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '6px 12px', fontSize: '12px' }}
                onClick={() => setDsaSelectionMode('specific')}
              >
                Pick Specific Coding Problems ({dsaProblemIds.length} Selected)
              </button>
            </div>

            {dsaSelectionMode === 'auto' ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                <div>
                  <label className="form-label">Number of Coding Problems (0–{Math.max(20, meta.dsa.total || 20)})</label>
                  <input
                    type="number"
                    min="0"
                    max={Math.max(20, meta.dsa.total || 20)}
                    className="form-input"
                    value={dsaCount}
                    onChange={e => setDsaCount(e.target.value)}
                  />
                </div>

                <div>
                  <label className="form-label">Coding Topic Filter</label>
                  <select className="form-select" value={dsaTopic} onChange={e => setDsaTopic(e.target.value)}>
                    <option value="ALL">All Available Coding Topics ({meta.dsa.total})</option>
                    {meta.dsa.topics.map(t => (
                      <option key={t.name} value={t.name}>{t.name} ({t.count})</option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>
                    Check the exact Coding Arena problems to include in this test
                  </label>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '4px 10px', fontSize: '11px' }}
                    onClick={() => setDsaProblemIds([])}
                  >
                    Clear Selection
                  </button>
                </div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: '8px',
                  maxHeight: '220px',
                  overflowY: 'auto',
                  padding: '10px',
                  background: '#0A0D14',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)'
                }}>
                  {(meta.dsa.problems || []).map(prob => {
                    const checked = dsaProblemIds.includes(prob.id);
                    return (
                      <label
                        key={prob.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          color: checked ? '#F1F5F9' : '#94A3B8',
                          background: checked ? 'rgba(16, 185, 129, 0.16)' : 'rgba(255,255,255,0.02)',
                          border: `1px solid ${checked ? 'rgba(16, 185, 129, 0.5)' : 'rgba(255,255,255,0.06)'}`
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTopicFromList(dsaProblemIds, setDsaProblemIds, prob.id)}
                            style={{ accentColor: '#10B981', width: '15px', height: '15px' }}
                          />
                          <span>
                            <strong style={{ display: 'block', color: checked ? '#FFF' : '#CBD5E1' }}>{prob.title}</strong>
                            <span style={{ fontSize: '10px', color: '#64748B' }}>{prob.topic} • {prob.difficulty}</span>
                          </span>
                        </span>
                        <span style={{ fontSize: '10px', color: '#34D399' }}>{prob.totalTestCases} TC</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Section 5: Test Timing & Marking Scheme */}
          <div style={{ background: '#121824', padding: '18px', borderRadius: '14px', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award size={18} color="#FBBF24" />
                <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#FFF' }}>Section 5: Test Timing & Marking Scheme</h4>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span className="badge badge-amber">
                  Total Marks: {previewTotalMarks}
                  {formulaParts.length > 0 ? ` (${formulaParts.map(p => `${p.count}×${p.marks}`).join(' + ')})` : ''}
                </span>
                {passingType === 'none' && (
                  <span className="badge badge-purple">Score Only (No Pass Cutoff)</span>
                )}
                {passingType === 'marks' && (
                  <span className="badge badge-emerald">Pass: ≥ {safeNum(passingValue)} Marks</span>
                )}
                {passingType === 'percentage' && (
                  <span className="badge badge-emerald">
                    Pass: ≥ {safeNum(passingValue)}% ({Number(((previewTotalMarks * safeNum(passingValue)) / 100).toFixed(2))} Marks)
                  </span>
                )}
                <span className="badge badge-blue">Duration: {durationMinutes} Mins</span>
              </div>
            </div>

            {/* Marks Mode Switcher: Per Question vs Custom Total Marks */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '16px',
              padding: '12px 14px',
              borderRadius: '10px',
              background: '#0A0D14',
              border: '1px solid rgba(255,255,255,0.08)'
            }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '600' }}>Marks Mode:</span>
                <button
                  type="button"
                  className={`btn ${marksMode === 'per_question' ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                  onClick={() => setMarksMode('per_question')}
                >
                  Per Question Marks (Dynamic Sum)
                </button>
                <button
                  type="button"
                  className={`btn ${marksMode === 'custom_total' ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                  onClick={() => setMarksMode('custom_total')}
                >
                  Set Custom Total Marks
                </button>
              </div>

              {marksMode === 'custom_total' && (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '12px', color: '#FBBF24', fontWeight: '700' }}>Total Marks:</label>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    className="form-input"
                    style={{ width: '95px', padding: '6px 10px', fontSize: '13px' }}
                    value={customTotalMarks}
                    onChange={e => setCustomTotalMarks(e.target.value)}
                  />
                  {[30, 50, 60, 100, 150].map(tm => (
                    <button
                      type="button"
                      key={tm}
                      className={`btn ${Number(customTotalMarks) === tm ? 'btn-primary' : 'btn-outline'}`}
                      style={{ padding: '4px 9px', fontSize: '11px' }}
                      onClick={() => setCustomTotalMarks(tm)}
                    >
                      {tm}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Timing Row */}
            <div style={{ marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                <label className="form-label" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={14} color="#60A5FA" />
                  <span>Test Duration (Minutes, 5–180)</span>
                </label>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: '4px 10px', fontSize: '11px', borderColor: 'rgba(59, 130, 246, 0.4)', color: '#60A5FA' }}
                  onClick={() => setDurationMinutes(recommendedDuration)}
                >
                  Auto-Recommend ({recommendedDuration} mins)
                </button>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  type="number"
                  min="5"
                  max="180"
                  className="form-input"
                  style={{ width: '120px' }}
                  value={durationMinutes}
                  onChange={e => setDurationMinutes(e.target.value)}
                />
                {[15, 30, 45, 60, 90, 120].map(m => (
                  <button
                    type="button"
                    key={m}
                    className={`btn ${Number(durationMinutes) === m ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                    onClick={() => setDurationMinutes(m)}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            {/* Marks Breakdown Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '14px' }}>
              <div>
                <label className="form-label">Marks / Aptitude MCQ</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="20"
                  className="form-input"
                  value={aptitudeMarks}
                  onChange={e => setAptitudeMarks(e.target.value)}
                />
                <div style={{ display: 'flex', gap: '4px', marginTop: '6px' }}>
                  {[1, 2, 4, 5].map(v => (
                    <button
                      type="button"
                      key={v}
                      className={`btn ${Number(aptitudeMarks) === v ? 'btn-primary' : 'btn-outline'}`}
                      style={{ padding: '3px 8px', fontSize: '11px' }}
                      onClick={() => setAptitudeMarks(v)}
                    >
                      {v}mk
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">Marks / English MCQ</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="20"
                  className="form-input"
                  value={englishMarks}
                  onChange={e => setEnglishMarks(e.target.value)}
                />
                <div style={{ display: 'flex', gap: '4px', marginTop: '6px' }}>
                  {[1, 2, 4, 5].map(v => (
                    <button
                      type="button"
                      key={v}
                      className={`btn ${Number(englishMarks) === v ? 'btn-primary' : 'btn-outline'}`}
                      style={{ padding: '3px 8px', fontSize: '11px' }}
                      onClick={() => setEnglishMarks(v)}
                    >
                      {v}mk
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">Marks / Technical MCQ</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="20"
                  className="form-input"
                  value={technicalMarks}
                  onChange={e => setTechnicalMarks(e.target.value)}
                />
                <div style={{ display: 'flex', gap: '4px', marginTop: '6px' }}>
                  {[1, 2, 4, 5].map(v => (
                    <button
                      type="button"
                      key={v}
                      className={`btn ${Number(technicalMarks) === v ? 'btn-primary' : 'btn-outline'}`}
                      style={{ padding: '3px 8px', fontSize: '11px' }}
                      onClick={() => setTechnicalMarks(v)}
                    >
                      {v}mk
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">Marks / Coding (DSA)</label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  max="100"
                  className="form-input"
                  value={dsaMarks}
                  onChange={e => setDsaMarks(e.target.value)}
                />
                <div style={{ display: 'flex', gap: '4px', marginTop: '6px' }}>
                  {[5, 10, 15, 20].map(v => (
                    <button
                      type="button"
                      key={v}
                      className={`btn ${Number(dsaMarks) === v ? 'btn-primary' : 'btn-outline'}`}
                      style={{ padding: '3px 8px', fontSize: '11px' }}
                      onClick={() => setDsaMarks(v)}
                    >
                      {v}mk
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">Negative / Wrong MCQ</label>
                <select
                  className="form-select"
                  value={negativeMarks}
                  onChange={e => setNegativeMarks(Number(e.target.value))}
                >
                  <option value={0}>0 (No Negative Marking)</option>
                  <option value={0.25}>-0.25 Marks</option>
                  <option value={0.33}>-0.33 Marks</option>
                  <option value={0.5}>-0.50 Marks</option>
                  <option value={1}>-1.00 Mark</option>
                </select>
              </div>

              <div>
                <label className="form-label">Passing Criteria</label>
                <select
                  className="form-select"
                  value={passingType}
                  onChange={e => setPassingType(e.target.value)}
                >
                  <option value="none">No Pass Cutoff (Score Only)</option>
                  <option value="marks">Passing Marks (≥ X)</option>
                  <option value="percentage">Passing Percentage (≥ X%)</option>
                </select>
                {passingType !== 'none' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                    <input
                      type="number"
                      min="1"
                      max={passingType === 'percentage' ? 100 : 1000}
                      step={passingType === 'marks' ? '0.5' : '1'}
                      className="form-input"
                      style={{ padding: '6px 10px', fontSize: '13px' }}
                      value={passingValue}
                      onChange={e => setPassingValue(e.target.value)}
                    />
                    <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '600', whiteSpace: 'nowrap' }}>
                      {passingType === 'percentage' ? '%' : 'Marks'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginTop: '14px', padding: '10px 14px', borderRadius: '10px', background: '#0A0D14', fontSize: '12px', color: '#CBD5E1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                <span>Formula:</span>
                {formulaParts.length === 0 ? (
                  <span style={{ color: '#94A3B8' }}>Add questions above</span>
                ) : (
                  formulaParts.map((part, idx) => (
                    <span key={part.key}>
                      {idx > 0 && <span style={{ color: '#64748B', marginRight: '6px' }}>+</span>}
                      <strong>{part.count}</strong> {part.label} × <strong>{part.marks}</strong>
                    </span>
                  ))
                )}
                <span>=</span>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  aria-label="Total Marks"
                  className="form-input"
                  style={{
                    width: '78px',
                    padding: '4px 8px',
                    fontSize: '13px',
                    fontWeight: '800',
                    color: '#FBBF24',
                    textAlign: 'center',
                    borderColor: 'rgba(245, 158, 11, 0.45)'
                  }}
                  value={marksMode === 'custom_total' ? customTotalMarks : previewTotalMarks}
                  onChange={e => {
                    setMarksMode('custom_total');
                    setCustomTotalMarks(e.target.value);
                  }}
                />
                <strong style={{ color: '#FBBF24' }}>Marks</strong>
              </div>
              <span style={{ color: Number(negativeMarks) > 0 ? '#FB7185' : '#34D399' }}>
                {Number(negativeMarks) > 0 ? `Negative: -${negativeMarks} per wrong MCQ` : 'No negative marking'}
              </span>
            </div>
          </div>

          {/* Summary & Submit Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="badge badge-purple">Total: {totalPreviewQuestions} Qs</span>
              <span className="badge badge-amber">{previewTotalMarks} Marks</span>
              <span className="badge badge-blue">{durationMinutes} Mins</span>
              <span className={`badge ${accessType === 'paid' ? 'badge-amber' : 'badge-emerald'}`}>
                {accessType === 'paid' ? `PAID • ₹${price}` : 'FREE TEST'}
              </span>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#CBD5E1', cursor: 'pointer', marginLeft: '8px' }}>
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={e => setIsPublished(e.target.checked)}
                />
                Publish immediately to Students
              </label>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={creating || totalPreviewQuestions <= 0}
              style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #3B82F6 100%)', border: 'none', padding: '12px 24px' }}
            >
              <PlusCircle size={16} />
              <span>{creating ? 'Building Test...' : 'Create & Save Test'}</span>
            </button>
          </div>
        </form>
      )}

      {/* ==================== TAB 2: MANAGE TESTS & PRICING ==================== */}
      {activeSubTab === 'tests' && (
        <div className="glass-card">
          <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#FFF', marginBottom: '16px' }}>
            All Tests ({tests.length}) — Toggle Free / Paid & Pricing
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {tests.map(test => {
              const isPaid = test.accessType === 'paid';
              return (
                <div
                  key={test._id}
                  style={{
                    background: '#121824',
                    padding: '18px',
                    borderRadius: '14px',
                    border: `1px solid ${isPaid ? 'rgba(245, 158, 11, 0.35)' : 'var(--border-color)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '16px'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <strong style={{ fontSize: '16px', color: '#FFF' }}>{test.title}</strong>
                      <span className={`badge ${isPaid ? 'badge-amber' : 'badge-emerald'}`}>
                        {isPaid ? `PAID ₹${test.price || 0}` : 'FREE'}
                      </span>
                      {!test.isPublished && <span className="badge badge-rose">HIDDEN</span>}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '12px', color: '#94A3B8' }}>
                      <span>Subject: {test.subject}</span>
                      <span>• {test.mcqCount ?? test.questionCount} MCQs</span>
                      {test.englishCount > 0 && <span>• {test.englishCount} Eng</span>}
                      {test.dsaCount > 0 && <span>• {test.dsaCount} Coding</span>}
                      <span>• {test.totalMarks ?? test.maxMarks ?? test.questionCount} Marks</span>
                      <span>• {test.durationMinutes || 30} mins</span>
                      {test.markingScheme?.passingType === 'marks' && (
                        <span style={{ color: '#34D399' }}>• Pass: ≥ {test.markingScheme.passingValue} Marks</span>
                      )}
                      {test.markingScheme?.passingType === 'percentage' && (
                        <span style={{ color: '#34D399' }}>• Pass: ≥ {test.markingScheme.passingValue}%</span>
                      )}
                      {test.markingScheme?.negativeMarks > 0 && (
                        <span style={{ color: '#FB7185' }}>• -{test.markingScheme.negativeMarks} neg</span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Clock size={14} color="#60A5FA" />
                      <input
                        type="number"
                        min="5"
                        max="180"
                        className="form-input"
                        style={{ width: '68px', padding: '6px 8px', fontSize: '12px' }}
                        value={durationDrafts[test._id] ?? test.durationMinutes ?? 30}
                        onChange={e => setDurationDrafts({ ...durationDrafts, [test._id]: e.target.value })}
                      />
                      <button
                        className="btn btn-outline"
                        style={{ padding: '6px 9px', fontSize: '11px' }}
                        onClick={() => handleUpdateTest(test._id, { durationMinutes: Number(durationDrafts[test._id]) || 30 })}
                      >
                        Save m
                      </button>
                    </div>
                    {isPaid && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <IndianRupee size={14} color="#FBBF24" />
                        <input
                          type="number"
                          min="1"
                          className="form-input"
                          style={{ width: '90px', padding: '6px 10px', fontSize: '13px' }}
                          value={priceDrafts[test._id] ?? test.price ?? 199}
                          onChange={e => setPriceDrafts({ ...priceDrafts, [test._id]: e.target.value })}
                        />
                        <button
                          className="btn btn-outline"
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                          onClick={() => handleUpdateTest(test._id, { accessType: 'paid', price: Number(priceDrafts[test._id]) || 199 })}
                        >
                          Save ₹
                        </button>
                      </div>
                    )}

                    <button
                      className="btn btn-outline"
                      style={{ padding: '7px 12px', fontSize: '12px', borderColor: 'rgba(245, 158, 11, 0.4)', color: '#FBBF24' }}
                      onClick={() => setEditingMarksTestId(editingMarksTestId === test._id ? null : test._id)}
                    >
                      <Award size={14} />
                      <span>{editingMarksTestId === test._id ? 'Close Marks' : 'Edit Marks & Time'}</span>
                    </button>

                    <button
                      className={`btn ${isPaid ? 'btn-success' : 'btn-outline'}`}
                      style={{ padding: '7px 12px', fontSize: '12px' }}
                      onClick={() => handleUpdateTest(test._id, {
                        accessType: isPaid ? 'free' : 'paid',
                        price: isPaid ? 0 : (Number(priceDrafts[test._id]) || 199)
                      })}
                    >
                      {isPaid ? <Unlock size={14} /> : <Lock size={14} />}
                      <span>{isPaid ? 'Make Free' : 'Make Paid'}</span>
                    </button>

                    <button
                      className="btn btn-outline"
                      style={{ padding: '7px 12px', fontSize: '12px' }}
                      onClick={() => handleUpdateTest(test._id, { isPublished: !test.isPublished })}
                    >
                      {test.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                      <span>{test.isPublished ? 'Hide' : 'Publish'}</span>
                    </button>

                    <button
                      className="btn btn-outline"
                      style={{ padding: '7px 10px', fontSize: '12px', borderColor: 'rgba(244, 63, 94, 0.35)', color: '#FB7185' }}
                      onClick={() => handleDeleteTest(test._id, test.title)}
                      title="Delete Test"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {editingMarksTestId === test._id && schemeDrafts[test._id] && (
                    <div style={{
                      width: '100%',
                      marginTop: '8px',
                      padding: '14px',
                      borderRadius: '12px',
                      background: '#0A0D14',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                      gap: '12px',
                      alignItems: 'end'
                    }}>
                      <div>
                        <label className="form-label">Apt Marks / Q</label>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          className="form-input"
                          value={schemeDrafts[test._id].aptitudeMarks}
                          onChange={e => setSchemeDrafts({
                            ...schemeDrafts,
                            [test._id]: { ...schemeDrafts[test._id], aptitudeMarks: e.target.value }
                          })}
                        />
                      </div>
                      <div>
                        <label className="form-label">Eng Marks / Q</label>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          className="form-input"
                          value={schemeDrafts[test._id].englishMarks}
                          onChange={e => setSchemeDrafts({
                            ...schemeDrafts,
                            [test._id]: { ...schemeDrafts[test._id], englishMarks: e.target.value }
                          })}
                        />
                      </div>
                      <div>
                        <label className="form-label">Tech Marks / Q</label>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          className="form-input"
                          value={schemeDrafts[test._id].technicalMarks}
                          onChange={e => setSchemeDrafts({
                            ...schemeDrafts,
                            [test._id]: { ...schemeDrafts[test._id], technicalMarks: e.target.value }
                          })}
                        />
                      </div>
                      <div>
                        <label className="form-label">Coding Marks / Q</label>
                        <input
                          type="number"
                          step="1"
                          min="1"
                          className="form-input"
                          value={schemeDrafts[test._id].dsaMarks}
                          onChange={e => setSchemeDrafts({
                            ...schemeDrafts,
                            [test._id]: { ...schemeDrafts[test._id], dsaMarks: e.target.value }
                          })}
                        />
                      </div>
                      <div>
                        <label className="form-label">Neg Marks / Wrong</label>
                        <select
                          className="form-select"
                          value={schemeDrafts[test._id].negativeMarks}
                          onChange={e => setSchemeDrafts({
                            ...schemeDrafts,
                            [test._id]: { ...schemeDrafts[test._id], negativeMarks: Number(e.target.value) }
                          })}
                        >
                          <option value={0}>0 (None)</option>
                          <option value={0.25}>-0.25</option>
                          <option value={0.33}>-0.33</option>
                          <option value={0.5}>-0.50</option>
                          <option value={1}>-1.00</option>
                        </select>
                      </div>
                      <div>
                        <label className="form-label">Total Marks (Optional)</label>
                        <input
                          type="number"
                          min="1"
                          placeholder="Auto"
                          className="form-input"
                          value={schemeDrafts[test._id].customTotalMarks ?? ''}
                          onChange={e => setSchemeDrafts({
                            ...schemeDrafts,
                            [test._id]: { ...schemeDrafts[test._id], customTotalMarks: e.target.value }
                          })}
                        />
                      </div>
                      <div>
                        <label className="form-label">Passing Rule</label>
                        <select
                          className="form-select"
                          value={schemeDrafts[test._id].passingType || 'none'}
                          onChange={e => setSchemeDrafts({
                            ...schemeDrafts,
                            [test._id]: { ...schemeDrafts[test._id], passingType: e.target.value }
                          })}
                        >
                          <option value="none">Score Only</option>
                          <option value="marks">By Marks</option>
                          <option value="percentage">By %</option>
                        </select>
                      </div>
                      {schemeDrafts[test._id].passingType !== 'none' && (
                        <div>
                          <label className="form-label">
                            {schemeDrafts[test._id].passingType === 'percentage' ? 'Pass %' : 'Pass Marks'}
                          </label>
                          <input
                            type="number"
                            min="1"
                            max={schemeDrafts[test._id].passingType === 'percentage' ? 100 : 1000}
                            step={schemeDrafts[test._id].passingType === 'marks' ? '0.5' : '1'}
                            className="form-input"
                            value={schemeDrafts[test._id].passingValue ?? ''}
                            onChange={e => setSchemeDrafts({
                              ...schemeDrafts,
                              [test._id]: { ...schemeDrafts[test._id], passingValue: e.target.value }
                            })}
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ height: '42px' }}
                        onClick={async () => {
                          const draft = schemeDrafts[test._id];
                          await handleUpdateTest(test._id, {
                            durationMinutes: Number(durationDrafts[test._id]) || test.durationMinutes || 30,
                            markingScheme: {
                              aptitudeMarks: Number(draft.aptitudeMarks) || 1,
                              englishMarks: Number(draft.englishMarks) || 1,
                              technicalMarks: Number(draft.technicalMarks) || 1,
                              dsaMarks: Number(draft.dsaMarks) || 10,
                              negativeMarks: Number(draft.negativeMarks) || 0,
                              passingType: draft.passingType || 'none',
                              passingValue: draft.passingType === 'none' ? 0 : (Number(draft.passingValue) || 1),
                              customTotalMarks: draft.customTotalMarks ? Number(draft.customTotalMarks) : null
                            }
                          });
                          setEditingMarksTestId(null);
                        }}
                      >
                        Save Marks & Time
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: CSV BANKS & ATLAS SYNC ==================== */}
      {activeSubTab === 'banks' && (
        <AdminCsvAtlasPanel
          onBanksUpdated={loadAllAdminData}
          onFlashSuccess={flashSuccess}
          onFlashError={flashError}
        />
      )}

      {/* ==================== TAB 3: STUDENT ACCESS & REDEEM CODES ==================== */}
      {activeSubTab === 'students' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Access Code Generator */}
          <div className="glass-card">
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#FFF', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Key size={18} color="#FBBF24" />
              <span>Generate Paid Test Access Codes</span>
            </h3>
            <p style={{ fontSize: '13px', color: '#94A3B8', marginBottom: '16px' }}>
              Share an access code with a student after payment so they can unlock a Paid Test or full Pro Pass directly.
            </p>

            <form onSubmit={handleGenerateCode} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', alignItems: 'end', marginBottom: '20px' }}>
              <div>
                <label className="form-label">Unlock Scope</label>
                <select className="form-select" value={codeScope} onChange={e => setCodeScope(e.target.value)}>
                  <option value="PRO_ALL">1-Year Pro Pass (All Paid Tests)</option>
                  {paidTests.map(pt => (
                    <option key={pt._id} value={pt._id}>{pt.title} (₹{pt.price})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Max Uses</label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  className="form-input"
                  value={codeMaxUses}
                  onChange={e => setCodeMaxUses(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label">Batch / Note (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Oct Placement Batch"
                  value={codeLabel}
                  onChange={e => setCodeLabel(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ height: '44px' }}>
                <PlusCircle size={16} />
                <span>Generate Code</span>
              </button>
            </form>

            {accessCodes.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                {accessCodes.map(c => (
                  <div key={c.code} style={{ background: '#121824', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <strong style={{ fontFamily: 'monospace', fontSize: '15px', color: '#FBBF24' }}>{c.code}</strong>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '4px 8px', fontSize: '11px' }}
                        onClick={() => copyCode(c.code)}
                      >
                        {copiedCode === c.code ? <Check size={12} color="#34D399" /> : <Copy size={12} />}
                        <span>{copiedCode === c.code ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                      Scope: {c.scope === 'PRO_ALL' ? 'Pro Pass (All Paid)' : (tests.find(t => t._id === c.scope)?.title || c.scope)}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                      Used: {c.usedBy?.length || 0} / {c.maxUses} {c.label ? `• ${c.label}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Registered Students List */}
          <div className="glass-card">
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#FFF', marginBottom: '16px' }}>
              Registered Students ({students.length})
            </h3>

            {students.length === 0 ? (
              <p style={{ color: '#94A3B8', fontSize: '13px' }}>No students registered yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {students.map(st => (
                  <div
                    key={st.id}
                    style={{
                      background: '#121824',
                      padding: '16px',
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
                        <strong style={{ color: '#FFF', fontSize: '15px' }}>{st.name}</strong>
                        <span style={{ color: '#94A3B8', fontSize: '13px' }}>({st.email})</span>
                        {st.proAccess ? (
                          <span className="badge badge-amber">1-YEAR PRO ACTIVE</span>
                        ) : st.proExpired ? (
                          <span className="badge badge-rose">PRO EXPIRED</span>
                        ) : (
                          <span className="badge badge-blue">FREE TIER</span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>
                        Target: {st.targetRole} • Individual Unlocked Tests: {st.unlockedTests?.length || 0}
                        {st.proAccess && st.proExpiresAt && (
                          <span style={{ color: '#FBBF24', marginLeft: '8px' }}>
                            • {st.proDaysRemaining}d left (Expires {new Date(st.proExpiresAt).toLocaleDateString()})
                          </span>
                        )}
                        {!st.proAccess && st.proExpired && st.proExpiresAt && (
                          <span style={{ color: '#FB7185', marginLeft: '8px' }}>
                            • Expired {new Date(st.proExpiresAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                      {st.proAccess ? (
                        <>
                          <button
                            className="btn btn-success"
                            style={{ padding: '7px 12px', fontSize: '12px' }}
                            onClick={() => handleUpdateStudentAccess(st.id, { proAccess: true, renewOneYear: true })}
                          >
                            Renew +1 Year
                          </button>
                          <button
                            className="btn btn-outline"
                            style={{ padding: '7px 12px', fontSize: '12px' }}
                            onClick={() => handleUpdateStudentAccess(st.id, { proAccess: false })}
                          >
                            Revoke Pro
                          </button>
                        </>
                      ) : (
                        <button
                          className="btn btn-success"
                          style={{ padding: '7px 14px', fontSize: '12px' }}
                          onClick={() => handleUpdateStudentAccess(st.id, { proAccess: true })}
                        >
                          {st.proExpired ? 'Re-Approve 1-Year Pro' : 'Approve 1-Year Pro'}
                        </button>
                      )}

                      {paidTests.length > 0 && !st.proAccess && (
                        <select
                          className="form-select"
                          style={{ padding: '6px 10px', fontSize: '12px', width: 'auto' }}
                          defaultValue=""
                          onChange={(e) => {
                            const tid = e.target.value;
                            if (!tid) return;
                            const hasIt = st.unlockedTests?.includes(tid);
                            handleUpdateStudentAccess(st.id, hasIt ? { revokeTestId: tid } : { grantTestId: tid });
                            e.target.value = '';
                          }}
                        >
                          <option value="">Grant / Revoke Paid Test...</option>
                          {paidTests.map(pt => {
                            const hasIt = st.unlockedTests?.includes(pt._id);
                            return (
                              <option key={pt._id} value={pt._id}>
                                {hasIt ? `✓ Revoke: ${pt.title}` : `+ Unlock: ${pt.title}`}
                              </option>
                            );
                          })}
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
