import React, { useState, useEffect, useMemo } from 'react';
import {
  Database, Play, Send, RotateCcw, CheckCircle2, XCircle, Lightbulb,
  Table, ChevronLeft, ChevronRight, Search, Sparkles, Terminal, BookOpen
} from 'lucide-react';

const DIALECT_HINTS = {
  postgresql: 'PostgreSQL tips: ::INT / CAST(), ILIKE, STRING_AGG(col, ","), NOW(), CURRENT_DATE, LIMIT N, DENSE_RANK() OVER (...).',
  mysql: 'MySQL tips: `backticks`, IFNULL(), CONCAT(), YEAR(hire_date), GROUP_CONCAT(... SEPARATOR ","), SHOW TABLES, START TRANSACTION.',
  mssql: 'MS SQL Server tips: SELECT TOP N, ISNULL(), LEN(), GETDATE(), YEAR(), DATEPART(year, col), BEGIN TRANSACTION, [brackets].',
  oracle: 'Oracle SQL tips: FROM DUAL, NVL(), NVL2(), SYSDATE, FETCH FIRST N ROWS ONLY, ROWNUM <= N, ROLLBACK / COMMIT.',
  sqlite: 'SQLite tips: PRAGMA table_info(Employee), GROUP_CONCAT(), STRFTIME("%Y", hire_date), LIMIT N OFFSET M, BEGIN / ROLLBACK.'
};

function getDifficultyBadge(diff) {
  if (diff === 'Easy') return 'badge-emerald';
  if (diff === 'Hard') return 'badge-rose';
  return 'badge-amber';
}

export default function SqlArena({ user }) {
  const [problems, setProblems] = useState([]);
  const [dialects, setDialects] = useState([
    { id: 'postgresql', label: 'PostgreSQL 16', shortLabel: 'PostgreSQL' },
    { id: 'mysql', label: 'MySQL 8.0', shortLabel: 'MySQL' },
    { id: 'mssql', label: 'Microsoft SQL Server (T-SQL)', shortLabel: 'MS SQL Server' },
    { id: 'oracle', label: 'Oracle SQL 21c', shortLabel: 'Oracle SQL' },
    { id: 'sqlite', label: 'SQLite 3', shortLabel: 'SQLite' }
  ]);
  const [schemaPreview, setSchemaPreview] = useState([]);
  const [workbenchStarterSql, setWorkbenchStarterSql] = useState('');
  const [loading, setLoading] = useState(true);

  const [arenaMode, setArenaMode] = useState('challenges'); // 'challenges' | 'workbench'
  const [dialect, setDialect] = useState('postgresql');
  const [searchQuery, setSearchQuery] = useState('');
  const [diffFilter, setDiffFilter] = useState('ALL');
  const [activeId, setActiveId] = useState('');

  const [sqlByKey, setSqlByKey] = useState({});
  const [workbenchSql, setWorkbenchSql] = useState('');
  const [freshEmptyDb, setFreshEmptyDb] = useState(false);

  const [showHints, setShowHints] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadSqlProblems = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/sql/problems');
      const data = await res.json();
      if (res.ok) {
        if (Array.isArray(data.dialects)) setDialects(data.dialects);
        if (Array.isArray(data.schemaPreview)) setSchemaPreview(data.schemaPreview);
        setWorkbenchStarterSql(data.workbenchStarterSql || '');
        const list = Array.isArray(data.problems) ? data.problems : [];
        setProblems(list);
        if (list.length > 0 && !activeId) {
          setActiveId(list[0].id);
        }
      }
    } catch (err) {
      setErrorMsg('Failed to load SQL Arena problems.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSqlProblems();
  }, [user?.id]);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return problems.filter(p => {
      if (diffFilter !== 'ALL' && p.difficulty !== diffFilter) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.topic.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [problems, diffFilter, searchQuery]);

  const activeProblem = useMemo(() => {
    return filteredProblems.find(p => p.id === activeId)
      || problems.find(p => p.id === activeId)
      || filteredProblems[0]
      || problems[0]
      || null;
  }, [filteredProblems, problems, activeId]);

  const activeIndex = filteredProblems.findIndex(p => p.id === activeProblem?.id);
  const solvedCount = problems.filter(p => p.solved).length;

  const editorKey = `${activeProblem?.id || 'none'}::${dialect}`;
  const currentSql = arenaMode === 'workbench'
    ? workbenchSql
    : (sqlByKey[editorKey] ?? '');

  const handleSqlChange = (val) => {
    if (arenaMode === 'workbench') {
      setWorkbenchSql(val);
    } else {
      setSqlByKey(prev => ({ ...prev, [editorKey]: val }));
    }
  };

  const handleResetQuery = () => {
    setErrorMsg('');
    setRunResult(null);
    setSubmitResult(null);
    if (arenaMode === 'workbench') {
      setWorkbenchSql('');
    } else if (activeProblem) {
      setSqlByKey(prev => ({ ...prev, [editorKey]: '' }));
    }
  };

  const handleRunSql = async () => {
    setErrorMsg('');
    setRunResult(null);
    setSubmitResult(null);
    setRunning(true);
    try {
      const res = await fetch('/api/sql/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: arenaMode === 'challenges' ? activeProblem?.id : null,
          dialect,
          sql: currentSql,
          customMode: arenaMode === 'workbench',
          freshEmptyDb: arenaMode === 'workbench' && freshEmptyDb
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to execute SQL.');
      } else {
        setRunResult(data);
      }
    } catch (err) {
      setErrorMsg('Execution error: ' + err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitSql = async () => {
    if (!activeProblem) return;
    setErrorMsg('');
    setRunResult(null);
    setSubmitResult(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/sql/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: activeProblem.id,
          dialect,
          sql: currentSql
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to submit SQL solution.');
      } else {
        setSubmitResult(data);
        if (data.solved) {
          setProblems(prev => prev.map(p => (
            p.id === activeProblem.id ? { ...p, solved: true } : p
          )));
        }
      }
    } catch (err) {
      setErrorMsg('Submission error: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const activeResult = submitResult || runResult;
  const displayedSchema = activeResult?.schemaTables?.length > 0 ? activeResult.schemaTables : schemaPreview;
  const activeTable = activeResult?.lastTable || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top Bar: Mode Switch, Search, Difficulty, Dialect & Solved Progress */}
      <div className="glass-card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: '1 1 auto' }}>
            <div style={{ display: 'flex', gap: '6px', background: '#0F172A', padding: '4px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <button
                type="button"
                className={`btn ${arenaMode === 'challenges' ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '6px 12px', fontSize: '12px', border: 'none' }}
                onClick={() => { setArenaMode('challenges'); setRunResult(null); setSubmitResult(null); setErrorMsg(''); }}
              >
                <Sparkles size={14} />
                <span>SQL Challenges ({problems.length})</span>
              </button>
              <button
                type="button"
                className={`btn ${arenaMode === 'workbench' ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '6px 12px', fontSize: '12px', border: 'none' }}
                onClick={() => { setArenaMode('workbench'); setRunResult(null); setSubmitResult(null); setErrorMsg(''); }}
              >
                <Terminal size={14} />
                <span>Free SQL Workbench</span>
              </button>
            </div>

            {arenaMode === 'challenges' && (
              <>
                <div style={{ position: 'relative', flex: '1 1 180px', maxWidth: '240px' }}>
                  <Search size={14} color="#64748B" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Search SQL topic or title..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ padding: '8px 12px 8px 32px', fontSize: '13px', width: '100%' }}
                  />
                </div>

                <select
                  className="form-select"
                  value={diffFilter}
                  onChange={e => setDiffFilter(e.target.value)}
                  style={{ width: 'auto', padding: '8px 12px', fontSize: '13px' }}
                >
                  <option value="ALL">All Levels</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="badge badge-emerald">{solvedCount} / {problems.length} Solved</span>
            {arenaMode === 'challenges' && filteredProblems.length > 0 && (
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <button
                  className="btn btn-outline"
                  style={{ padding: '6px 10px' }}
                  disabled={activeIndex <= 0}
                  onClick={() => {
                    if (activeIndex > 0) {
                      setActiveId(filteredProblems[activeIndex - 1].id);
                      setRunResult(null); setSubmitResult(null); setShowHints(false); setErrorMsg('');
                    }
                  }}
                >
                  <ChevronLeft size={16} />
                </button>
                <select
                  className="form-select"
                  value={activeProblem?.id || ''}
                  onChange={e => {
                    setActiveId(e.target.value);
                    setRunResult(null); setSubmitResult(null); setShowHints(false); setErrorMsg('');
                  }}
                  style={{ width: 'auto', maxWidth: '240px', padding: '7px 10px', fontSize: '13px' }}
                >
                  {filteredProblems.map(p => (
                    <option key={p.id} value={p.id}>
                      #{p.number}. {p.solved ? '✓ ' : ''}{p.title}
                    </option>
                  ))}
                </select>
                <button
                  className="btn btn-outline"
                  style={{ padding: '6px 10px' }}
                  disabled={activeIndex < 0 || activeIndex >= filteredProblems.length - 1}
                  onClick={() => {
                    if (activeIndex >= 0 && activeIndex < filteredProblems.length - 1) {
                      setActiveId(filteredProblems[activeIndex + 1].id);
                      setRunResult(null); setSubmitResult(null); setShowHints(false); setErrorMsg('');
                    }
                  }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Dialect Switcher Bar (All 5 Engines) */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
          <span style={{ fontSize: '12px', fontWeight: '700', color: '#94A3B8', marginRight: '4px' }}>SQL Engine:</span>
          {dialects.map(d => (
            <button
              key={d.id}
              type="button"
              className={`btn ${dialect === d.id ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '6px 12px', fontSize: '12px' }}
              onClick={() => { setDialect(d.id); setErrorMsg(''); }}
            >
              <Database size={13} />
              <span>{d.shortLabel}</span>
            </button>
          ))}
          <button
            type="button"
            className="btn btn-outline"
            style={{ marginLeft: 'auto', padding: '5px 10px', fontSize: '11px' }}
            onClick={() => setShowCheatSheet(v => !v)}
          >
            <BookOpen size={13} />
            <span>{showCheatSheet ? 'Hide Dialect Guide' : 'Dialect Cheat Sheet'}</span>
          </button>
        </div>

        {showCheatSheet && (
          <div style={{ marginTop: '10px', background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '10px', padding: '10px 14px', fontSize: '12px', color: '#BFDBFE' }}>
            {DIALECT_HINTS[dialect]}
          </div>
        )}
      </div>

      {loading && problems.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px', color: '#94A3B8' }}>
          Loading SQL Practice Arena...
        </div>
      ) : (
        <div className="responsive-split-coding">
          {/* LEFT PANE: Problem Prompt OR Workbench Controls + Live Schema Explorer */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {arenaMode === 'challenges' && activeProblem ? (
              <>
                <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '14px' }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '8px' }}>
                    <span className="badge badge-blue">Challenge #{activeProblem.number}</span>
                    <span className={`badge ${getDifficultyBadge(activeProblem.difficulty)}`}>{activeProblem.difficulty}</span>
                    <span className="badge badge-purple">{activeProblem.topic}</span>
                    {activeProblem.solved && (
                      <span className="badge badge-emerald" style={{ gap: '4px' }}>
                        <CheckCircle2 size={12} /> Solved
                      </span>
                    )}
                  </div>
                  <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#FFF' }}>{activeProblem.title}</h2>
                </div>

                <div style={{ fontSize: '14px', color: '#E2E8F0', lineHeight: '1.7', whiteSpace: 'pre-line' }}>
                  {activeProblem.description}
                </div>

                {activeProblem.hints?.length > 0 && (
                  <div>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      onClick={() => setShowHints(v => !v)}
                    >
                      <Lightbulb size={14} color="#FBBF24" />
                      <span>{showHints ? 'Hide Hint' : 'Show Hint'}</span>
                    </button>
                    {showHints && (
                      <div style={{ marginTop: '10px', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '10px', padding: '10px 14px', fontSize: '12px', color: '#FDE68A' }}>
                        {activeProblem.hints.map((h, i) => (
                          <div key={i} style={{ marginBottom: i < activeProblem.hints.length - 1 ? '4px' : 0 }}>• {h}</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '14px' }}>
                <span className="badge badge-purple" style={{ marginBottom: '8px' }}>FREE SQL WORKBENCH</span>
                <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#FFF', marginBottom: '6px' }}>
                  Multi-Dialect SQL Playground
                </h2>
                <p style={{ fontSize: '13px', color: '#94A3B8', lineHeight: '1.6', marginBottom: '12px' }}>
                  Write and run queries, `CREATE VIEW`, `CREATE INDEX`, `ALTER TABLE ... UNIQUE`, or `BEGIN / UPDATE / ROLLBACK` transactions in <strong>{dialects.find(d => d.id === dialect)?.label}</strong>.
                </p>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#CBD5E1', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={freshEmptyDb}
                    onChange={e => setFreshEmptyDb(e.target.checked)}
                  />
                  <span>Start with empty database (uncheck to preload Employee & Department)</span>
                </label>
              </div>
            )}

            {/* Live Schema Reference */}
            <div>
              <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#94A3B8', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Table size={15} color="#60A5FA" />
                <span>Database Schema ({displayedSchema.length} objects)</span>
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {displayedSchema.map(tbl => (
                  <div
                    key={tbl.name}
                    style={{
                      background: '#0F1623',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '10px 12px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <strong style={{ color: '#F1F5F9', fontSize: '13px', fontFamily: 'var(--font-mono)' }}>
                        {tbl.name} <span style={{ color: '#64748B', fontWeight: '500', fontSize: '11px' }}>({tbl.type})</span>
                      </strong>
                      <span className="badge badge-blue" style={{ fontSize: '10px', padding: '2px 7px' }}>
                        {tbl.rowCount} rows
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {(tbl.columns || []).map(col => (
                        <span
                          key={col.name}
                          style={{
                            fontSize: '11px',
                            fontFamily: 'var(--font-mono)',
                            background: 'rgba(255,255,255,0.04)',
                            border: `1px solid ${col.pk ? 'rgba(245,158,11,0.35)' : 'rgba(255,255,255,0.07)'}`,
                            color: col.pk ? '#FBBF24' : '#CBD5E1',
                            padding: '2px 7px',
                            borderRadius: '6px'
                          }}
                        >
                          {col.pk ? 'PK ' : ''}{col.name}: {col.type}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT PANE: SQL Editor + Output Grid */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="badge badge-purple">{dialects.find(d => d.id === dialect)?.label}</span>
                  <span style={{ fontSize: '11px', color: '#64748B' }}>Ctrl + Enter to Run</span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: '6px 10px', fontSize: '12px' }}
                  onClick={handleResetQuery}
                >
                  <RotateCcw size={13} />
                  <span>Clear Editor</span>
                </button>
              </div>

              <textarea
                className="form-input"
                spellCheck={false}
                value={currentSql}
                onChange={e => handleSqlChange(e.target.value)}
                onKeyDown={e => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleRunSql();
                  }
                }}
                rows={10}
                placeholder={`Write your ${dialects.find(d => d.id === dialect)?.shortLabel || 'SQL'} query here...`}
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13.5px',
                  lineHeight: '1.6',
                  background: '#080C14',
                  color: '#E2E8F0',
                  resize: 'vertical',
                  minHeight: '220px'
                }}
              />

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={running || submitting}
                  onClick={handleRunSql}
                >
                  <Play size={15} />
                  <span>{running ? 'Running...' : 'Run SQL'}</span>
                </button>
                {arenaMode === 'challenges' && activeProblem && (
                  <button
                    type="button"
                    className="btn btn-success"
                    disabled={running || submitting}
                    onClick={handleSubmitSql}
                  >
                    <Send size={15} />
                    <span>{submitting ? 'Judging...' : 'Submit & Judge'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Output / Judging Results */}
            {(errorMsg || activeResult) && (
              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {errorMsg || (activeResult && activeResult.ok === false) ? (
                  <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.35)', borderRadius: '10px', padding: '12px 14px', color: '#FDA4AF', fontSize: '13px', fontFamily: 'var(--font-mono)' }}>
                    <strong>SQL Error:</strong> {errorMsg || activeResult?.error}
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        {submitResult ? (
                          <span className={`badge ${submitResult.verdict === 'Accepted' ? 'badge-emerald' : 'badge-rose'}`} style={{ fontSize: '12px' }}>
                            {submitResult.verdict === 'Accepted' ? '✓ ACCEPTED' : '✕ WRONG ANSWER'} ({submitResult.passedCount}/{submitResult.totalCount} Datasets)
                          </span>
                        ) : (
                          <span className="badge badge-emerald">✓ QUERY EXECUTED</span>
                        )}
                        <span className="badge badge-blue">{activeResult.runtimeMs || 0} ms</span>
                      </div>
                    </div>

                    {submitResult?.caseResults?.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {submitResult.caseResults.map((cr, idx) => (
                          <div
                            key={idx}
                            style={{
                              background: cr.passed ? 'rgba(16, 185, 129, 0.09)' : 'rgba(244, 63, 94, 0.09)',
                              border: `1px solid ${cr.passed ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
                              borderRadius: '10px',
                              padding: '10px 12px',
                              fontSize: '12px'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700', color: cr.passed ? '#34D399' : '#FB7185' }}>
                              {cr.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                              <span>{cr.label}</span>
                            </div>
                            {cr.error && (
                              <div style={{ marginTop: '4px', color: '#FDA4AF' }}>{cr.error}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {activeResult.statements?.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {activeResult.statements.map(st => (
                          <span key={st.statementIndex} className="badge badge-purple" style={{ textTransform: 'none' }}>
                            #{st.statementIndex}: {st.message}
                          </span>
                        ))}
                      </div>
                    )}

                    {activeTable ? (
                      <div>
                        <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '8px', fontWeight: '600' }}>
                          Result Table ({activeTable.rowCount} row{activeTable.rowCount === 1 ? '' : 's'}{activeTable.truncated ? ', showing first 200' : ''})
                        </div>
                        <div style={{ overflowX: 'auto', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', fontFamily: 'var(--font-mono)' }}>
                            <thead>
                              <tr style={{ background: '#0E1523', borderBottom: '1px solid var(--border-color)' }}>
                                {activeTable.columns.map((col, ci) => (
                                  <th key={ci} style={{ textAlign: 'left', padding: '10px 12px', color: '#93C5FD', fontWeight: '700', whiteSpace: 'nowrap' }}>
                                    {col}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {activeTable.rows.length === 0 ? (
                                <tr>
                                  <td colSpan={activeTable.columns.length} style={{ padding: '14px', color: '#64748B', textAlign: 'center' }}>
                                    0 rows returned
                                  </td>
                                </tr>
                              ) : activeTable.rows.map((row, ri) => (
                                <tr key={ri} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: ri % 2 === 0 ? '#0A0F1A' : '#0D1320' }}>
                                  {row.map((cell, ci) => (
                                    <td key={ci} style={{ padding: '8px 12px', color: cell === null ? '#64748B' : '#E2E8F0', fontStyle: cell === null ? 'italic' : 'normal', whiteSpace: 'nowrap' }}>
                                      {cell === null ? 'NULL' : String(cell)}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize: '13px', color: '#94A3B8' }}>
                        Statements executed cleanly (no SELECT rows returned — add a `SELECT` query to preview rows).
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
