import React, { useState, useEffect } from 'react';
import { Code, CheckCircle, ExternalLink, Lightbulb, CheckSquare, Sparkles, BookOpen, Layers, Terminal, Cpu, GitCommit, ChevronDown, ChevronRight, Star, Bookmark, Lock, Check } from 'lucide-react';

const FULL_HEAP_ROADMAP = [
  {
    day: 1,
    title: 'DAY 1 — Heap Fundamentals',
    rating: '',
    goal: 'Implement a heap from scratch without using a library',
    subtopics: [
      'Heap fundamentals & concepts',
      'Complete binary tree structure',
      'Array representation: parent=(i-1)/2, left=2*i+1, right=2*i+2',
      'Min Heap (parent <= children)',
      'Max Heap (parent >= children)',
      'Insert operation & Heapify Up',
      'Peek operation O(1)',
      'Extract Min/Max & Heapify Down'
    ]
  },
  {
    day: 2,
    title: 'DAY 2 — Heapify + Build Heap + Priority Queue',
    rating: '',
    goal: 'Understand O(n) bottom-up build heap and priority queue usage',
    subtopics: [
      'HeapifyUp vs HeapifyDown',
      'Build Heap in O(n) time',
      'Bottom-up heap construction math',
      'Priority Queue implementation invariant',
      'Basic K problems introduction'
    ]
  },
  {
    day: 3,
    title: 'DAY 3 — Top-K Pattern',
    rating: '⭐⭐⭐⭐⭐',
    goal: 'Master the Top-K pattern (Min heap of size K)',
    subtopics: [
      'K largest elements',
      'K smallest elements',
      'Kth largest element (Min heap size K)',
      'Kth smallest element (Max heap size K)',
      'Top K Frequent Elements (HashMap + Heap)'
    ]
  },
  {
    day: 4,
    title: 'DAY 4 — Two Heaps Pattern',
    rating: '⭐⭐⭐⭐⭐',
    goal: 'Master Two Heaps pattern for dynamic stream medians',
    subtopics: [
      'Two Heaps architecture (Max Heap lower + Min Heap upper)',
      'Find Median from Data Stream',
      'Balance two heaps invariant: abs(size1 - size2) <= 1',
      'Sliding Window Median',
      'Lazy Deletion concept'
    ]
  },
  {
    day: 5,
    title: 'DAY 5 — Heap + Greedy',
    rating: '⭐⭐⭐⭐⭐',
    goal: 'Use heaps when repeatedly selecting the current optimal choice',
    subtopics: [
      'Heap + Greedy mental model',
      'Task Scheduling',
      'Meeting Rooms II (Min heap of end times)',
      'CPU Scheduling',
      'Reorganize String (Frequency Map + Max Heap + Greedy)',
      'Minimum Cost problems (Connect Ropes)'
    ]
  },
  {
    day: 6,
    title: 'DAY 6 — K-Way Merge & Advanced Heaps',
    rating: '⭐⭐⭐⭐',
    goal: 'Handle multiple sorted sequences and multi-dimensional distances',
    subtopics: [
      'K-Way Merge concept',
      'Merge K Sorted Arrays',
      'Merge K Sorted Lists',
      'Smallest Range Covering Elements from K Lists',
      'K Closest Elements to X',
      'K Closest Points to Origin (x^2 + y^2)',
      'Custom Comparator ordering',
      'Heap + HashMap combined state'
    ]
  },
  {
    day: 7,
    title: 'DAY 7 — Heap Algorithms + Revision Matrix',
    rating: '',
    goal: 'Full algorithm implementation, cheat sheet revision & interview simulation',
    subtopics: [
      'Heap Sort algorithm in O(n log n) time and O(1) space',
      'Build Heap from scratch practice',
      'Priority Queue implementation from scratch (poll, peek, offer)',
      'Pattern Recognition Cheat Sheet Matrix',
      'Timed interview simulation problems'
    ]
  }
];

export default function DSATracker({ initialDay = 1 }) {
  const [selectedDay, setSelectedDay] = useState(initialDay);
  const [problems, setProblems] = useState([]);
  const [activeProblemIndex, setActiveProblemIndex] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [loading, setLoading] = useState(false);
  const [treeExpanded, setTreeExpanded] = useState(true);

  // Persistent Solved State across reloads
  const [solvedState, setSolvedState] = useState(() => {
    try {
      const saved = localStorage.getItem('prepareYourSelf_dsa_solved_v1');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  // Persistent Notes Scratchpad per problem across reloads
  const [allNotes, setAllNotes] = useState(() => {
    try {
      const saved = localStorage.getItem('prepareYourSelf_dsa_notes_v1');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  useEffect(() => {
    fetchDailyProblems(selectedDay);
  }, [selectedDay]);

  useEffect(() => {
    try {
      localStorage.setItem('prepareYourSelf_dsa_solved_v1', JSON.stringify(solvedState));
    } catch (e) {}
  }, [solvedState]);

  useEffect(() => {
    try {
      localStorage.setItem('prepareYourSelf_dsa_notes_v1', JSON.stringify(allNotes));
    } catch (e) {}
  }, [allNotes]);

  const fetchDailyProblems = async (day) => {
    setLoading(true);
    setShowHint(false);
    try {
      const res = await fetch(`/api/dsa/daily?day=${day}&count=50&topic=Heap%20%26%20Priority%20Queue`);
      if (res.ok) {
        const data = await res.json();
        setProblems(data);
        setActiveProblemIndex(0);
      }
    } catch (err) {
      console.error('Error fetching DSA problems:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAIProblems = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/dsa/generate-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: 'Heap & Priority Queue', day: selectedDay, count: 4 })
      });
      const data = await res.json();
      if (res.ok && data.problems) {
        // Appends persistent problems list
        setProblems(data.problems);
        setActiveProblemIndex(data.problems.length - 1);
      } else {
        alert(data.error || 'Could not generate AI DSA problems');
      }
    } catch (err) {
      alert('Error generating DSA problems: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const currentProblem = problems[activeProblemIndex] || null;
  const currentDayInfo = FULL_HEAP_ROADMAP.find(d => d.day === selectedDay) || FULL_HEAP_ROADMAP[0];
  
  const currentProbKey = currentProblem ? (currentProblem._id || `${selectedDay}_${activeProblemIndex}_${currentProblem.title}`) : '';
  const currentNote = currentProbKey ? (allNotes[currentProbKey] || '') : '';

  const toggleSolved = (probKey) => {
    setSolvedState(prev => ({
      ...prev,
      [probKey]: !prev[probKey]
    }));
  };

  const handleNoteChange = (text) => {
    if (!currentProbKey) return;
    setAllNotes(prev => ({
      ...prev,
      [currentProbKey]: text
    }));
  };

  const totalSolvedForDay = problems.filter((p, idx) => {
    const key = p._id || `${selectedDay}_${idx}_${p.title}`;
    return solvedState[key];
  }).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header & Main AI Action Bar */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
              <span className="badge badge-amber">MODULE 3 WORKSPACE</span>
              <span className="badge badge-emerald">PERMANENT DSA ARCHIVE</span>
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#FFF' }}>
              Heap & Priority Queue Mastery Workspace
            </h2>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-outline" onClick={() => setTreeExpanded(!treeExpanded)}>
              <BookOpen size={16} />
              <span>{treeExpanded ? 'Hide Roadmap Tree' : 'Show Roadmap Tree'}</span>
            </button>

            <button className="btn btn-primary" onClick={handleGenerateAIProblems} disabled={loading}>
              <Cpu size={16} />
              <span>{loading ? 'Generating...' : `Generate Day ${selectedDay} AI Heap Problems`}</span>
            </button>
          </div>
        </div>

        {/* 7-Day Day Pills Navigation Bar */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px' }}>
          {FULL_HEAP_ROADMAP.map((item) => (
            <button
              key={item.day}
              onClick={() => setSelectedDay(item.day)}
              className={`btn ${selectedDay === item.day ? 'btn-primary' : 'btn-outline'}`}
              style={{
                padding: '8px 14px',
                fontSize: '12px',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>Day {item.day}</span>
              {item.rating && <span style={{ color: '#FBBF24', fontSize: '10px' }}>{item.rating}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Tree Hierarchy Navigator */}
      {treeExpanded && (
        <div className="glass-card" style={{ borderLeft: '4px solid #C084FC', background: '#0D111A' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#FFF', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Terminal size={18} color="#C084FC" />
              <span>7-Day Heap Mastery Hierarchy Tree</span>
            </h3>
            <span style={{ fontSize: '12px', color: '#94A3B8' }}>Select any Day to view persistent roadmap problems</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
            {FULL_HEAP_ROADMAP.map((dayItem) => {
              const isSelected = selectedDay === dayItem.day;
              return (
                <div
                  key={dayItem.day}
                  onClick={() => setSelectedDay(dayItem.day)}
                  style={{
                    background: isSelected ? 'rgba(192, 132, 252, 0.12)' : '#121824',
                    border: `1px solid ${isSelected ? 'rgba(192, 132, 252, 0.5)' : 'var(--border-color)'}`,
                    padding: '16px',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '800', color: isSelected ? '#C084FC' : '#FFF' }}>
                      {dayItem.title}
                    </span>
                    {dayItem.rating && <span style={{ color: '#FBBF24', fontSize: '11px' }}>{dayItem.rating}</span>}
                  </div>

                  <p style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '10px', fontStyle: 'italic' }}>
                    Goal: {dayItem.goal}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderLeft: '2px solid rgba(192, 132, 252, 0.3)', paddingLeft: '10px' }}>
                    {dayItem.subtopics.map((sub, sIdx) => (
                      <div key={sIdx} style={{ fontSize: '11px', color: '#CBD5E1', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ color: '#C084FC' }}>├──</span>
                        <span>{sub}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Solver Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px' }}>
        
        {/* Left: Persistent Problems List */}
        <div className="glass-card">
          <div style={{ marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span className="badge badge-purple" style={{ marginBottom: '4px' }}>DAY {selectedDay} PERSISTENT FEED</span>
              <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#F1F5F9' }}>
                Day {selectedDay} Problems ({problems.length})
              </h3>
            </div>
            <span className="badge badge-emerald">
              Solved: {totalSolvedForDay} / {problems.length}
            </span>
          </div>

          {loading && problems.length === 0 ? (
            <p style={{ color: '#94A3B8' }}>Loading persistent Day {selectedDay} problems...</p>
          ) : problems.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', background: '#121824', borderRadius: '12px' }}>
              <p style={{ fontSize: '13px', color: '#94A3B8', marginBottom: '12px' }}>
                Click below to generate Day {selectedDay} Heap problems with OpenRouter AI.
              </p>
              <button className="btn btn-outline" style={{ width: '100%' }} onClick={handleGenerateAIProblems}>
                <Sparkles size={16} />
                <span>Generate Day {selectedDay} Problems</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '550px', overflowY: 'auto', paddingRight: '4px' }}>
              {problems.map((prob, idx) => {
                const probKey = prob._id || `${selectedDay}_${idx}_${prob.title}`;
                const isSolved = !!solvedState[probKey];
                const isActive = activeProblemIndex === idx;

                return (
                  <div
                    key={probKey}
                    onClick={() => { setActiveProblemIndex(idx); setShowHint(false); }}
                    style={{
                      background: isActive ? 'rgba(59, 130, 246, 0.15)' : '#121824',
                      border: `1px solid ${isActive ? 'rgba(59, 130, 246, 0.5)' : isSolved ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-color)'}`,
                      padding: '14px',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      display: 'flex',
                      justify: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: isActive ? '#60A5FA' : isSolved ? '#34D399' : '#FFF' }}>
                        {idx + 1}. {prob.title}
                      </div>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                        <span className={`badge ${prob.difficulty === 'Easy' ? 'badge-emerald' : prob.difficulty === 'Hard' ? 'badge-rose' : 'badge-amber'}`}>
                          {prob.difficulty || 'Medium'}
                        </span>
                        {isSolved && <span className="badge badge-emerald">Solved ✓</span>}
                      </div>
                    </div>

                    <button
                      onClick={(e) => { e.stopPropagation(); toggleSolved(probKey); }}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: isSolved ? '#10B981' : '#475569', padding: '4px' }}
                      title={isSolved ? 'Mark as unsolved' : 'Mark as solved'}
                    >
                      <CheckCircle size={22} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Subtopic Target Checklist */}
          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
            <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#F1F5F9', marginBottom: '8px' }}>
              Day {selectedDay} Target Checklist
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {currentDayInfo.subtopics.map((topicStr, tIdx) => (
                <div key={tIdx} style={{ fontSize: '12px', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckSquare size={14} color="#60A5FA" />
                  <span>{topicStr}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Selected Problem Workspace */}
        {currentProblem ? (
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span className="badge badge-purple">{currentProblem.topic || 'Heap & Priority Queue'}</span>
                <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#FFF', marginTop: '6px' }}>
                  {currentProblem.title}
                </h2>
              </div>

              <a
                href={currentProblem.externalUrl || 'https://leetcode.com/problemset/all/'}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline"
                style={{ padding: '8px 14px', fontSize: '12px' }}
              >
                <span>Solve on LeetCode / GFG</span>
                <ExternalLink size={14} />
              </a>
            </div>

            {/* Problem Statement */}
            <div style={{ background: '#121824', padding: '18px', borderRadius: '12px', color: '#CBD5E1', fontSize: '14px', lineHeight: '1.6' }}>
              <p>{currentProblem.problemStatement}</p>
            </div>

            {/* Sample Test Cases */}
            {currentProblem.sampleInputOutput && currentProblem.sampleInputOutput.length > 0 && (
              <div>
                <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#FFF', marginBottom: '10px' }}>
                  Sample Test Cases
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {currentProblem.sampleInputOutput.map((sample, idx) => (
                    <div key={idx} style={{ background: '#0A0D14', padding: '14px', borderRadius: '10px', fontSize: '13px', border: '1px solid var(--border-color)' }}>
                      <div><strong style={{ color: '#60A5FA' }}>Input:</strong> <code>{sample.input}</code></div>
                      <div style={{ marginTop: '4px' }}><strong style={{ color: '#34D399' }}>Output:</strong> <code>{sample.output}</code></div>
                      {sample.explanation && <div style={{ color: '#94A3B8', marginTop: '4px', fontSize: '12px' }}>{sample.explanation}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Strategy Hint & Mark Solved Button */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <button
                  className="btn btn-outline"
                  onClick={() => setShowHint(!showHint)}
                  style={{ color: '#FBBF24', borderColor: 'rgba(251, 191, 36, 0.3)' }}
                >
                  <Lightbulb size={16} />
                  <span>{showHint ? 'Hide Strategy Hint' : 'Show Strategy Hint'}</span>
                </button>

                <button
                  className={`btn ${solvedState[currentProbKey] ? 'btn-success' : 'btn-primary'}`}
                  onClick={() => toggleSolved(currentProbKey)}
                >
                  <CheckSquare size={16} />
                  <span>{solvedState[currentProbKey] ? 'Marked as Solved ✓' : 'Mark Problem as Solved'}</span>
                </button>
              </div>

              {showHint && (
                <div style={{ background: 'rgba(251, 191, 36, 0.1)', border: '1px solid rgba(251, 191, 36, 0.3)', padding: '16px', borderRadius: '12px', color: '#FDE68A', fontSize: '13px', lineHeight: '1.5' }}>
                  <strong>Heap Strategy & Approach:</strong>
                  <p style={{ marginTop: '6px' }}>{currentProblem.solutionApproach || (currentProblem.hints && currentProblem.hints.join(' ')) || 'Use Min Heap of size K or Two Heaps balancing.'}</p>
                </div>
              )}
            </div>

            {/* Complexity Notes Scratchpad (Persisted per problem) */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#FFF' }}>
                  Solution Complexity & Notes Scratchpad
                </h4>
                <span style={{ fontSize: '11px', color: '#34D399' }}>Auto-saved ✓</span>
              </div>
              <textarea
                className="form-input"
                rows={4}
                placeholder="Write your time complexity analysis (e.g. O(N log K) time, O(K) space) or implementation notes..."
                value={currentNote}
                onChange={e => handleNoteChange(e.target.value)}
                style={{ fontFamily: 'monospace', fontSize: '13px' }}
              />
            </div>
          </div>
        ) : (
          <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
            <p style={{ color: '#94A3B8' }}>Select a problem from the left or click 'Generate Day {selectedDay} AI Heap Problems'.</p>
          </div>
        )}

      </div>
    </div>
  );
}
