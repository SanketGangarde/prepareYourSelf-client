import React, { useState, useEffect, useMemo } from 'react';
import {
  Play, Send, RotateCcw, CheckCircle2, XCircle,
  Terminal, Lightbulb, ChevronDown, ChevronRight, Code2, Clock,
  Search, AlertTriangle
} from 'lucide-react';

function getDifficultyBadge(diff) {
  if (diff === 'Easy') return 'badge-emerald';
  if (diff === 'Hard') return 'badge-rose';
  return 'badge-amber';
}

function getVerdictStyle(verdict) {
  if (verdict === 'Accepted' || verdict === 'Executed') {
    return { color: '#34D399', bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(16, 185, 129, 0.4)' };
  }
  if (verdict === 'Time Limit Exceeded') {
    return { color: '#FBBF24', bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.4)' };
  }
  return { color: '#FB7185', bg: 'rgba(244, 63, 94, 0.14)', border: 'rgba(244, 63, 94, 0.4)' };
}

export default function CodingArena({ user = null }) {
  const [problems, setProblems] = useState([]);
  const [languages, setLanguages] = useState([
    { id: 'javascript', label: 'JavaScript (Node.js)' },
    { id: 'python', label: 'Python 3' },
    { id: 'cpp', label: 'C++ (g++ 17)' },
    { id: 'java', label: 'Java 21' }
  ]);
  const [loading, setLoading] = useState(true);

  const [selectedId, setSelectedId] = useState('');
  const [diffFilter, setDiffFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [codeMap, setCodeMap] = useState(() => {
    try {
      const saved = localStorage.getItem('prepareYourSelf_coding_arena_v1');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  // Left/bottom panel state
  const [showHints, setShowHints] = useState(false);
  const [consoleTab, setConsoleTab] = useState('cases'); // 'cases' | 'result'
  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [useCustomInput, setUseCustomInput] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [judgeResult, setJudgeResult] = useState(null);
  const [actionError, setActionError] = useState('');

  const fetchProblems = async (preferProblemId = null) => {
    setLoading(true);
    try {
      const res = await fetch('/api/coding/problems');
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data.problems) ? data.problems : [];
        if (Array.isArray(data.languages) && data.languages.length > 0) {
          setLanguages(data.languages);
        }
        setProblems(list);
        if (preferProblemId && list.some(p => p.id === preferProblemId)) {
          setSelectedId(preferProblemId);
        } else if (!selectedId && list.length > 0) {
          setSelectedId(list[0].id);
        } else if (selectedId && !list.some(p => p.id === selectedId) && list.length > 0) {
          setSelectedId(list[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch coding problems:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProblems();
  }, [user?.id]);

  useEffect(() => {
    try {
      localStorage.setItem('prepareYourSelf_coding_arena_v1', JSON.stringify(codeMap));
    } catch (e) {}
  }, [codeMap]);

  const filteredProblems = useMemo(() => {
    return problems.filter(p => {
      const diffOk = diffFilter === 'ALL' || p.difficulty === diffFilter;
      const q = searchQuery.trim().toLowerCase();
      const textOk = !q || p.title.toLowerCase().includes(q) || (p.topic || '').toLowerCase().includes(q);
      return diffOk && textOk;
    });
  }, [problems, diffFilter, searchQuery]);

  const activeProblem = useMemo(() => {
    return problems.find(p => p.id === selectedId) || filteredProblems[0] || problems[0] || null;
  }, [problems, filteredProblems, selectedId]);

  const solvedCount = useMemo(() => problems.filter(p => p.solved).length, [problems]);

  const codeStorageKey = activeProblem ? `${user?.id || 'anon'}::${activeProblem.id}::${language}` : '';
  const currentCode = activeProblem
    ? (codeMap[codeStorageKey] !== undefined
        ? codeMap[codeStorageKey]
        : (activeProblem.starterCode?.[language] || ''))
    : '';

  const updateCurrentCode = (nextCode) => {
    if (!codeStorageKey) return;
    setCodeMap(prev => ({ ...prev, [codeStorageKey]: nextCode }));
  };

  const handleResetStarter = () => {
    if (!activeProblem) return;
    updateCurrentCode(activeProblem.starterCode?.[language] || '');
    setJudgeResult(null);
    setActionError('');
  };

  const handleSelectProblem = (id) => {
    setSelectedId(id);
    setJudgeResult(null);
    setActionError('');
    setActiveCaseIdx(0);
    setConsoleTab('cases');
    setShowHints(false);
  };

  const handleEditorKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const updated = currentCode.slice(0, start) + '  ' + currentCode.slice(end);
      updateCurrentCode(updated);
      requestAnimationFrame(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 2;
      });
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRunCode();
    }
  };

  const handleRunCode = async () => {
    if (!activeProblem || running || submitting) return;
    setRunning(true);
    setActionError('');
    setConsoleTab('result');
    try {
      const res = await fetch('/api/coding/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: activeProblem.id,
          language,
          code: currentCode,
          ...(useCustomInput ? { customInput } : {})
        })
      });
      const data = await res.json();
      if (res.ok) {
        setJudgeResult(data);
      } else {
        setActionError(data.error || 'Failed to execute code.');
        setJudgeResult(null);
      }
    } catch (err) {
      setActionError('Execution request failed: ' + err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitSolution = async () => {
    if (!activeProblem || running || submitting) return;
    setSubmitting(true);
    setActionError('');
    setConsoleTab('result');
    try {
      const res = await fetch('/api/coding/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: activeProblem.id,
          language,
          code: currentCode
        })
      });
      const data = await res.json();
      if (res.ok) {
        setJudgeResult(data);
        if (data.verdict === 'Accepted') {
          await fetchProblems(activeProblem.id);
        }
      } else {
        setActionError(data.error || 'Submission failed.');
        setJudgeResult(null);
      }
    } catch (err) {
      setActionError('Submission error: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const lineCount = Math.max(12, currentCode.split('\n').length);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

      {/* Top Arena Toolbar */}
      <div className="glass-card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', minWidth: '210px' }}>
              <Search size={14} color="#64748B" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <input
                type="text"
                className="form-input"
                placeholder="Search title or topic..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ padding: '8px 12px 8px 32px', fontSize: '13px', width: '210px' }}
              />
            </div>

            <select
              className="form-select"
              value={diffFilter}
              onChange={e => setDiffFilter(e.target.value)}
              style={{ width: '130px', padding: '8px 12px', fontSize: '13px' }}
            >
              <option value="ALL">All Levels</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <select
              className="form-select"
              value={activeProblem?.id || ''}
              onChange={e => handleSelectProblem(e.target.value)}
              style={{ width: '280px', maxWidth: '100%', padding: '8px 12px', fontSize: '13px' }}
            >
              {filteredProblems.map((p, idx) => (
                <option key={p.id} value={p.id}>
                  {p.solved ? '✓ ' : `${idx + 1}. `}{p.title} [{p.difficulty}]
                </option>
              ))}
            </select>

            <span className="badge badge-emerald">{solvedCount} / {problems.length} Solved</span>
          </div>
        </div>
      </div>

      {loading && problems.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px', color: '#94A3B8' }}>
          Loading Coding Arena problems...
        </div>
      ) : !activeProblem ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px', color: '#94A3B8' }}>
          No problems match the current filter. Try clearing search or difficulty filter.
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
          gap: '16px',
          alignItems: 'start'
        }}>

          {/* ==================== LEFT PANE: PROBLEM STATEMENT ==================== */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '14px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '8px' }}>
                <span className={`badge ${getDifficultyBadge(activeProblem.difficulty)}`}>
                  {activeProblem.difficulty}
                </span>
                <span className="badge badge-purple">{activeProblem.topic}</span>
                {activeProblem.solved && (
                  <span className="badge badge-emerald" style={{ gap: '4px' }}>
                    <CheckCircle2 size={12} /> Solved
                  </span>
                )}
                <span className="badge badge-blue">
                  {activeProblem.totalTestCases} Test Cases
                </span>
              </div>

              <h2 style={{ fontSize: '21px', fontWeight: '800', color: '#FFF' }}>
                {activeProblem.title}
              </h2>

              {activeProblem.lastSubmission && (
                <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '6px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <span>
                    Last Attempt: <strong style={{ color: activeProblem.lastSubmission.verdict === 'Accepted' ? '#34D399' : '#FB7185' }}>
                      {activeProblem.lastSubmission.verdict}
                    </strong>
                  </span>
                  <span>• {activeProblem.lastSubmission.passedCount}/{activeProblem.lastSubmission.totalCount} cases</span>
                  <span>• {activeProblem.lastSubmission.language}</span>
                  <span>• {activeProblem.lastSubmission.totalRuntimeMs} ms</span>
                </div>
              )}
            </div>

            <div style={{
              fontSize: '14px',
              color: '#E2E8F0',
              lineHeight: '1.7',
              whiteSpace: 'pre-wrap'
            }}>
              {activeProblem.problemStatement}
            </div>

            {activeProblem.constraints && (
              <div style={{ background: '#0A0D14', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
                  Constraints
                </div>
                <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#CBD5E1', whiteSpace: 'pre-wrap', margin: 0 }}>
                  {activeProblem.constraints}
                </pre>
              </div>
            )}

            {/* Sample Examples */}
            {activeProblem.sampleTestCases?.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase' }}>
                  Sample Test Cases
                </div>
                {activeProblem.sampleTestCases.map((tc) => (
                  <div key={tc.caseNumber} style={{ background: '#0A0D14', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <strong style={{ fontSize: '12px', color: '#60A5FA' }}>Example {tc.caseNumber}</strong>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '3px 8px', fontSize: '11px' }}
                        onClick={() => {
                          setUseCustomInput(true);
                          setCustomInput(tc.input);
                          setConsoleTab('cases');
                        }}
                      >
                        Try in Custom Input
                      </button>
                    </div>
                    <div style={{ fontSize: '12px', color: '#94A3B8' }}>Input:</div>
                    <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#F1F5F9', background: '#121824', padding: '8px', borderRadius: '6px', marginTop: '4px', marginBottom: '8px', overflowX: 'auto' }}>
                      {tc.input || '(empty)'}
                    </pre>
                    <div style={{ fontSize: '12px', color: '#94A3B8' }}>Expected Output:</div>
                    <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#34D399', background: '#121824', padding: '8px', borderRadius: '6px', marginTop: '4px', overflowX: 'auto' }}>
                      {tc.output}
                    </pre>
                  </div>
                ))}
              </div>
            )}

            {/* Collapsible Hints */}
            {activeProblem.hints?.length > 0 && (
              <div style={{ background: '#0A0D14', borderRadius: '10px', border: '1px solid rgba(245, 158, 11, 0.25)', overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setShowHints(prev => !prev)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    background: 'transparent',
                    border: 'none',
                    color: '#FBBF24',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: '700'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Lightbulb size={15} /> Hints ({activeProblem.hints.length})
                  </span>
                  {showHints ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </button>
                {showHints && (
                  <ul style={{ padding: '0 14px 12px 30px', margin: 0, fontSize: '13px', color: '#CBD5E1', lineHeight: '1.6' }}>
                    {activeProblem.hints.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* ==================== RIGHT PANE: CODE EDITOR + JUDGE CONSOLE ==================== */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

            {/* Editor Card */}
            <div className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Code2 size={16} color="#60A5FA" />
                  <select
                    className="form-select"
                    value={language}
                    onChange={e => setLanguage(e.target.value)}
                    style={{ width: '195px', padding: '6px 10px', fontSize: '13px' }}
                  >
                    {languages.map(l => (
                      <option key={l.id} value={l.id}>{l.label}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '11px', color: '#64748B' }}>Ctrl + Enter to Run</span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '6px 10px', fontSize: '12px' }}
                    onClick={handleResetStarter}
                    title="Reset to starter template"
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {/* Line-Numbered Monospace Code Editor */}
              <div style={{
                display: 'flex',
                background: '#06090F',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                overflow: 'hidden',
                height: '340px'
              }}>
                <div style={{
                  padding: '14px 10px',
                  background: '#0A0E17',
                  borderRight: '1px solid rgba(255,255,255,0.06)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  lineHeight: '1.55',
                  color: '#475569',
                  textAlign: 'right',
                  userSelect: 'none',
                  minWidth: '38px',
                  overflow: 'hidden'
                }}>
                  {Array.from({ length: lineCount }, (_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>

                <textarea
                  value={currentCode}
                  onChange={e => updateCurrentCode(e.target.value)}
                  onKeyDown={handleEditorKeyDown}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  placeholder="Write your solution here..."
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    color: '#E2E8F0',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13px',
                    lineHeight: '1.55',
                    padding: '14px',
                    resize: 'none',
                    overflow: 'auto',
                    tabSize: 2
                  }}
                />
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ fontSize: '12px', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Terminal size={14} color="#60A5FA" />
                  <span>Reads stdin, compares trimmed stdout</span>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={running || submitting}
                    onClick={handleRunCode}
                    style={{ padding: '9px 16px', fontSize: '13px', borderColor: 'rgba(59, 130, 246, 0.45)', color: '#60A5FA' }}
                  >
                    <Play size={14} />
                    <span>{running ? 'Running...' : (useCustomInput ? 'Run Custom Input' : 'Run Sample Cases')}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-success"
                    disabled={running || submitting}
                    onClick={handleSubmitSolution}
                    style={{ padding: '9px 18px', fontSize: '13px' }}
                  >
                    <Send size={14} />
                    <span>{submitting ? 'Judging All Cases...' : `Submit (${activeProblem.totalTestCases} Cases)`}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Console: Test Cases & Judge Result */}
            <div className="glass-card" style={{ padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className={`btn ${consoleTab === 'cases' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '5px 12px', fontSize: '12px' }}
                    onClick={() => setConsoleTab('cases')}
                  >
                    Test Cases
                  </button>
                  <button
                    type="button"
                    className={`btn ${consoleTab === 'result' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '5px 12px', fontSize: '12px' }}
                    onClick={() => setConsoleTab('result')}
                  >
                    Test Result {judgeResult ? `(${judgeResult.passedCount}/${judgeResult.totalCount})` : ''}
                  </button>
                </div>

                {consoleTab === 'cases' && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#CBD5E1', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={useCustomInput}
                      onChange={e => setUseCustomInput(e.target.checked)}
                    />
                    Custom Stdin Mode
                  </label>
                )}
              </div>

              {consoleTab === 'cases' && (
                useCustomInput ? (
                  <div>
                    <label className="form-label" style={{ marginBottom: '6px', display: 'block' }}>Custom Standard Input (stdin)</label>
                    <textarea
                      className="form-input"
                      rows={4}
                      value={customInput}
                      onChange={e => setCustomInput(e.target.value)}
                      placeholder="Paste custom test input lines here..."
                      style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', resize: 'vertical' }}
                    />
                  </div>
                ) : activeProblem.sampleTestCases?.length > 0 ? (
                  <div>
                    <div style={{ display: 'flex', gap: '6px', marginBottom: '10px', flexWrap: 'wrap' }}>
                      {activeProblem.sampleTestCases.map((tc, idx) => (
                        <button
                          key={tc.caseNumber}
                          type="button"
                          className={`btn ${activeCaseIdx === idx ? 'btn-primary' : 'btn-outline'}`}
                          style={{ padding: '4px 10px', fontSize: '12px' }}
                          onClick={() => setActiveCaseIdx(idx)}
                        >
                          Case {tc.caseNumber}
                        </button>
                      ))}
                    </div>
                    {activeProblem.sampleTestCases[activeCaseIdx] && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <div>
                          <div style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '4px' }}>Input</div>
                          <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#F1F5F9', background: '#0A0D14', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)', margin: 0, overflowX: 'auto' }}>
                            {activeProblem.sampleTestCases[activeCaseIdx].input || '(empty)'}
                          </pre>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '4px' }}>Expected Output</div>
                          <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#34D399', background: '#0A0D14', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)', margin: 0, overflowX: 'auto' }}>
                            {activeProblem.sampleTestCases[activeCaseIdx].output}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p style={{ fontSize: '12px', color: '#94A3B8' }}>No sample test cases attached. Enable Custom Stdin Mode or upload test cases via CSV.</p>
                )
              )}

              {consoleTab === 'result' && (
                actionError ? (
                  <div style={{ background: 'rgba(244, 63, 94, 0.14)', border: '1px solid rgba(244, 63, 94, 0.35)', padding: '12px', borderRadius: '10px', color: '#FDA4AF', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <AlertTriangle size={16} />
                    <span>{actionError}</span>
                  </div>
                ) : !judgeResult ? (
                  <p style={{ fontSize: '13px', color: '#94A3B8' }}>Click "Run Sample Cases" or "Submit" to execute your code.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(() => {
                      const st = getVerdictStyle(judgeResult.verdict);
                      return (
                        <div style={{ background: st.bg, border: `1px solid ${st.border}`, padding: '12px 14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: st.color, fontWeight: '800', fontSize: '15px' }}>
                            {(judgeResult.verdict === 'Accepted' || judgeResult.verdict === 'Executed')
                              ? <CheckCircle2 size={18} />
                              : <XCircle size={18} />}
                            <span>{judgeResult.verdict}</span>
                          </div>
                          <div style={{ fontSize: '12px', color: '#E2E8F0', display: 'flex', gap: '12px' }}>
                            {judgeResult.totalCount > 0 && (
                              <span>Passed: <strong>{judgeResult.passedCount} / {judgeResult.totalCount}</strong></span>
                            )}
                            {judgeResult.totalRuntimeMs !== undefined && (
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Clock size={12} /> {judgeResult.totalRuntimeMs} ms
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {judgeResult.error && (
                      <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#FDA4AF', background: '#0A0D14', padding: '12px', borderRadius: '8px', border: '1px solid rgba(244, 63, 94, 0.35)', whiteSpace: 'pre-wrap', margin: 0, overflowX: 'auto' }}>
                        {judgeResult.error}
                      </pre>
                    )}

                    {judgeResult.results?.map((r) => (
                      <div
                        key={r.caseNumber}
                        style={{
                          background: '#0A0D14',
                          padding: '12px',
                          borderRadius: '10px',
                          border: `1px solid ${r.passed ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.35)'}`
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '12px' }}>
                          <strong style={{ color: r.passed ? '#34D399' : '#FB7185' }}>
                            {r.passed ? '✓' : '✗'} Case {r.caseNumber} {r.hidden ? '(Hidden)' : ''} — {r.status}
                          </strong>
                          <span style={{ color: '#64748B' }}>{r.runtimeMs} ms</span>
                        </div>

                        {!r.hidden && (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px', fontSize: '12px' }}>
                            <div>
                              <div style={{ color: '#94A3B8', marginBottom: '3px' }}>Input</div>
                              <pre style={{ fontFamily: 'var(--font-mono)', color: '#CBD5E1', background: '#121824', padding: '7px', borderRadius: '6px', margin: 0, overflowX: 'auto' }}>
                                {r.input || '(empty)'}
                              </pre>
                            </div>
                            <div>
                              <div style={{ color: '#94A3B8', marginBottom: '3px' }}>Your Output</div>
                              <pre style={{ fontFamily: 'var(--font-mono)', color: r.passed ? '#34D399' : '#FDA4AF', background: '#121824', padding: '7px', borderRadius: '6px', margin: 0, overflowX: 'auto' }}>
                                {r.actualOutput || '(empty)'}
                              </pre>
                            </div>
                            {!r.isCustom && (
                              <div>
                                <div style={{ color: '#94A3B8', marginBottom: '3px' }}>Expected Output</div>
                                <pre style={{ fontFamily: 'var(--font-mono)', color: '#34D399', background: '#121824', padding: '7px', borderRadius: '6px', margin: 0, overflowX: 'auto' }}>
                                  {r.expectedOutput}
                                </pre>
                              </div>
                            )}
                          </div>
                        )}

                        {r.stderr && (
                          <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#FDA4AF', background: '#121824', padding: '7px', borderRadius: '6px', marginTop: '8px', marginBottom: 0, whiteSpace: 'pre-wrap' }}>
                            {r.stderr}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
