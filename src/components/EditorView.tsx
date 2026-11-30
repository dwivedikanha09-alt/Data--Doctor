import React, { useMemo, useState } from 'react';
import {
  AlignLeft,
  AlertTriangle,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  FileUp,
  Filter,
  FlaskConical,
  FolderOpen,
  Heading,
  LayoutGrid,
  RotateCcw,
  Rows3,
  Search,
  Zap,
} from 'lucide-react';
import { DatasetAnalysis, DatasetState } from '../types/datacleanse';
import { isMissingValue } from '../utils/csvEngine';

interface EditorViewProps {
  dataset: DatasetState;
  analysis: DatasetAnalysis;
  statusMessage: string;
  onImportFile: (file: File) => void;
  onLoadSample: () => void;
  onRemoveDuplicates: () => void;
  onHandleMissing: (strategy: 'impute' | 'drop') => void;
  onTrimWhitespace: () => void;
  onNormalizeHeaders: () => void;
  onResetDataset: () => void;
  onExportCsv: () => void;
  onUpdateCell: (rowIndex: number, colIndex: number, value: string) => void;
}

const ROWS_PER_PAGE = 50;

export const EditorView: React.FC<EditorViewProps> = ({
  dataset,
  analysis,
  statusMessage,
  onImportFile,
  onLoadSample,
  onRemoveDuplicates,
  onHandleMissing,
  onTrimWhitespace,
  onNormalizeHeaders,
  onResetDataset,
  onExportCsv,
  onUpdateCell,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [rowFilter, setRowFilter] = useState<'all' | 'issues'>('all');
  const [missingStrategy, setMissingStrategy] = useState<'impute' | 'drop'>('impute');
  const [currentPage, setCurrentPage] = useState(1);
  const [editingCell, setEditingCell] = useState<{ row: number; col: number } | null>(null);
  const [editValue, setEditValue] = useState('');

  const filteredIndexedRows = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return dataset.rows
      .map((row, idx) => ({ row, originalIndex: idx }))
      .filter(({ row, originalIndex }) => {
        if (rowFilter === 'issues') {
          const isDup = analysis.duplicateRowIndices.has(originalIndex);
          const hasMissing = row.some((_, cIdx) =>
            analysis.missingCells.has(`${originalIndex}:${cIdx}`)
          );
          if (!isDup && !hasMissing) return false;
        }
        if (!query) return true;
        return row.some((cell) => (cell ?? '').toLowerCase().includes(query));
      });
  }, [dataset.rows, searchTerm, rowFilter, analysis]);

  const totalPages = Math.max(1, Math.ceil(filteredIndexedRows.length / ROWS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * ROWS_PER_PAGE;
    return filteredIndexedRows.slice(start, start + ROWS_PER_PAGE);
  }, [filteredIndexedRows, safePage]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onImportFile(file);
      setCurrentPage(1);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
      setCurrentPage(1);
      e.target.value = '';
    }
  };

  const startCellEdit = (rowIndex: number, colIndex: number, currentVal: string) => {
    setEditingCell({ row: rowIndex, col: colIndex });
    setEditValue(currentVal);
  };

  const commitCellEdit = () => {
    if (editingCell) {
      onUpdateCell(editingCell.row, editingCell.col, editValue);
      setEditingCell(null);
    }
  };

  const duplicateBarPct = Math.min(100, Math.round((analysis.duplicateCount / Math.max(1, analysis.totalRows)) * 200));
  const missingBarPct = Math.min(
    100,
    Math.round(
      (analysis.missingCellCount / Math.max(1, analysis.totalRows * Math.max(1, dataset.headers.length))) *
        300
    )
  );

  return (
    <div className="flex flex-col w-full min-h-[calc(100vh-4rem)] text-on-surface">
      {/* Top Workspace Intro */}
      <div className="w-full bg-surface-container-low border-b border-outline-variant/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-secondary">
              <Zap className="w-4 h-4 shrink-0" />
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider">
                Client-Side Engine Active
              </span>
            </div>
            <h1 className="text-[26px] sm:text-[28px] leading-[1.25] font-semibold tracking-tight text-on-surface">
              CSV Data Sanitization &amp; Transformation Studio
            </h1>
            <p className="text-[13px] leading-5 text-on-surface-variant max-w-2xl">
              Import raw tabular files, inspect structural anomalies, execute batch cleaning pipelines, and export production-ready datasets entirely in your browser with zero latency.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => {
                onLoadSample();
                setCurrentPage(1);
                setSearchTerm('');
              }}
              className="px-4 py-2 rounded-xl bg-surface-container-high text-on-surface hover:bg-surface-bright transition-colors text-[13px] font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <FlaskConical className="w-4 h-4 text-tertiary" />
              <span>Load Sample Messy Dataset</span>
            </button>

            <button
              type="button"
              onClick={onExportCsv}
              disabled={dataset.rows.length === 0}
              className={`px-4 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-semibold transition-opacity flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                dataset.rows.length === 0
                  ? 'opacity-50 cursor-not-allowed'
                  : 'hover:opacity-90'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>Download Cleaned CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex flex-col gap-8">
        {/* Upload Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`w-full rounded-xl p-8 text-center flex flex-col items-center justify-center gap-4 transition-all border ${
            isDragging
              ? 'bg-surface-container-high border-primary ring-2 ring-primary/40'
              : 'bg-surface-container border-outline-variant/25'
          }`}
        >
          <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center text-primary">
            <FileUp className="w-7 h-7" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-[20px] font-semibold tracking-tight text-on-surface">
              Drag and Drop your CSV file here
            </h2>
            <p className="text-[13px] text-on-surface-variant">
              Supports standard CSV, TSV, and delimited text files up to 50MB. Processed securely in local memory.
            </p>
          </div>
          <label className="px-6 py-2 rounded-xl bg-secondary-container text-on-secondary-container text-[13px] font-semibold hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-2 whitespace-nowrap">
            <FolderOpen className="w-4 h-4" />
            <span>Browse Files</span>
            <input
              type="file"
              accept=".csv,.txt,.tsv"
              className="hidden"
              onChange={handleFileInput}
            />
          </label>
        </div>

        {/* Stats Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface-container border border-outline-variant/20 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-on-surface-variant font-medium">Total Rows</span>
              <Rows3 className="w-5 h-5 text-secondary" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[28px] leading-9 font-semibold text-on-surface tabular-nums font-mono">
                {analysis.totalRows.toLocaleString()}
              </span>
              <span className="font-mono text-[11px] text-secondary tabular-nums">
                {analysis.duplicateCount > 0
                  ? `${analysis.duplicateCount} duplicate${analysis.duplicateCount === 1 ? '' : 's'}`
                  : 'All unique'}
              </span>
            </div>
            <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden">
              <div className="bg-secondary h-full w-full" />
            </div>
          </div>

          <div className="bg-surface-container border border-outline-variant/20 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-on-surface-variant font-medium">Duplicate Rows</span>
              <Copy className="w-5 h-5 text-error" />
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-[28px] leading-9 font-semibold tabular-nums font-mono ${
                  analysis.duplicateCount > 0 ? 'text-error' : 'text-secondary'
                }`}
              >
                {analysis.duplicateCount.toLocaleString()}
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant">
                {analysis.duplicateCount > 0 ? 'Needs removal' : 'Resolved'}
              </span>
            </div>
            <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden">
              <div
                className="bg-error h-full transition-all duration-300"
                style={{ width: `${analysis.duplicateCount === 0 ? 0 : Math.max(8, duplicateBarPct)}%` }}
              />
            </div>
          </div>

          <div className="bg-surface-container border border-outline-variant/20 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-on-surface-variant font-medium">Missing Values</span>
              <AlertTriangle className="w-5 h-5 text-tertiary" />
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-[28px] leading-9 font-semibold tabular-nums font-mono ${
                  analysis.missingCellCount > 0 ? 'text-tertiary' : 'text-secondary'
                }`}
              >
                {analysis.missingCellCount.toLocaleString()}
              </span>
              <span className="font-mono text-[11px] text-tertiary-fixed-dim">
                {analysis.missingCellCount > 0 ? 'Null cells detected' : 'Zero nulls'}
              </span>
            </div>
            <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden">
              <div
                className="bg-tertiary h-full transition-all duration-300"
                style={{ width: `${analysis.missingCellCount === 0 ? 0 : Math.max(8, missingBarPct)}%` }}
              />
            </div>
          </div>

          <div className="bg-surface-container border border-outline-variant/20 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-on-surface-variant font-medium">Data Quality Score</span>
              <BadgeCheck className="w-5 h-5 text-primary-fixed-dim" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[28px] leading-9 font-semibold text-primary tabular-nums font-mono">
                {analysis.qualityScore}%
              </span>
              <span className="font-mono text-[11px] text-secondary">{analysis.qualityLabel}</span>
            </div>
            <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden">
              <div
                className="bg-primary h-full transition-all duration-500"
                style={{ width: `${analysis.qualityScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* Workspace Split */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Cleaning Pipeline Sidebar */}
          <aside className="lg:col-span-1 bg-surface-container border border-outline-variant/20 rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-on-surface">Cleaning Pipeline</h3>
              <span className="font-mono text-[11px] text-outline">4 Operations</span>
            </div>
            <p className="text-[12px] leading-4 text-on-surface-variant">
              Apply deterministic transformations to sanitize dataset anomalies.
            </p>

            <div className="flex flex-col gap-2.5 mt-1">
              <button
                type="button"
                onClick={onRemoveDuplicates}
                disabled={analysis.duplicateCount === 0}
                className="w-full text-left px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-bright disabled:opacity-50 disabled:cursor-not-allowed text-on-surface text-[13px] font-semibold transition-colors flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Filter className="w-4 h-4 text-secondary shrink-0" />
                  <span className="truncate">Remove Duplicates</span>
                </span>
                <span className="font-mono text-[11px] text-secondary tabular-nums shrink-0">
                  {analysis.duplicateCount}
                </span>
              </button>

              <div className="flex flex-col gap-1.5 bg-surface-container-low/70 p-2 rounded-xl border border-outline-variant/15">
                <button
                  type="button"
                  onClick={() => onHandleMissing(missingStrategy)}
                  disabled={analysis.missingCellCount === 0}
                  className="w-full text-left px-3 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright disabled:opacity-50 disabled:cursor-not-allowed text-on-surface text-[13px] font-semibold transition-colors flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Eraser className="w-4 h-4 text-tertiary shrink-0" />
                    <span className="truncate">Handle Missing Values</span>
                  </span>
                  <span className="font-mono text-[11px] text-tertiary tabular-nums shrink-0">
                    {analysis.missingCellCount}
                  </span>
                </button>
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-surface rounded-lg">
                  <button
                    type="button"
                    onClick={() => setMissingStrategy('impute')}
                    className={`py-1 px-2 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                      missingStrategy === 'impute'
                        ? 'bg-surface-container-high text-on-surface'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Impute Defaults
                  </button>
                  <button
                    type="button"
                    onClick={() => setMissingStrategy('drop')}
                    className={`py-1 px-2 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                      missingStrategy === 'drop'
                        ? 'bg-surface-container-high text-on-surface'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Drop Rows
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={onTrimWhitespace}
                disabled={analysis.untrimmedCount === 0}
                className="w-full text-left px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-bright disabled:opacity-50 disabled:cursor-not-allowed text-on-surface text-[13px] font-semibold transition-colors flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <AlignLeft className="w-4 h-4 text-primary shrink-0" />
                  <span className="truncate">Trim Whitespace</span>
                </span>
                <span className="font-mono text-[11px] text-primary tabular-nums shrink-0">
                  {analysis.untrimmedCount > 0 ? analysis.untrimmedCount : 'Clean'}
                </span>
              </button>

              <button
                type="button"
                onClick={onNormalizeHeaders}
                disabled={analysis.nonSnakeHeadersCount === 0}
                className="w-full text-left px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-bright disabled:opacity-50 disabled:cursor-not-allowed text-on-surface text-[13px] font-semibold transition-colors flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Heading className="w-4 h-4 text-secondary shrink-0" />
                  <span className="truncate">Normalize Headers</span>
                </span>
                <span className="font-mono text-[11px] text-secondary shrink-0">
                  {analysis.nonSnakeHeadersCount > 0 ? 'Snake' : 'Done'}
                </span>
              </button>
            </div>

            <div className="border-t border-outline-variant/25 pt-4 mt-1 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetDataset();
                  setCurrentPage(1);
                }}
                disabled={!dataset.isDirty}
                className="w-full py-2.5 rounded-xl bg-error-container/25 text-error hover:bg-error-container/40 disabled:opacity-45 disabled:cursor-not-allowed text-[13px] font-semibold transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Dataset</span>
              </button>
            </div>
          </aside>

          {/* Data Preview Table Container */}
          <div className="lg:col-span-3 bg-surface-container border border-outline-variant/20 rounded-xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 bg-surface-container-high flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <LayoutGrid className="w-5 h-5 text-secondary shrink-0" />
                <h3 className="text-[16px] font-semibold text-on-surface truncate">
                  Data Preview ({dataset.fileName})
                </h3>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center bg-surface p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setRowFilter('all');
                      setCurrentPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                      rowFilter === 'all'
                        ? 'bg-surface-container-high text-on-surface'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    All Rows
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRowFilter('issues');
                      setCurrentPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                      rowFilter === 'issues'
                        ? 'bg-surface-container-high text-on-surface'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Issues Only
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Filter rows..."
                    aria-label="Filter table rows"
                    className="bg-surface text-on-surface text-[13px] rounded-xl pl-9 pr-3 py-1.5 w-44 sm:w-56 placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <span className="font-mono text-[11px] text-on-surface-variant tabular-nums whitespace-nowrap">
                  Showing {pagedRows.length} of {filteredIndexedRows.length.toLocaleString()} rows
                </span>
              </div>
            </div>

            {/* Table Wrapper */}
            <div className="overflow-x-auto max-h-[500px] data-scroll">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-surface-container-low text-on-surface-variant font-mono text-[11px] uppercase tracking-wider border-b border-outline-variant/20">
                  <tr>
                    <th className="py-2.5 px-3 w-12 text-center text-outline">#</th>
                    {dataset.headers.map((header, hIdx) => (
                      <th key={`${header}-${hIdx}`} className="py-2.5 px-4 whitespace-nowrap">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="font-mono text-[12px] divide-y divide-outline-variant/15">
                  {pagedRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={Math.max(2, dataset.headers.length + 1)}
                        className="py-12 px-4 text-center text-on-surface-variant font-sans text-[13px]"
                      >
                        {dataset.rows.length === 0
                          ? 'Dataset is empty. Upload a CSV file or load the sample dataset.'
                          : rowFilter === 'issues'
                          ? 'No duplicate or missing value anomalies found in this dataset.'
                          : 'No rows match your search filter.'}
                      </td>
                    </tr>
                  ) : (
                    pagedRows.map(({ row, originalIndex }) => {
                      const isDup = analysis.duplicateRowIndices.has(originalIndex);
                      return (
                        <tr
                          key={originalIndex}
                          className={`transition-colors ${
                            isDup
                              ? 'bg-error-container/15 hover:bg-error-container/25'
                              : 'hover:bg-surface-container-high/50'
                          }`}
                        >
                          <td className="py-2.5 px-3 text-center text-outline tabular-nums">
                            {originalIndex + 1}
                          </td>
                          {dataset.headers.map((_, colIdx) => {
                            const cellVal = row[colIdx] ?? '';
                            const missing = isMissingValue(cellVal);
                            const isNullLiteral = cellVal.trim().toUpperCase() === 'NULL';
                            const hasLeadingOrTrailingSpace =
                              !missing && cellVal !== cellVal.trim();
                            const isEditing =
                              editingCell?.row === originalIndex &&
                              editingCell?.col === colIdx;

                            return (
                              <td
                                key={colIdx}
                                onDoubleClick={() => startCellEdit(originalIndex, colIdx, cellVal)}
                                title="Double-click to edit cell"
                                className={`py-2.5 px-4 whitespace-nowrap tabular-nums ${
                                  missing
                                    ? 'bg-error/15 text-error font-semibold'
                                    : hasLeadingOrTrailingSpace
                                    ? 'text-tertiary'
                                    : colIdx === 0
                                    ? 'text-on-surface-variant'
                                    : 'text-on-surface'
                                }`}
                              >
                                {isEditing ? (
                                  <input
                                    type="text"
                                    autoFocus
                                    value={editValue}
                                    onChange={(e) => setEditValue(e.target.value)}
                                    onBlur={commitCellEdit}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') commitCellEdit();
                                      if (e.key === 'Escape') setEditingCell(null);
                                    }}
                                    className="bg-surface-container-lowest text-on-surface px-2 py-0.5 rounded border border-primary outline-none w-full min-w-[100px]"
                                  />
                                ) : missing ? (
                                  isNullLiteral ? '[NULL]' : '[MISSING]'
                                ) : (
                                  cellVal
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Status & Pagination */}
            <div className="px-5 py-3 bg-surface-container-low border-t border-outline-variant/20 flex items-center justify-between gap-4 flex-wrap text-[12px] text-on-surface-variant">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-on-surface font-medium truncate">{statusMessage}</span>
                <span className="text-outline hidden sm:inline">·</span>
                <span className="text-outline hidden sm:inline font-mono text-[11px]">
                  Double-click any cell to edit
                </span>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                {totalPages > 1 && (
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="p-1 rounded bg-surface-container-high text-on-surface disabled:opacity-40"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="tabular-nums px-1">
                      Page {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="p-1 rounded bg-surface-container-high text-on-surface disabled:opacity-40"
                      aria-label="Next page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span>
                    Delimiter: {dataset.delimiter === '\t' ? 'Tab' : `${dataset.delimiter} (Comma)`}
                  </span>
                  <span>Encoding: {dataset.encoding}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
