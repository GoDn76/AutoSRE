import { useState, useEffect } from 'react';
import { 
  Database, 
  Search, 
  ChevronDown, 
  ChevronUp, 
  Loader2, 
  Terminal, 
  FileCode, 
  CheckCircle,
  TrendingUp,
  Brain,
  ShieldCheck,
  Zap,
  Activity,
  RefreshCw,
  Clock
} from 'lucide-react';
import { searchRagMemory, getMemoryStats } from '../api/aiApi';
import type { RagResult, MemoryStatsResponse } from '../types/api';
import GlassCard from '../components/glass/GlassCard';

export default function RAGMemory() {
  // Tab states: 'search' | 'stats'
  const [activeTab, setActiveTab] = useState<'search' | 'stats'>('search');
  
  // Search tab states
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RagResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);

  // Stats tab states
  const [stats, setStats] = useState<MemoryStatsResponse | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  // Load stats
  const fetchStats = async () => {
    setLoadingStats(true);
    setStatsError(null);
    try {
      const data = await getMemoryStats();
      setStats(data);
    } catch (e: any) {
      setStatsError(e.message ?? 'Failed to fetch memory statistics');
    } finally {
      setLoadingStats(false);
    }
  };

  // Fetch stats on tab transition
  useEffect(() => {
    if (activeTab === 'stats') {
      fetchStats();
    }
  }, [activeTab]);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setSearchError(null);
    setSearched(true);
    try {
      const res = await searchRagMemory(query);
      setResults(res.results ?? []);
      if (res.error) setSearchError(res.error);
    } catch (e: any) {
      setSearchError(e.message ?? 'Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Safe helper to extract patch code or logs from raw document text
  const formatDocumentText = (docText: string) => {
    const lines = docText.split('\n');
    const logLines: string[] = [];
    const codeLines: string[] = [];
    const generalLines: string[] = [];

    let isCodeBlock = false;

    lines.forEach((line) => {
      if (line.includes('```')) {
        isCodeBlock = !isCodeBlock;
        return;
      }
      if (isCodeBlock) {
        codeLines.push(line);
      } else if (line.match(/(INFO|WARN|ERROR|DEBUG|EXCEPTION|Traceback|Line \d+)/i) || line.trim().startsWith('at ')) {
        logLines.push(line);
      } else {
        generalLines.push(line);
      }
    });

    return {
      hasCode: codeLines.length > 0 || docText.includes('def ') || docText.includes('import ') || docText.includes('class '),
      code: codeLines.length > 0 ? codeLines.join('\n') : docText,
      hasLogs: logLines.length > 0,
      logs: logLines.join('\n'),
      general: generalLines.join('\n'),
    };
  };

  const getSuccessColor = (rate: number) => {
    if (rate >= 0.8) return '#10b981'; // Green
    if (rate >= 0.5) return 'var(--accent-banana)'; // Banana Yellow
    return '#ef4444'; // Red
  };

  return (
    <div className="fade-in space-y-8">
      {/* Header */}
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] flex items-center justify-center gap-2">
          <Brain className="text-[var(--accent-cyan)] brain-online-glow" size={24} />
          AI Episodic Memory Store
        </h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Audit incident learning records, query vector patterns, and analyze automated feedback statistics.
        </p>
      </div>

      {/* Tabs Selector */}
      <div className="flex justify-center">
        <div 
          className="flex p-1 rounded-xl"
          style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid var(--border-color)',
          }}
        >
          <button
            onClick={() => setActiveTab('search')}
            className="flex items-center gap-2 px-6 py-2 rounded-lg text-xs font-bold transition-all"
            style={{
              background: activeTab === 'search' ? 'rgba(255, 255, 255, 0.05)' : 'transparent',
              color: activeTab === 'search' ? 'var(--accent-cyan)' : 'var(--text-muted)',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <Search size={14} />
            Vector Search
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className="flex items-center gap-2 px-6 py-2 rounded-lg text-xs font-bold transition-all"
            style={{
              background: activeTab === 'stats' ? 'rgba(255, 255, 255, 0.05)' : 'transparent',
              color: activeTab === 'stats' ? 'var(--accent-cyan)' : 'var(--text-muted)',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <TrendingUp size={14} />
            Cognitive Analytics
          </button>
        </div>
      </div>

      {/* SEARCH TAB CONTENT */}
      {activeTab === 'search' && (
        <div className="space-y-8 fade-in">
          {/* Centered Search Bar with Neon Glow */}
          <div className="max-w-2xl mx-auto space-y-4">
            <GlassCard
              className="p-5 transition-all"
              style={{
                boxShadow: '0 0 20px var(--glow-banana)',
                border: '1px solid rgba(180, 255, 50, 0.2)',
              }}
            >
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    placeholder='Query patterns e.g. "KeyError api_key" or "config drift"...'
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="w-full rounded-xl px-4 py-3 pl-10 text-xs outline-none transition-all"
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <button
                  onClick={handleSearch}
                  disabled={loading || !query.trim()}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold transition-all text-white"
                  style={{
                    background: 'linear-gradient(135deg, var(--accent-banana), var(--accent-cyan))',
                    color: '#0a0f0a',
                    border: 'none',
                    cursor: loading ? 'wait' : 'pointer',
                    opacity: !query.trim() ? 0.5 : 1,
                    boxShadow: '0 0 16px var(--glow-banana)',
                  }}
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                  Query Neural Store
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mt-3.5">
                {['KeyError', 'memory leak', 'TypeError undefined', 'config drift', 'restart'].map((q) => (
                  <button
                    key={q}
                    onClick={() => {
                      setQuery(q);
                    }}
                    className="text-[10px] font-semibold px-2.5 py-1 rounded-full transition-colors"
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* Results Center */}
          <div className="max-w-3xl mx-auto space-y-4">
            {searchError && (
              <GlassCard className="p-4 border-l-4 border-red-500">
                <p className="text-xs text-red-500 font-semibold">⚠ Query Exception: {searchError}</p>
              </GlassCard>
            )}

            {searched && !loading && results.length === 0 && !searchError && (
              <GlassCard className="p-12 text-center">
                <Database size={28} className="mx-auto text-[var(--text-muted)] mb-3" />
                <p className="font-bold text-[var(--text-primary)] text-sm">No matched incidents resolved</p>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Try adjusting query keywords or checking spelling.
                </p>
              </GlassCard>
            )}

            {results.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                    Vector Similarity Matches
                  </p>
                  <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                    {results.length} documents fetched
                  </span>
                </div>

                {results.map((r, idx) => {
                  const similarity = r.similarity ?? 0.85;
                  const isExpanded = expanded === idx;
                  const details = isExpanded ? formatDocumentText(r.document ?? r.summary ?? '') : null;

                  return (
                    <GlassCard key={idx} className="p-0 overflow-hidden transition-all">
                      {/* Result Item Header */}
                      <div
                        className="flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-white/5 transition-colors"
                        onClick={() => setExpanded(isExpanded ? null : idx)}
                      >
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          {r.incidentId ? (
                            <span className="text-xs font-mono font-bold text-[var(--accent-cyan)] shrink-0">
                              INC-{r.incidentId.substring(0, 8)}
                            </span>
                          ) : (
                            <Database size={13} className="text-[var(--accent-cyan)] shrink-0" />
                          )}

                          {/* Glowing Similarity Progress Bar */}
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="w-16 h-2 rounded-full bg-[var(--border-color)] overflow-hidden">
                              <div
                                className="h-2 rounded-full progress-bar-glow"
                                style={{
                                  width: `${similarity * 100}%`,
                                  background: 'linear-gradient(90deg, var(--accent-banana), var(--accent-cyan))',
                                }}
                              />
                            </div>
                            <span className="text-[10px] font-mono font-bold text-[var(--accent-cyan)]">
                              {(similarity * 100).toFixed(0)}% match
                            </span>
                          </div>

                          {r.summary && (
                            <span className="text-xs text-[var(--text-secondary)] font-medium truncate max-w-sm">
                              {r.summary}
                            </span>
                          )}
                        </div>
                        {isExpanded ? (
                          <ChevronUp size={14} className="text-[var(--text-muted)] shrink-0" />
                        ) : (
                          <ChevronDown size={14} className="text-[var(--text-muted)] shrink-0" />
                        )}
                      </div>

                      {/* Lazy-rendered Details */}
                      {isExpanded && details && (
                        <div className="px-5 pb-5 pt-1 space-y-4 border-t border-white/5 fade-in">
                          {/* Past Logs Section */}
                          {details.hasLogs && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-red-400 uppercase tracking-wider">
                                <Terminal size={12} /> Diagnostic Stack Log
                              </div>
                              <pre
                                className="text-xs rounded-xl p-4 overflow-auto scrollbar-custom"
                                style={{
                                  background: 'rgba(239, 68, 68, 0.02)',
                                  border: '1px solid rgba(239, 68, 68, 0.12)',
                                  color: '#fca5a5',
                                  fontFamily: '"JetBrains Mono", monospace',
                                  maxHeight: 180,
                                  lineHeight: 1.6,
                                  whiteSpace: 'pre-wrap',
                                }}
                              >
                                {details.logs}
                              </pre>
                            </div>
                          )}

                          {/* Code Patch Section */}
                          {details.hasCode && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--accent-cyan)] uppercase tracking-wider">
                                <FileCode size={12} /> Resolution Patch Code
                              </div>
                              <pre
                                className="text-xs rounded-xl p-4 overflow-auto scrollbar-custom"
                                style={{
                                  background: 'rgba(6, 182, 212, 0.02)',
                                  border: '1px solid rgba(6, 182, 212, 0.12)',
                                  color: '#99f6e4',
                                  fontFamily: '"JetBrains Mono", monospace',
                                  maxHeight: 180,
                                  lineHeight: 1.6,
                                  whiteSpace: 'pre-wrap',
                                }}
                              >
                                {details.code}
                              </pre>
                            </div>
                          )}

                          {/* General metadata narrative */}
                          {!details.hasCode && !details.hasLogs && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                                <Database size={12} /> Document Content
                              </div>
                              <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-white/5 p-4 rounded-xl border border-white/5">
                                {r.document || r.summary}
                              </p>
                            </div>
                          )}

                          {/* Action Verification Status indicator */}
                          <div className="flex items-center gap-2 p-3 rounded-xl bg-green-500/5 border border-green-500/10 text-[#10b981]">
                            <CheckCircle size={14} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">
                              HEAL RESOLUTION SUCCESSFULLY INDEXED IN BRAIN
                            </span>
                          </div>
                        </div>
                      )}
                    </GlassCard>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STATS TAB CONTENT */}
      {activeTab === 'stats' && (
        <div className="space-y-6 max-w-4xl mx-auto fade-in">
          {/* Header Actions */}
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Persistent Learning Analytics
            </h2>
            <button
              onClick={fetchStats}
              disabled={loadingStats}
              className="flex items-center gap-1 text-[10px] font-bold px-3 py-1.5 rounded-lg border border-white/5 bg-white/5 text-[var(--text-secondary)] hover:text-white transition-colors"
              style={{ cursor: loadingStats ? 'wait' : 'pointer' }}
            >
              <RefreshCw size={10} className={loadingStats ? 'animate-spin' : ''} />
              Refresh Metrics
            </button>
          </div>

          {statsError && (
            <GlassCard className="p-4 border-l-4 border-red-500">
              <p className="text-xs text-red-500 font-semibold">⚠ Sync Error: {statsError}</p>
            </GlassCard>
          )}

          {loadingStats && !stats ? (
            <div className="py-20 text-center space-y-3">
              <Loader2 size={32} className="animate-spin mx-auto text-[var(--accent-cyan)]" />
              <p className="text-xs text-[var(--text-secondary)]">Querying episodic analytics store...</p>
            </div>
          ) : !stats || stats.total_incidents === 0 ? (
            <GlassCard className="p-16 text-center space-y-4">
              <Activity size={32} className="mx-auto text-[var(--text-muted)]" />
              <div className="space-y-1">
                <p className="font-bold text-[var(--text-primary)] text-sm">ChromaDB Memory is Empty</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Once the first healing intervention occurs, episodic metrics and outcome feedback will appear here.
                </p>
              </div>
            </GlassCard>
          ) : (
            <div className="space-y-6">
              {/* Overview Analytics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <GlassCard className="p-6 flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)] shrink-0">
                    <Database size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Index Experiences</p>
                    <p className="text-2xl font-bold mt-1 text-[var(--text-primary)] font-mono">{stats.total_incidents}</p>
                  </div>
                </GlassCard>

                <GlassCard className="p-6 flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-green-500/10 text-green-400 shrink-0">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Overall Successes</p>
                    <p className="text-2xl font-bold mt-1 text-green-400 font-mono">
                      {Object.values(stats.decision_stats).reduce((acc, d) => acc + d.successful, 0)}
                    </p>
                  </div>
                </GlassCard>

                <GlassCard className="p-6 flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-[var(--accent-banana)]/10 text-[var(--accent-banana)] shrink-0">
                    <Zap size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Avg Healing Speed</p>
                    <p className="text-2xl font-bold mt-1 text-[var(--accent-banana)] font-mono">
                      {(() => {
                        const allStats = Object.values(stats.decision_stats).filter(d => d.total > 0);
                        if (allStats.length === 0) return '0.0s';
                        const avg = allStats.reduce((acc, d) => acc + d.avg_resolution_time, 0) / allStats.length;
                        return `${avg.toFixed(1)}s`;
                      })()}
                    </p>
                  </div>
                </GlassCard>
              </div>

              {/* Statistics Table */}
              <GlassCard className="p-0 overflow-hidden">
                <div
                  className="grid text-[10px] font-bold uppercase tracking-widest px-5 py-3.5"
                  style={{ 
                    gridTemplateColumns: '150px 100px 100px 140px 1fr', 
                    color: 'var(--text-muted)', 
                    borderBottom: '1px solid var(--border-color)', 
                    background: 'rgba(255,255,255,0.01)' 
                  }}
                >
                  <span>Remediation Strategy</span>
                  <span className="text-center">Total runs</span>
                  <span className="text-center">Successes</span>
                  <span className="text-center">Heal Speed</span>
                  <span>Feedback Success Rate</span>
                </div>

                <div className="divide-y divide-white/5">
                  {Object.entries(stats.decision_stats).map(([strategy, item]) => {
                    const successRate = item.success_rate ?? (item.total > 0 ? item.successful / item.total : 0);
                    const percent = Math.round(successRate * 100);
                    const color = getSuccessColor(successRate);

                    return (
                      <div
                        key={strategy}
                        className="grid items-center px-5 py-4 transition-colors hover:bg-white/[0.01]"
                        style={{ gridTemplateColumns: '150px 100px 100px 140px 1fr' }}
                      >
                        <span className="text-xs font-mono font-bold text-white uppercase">{strategy}</span>
                        
                        <span className="text-xs font-mono text-center font-semibold text-[var(--text-secondary)]">
                          {item.total}
                        </span>
                        
                        <span className="text-xs font-mono text-center font-bold text-green-400">
                          {item.successful}
                        </span>
                        
                        <span className="text-xs font-mono text-center font-medium text-[var(--text-muted)] flex items-center justify-center gap-1">
                          <Clock size={11} className="text-slate-500" />
                          {item.avg_resolution_time.toFixed(1)}s
                        </span>

                        <span className="flex items-center gap-3">
                          <div className="flex-1 h-1.5 rounded-full bg-[var(--border-color)] overflow-hidden max-w-[200px]">
                            <div 
                              className="h-full rounded-full"
                              style={{ 
                                width: `${percent}%`, 
                                background: color,
                                boxShadow: `0 0 8px ${color}80`
                              }}
                            />
                          </div>
                          <span className="text-xs font-mono font-bold" style={{ color }}>
                            {percent}%
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
