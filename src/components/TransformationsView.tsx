import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Calendar,
  CreditCard,
  Eye,
  ListOrdered,
  Play,
  PlusCircle,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  DatasetAnalysis,
  DatasetState,
  OperationType,
  PipelinePreset,
  PipelineStep,
} from '../types/datacleanse';
import {
  applyPipeline,
  formatStepSummary,
  getStepTitle,
  isMissingValue,
  PIPELINE_PRESETS,
} from '../utils/csvEngine';

interface TransformationsViewProps {
  dataset: DatasetState;
  analysis: DatasetAnalysis;
  steps: PipelineStep[];
  onSetSteps: React.Dispatch<React.SetStateAction<PipelineStep[]>>;
  onRunPipeline: () => void;
  onResetPipeline: () => void;
}

export const TransformationsView: React.FC<TransformationsViewProps> = ({
  dataset,
  analysis,
  steps,
  onSetSteps,
  onRunPipeline,
  onResetPipeline,
}) => {
  const [selectedColumn, setSelectedColumn] = useState<string>(dataset.headers[0] || '');
  const [opType, setOpType] = useState<OperationType>('regex');

  // Dynamic operation parameters
  const [regexPattern, setRegexPattern] = useState('[^a-zA-Z0-9@._-]');
  const [regexReplacement, setRegexReplacement] = useState('');
  const [dateFormat, setDateFormat] = useState<'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD-MM-YYYY'>('YYYY-MM-DD');
  const [caseMode, setCaseMode] = useState<'capitalize' | 'upper' | 'lower' | 'trim'>('capitalize');
  const [formula, setFormula] = useState('round(val, 2)');
  const [zScore, setZScore] = useState('3.0');

  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);

  // Keep selectedColumn valid when dataset headers change
  useEffect(() => {
    if (dataset.headers.length > 0 && !dataset.headers.includes(selectedColumn)) {
      const emailCol = dataset.headers.find((h) => h.toLowerCase().includes('email'));
      setSelectedColumn(emailCol || dataset.headers[0]);
    }
  }, [dataset.headers, selectedColumn]);

  const handleAddOperation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedColumn) return;

    const newStep: PipelineStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: opType,
      column: selectedColumn,
      params:
        opType === 'regex'
          ? { pattern: regexPattern, replacement: regexReplacement }
          : opType === 'date'
          ? { dateFormat }
          : opType === 'case'
          ? { caseMode }
          : opType === 'formula'
          ? { formula }
          : { zScore: Math.max(0.5, parseFloat(zScore) || 3.0) },
    };

    onSetSteps((prev) => [...prev, newStep]);
  };

  const moveStep = (index: number, direction: 'up' | 'down') => {
    onSetSteps((prev) => {
      const target = direction === 'up' ? index - 1 : index + 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeStep = (id: string) => {
    onSetSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const applyPresetRecipe = (preset: PipelinePreset) => {
    const mappedSteps: PipelineStep[] = preset.steps.map((s, idx) => {
      // Match preset column to active dataset column if exact match missing
      let matchedColumn = s.column;
      if (!dataset.headers.includes(matchedColumn)) {
        const keyword = matchedColumn.toLowerCase().split(' ')[0];
        const fallback = dataset.headers.find((h) => h.toLowerCase().includes(keyword));
        matchedColumn = fallback || dataset.headers[0] || s.column;
      }
      return {
        ...s,
        id: `preset-${preset.id}-${idx}-${Date.now()}`,
        column: matchedColumn,
      };
    });
    onSetSteps(mappedSteps);
    setIsPresetModalOpen(false);
  };

  // Live non-destructive preview on dataset rows
  const livePreview = useMemo(() => {
    const result = applyPipeline(dataset.headers, dataset.rows, steps);
    return {
      rows: result.rows.slice(0, 5),
      modifiedCellsCount: result.modifiedCellsCount,
      removedRowsCount: result.removedRowsCount,
      warnings: result.warnings,
    };
  }, [dataset.headers, dataset.rows, steps]);

  const quickPresets = PIPELINE_PRESETS.slice(0, 3);

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 gap-8">
      {/* Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-primary font-mono text-[11px] uppercase tracking-wider">
            <Zap className="w-4 h-4" />
            <span>Data Transformation Engine</span>
          </div>
          <h1 className="text-[28px] leading-9 font-semibold tracking-tight text-on-surface">
            Pipeline &amp; Recipe Manager
          </h1>
          <p className="text-[13px] leading-5 text-on-surface-variant max-w-xl">
            Construct, test, and deploy deterministic cleaning pipelines against{' '}
            <span className="text-on-surface font-medium">{dataset.fileName}</span>. Chain multiple operations with live row preview.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setIsPresetModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-surface-container-high text-on-surface text-[13px] font-semibold hover:bg-surface-bright transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <BookOpen className="w-4 h-4" />
            <span>Preset Library</span>
          </button>
          <button
            type="button"
            onClick={onRunPipeline}
            disabled={steps.length === 0 || dataset.rows.length === 0}
            className="px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-[13px] font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Play className="w-4 h-4" />
            <span>Run Pipeline ({steps.length} Ops)</span>
          </button>
        </div>
      </div>

      {/* Bento Grid: Preset Quick Triggers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {quickPresets.map((preset) => {
          const IconComponent =
            preset.id === 'customer'
              ? Users
              : preset.id === 'financial'
              ? CreditCard
              : Calendar;
          const iconBg =
            preset.tone === 'secondary'
              ? 'bg-secondary-container text-on-secondary-container'
              : preset.tone === 'tertiary'
              ? 'bg-tertiary-container text-on-tertiary-container'
              : 'bg-surface-container-highest text-on-surface';

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPresetRecipe(preset)}
              className="text-left bg-surface-container hover:bg-surface-container-high border border-outline-variant/20 transition-colors p-6 rounded-xl flex flex-col justify-between gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-center justify-between w-full">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
                  <IconComponent className="w-5 h-5" />
                </div>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {preset.badge} · {preset.steps.length} ops
                </span>
              </div>
              <div>
                <h3 className="text-[16px] font-semibold text-on-surface group-hover:text-primary transition-colors">
                  {preset.name}
                </h3>
                <p className="text-[12px] leading-4 text-on-surface-variant mt-1">
                  {preset.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Pipeline Sequence */}
        <div className="lg:col-span-7 bg-surface-container border border-outline-variant/20 rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20">
            <div className="flex items-center gap-2.5">
              <ListOrdered className="w-5 h-5 text-primary" />
              <h2 className="text-[16px] font-semibold text-on-surface">
                Active Pipeline Sequence
              </h2>
            </div>
            <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
              {steps.length} {steps.length === 1 ? 'step' : 'steps'} active
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {steps.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-xl bg-surface-container-low border border-dashed border-outline-variant/30">
                <p className="text-[13px] text-on-surface-variant">
                  No transformation operations queued. Add an operation on the right or load a preset above.
                </p>
              </div>
            ) : (
              steps.map((step, index) => (
                <div
                  key={step.id}
                  className="bg-surface-container-low p-4 rounded-xl flex items-center justify-between gap-4 hover:bg-surface-container-high transition-colors group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center font-mono text-on-surface-variant text-[12px] tabular-nums shrink-0">
                      {index + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[14px] font-semibold text-on-surface">
                          {getStepTitle(step.type)}
                        </span>
                        <span className="font-mono text-[11px] text-secondary">
                          col: {step.column}
                        </span>
                      </div>
                      <p className="text-[12px] text-on-surface-variant truncate mt-0.5 font-mono">
                        {formatStepSummary(step)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveStep(index, 'up')}
                      disabled={index === 0}
                      aria-label={`Move step ${index + 1} up`}
                      className="p-1.5 rounded hover:bg-surface text-on-surface-variant hover:text-on-surface disabled:opacity-30 transition-colors"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStep(index, 'down')}
                      disabled={index === steps.length - 1}
                      aria-label={`Move step ${index + 1} down`}
                      className="p-1.5 rounded hover:bg-surface text-on-surface-variant hover:text-on-surface disabled:opacity-30 transition-colors"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStep(step.id)}
                      aria-label={`Remove step ${index + 1}`}
                      className="p-1.5 rounded hover:bg-surface text-error hover:text-on-error-container transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-2 pt-4 border-t border-outline-variant/20 flex items-center justify-between gap-4 text-[12px] text-on-surface-variant flex-wrap">
            <span className="font-mono tabular-nums">
              Preview impact: {livePreview.modifiedCellsCount} cells modified · {livePreview.removedRowsCount} rows filtered
            </span>
            <button
              type="button"
              onClick={onResetPipeline}
              className="text-error hover:underline flex items-center gap-1.5 font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Pipeline</span>
            </button>
          </div>
        </div>

        {/* Right: Recipe Builder / Configuration Form */}
        <div className="lg:col-span-5 bg-surface-container border border-outline-variant/20 rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="w-5 h-5 text-primary" />
              <h2 className="text-[16px] font-semibold text-on-surface">
                Add / Configure Operation
              </h2>
            </div>
          </div>

          <form onSubmit={handleAddOperation} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="op-field" className="text-[12px] font-semibold text-on-surface-variant">
                Target Column
              </label>
              <select
                id="op-field"
                value={selectedColumn}
                onChange={(e) => setSelectedColumn(e.target.value)}
                className="bg-surface-container-low text-on-surface text-[13px] rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
              >
                {analysis.columnMeta.map((col) => (
                  <option key={`${col.name}-${col.index}`} value={col.name}>
                    {col.name} ({col.inferredType})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="op-type" className="text-[12px] font-semibold text-on-surface-variant">
                Operation Type
              </label>
              <select
                id="op-type"
                value={opType}
                onChange={(e) => setOpType(e.target.value as OperationType)}
                className="bg-surface-container-low text-on-surface text-[13px] rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
              >
                <option value="regex">Regex Replacement</option>
                <option value="date">Date Formatting</option>
                <option value="case">Case Conversion</option>
                <option value="formula">Custom Formula</option>
                <option value="outlier">Outlier Removal</option>
              </select>
            </div>

            {/* Dynamic Arguments */}
            <div className="flex flex-col gap-3 p-4 bg-surface-container-low rounded-xl border border-outline-variant/15">
              {opType === 'regex' && (
                <>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="arg-pattern" className="text-[12px] text-on-surface-variant">
                      Regex Pattern
                    </label>
                    <input
                      id="arg-pattern"
                      type="text"
                      value={regexPattern}
                      onChange={(e) => setRegexPattern(e.target.value)}
                      className="bg-surface text-on-surface text-[13px] font-mono rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="arg-replacement" className="text-[12px] text-on-surface-variant">
                      Replacement String
                    </label>
                    <input
                      id="arg-replacement"
                      type="text"
                      value={regexReplacement}
                      onChange={(e) => setRegexReplacement(e.target.value)}
                      placeholder='Leave empty to strip matches'
                      className="bg-surface text-on-surface text-[13px] font-mono rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                    />
                  </div>
                </>
              )}

              {opType === 'date' && (
                <div className="flex flex-col gap-1">
                  <label htmlFor="arg-date-format" className="text-[12px] text-on-surface-variant">
                    Target Format
                  </label>
                  <select
                    id="arg-date-format"
                    value={dateFormat}
                    onChange={(e) =>
                      setDateFormat(e.target.value as 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD-MM-YYYY')
                    }
                    className="bg-surface text-on-surface text-[13px] rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  >
                    <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
                    <option value="DD-MM-YYYY">DD-MM-YYYY (EU)</option>
                  </select>
                </div>
              )}

              {opType === 'case' && (
                <div className="flex flex-col gap-1">
                  <label htmlFor="arg-case-mode" className="text-[12px] text-on-surface-variant">
                    Transformation Mode
                  </label>
                  <select
                    id="arg-case-mode"
                    value={caseMode}
                    onChange={(e) =>
                      setCaseMode(e.target.value as 'capitalize' | 'upper' | 'lower' | 'trim')
                    }
                    className="bg-surface text-on-surface text-[13px] rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  >
                    <option value="capitalize">Capitalize First Letter</option>
                    <option value="upper">UPPERCASE</option>
                    <option value="lower">lowercase</option>
                    <option value="trim">Trim Whitespace</option>
                  </select>
                </div>
              )}

              {opType === 'formula' && (
                <div className="flex flex-col gap-1">
                  <label htmlFor="arg-formula" className="text-[12px] text-on-surface-variant">
                    Expression (supports round(val, 2), strip_currency, val * 1.1)
                  </label>
                  <input
                    id="arg-formula"
                    type="text"
                    value={formula}
                    onChange={(e) => setFormula(e.target.value)}
                    className="bg-surface text-on-surface text-[13px] font-mono rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                </div>
              )}

              {opType === 'outlier' && (
                <div className="flex flex-col gap-1">
                  <label htmlFor="arg-zscore" className="text-[12px] text-on-surface-variant">
                    Threshold (Z-Score)
                  </label>
                  <input
                    id="arg-zscore"
                    type="number"
                    step="0.1"
                    min="0.5"
                    value={zScore}
                    onChange={(e) => setZScore(e.target.value)}
                    className="bg-surface text-on-surface text-[13px] font-mono rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold text-[13px] hover:opacity-90 transition-opacity flex items-center justify-center gap-2 mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Append Operation to Pipeline</span>
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Section: Live Transformation Preview Grid */}
      <div className="bg-surface-container border border-outline-variant/20 rounded-xl p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20 flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <Eye className="w-5 h-5 text-primary" />
            <h2 className="text-[16px] font-semibold text-on-surface">
              Sample Output Preview (First 5 Rows)
            </h2>
          </div>
          <div className="flex items-center gap-3 text-[12px] text-on-surface-variant">
            {livePreview.warnings.length > 0 ? (
              <span className="text-tertiary font-medium">{livePreview.warnings[0]}</span>
            ) : (
              <span>
                Status: <span className="text-secondary font-semibold">Live Dry-Run Ready</span>
              </span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto data-scroll">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-mono text-[11px] uppercase tracking-wider">
                {dataset.headers.map((header, idx) => (
                  <th key={`${header}-${idx}`} className="p-2.5 font-medium whitespace-nowrap">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 font-mono text-[12px] text-on-surface">
              {livePreview.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-surface-container-high/60 transition-colors">
                  {dataset.headers.map((_, cIdx) => {
                    const transformedVal = row[cIdx] ?? '';
                    const originalVal = dataset.rows[rIdx]?.[cIdx] ?? '';
                    const wasChanged = transformedVal !== originalVal;
                    const missing = isMissingValue(transformedVal);

                    return (
                      <td
                        key={cIdx}
                        className={`p-2.5 whitespace-nowrap tabular-nums ${
                          missing
                            ? 'text-error'
                            : wasChanged
                            ? 'text-primary font-medium'
                            : cIdx === 0
                            ? 'text-on-surface-variant'
                            : 'text-on-surface'
                        }`}
                      >
                        {missing ? '[MISSING]' : transformedVal}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preset Library Modal */}
      {isPresetModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preset-modal-title"
        >
          <div className="bg-surface-container-low border border-outline-variant/30 max-w-2xl w-full p-6 rounded-xl shadow-2xl flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 id="preset-modal-title" className="text-[20px] font-semibold text-on-surface">
                  Pipeline Preset Library
                </h3>
                <p className="text-[13px] text-on-surface-variant mt-0.5">
                  Select a curated recipe to populate your active transformation pipeline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPresetModalOpen(false)}
                className="p-2 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors"
                aria-label="Close preset library"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PIPELINE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPresetRecipe(preset)}
                  className="text-left p-4 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/20 transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[15px] font-semibold text-on-surface">{preset.name}</span>
                    <span className="font-mono text-[11px] text-primary">
                      {preset.steps.length} ops
                    </span>
                  </div>
                  <p className="text-[12px] text-on-surface-variant">{preset.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
