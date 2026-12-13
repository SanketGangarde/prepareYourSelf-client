import React, { useState, useEffect } from 'react';
import {
  Database, UploadCloud, RefreshCw, Download, CheckCircle2, AlertTriangle,
  FileSpreadsheet, Cloud, HardDrive, Layers
} from 'lucide-react';

export default function AdminCsvAtlasPanel({ onBanksUpdated, onFlashSuccess, onFlashError }) {
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [selectedBank, setSelectedBank] = useState('coding');
  const [uploadMode, setUploadMode] = useState('append');
  const [syncAtlasOnUpload, setSyncAtlasOnUpload] = useState(true);
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('');
  const [uploading, setUploading] = useState(false);

  const fetchCsvStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/mcq/admin/csv-status');
      const data = await res.json();
      if (res.ok) {
        setStatusData(data);
      } else {
        onFlashError?.(data.error || 'Failed to load CSV bank status.');
      }
    } catch (err) {
      onFlashError?.(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCsvStatus();
  }, []);

  const handleSyncAllToAtlas = async (mode = 'append') => {
    setSyncing(true);
    try {
      const res = await fetch('/api/mcq/admin/sync-atlas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode })
      });
      const data = await res.json();
      if (res.ok && data.synced) {
        onFlashSuccess?.(data.message || 'All CSV banks synced to MongoDB Atlas!');
        await fetchCsvStatus();
        onBanksUpdated?.();
      } else {
        onFlashError?.(data.error || 'MongoDB Atlas is offline right now.');
        await fetchCsvStatus();
      }
    } catch (err) {
      onFlashError?.(err.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCsvText(String(ev.target?.result || ''));
    };
    reader.readAsText(file);
  };

  const handleUploadCsv = async (e) => {
    e.preventDefault();
    if (!csvText.trim()) {
      onFlashError?.('Select a .csv file or paste CSV content first.');
      return;
    }
    setUploading(true);
    try {
      const res = await fetch('/api/mcq/admin/upload-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bank: selectedBank,
          csvText,
          mode: uploadMode,
          syncAtlas: syncAtlasOnUpload
        })
      });
      const data = await res.json();
      if (res.ok) {
        onFlashSuccess?.(data.message || 'CSV uploaded successfully!');
        setCsvText('');
        setFileName('');
        await fetchCsvStatus();
        onBanksUpdated?.();
      } else {
        onFlashError?.(data.error || 'CSV upload failed.');
      }
    } catch (err) {
      onFlashError?.(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadCsv = async (bankId) => {
    try {
      const res = await fetch(`/api/mcq/admin/export-csv/${bankId}`);
      const data = await res.json();
      if (!res.ok) {
        onFlashError?.(data.error || 'Download failed.');
        return;
      }
      const blob = new Blob([data.csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename || `${bankId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      onFlashError?.(err.message);
    }
  };

  const mongoConnected = Boolean(statusData?.mongoConnected);
  const banks = statusData?.banks || [];
  const lineCount = csvText ? csvText.trim().split(/\r?\n/).length : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* MongoDB Atlas Status & One-Click Sync Card */}
      <div
        className="glass-card"
        style={{
          borderLeft: `4px solid ${mongoConnected ? '#10B981' : '#F59E0B'}`
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <Database size={18} color={mongoConnected ? '#34D399' : '#FBBF24'} />
              <span className={`badge ${mongoConnected ? 'badge-emerald' : 'badge-amber'}`}>
                {mongoConnected ? `ATLAS CONNECTED (${statusData.mongoDbName})` : 'ATLAS OFFLINE — LOCAL CSV ACTIVE'}
              </span>
              {mongoConnected && (
                <span className="badge badge-blue">
                  {statusData.totalAtlasMcqs ?? 0} MCQs in Cloud
                </span>
              )}
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#FFF' }}>
              CSV Question Banks & MongoDB Atlas Cloud Sync
            </h3>
            <p style={{ fontSize: '13px', color: '#94A3B8', marginTop: '4px' }}>
              Upload or update any `.csv` question bank below. When MongoDB Atlas is online, every upload automatically upserts to your Atlas cluster.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={fetchCsvStatus}
              disabled={loading || syncing}
            >
              <RefreshCw size={15} />
              <span>Refresh Status</span>
            </button>
            <button
              type="button"
              className="btn btn-success"
              onClick={() => handleSyncAllToAtlas('append')}
              disabled={syncing}
            >
              <Cloud size={15} />
              <span>{syncing ? 'Syncing Atlas...' : 'Sync All CSVs to MongoDB Atlas'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Overview Grid of All 5 Banks */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
        {banks.map(b => {
          const isSelected = selectedBank === b.id;
          return (
            <div
              key={b.id}
              className="glass-card"
              style={{
                padding: '16px',
                border: isSelected ? '1px solid rgba(168, 85, 247, 0.7)' : '1px solid var(--border-color)',
                background: isSelected ? 'rgba(139, 92, 246, 0.08)' : undefined
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '10px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FileSpreadsheet size={16} color="#C084FC" />
                    <strong style={{ fontSize: '14px', color: '#FFF' }}>{b.label}</strong>
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px', wordBreak: 'break-all' }}>
                    {b.filename}
                  </div>
                </div>
                {b.hasTestCases && (
                  <span className="badge badge-emerald" style={{ fontSize: '10px' }}>+ Test Cases</span>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#CBD5E1' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <HardDrive size={13} color="#60A5FA" /> Local CSV:
                  </span>
                  <strong>{b.localCount} items ({b.topicCount} topics)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: mongoConnected ? '#34D399' : '#FBBF24' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Cloud size={13} /> MongoDB Atlas:
                  </span>
                  <strong>{mongoConnected ? `${b.atlasCount ?? 0} synced` : 'Offline'}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className={`btn ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                  style={{ flex: 1, padding: '6px 10px', fontSize: '12px' }}
                  onClick={() => setSelectedBank(b.id)}
                >
                  <UploadCloud size={13} />
                  <span>{isSelected ? 'Selected' : 'Upload CSV'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: '6px 10px', fontSize: '12px' }}
                  onClick={() => handleDownloadCsv(b.id)}
                  title="Download CSV"
                >
                  <Download size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upload CSV Form */}
      <form onSubmit={handleUploadCsv} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={18} color="#A855F7" />
            <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#FFF' }}>
              Upload .CSV to {banks.find(b => b.id === selectedBank)?.label || selectedBank}
            </h4>
          </div>
          {fileName && (
            <span className="badge badge-blue">
              Loaded: {fileName} ({lineCount} lines)
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          <div>
            <label className="form-label">Target Question Bank</label>
            <select
              className="form-select"
              value={selectedBank}
              onChange={(e) => setSelectedBank(e.target.value)}
            >
              <option value="aptitude">Aptitude (C-CAT) MCQs</option>
              <option value="english">English & Verbal MCQs</option>
              <option value="technical">Core CS / Technical MCQs</option>
              <option value="coding">Coding Arena Problems (LeetCode CSV)</option>
            </select>
          </div>

          <div>
            <label className="form-label">Import Mode</label>
            <select
              className="form-select"
              value={uploadMode}
              onChange={(e) => setUploadMode(e.target.value)}
            >
              <option value="append">Append & Deduplicate (Recommended)</option>
              <option value="replace">Replace Entire Bank</option>
            </select>
          </div>

          <div>
            <label className="form-label">Choose `.csv` File (up to 5MB)</label>
            <input
              type="file"
              accept=".csv,text/csv"
              className="form-input"
              style={{ padding: '7px 10px' }}
              onChange={handleFileChange}
            />
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>
              CSV Content Preview / Paste Directly
            </label>
            <span style={{ fontSize: '11px', color: '#64748B' }}>
              {selectedBank === 'coding'
                ? 'Columns: Topic / Category, Difficulty, Question Text, Explanation, Test Cases (or title, topic, difficulty, statement, testCases JSON)'
                : 'Columns: Topic / Category, Difficulty, Question Text, Option A..D, Correct Option, Explanation[, Test Cases]'}
            </span>
          </div>
          <textarea
            className="form-input"
            rows={5}
            placeholder="Select a .csv file above OR paste raw CSV rows here..."
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            style={{ fontFamily: 'monospace', fontSize: '12px', resize: 'vertical' }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: '#CBD5E1' }}>
            <input
              type="checkbox"
              checked={syncAtlasOnUpload}
              onChange={(e) => setSyncAtlasOnUpload(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: '#10B981' }}
            />
            <span>Automatically upsert uploaded questions to MongoDB Atlas</span>
          </label>

          <button type="submit" className="btn btn-primary" disabled={uploading}>
            <UploadCloud size={16} />
            <span>{uploading ? 'Uploading & Syncing...' : 'Upload CSV & Update Bank'}</span>
          </button>
        </div>

        {!mongoConnected && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 12px',
            borderRadius: '8px',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            color: '#FCD34D',
            fontSize: '12px'
          }}>
            <AlertTriangle size={15} />
            <span>
              MongoDB Atlas is currently unreachable from this server. Uploads will save cleanly to the CSV bank on disk now and can be pushed to Atlas anytime via "Sync All CSVs to MongoDB Atlas".
            </span>
          </div>
        )}
      </form>
    </div>
  );
}
