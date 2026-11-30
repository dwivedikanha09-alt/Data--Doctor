import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { EditorView } from './components/EditorView';
import { HistoryView } from './components/HistoryView';
import { TopNav } from './components/TopNav';
import { TransformationsView } from './components/TransformationsView';
import {
  AppView,
  DatasetState,
  HistorySession,
  PipelineStep,
  ToastNotification,
} from './types/datacleanse';
import {
  analyzeDataset,
  applyPipeline,
  deduplicateRows,
  DEFAULT_PIPELINE_STEPS,
  downloadCsvFile,
  getStepTitle,
  INITIAL_HISTORY,
  normalizeHeadersSnakeCase,
  parseCsv,
  resolveMissingValues,
  SAMPLE_DATASET,
  serializeCsv,
  trimAllWhitespace,
} from './utils/csvEngine';

const HISTORY_STORAGE_KEY = 'datacleanse_history_v1';

function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('editor');
  const [dataset, setDataset] = useState<DatasetState>(SAMPLE_DATASET);
  const [statusMessage, setStatusMessage] = useState<string>('Ready for transformation');
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStep[]>(DEFAULT_PIPELINE_STEPS);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const [sessionStats, setSessionStats] = useState({
    duplicatesRemoved: 0,
    nullsResolved: 0,
    operations: [] as string[],
  });

  const [historySessions, setHistorySessions] = useState<HistorySession[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return INITIAL_HISTORY;
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historySessions));
    } catch {
      // Ignore storage quota errors for large snapshots
    }
  }, [historySessions]);

  const pushToast = useCallback(
    (message: string, tone: ToastNotification['tone'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const analysis = useMemo(
    () => analyzeDataset(dataset.headers, dataset.rows),
    [dataset.headers, dataset.rows]
  );

  const recordHistorySession = useCallback(
    (
      fileName: string,
      rowsProcessed: number,
      duplicatesRemoved: number,
      nullsResolved: number,
      operations: string[],
      hasWarnings: boolean,
      csvSnapshot?: string
    ) => {
      const now = new Date();
      const idNum = 8922 + historySessions.length;
      const newEntry: HistorySession = {
        id: `#CS-${idNum}`,
        fileName,
        timestamp: formatTimestamp(now),
        createdAt: now.getTime(),
        rowsProcessed,
        duplicatesRemoved,
        nullsResolved,
        operationsSummary:
          operations.length > 0 ? operations.join(', ') : 'Direct CSV Export',
        status: hasWarnings ? 'warnings' : 'cleaned',
        csvSnapshot: csvSnapshot && csvSnapshot.length < 250000 ? csvSnapshot : undefined,
      };
      setHistorySessions((prev) => [newEntry, ...prev]);
    },
    [historySessions.length]
  );

  const handleImportFile = useCallback(
    (file: File) => {
      if (file.size > 50 * 1024 * 1024) {
        pushToast('File exceeds the 50MB browser memory limit.', 'error');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const text = typeof event.target?.result === 'string' ? event.target.result : '';
        const parsed = parseCsv(text);
        if (parsed.headers.length === 0) {
          pushToast('Could not detect valid CSV headers in the uploaded file.', 'error');
          return;
        }
        setDataset({
          fileName: file.name,
          headers: parsed.headers,
          rows: parsed.rows,
          originalHeaders: [...parsed.headers],
          originalRows: parsed.rows.map((r) => [...r]),
          delimiter: parsed.delimiter,
          encoding: 'UTF-8',
          isDirty: false,
          lastModifiedAt: Date.now(),
        });
        setSessionStats({ duplicatesRemoved: 0, nullsResolved: 0, operations: [] });
        setStatusMessage(
          `Parsed ${file.name} (${parsed.rows.length.toLocaleString()} rows, ${parsed.headers.length} columns).`
        );
        setActiveView('editor');
        pushToast(`Loaded ${file.name} (${parsed.rows.length.toLocaleString()} rows).`, 'success');
      };
      reader.onerror = () => {
        pushToast('Failed to read the selected file.', 'error');
      };
      reader.readAsText(file);
    },
    [pushToast]
  );

  const handleLoadSample = useCallback(() => {
    setDataset({
      ...SAMPLE_DATASET,
      headers: [...SAMPLE_DATASET.headers],
      rows: SAMPLE_DATASET.rows.map((r) => [...r]),
      originalHeaders: [...SAMPLE_DATASET.originalHeaders],
      originalRows: SAMPLE_DATASET.originalRows.map((r) => [...r]),
      lastModifiedAt: Date.now(),
    });
    setSessionStats({ duplicatesRemoved: 0, nullsResolved: 0, operations: [] });
    setStatusMessage('Sample messy dataset reloaded successfully.');
    pushToast('Loaded Messy_Sample.csv with structural anomalies.', 'info');
  }, [pushToast]);

  const handleRemoveDuplicates = useCallback(() => {
    const { rows, removedCount } = deduplicateRows(dataset.rows);
    if (removedCount === 0) {
      pushToast('No duplicate rows detected.', 'info');
      return;
    }
    setDataset((prev) => ({
      ...prev,
      rows,
      isDirty: true,
      lastModifiedAt: Date.now(),
    }));
    setSessionStats((prev) => ({
      ...prev,
      duplicatesRemoved: prev.duplicatesRemoved + removedCount,
      operations: Array.from(new Set([...prev.operations, 'Deduplicate'])),
    }));
    setStatusMessage(`Removed ${removedCount} duplicate row${removedCount === 1 ? '' : 's'}.`);
    pushToast(`Removed ${removedCount} duplicate row${removedCount === 1 ? '' : 's'}.`, 'success');
  }, [dataset.rows, pushToast]);

  const handleHandleMissing = useCallback(
    (strategy: 'impute' | 'drop') => {
      const { rows, resolvedCount } = resolveMissingValues(
        dataset.headers,
        dataset.rows,
        analysis,
        strategy
      );
      if (resolvedCount === 0) {
        pushToast('No missing or null values found.', 'info');
        return;
      }
      setDataset((prev) => ({
        ...prev,
        rows,
        isDirty: true,
        lastModifiedAt: Date.now(),
      }));
      const opLabel = strategy === 'drop' ? 'Drop Incomplete Rows' : 'Impute Nulls';
      setSessionStats((prev) => ({
        ...prev,
        nullsResolved: prev.nullsResolved + resolvedCount,
        operations: Array.from(new Set([...prev.operations, opLabel])),
      }));
      const msg =
        strategy === 'drop'
          ? `Dropped rows containing ${resolvedCount} missing cell${resolvedCount === 1 ? '' : 's'}.`
          : `Imputed ${resolvedCount} missing value${resolvedCount === 1 ? '' : 's'} with defaults.`;
      setStatusMessage(msg);
      pushToast(msg, 'success');
    },
    [dataset.headers, dataset.rows, analysis, pushToast]
  );

  const handleTrimWhitespace = useCallback(() => {
    const { rows, trimmedCount } = trimAllWhitespace(dataset.rows);
    if (trimmedCount === 0) {
      pushToast('All cells already have clean whitespace.', 'info');
      return;
    }
    setDataset((prev) => ({
      ...prev,
      rows,
      isDirty: true,
      lastModifiedAt: Date.now(),
    }));
    setSessionStats((prev) => ({
      ...prev,
      operations: Array.from(new Set([...prev.operations, 'Trim Whitespace'])),
    }));
    setStatusMessage(`Trimmed whitespace across ${trimmedCount} cell${trimmedCount === 1 ? '' : 's'}.`);
    pushToast(`Trimmed whitespace in ${trimmedCount} cells.`, 'success');
  }, [dataset.rows, pushToast]);

  const handleNormalizeHeaders = useCallback(() => {
    const nextHeaders = normalizeHeadersSnakeCase(dataset.headers);
    setDataset((prev) => ({
      ...prev,
      headers: nextHeaders,
      isDirty: true,
      lastModifiedAt: Date.now(),
    }));
    setSessionStats((prev) => ({
      ...prev,
      operations: Array.from(new Set([...prev.operations, 'Normalize Headers'])),
    }));
    setStatusMessage('Column headers normalized to snake_case.');
    pushToast('Column headers normalized to snake_case.', 'success');
  }, [dataset.headers, pushToast]);

  const handleResetDataset = useCallback(() => {
    setDataset((prev) => ({
      ...prev,
      headers: [...prev.originalHeaders],
      rows: prev.originalRows.map((r) => [...r]),
      isDirty: false,
      lastModifiedAt: Date.now(),
    }));
    setSessionStats({ duplicatesRemoved: 0, nullsResolved: 0, operations: [] });
    setStatusMessage('Dataset reset to original imported state.');
    pushToast('Dataset reset to original state.', 'info');
  }, [pushToast]);

  const handleUpdateCell = useCallback((rowIndex: number, colIndex: number, value: string) => {
    setDataset((prev) => {
      const nextRows = prev.rows.map((r, idx) => {
        if (idx !== rowIndex) return r;
        const copy = [...r];
        copy[colIndex] = value;
        return copy;
      });
      return {
        ...prev,
        rows: nextRows,
        isDirty: true,
        lastModifiedAt: Date.now(),
      };
    });
    setStatusMessage(`Updated cell at row ${rowIndex + 1}, column ${colIndex + 1}.`);
  }, []);

  const handleExportCsv = useCallback(() => {
    const csvContent = serializeCsv(dataset.headers, dataset.rows, dataset.delimiter);
    const baseName = dataset.fileName.replace(/\.[^/.]+$/, '');
    const exportName = `${baseName}_cleaned.csv`;
    downloadCsvFile(exportName, csvContent);

    const remainingIssues = analysis.duplicateCount > 0 || analysis.missingCellCount > 0;
    recordHistorySession(
      exportName,
      dataset.rows.length,
      sessionStats.duplicatesRemoved,
      sessionStats.nullsResolved,
      sessionStats.operations,
      remainingIssues,
      csvContent
    );
    setStatusMessage(`Exported ${exportName} (${dataset.rows.length.toLocaleString()} rows).`);
    pushToast(`Downloaded ${exportName}.`, 'success');
  }, [dataset, analysis, sessionStats, recordHistorySession, pushToast]);

  const handleRunPipeline = useCallback(() => {
    if (pipelineSteps.length === 0) return;
    const result = applyPipeline(dataset.headers, dataset.rows, pipelineSteps);
    const csvSnapshot = serializeCsv(dataset.headers, result.rows, dataset.delimiter);

    setDataset((prev) => ({
      ...prev,
      rows: result.rows,
      isDirty: true,
      lastModifiedAt: Date.now(),
    }));

    const opNames = Array.from(new Set(pipelineSteps.map((s) => getStepTitle(s.type))));
    setSessionStats((prev) => ({
      ...prev,
      duplicatesRemoved: prev.duplicatesRemoved + result.removedRowsCount,
      operations: Array.from(new Set([...prev.operations, ...opNames])),
    }));

    recordHistorySession(
      dataset.fileName,
      result.rows.length,
      result.removedRowsCount,
      0,
      opNames,
      result.warnings.length > 0,
      csvSnapshot
    );

    const summary = `Pipeline executed: ${result.modifiedCellsCount} cells transformed, ${result.removedRowsCount} outliers removed.`;
    setStatusMessage(summary);
    pushToast(summary, result.warnings.length > 0 ? 'warning' : 'success');
  }, [pipelineSteps, dataset, recordHistorySession, pushToast]);

  const handleResetPipeline = useCallback(() => {
    setPipelineSteps(DEFAULT_PIPELINE_STEPS);
    pushToast('Pipeline restored to default 4-step sequence.', 'info');
  }, [pushToast]);

  const handleDownloadHistorySession = useCallback(
    (session: HistorySession) => {
      if (session.csvSnapshot) {
        downloadCsvFile(session.fileName, session.csvSnapshot);
        pushToast(`Downloaded ${session.fileName}.`, 'success');
      } else {
        const fallbackCsv = serializeCsv(
          ['Session ID', 'File Name', 'Timestamp', 'Rows Processed', 'Duplicates Removed', 'Nulls Resolved', 'Operations', 'Status'],
          [
            [
              session.id,
              session.fileName,
              session.timestamp,
              String(session.rowsProcessed),
              String(session.duplicatesRemoved),
              String(session.nullsResolved),
              session.operationsSummary,
              session.status,
            ],
          ]
        );
        downloadCsvFile(`${session.fileName.replace(/\.csv$/i, '')}_summary.csv`, fallbackCsv);
        pushToast(`Downloaded audit summary for ${session.fileName}.`, 'info');
      }
    },
    [pushToast]
  );

  const handleClearHistory = useCallback(() => {
    setHistorySessions([]);
    pushToast('Audit history cleared.', 'info');
  }, [pushToast]);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <TopNav
        activeView={activeView}
        onNavigate={setActiveView}
        onImportFile={handleImportFile}
      />

      <main className="flex-1 w-full pt-16 bg-surface">
        {activeView === 'editor' && (
          <EditorView
            dataset={dataset}
            analysis={analysis}
            statusMessage={statusMessage}
            onImportFile={handleImportFile}
            onLoadSample={handleLoadSample}
            onRemoveDuplicates={handleRemoveDuplicates}
            onHandleMissing={handleHandleMissing}
            onTrimWhitespace={handleTrimWhitespace}
            onNormalizeHeaders={handleNormalizeHeaders}
            onResetDataset={handleResetDataset}
            onExportCsv={handleExportCsv}
            onUpdateCell={handleUpdateCell}
          />
        )}

        {activeView === 'transformations' && (
          <TransformationsView
            dataset={dataset}
            analysis={analysis}
            steps={pipelineSteps}
            onSetSteps={setPipelineSteps}
            onRunPipeline={handleRunPipeline}
            onResetPipeline={handleResetPipeline}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            sessions={historySessions}
            onClearHistory={handleClearHistory}
            onDownloadSession={handleDownloadHistorySession}
          />
        )}
      </main>

      <footer className="w-full bg-surface-container-low border-t border-outline-variant/20 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center text-on-surface-variant text-[12px]">
          © 2026 DataCleanse. High-performance browser-based CSV toolkit.
        </div>
      </footer>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto bg-surface-container-high border border-outline-variant/40 text-on-surface px-4 py-3 rounded-xl shadow-xl flex items-start justify-between gap-3 text-[13px]"
            >
              <div className="flex items-start gap-2.5">
                {toast.tone === 'success' && (
                  <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                )}
                {toast.tone === 'warning' && (
                  <AlertTriangle className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
                )}
                {toast.tone === 'error' && (
                  <AlertTriangle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                )}
                {toast.tone === 'info' && (
                  <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                )}
                <span className="leading-snug">{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-on-surface-variant hover:text-on-surface shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
