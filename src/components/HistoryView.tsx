import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Download,
  FileText,
  History as HistoryIcon,
  Rows3,
  Search,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { HistorySession } from '../types/datacleanse';
import { downloadCsvFile, serializeCsv } from '../utils/csvEngine';

interface HistoryViewProps {
  sessions: HistorySession[];
  onClearHistory: () => void;
  onDownloadSession: (session: HistorySession) => void;
}

const SESSIONS_PER_PAGE = 5;

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions,
  onClearHistory,
  onDownloadSession,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'cleaned' | 'warnings'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);

  const filteredSessions = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const now = Date.now();
    return sessions.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;

      if (dateFilter !== 'all') {
        const ageMs = now - s.createdAt;
        if (dateFilter === 'today' && ageMs > 1000 * 60 * 60 * 24) return false;
        if (dateFilter === 'week' && ageMs > 1000 * 60 * 60 * 24 * 7) return false;
        if (dateFilter === 'month' && ageMs > 1000 * 60 * 60 * 24 * 30) return false;
      }

      if (!query) return true;
      return (
        s.fileName.toLowerCase().includes(query) ||
        s.id.toLowerCase().includes(query) ||
        s.operationsSummary.toLowerCase().includes(query)
      );
    });
  }, [sessions, searchTerm, statusFilter, dateFilter]);

  const metrics = useMemo(() => {
    const totalFiles = sessions.length;
    const totalRows = sessions.reduce((acc, s) => acc + s.rowsProcessed, 0);
    const cleanedCount = sessions.filter((s) => s.status === 'cleaned').length;
    const successRate =
      totalFiles === 0 ? 100 : Math.round((cleanedCount / totalFiles) * 1000) / 10;
    return { totalFiles, totalRows, successRate };
  }, [sessions]);

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / SESSIONS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedSessions = useMemo(() => {
    const start = (safePage - 1) * SESSIONS_PER_PAGE;
    return filteredSessions.slice(start, start + SESSIONS_PER_PAGE);
  }, [filteredSessions, safePage]);

  const handleExportAuditLogs = () => {
    const headers = [
      'Session ID',
      'File Name',
      'Timestamp',
      'Rows Processed',
      'Duplicates Removed',
      'Nulls Resolved',
      'Operations',
      'Status',
    ];
    const rows = filteredSessions.map((s) => [
      s.id,
      s.fileName,
      s.timestamp,
      String(s.rowsProcessed),
      String(s.duplicatesRemoved),
      String(s.nullsResolved),
      s.operationsSummary,
      s.status === 'cleaned' ? 'Cleaned' : 'Warnings',
    ]);
    downloadCsvFile('datacleanse_audit_logs.csv', serializeCsv(headers, rows));
  };

  const confirmClearHistory = () => {
    onClearHistory();
    setIsClearModalOpen(false);
    setCurrentPage(1);
  };

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Section */}
      <div className="flex flex-col gap-6 mb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1 text-primary">
              <HistoryIcon className="w-4 h-4" />
              <span className="font-mono text-[11px] uppercase tracking-wider font-medium">
                Audit Trail &amp; Archive
              </span>
            </div>
            <h1 className="text-[28px] leading-9 font-semibold tracking-tight text-on-surface">
              Cleaning Session History
            </h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleExportAuditLogs}
              disabled={filteredSessions.length === 0}
              className="px-4 py-2 rounded-xl bg-surface-container-high text-on-surface text-[13px] font-semibold hover:bg-surface-bright disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV Logs</span>
            </button>
            <button
              type="button"
              onClick={() => setIsClearModalOpen(true)}
              disabled={sessions.length === 0}
              className="px-4 py-2 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear History</span>
            </button>
          </div>
        </div>

        {/* Metrics Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-6 rounded-xl bg-surface-container-low border border-outline-variant/20 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                Total Files Processed
              </span>
              <div className="w-8 h-8 rounded-lg bg-primary-container/20 flex items-center justify-center text-primary">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-[28px] leading-9 font-semibold text-on-surface font-mono tabular-nums mb-1">
                {metrics.totalFiles.toLocaleString()}
              </div>
              <div className="flex items-center gap-1.5 text-[12px] text-tertiary">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Saved in local session archive</span>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-surface-container-low border border-outline-variant/20 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                Total Rows Sanitized
              </span>
              <div className="w-8 h-8 rounded-lg bg-secondary-container/20 flex items-center justify-center text-secondary">
                <Rows3 className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-[28px] leading-9 font-semibold text-on-surface font-mono tabular-nums mb-1">
                {metrics.totalRows.toLocaleString()}
              </div>
              <div className="flex items-center gap-1.5 text-[12px] text-secondary">
                <Zap className="w-3.5 h-3.5" />
                <span>Zero-copy browser processing</span>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-surface-container-low border border-outline-variant/20 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                Clean Completion Rate
              </span>
              <div className="w-8 h-8 rounded-lg bg-tertiary-container/20 flex items-center justify-center text-tertiary">
                <BadgeCheck className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-[28px] leading-9 font-semibold text-on-surface font-mono tabular-nums mb-1">
                {metrics.successRate}%
              </div>
              <div className="flex items-center gap-1.5 text-[12px] text-tertiary">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>0 corruption incidents</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-outline pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by filename, session ID, or operations..."
            aria-label="Search cleaning history"
            className="w-full bg-surface-container-low border border-outline-variant/20 text-on-surface placeholder:text-outline text-[13px] pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'cleaned' | 'warnings');
              setCurrentPage(1);
            }}
            aria-label="Filter by status"
            className="bg-surface-container-low border border-outline-variant/20 text-on-surface text-[13px] px-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Statuses</option>
            <option value="cleaned">Cleaned</option>
            <option value="warnings">Warnings</option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value as 'all' | 'today' | 'week' | 'month');
              setCurrentPage(1);
            }}
            aria-label="Filter by date range"
            className="bg-surface-container-low border border-outline-variant/20 text-on-surface text-[13px] px-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
          </select>
        </div>
      </div>

      {/* Audit Table */}
      <div className="rounded-xl bg-surface-container-low border border-outline-variant/20 overflow-hidden mb-8">
        <div className="overflow-x-auto data-scroll">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high text-on-surface-variant font-mono text-[11px] uppercase tracking-wider">
                <th className="py-3.5 px-6">Session ID / File</th>
                <th className="py-3.5 px-6">Timestamp</th>
                <th className="py-3.5 px-6">Rows Processed</th>
                <th className="py-3.5 px-6">Issues Resolved</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/60 font-mono text-[12px]">
              {pagedSessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-outline font-sans text-[13px]">
                    {sessions.length === 0
                      ? 'No audit logs available. Clean or export a CSV in the Editor to record a session.'
                      : 'No sessions match the selected filters.'}
                  </td>
                </tr>
              ) : (
                pagedSessions.map((session) => (
                  <tr
                    key={session.id}
                    className="hover:bg-surface-container transition-colors"
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-sans text-[14px] font-semibold text-on-surface">
                            {session.fileName}
                          </div>
                          <div className="text-[11px] text-outline">
                            {session.id} · {session.operationsSummary}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-on-surface-variant whitespace-nowrap tabular-nums">
                      {session.timestamp}
                    </td>
                    <td className="py-4 px-6 text-on-surface whitespace-nowrap tabular-nums">
                      {session.rowsProcessed.toLocaleString()}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap tabular-nums">
                      <span className="text-tertiary">
                        {session.duplicatesRemoved.toLocaleString()} dupes
                      </span>
                      <span className="text-outline mx-1.5">·</span>
                      <span className={session.nullsResolved > 1000 ? 'text-error' : 'text-secondary'}>
                        {session.nullsResolved.toLocaleString()} nulls
                      </span>
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      {session.status === 'cleaned' ? (
                        <span className="inline-flex items-center gap-1.5 text-secondary font-sans text-[12px] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Cleaned</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-error font-sans text-[12px] font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Warnings</span>
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onDownloadSession(session)}
                        className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container font-sans font-semibold hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 text-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-3.5 bg-surface-container border-t border-outline-variant/20 flex items-center justify-between text-[12px] text-on-surface-variant flex-wrap gap-3">
          <div className="tabular-nums">
            Showing{' '}
            <span className="text-on-surface font-semibold">
              {filteredSessions.length === 0
                ? '0'
                : `${(safePage - 1) * SESSIONS_PER_PAGE + 1}-${Math.min(
                    safePage * SESSIONS_PER_PAGE,
                    filteredSessions.length
                  )}`}
            </span>{' '}
            of{' '}
            <span className="text-on-surface font-semibold">
              {filteredSessions.length.toLocaleString()}
            </span>{' '}
            sessions
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded bg-surface-container-high text-on-surface disabled:opacity-40 hover:bg-surface-bright transition-colors"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={`px-2.5 py-1 rounded tabular-nums font-semibold transition-colors ${
                  pageNum === safePage
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-high text-on-surface hover:bg-surface-bright'
                }`}
              >
                {pageNum}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded bg-surface-container-high text-on-surface disabled:opacity-40 hover:bg-surface-bright transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Clear History Confirmation Modal */}
      {isClearModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-modal-title"
        >
          <div className="bg-surface-container-low max-w-md w-full p-6 rounded-xl shadow-2xl border border-surface-container-highest">
            <div className="w-12 h-12 rounded-full bg-error-container/30 text-error flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 id="clear-modal-title" className="text-[20px] font-semibold text-on-surface mb-2">
              Clear Audit History?
            </h3>
            <p className="text-[13px] leading-5 text-on-surface-variant mb-6">
              This action will permanently delete all past session logs and cached download snapshots from this browser. Cleaned CSV files saved on your disk remain untouched.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsClearModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-high text-on-surface text-[13px] font-semibold hover:bg-surface-bright transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmClearHistory}
                className="px-4 py-2 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold hover:opacity-90 transition-opacity"
              >
                Yes, Clear History
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
