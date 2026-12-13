import React, { useState } from 'react';
import {
  Play, RotateCcw, Code2, Lightbulb, CheckCircle2, XCircle,
  Clock, Terminal, ArrowLeft, ArrowRight, EyeOff, ExternalLink
} from 'lucide-react';

const DEFAULT_LANGUAGES = [
  { id: 'javascript', label: 'JavaScript (Node.js)' },
  { id: 'python', label: 'Python 3' },
  { id: 'cpp', label: 'C++ (g++ 17)' },
  { id: 'java', label: 'Java 21' }
];

export default function TestCodingIdeSection({
  testId,
  dsaList = [],
  languages = DEFAULT_LANGUAGES,
  dsaMarks = 10,
  dsaResponses = {},
  onChangeResponse,
  hasMcqSection = false,
  onBackToMcqs,
  onSubmitTest,
  submitting = false
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [consoleTab, setConsoleTab] = useState('samples'); // 'samples' | 'custom' | 'result'
  const [customInputMap, setCustomInputMap] = useState({});
  const [runningIdx, setRunningIdx] = useState(null);

  const dq = dsaList[activeIdx];
  if (!dq) return null;

  const langList = Array.isArray(languages) && languages.length > 0 ? languages : DEFAULT_LANGUAGES;
  const resp = dsaResponses[activeIdx] || {
    language: 'javascript',
    code: dq.starterCode?.javascript || '',
    codeByLang: { ...(dq.starterCode || {}) },
    lastRun: null,
    completed: false,
    notes: ''
  };

  const currentLang = resp.language || 'javascript';
  const currentCode = resp.code !== undefined
    ? resp.code
    : (resp.codeByLang?.[currentLang] ?? dq.starterCode?.[currentLang] ?? '');

  const customInput = customInputMap[activeIdx] ?? (dq.sampleTestCases?.[0]?.input || '');

  const updateCurrent = (patch) => {
    onChangeResponse(activeIdx, { ...resp, ...patch });
  };

  const handleLanguageChange = (newLang) => {
    const nextMap = { ...(resp.codeByLang || {}), [currentLang]: currentCode };
    const nextCode = nextMap[newLang] !== undefined
      ? nextMap[newLang]
      : (dq.starterCode?.[newLang] || '');
    updateCurrent({
      language: newLang,
      codeByLang: nextMap,
      code: nextCode
    });
  };

  const handleCodeChange = (val) => {
    updateCurrent({
      code: val,
      codeByLang: { ...(resp.codeByLang || {}), [currentLang]: val }
    });
  };

  const handleResetCode = () => {
    const template = dq.starterCode?.[currentLang] || '';
    updateCurrent({
      code: template,
      codeByLang: { ...(resp.codeByLang || {}), [currentLang]: template },
      lastRun: null
    });
  };

  const handleEditorKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.target;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = currentCode.slice(0, start) + '  ' + currentCode.slice(end);
      handleCodeChange(updated);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRunSamples(consoleTab === 'custom');
    }
  };

  const handleRunSamples = async (useCustom = false) => {
    setRunningIdx(activeIdx);
    setConsoleTab('result');
    try {
      const payload = {
        problemIndex: activeIdx,
        language: currentLang,
        code: currentCode
      };
      if (useCustom) {
        payload.customInput = customInput;
      }

      const res = await fetch(`/api/mcq/tests/${testId}/run-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      updateCurrent({ lastRun: data });
    } catch (err) {
      updateCurrent({
        lastRun: { verdict: 'Network Error', error: err.message, results: [] }
      });
    } finally {
      setRunningIdx(null);
    }
  };

  const lineCount = Math.max(12, currentCode.split('\n').length);
  const lastRun = resp.lastRun;
  const hiddenCount = Math.max(0, (dq.totalTestCases || 0) - (dq.sampleTestCases?.length || 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Coding Problem Switcher Header */}
      <div className="glass-card" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge badge-emerald">SECTION B: LIVE CODING ROUND</span>
            {dsaList.map((prob, idx) => {
              const r = dsaResponses[idx];
              const passedSamples = r?.lastRun?.verdict === 'Accepted';
              const isEdited = Boolean(r?.code && r.code !== (prob.starterCode?.[r?.language || 'javascript'] || ''));
              return (
                <button
                  key={idx}
                  type="button"
                  className={`btn ${activeIdx === idx ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '6px 12px', fontSize: '12px' }}
                  onClick={() => {
                    setActiveIdx(idx);
                    setShowHint(false);
                    setConsoleTab(r?.lastRun ? 'result' : 'samples');
                  }}
                >
                  <span>#{idx + 1}: {prob.title}</span>
                  {passedSamples ? (
                    <CheckCircle2 size={13} color="#34D399" />
                  ) : isEdited ? (
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#FBBF24' }} />
                  ) : null}
                </button>
              );
            })}
          </div>

          <span className="badge badge-amber">
            +{dsaMarks} Marks / Problem (Auto-Graded by Test Cases)
          </span>
        </div>
      </div>

      {/* Legacy non-CodingArena fallback */}
      {!dq.isCodingArena ? (
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h4 style={{ fontSize: '18px', fontWeight: '700', color: '#FFF' }}>{dq.title}</h4>
              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <span className="badge badge-blue">{dq.topic}</span>
                <span className="badge badge-amber">{dq.difficulty}</span>
              </div>
            </div>
            {dq.externalUrl && (
              <a href={dq.externalUrl} target="_blank" rel="noreferrer" className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }}>
                <span>Open Problem</span>
                <ExternalLink size={13} />
              </a>
            )}
          </div>
          <p style={{ fontSize: '14px', color: '#CBD5E1', lineHeight: '1.6' }}>{dq.problemStatement}</p>
          <textarea
            className="form-input"
            rows={5}
            placeholder="Write your approach, pseudocode, or complexity notes..."
            value={resp.notes || ''}
            onChange={(e) => updateCurrent({ notes: e.target.value })}
          />
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#34D399', cursor: 'pointer', fontWeight: '600' }}>
            <input
              type="checkbox"
              checked={Boolean(resp.completed)}
              onChange={(e) => updateCurrent({ completed: e.target.checked })}
            />
            <span>Mark DSA Problem as Solved</span>
          </label>
        </div>
      ) : (
        /* Split-Pane Interview Coding IDE */
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) minmax(420px, 1.35fr)', gap: '16px', alignItems: 'start' }}>
          {/* Left Pane: Problem Description & Visible Test Cases */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '760px', overflowY: 'auto' }}>
            <div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '8px' }}>
                <span className="badge badge-purple">Coding #{activeIdx + 1}</span>
                <span className="badge badge-blue">{dq.topic || 'Algorithms'}</span>
                <span className={`badge ${dq.difficulty === 'Easy' ? 'badge-emerald' : dq.difficulty === 'Hard' ? 'badge-rose' : 'badge-amber'}`}>
                  {dq.difficulty || 'Medium'}
                </span>
                <span className="badge badge-amber">+{dsaMarks} Marks</span>
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#FFF' }}>{dq.title}</h3>
            </div>

            <div style={{ fontSize: '13.5px', color: '#CBD5E1', lineHeight: '1.65', whiteSpace: 'pre-wrap' }}>
              {dq.problemStatement}
            </div>

            {dq.constraints && (
              <div style={{ background: '#0A0D14', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Constraints
                </div>
                <pre style={{ fontSize: '12px', color: '#E2E8F0', fontFamily: 'monospace', whiteSpace: 'pre-wrap', margin: 0 }}>
                  {dq.constraints}
                </pre>
              </div>
            )}

            {Array.isArray(dq.sampleTestCases) && dq.sampleTestCases.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: '#E2E8F0' }}>
                  Visible Sample Test Cases ({dq.sampleTestCases.length})
                </div>
                {dq.sampleTestCases.map((tc, i) => (
                  <div key={i} style={{ background: '#0A0D14', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(59, 130, 246, 0.2)', fontFamily: 'monospace', fontSize: '12px' }}>
                    <div style={{ color: '#60A5FA', fontWeight: '700', marginBottom: '4px' }}>Sample #{i + 1}</div>
                    <div style={{ color: '#CBD5E1', whiteSpace: 'pre-wrap' }}>
                      <strong style={{ color: '#94A3B8' }}>Input:</strong>{'\n'}{tc.input || '(empty)'}
                    </div>
                    <div style={{ color: '#34D399', whiteSpace: 'pre-wrap', marginTop: '4px' }}>
                      <strong style={{ color: '#94A3B8' }}>Expected Output:</strong>{'\n'}{tc.output}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {hiddenCount > 0 && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'rgba(139, 92, 246, 0.1)',
                border: '1px solid rgba(139, 92, 246, 0.25)',
                color: '#DDD6FE',
                fontSize: '12px'
              }}>
                <EyeOff size={15} color="#C084FC" />
                <span>
                  + <strong>{hiddenCount}</strong> hidden judge test case{hiddenCount > 1 ? 's' : ''} will run automatically when you submit the test.
                </span>
              </div>
            )}

            {Array.isArray(dq.hints) && dq.hints.length > 0 && (
              <div>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: '5px 10px', fontSize: '12px' }}
                  onClick={() => setShowHint(!showHint)}
                >
                  <Lightbulb size={13} color="#FBBF24" />
                  <span>{showHint ? 'Hide Hint' : `Show Hints (${dq.hints.length})`}</span>
                </button>
                {showHint && (
                  <div style={{ marginTop: '8px', background: 'rgba(245, 158, 11, 0.08)', padding: '10px 12px', borderRadius: '8px', fontSize: '12px', color: '#FDE68A' }}>
                    {dq.hints.map((h, i) => <div key={i}>• {h}</div>)}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Pane: Code Editor + Runner Console */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="glass-card" style={{ padding: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Code2 size={16} color="#60A5FA" />
                  <select
                    className="form-select"
                    style={{ width: 'auto', padding: '6px 12px', fontSize: '13px' }}
                    value={currentLang}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                  >
                    {langList.map(l => (
                      <option key={l.id} value={l.id}>{l.label}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                    onClick={handleResetCode}
                  >
                    <RotateCcw size={13} />
                    <span>Reset Code</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '6px 14px', fontSize: '12px' }}
                    disabled={runningIdx === activeIdx}
                    onClick={() => handleRunSamples(consoleTab === 'custom')}
                  >
                    <Play size={13} />
                    <span>{runningIdx === activeIdx ? 'Running...' : 'Run Code (Ctrl+Enter)'}</span>
                  </button>
                </div>
              </div>

              {/* Line-Numbered Code Editor */}
              <div style={{
                display: 'flex',
                background: '#0A0D14',
                border: '1px solid var(--border-color)',
                borderRadius: '10px',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '12px 10px',
                  background: '#07090E',
                  color: '#475569',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  lineHeight: '1.55',
                  textAlign: 'right',
                  userSelect: 'none',
                  borderRight: '1px solid rgba(255,255,255,0.06)',
                  minWidth: '38px'
                }}>
                  {Array.from({ length: lineCount }, (_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                <textarea
                  value={currentCode}
                  onChange={(e) => handleCodeChange(e.target.value)}
                  onKeyDown={handleEditorKeyDown}
                  spellCheck={false}
                  rows={14}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    color: '#E2E8F0',
                    border: 'none',
                    outline: 'none',
                    padding: '12px',
                    fontFamily: 'monospace',
                    fontSize: '13px',
                    lineHeight: '1.55',
                    resize: 'vertical',
                    width: '100%'
                  }}
                />
              </div>
            </div>

            {/* Bottom Console: Sample Cases / Custom Stdin / Results */}
            <div className="glass-card" style={{ padding: '14px' }}>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn ${consoleTab === 'samples' ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                  onClick={() => setConsoleTab('samples')}
                >
                  Sample Cases ({dq.sampleTestCases?.length || 0})
                </button>
                <button
                  type="button"
                  className={`btn ${consoleTab === 'custom' ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                  onClick={() => setConsoleTab('custom')}
                >
                  <Terminal size={13} />
                  <span>Custom Stdin</span>
                </button>
                <button
                  type="button"
                  className={`btn ${consoleTab === 'result' ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                  onClick={() => setConsoleTab('result')}
                >
                  <span>Output / Verdict</span>
                  {lastRun?.verdict && (
                    <span className={`badge ${lastRun.verdict === 'Accepted' ? 'badge-emerald' : 'badge-rose'}`} style={{ marginLeft: '4px', padding: '1px 6px', fontSize: '10px' }}>
                      {lastRun.verdict}
                    </span>
                  )}
                </button>
              </div>

              {consoleTab === 'samples' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
                  {(dq.sampleTestCases || []).map((tc, i) => (
                    <div key={i} style={{ background: '#0A0D14', padding: '10px', borderRadius: '8px', fontFamily: 'monospace', fontSize: '12px', color: '#CBD5E1' }}>
                      <strong style={{ color: '#60A5FA' }}>Case #{i + 1}:</strong>{' '}
                      Input: <code>{JSON.stringify(tc.input)}</code> → Expected: <code style={{ color: '#34D399' }}>{JSON.stringify(tc.output)}</code>
                    </div>
                  ))}
                </div>
              )}

              {consoleTab === 'custom' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <textarea
                    className="form-input"
                    rows={3}
                    placeholder="Enter custom stdin for testing..."
                    value={customInput}
                    onChange={(e) => setCustomInputMap({ ...customInputMap, [activeIdx]: e.target.value })}
                    style={{ fontFamily: 'monospace', fontSize: '12px' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      disabled={runningIdx === activeIdx}
                      onClick={() => handleRunSamples(true)}
                    >
                      <Play size={13} />
                      <span>Run With Custom Stdin</span>
                    </button>
                  </div>
                </div>
              )}

              {consoleTab === 'result' && (
                <div>
                  {runningIdx === activeIdx ? (
                    <p style={{ color: '#94A3B8', fontSize: '13px' }}>Compiling &amp; executing against sample cases...</p>
                  ) : !lastRun ? (
                    <p style={{ color: '#94A3B8', fontSize: '13px' }}>Click &quot;Run Code&quot; to test your solution before final submission.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <span className={`badge ${lastRun.verdict === 'Accepted' || lastRun.verdict === 'Executed' ? 'badge-emerald' : 'badge-rose'}`}>
                          {lastRun.verdict} {lastRun.totalCount > 0 ? `(${lastRun.passedCount}/${lastRun.totalCount} Sample Cases Passed)` : ''}
                        </span>
                        {lastRun.totalRuntimeMs !== undefined && (
                          <span style={{ fontSize: '12px', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={12} /> {lastRun.totalRuntimeMs} ms
                          </span>
                        )}
                      </div>

                      {lastRun.error && (
                        <pre style={{
                          background: 'rgba(244, 63, 94, 0.1)',
                          border: '1px solid rgba(244, 63, 94, 0.35)',
                          color: '#FDA4AF',
                          padding: '10px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          whiteSpace: 'pre-wrap',
                          margin: 0
                        }}>
                          {lastRun.error}
                        </pre>
                      )}

                      {(lastRun.results || []).map((r, i) => (
                        <div key={i} style={{
                          background: '#0A0D14',
                          padding: '10px',
                          borderRadius: '8px',
                          border: `1px solid ${r.passed ? 'rgba(16, 185, 129, 0.35)' : 'rgba(244, 63, 94, 0.35)'}`,
                          fontFamily: 'monospace',
                          fontSize: '12px'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <strong style={{ color: r.passed ? '#34D399' : '#FB7185' }}>
                              {r.isCustom ? 'Custom Stdin' : `Sample #${r.caseNumber}`}: {r.status}
                            </strong>
                            <span style={{ color: '#64748B' }}>{r.runtimeMs} ms</span>
                          </div>
                          {!r.isCustom && (
                            <div style={{ color: '#94A3B8' }}>Expected: <span style={{ color: '#34D399' }}>{r.expectedOutput}</span></div>
                          )}
                          <div style={{ color: '#94A3B8' }}>Your Output: <span style={{ color: '#E2E8F0' }}>{r.actualOutput || '(empty)'}</span></div>
                          {r.stderr && <div style={{ color: '#FDA4AF', marginTop: '4px' }}>Stderr: {r.stderr}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Section B Bottom Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          {hasMcqSection && (
            <button type="button" className="btn btn-outline" onClick={onBackToMcqs}>
              <ArrowLeft size={16} />
              <span>Back to Section A (MCQs)</span>
            </button>
          )}
          {activeIdx < dsaList.length - 1 && (
            <button type="button" className="btn btn-outline" onClick={() => setActiveIdx(activeIdx + 1)}>
              <span>Next Coding Problem</span>
              <ArrowRight size={16} />
            </button>
          )}
        </div>

        <button type="button" className="btn btn-success" onClick={onSubmitTest} disabled={submitting}>
          <CheckCircle2 size={16} />
          <span>{submitting ? 'Judging Code & Submitting Test...' : 'Submit Complete Test'}</span>
        </button>
      </div>
    </div>
  );
}
