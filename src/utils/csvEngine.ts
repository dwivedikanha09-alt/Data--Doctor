import {
  ColumnMeta,
  ColumnType,
  DatasetAnalysis,
  DatasetState,
  HistorySession,
  PipelinePreset,
  PipelineStep,
} from '../types/datacleanse';

export const SAMPLE_DATASET: DatasetState = {
  fileName: 'Messy_Sample.csv',
  headers: ['ID', 'Customer Name', 'Email Address', 'Signup Date', 'Status', 'Revenue ($)'],
  rows: [
    [' 101 ', 'John Smith', 'john.smith@example.com', '2023-01-15', 'Active ', '1200.50'],
    ['102', 'Jane Doe', '', '2023-02-20', 'Inactive', '450.00'],
    ['103', '  Bob Johnson', 'bob.j@example.com', '2023-01-15', 'Active', 'NULL'],
    ['101', 'John Smith', 'john.smith@example.com', '2023-01-15', 'Active', '1200.50'],
    ['104', 'Alice Brown', 'alice.b@domain.com', '2023/03/10', 'Pending', '$890.25'],
    ['105', '', 'charlie@example.com', '2023-04-05', 'Active', '300.00'],
    ['106', 'Diana Prince', 'diana@themyscira.gov', '05-12-2023', 'Active ', '$2,400.00'],
    ['107', '  Evan Wright', '', '2023-06-01', 'Inactive', '150.75'],
    ['102', 'Jane Doe', '', '2023-02-20', 'Inactive', '450.00'],
    ['108', 'Fiona Gallagher', 'fiona@gallagher.net', '2023-07-19', 'Active', '950.00'],
    ['109', 'marcus vance', 'marcus.v@@corp.io', '2023/08/22', ' active', '1120.00'],
    ['110', 'Elena Rostova ', 'elena.r@global.org', '2023-09-03', 'Pending', 'NULL'],
    ['111', 'Liam OConnor', 'liam.oc@mail.net', '2023-10-11', 'Active', '49500.00'],
    ['112', '  Nadia Petrova', 'nadia@studio.dev', '2023-11-02', 'Inactive ', '675.40'],
  ],
  originalHeaders: ['ID', 'Customer Name', 'Email Address', 'Signup Date', 'Status', 'Revenue ($)'],
  originalRows: [
    [' 101 ', 'John Smith', 'john.smith@example.com', '2023-01-15', 'Active ', '1200.50'],
    ['102', 'Jane Doe', '', '2023-02-20', 'Inactive', '450.00'],
    ['103', '  Bob Johnson', 'bob.j@example.com', '2023-01-15', 'Active', 'NULL'],
    ['101', 'John Smith', 'john.smith@example.com', '2023-01-15', 'Active', '1200.50'],
    ['104', 'Alice Brown', 'alice.b@domain.com', '2023/03/10', 'Pending', '$890.25'],
    ['105', '', 'charlie@example.com', '2023-04-05', 'Active', '300.00'],
    ['106', 'Diana Prince', 'diana@themyscira.gov', '05-12-2023', 'Active ', '$2,400.00'],
    ['107', '  Evan Wright', '', '2023-06-01', 'Inactive', '150.75'],
    ['102', 'Jane Doe', '', '2023-02-20', 'Inactive', '450.00'],
    ['108', 'Fiona Gallagher', 'fiona@gallagher.net', '2023-07-19', 'Active', '950.00'],
    ['109', 'marcus vance', 'marcus.v@@corp.io', '2023/08/22', ' active', '1120.00'],
    ['110', 'Elena Rostova ', 'elena.r@global.org', '2023-09-03', 'Pending', 'NULL'],
    ['111', 'Liam OConnor', 'liam.oc@mail.net', '2023-10-11', 'Active', '49500.00'],
    ['112', '  Nadia Petrova', 'nadia@studio.dev', '2023-11-02', 'Inactive ', '675.40'],
  ],
  delimiter: ',',
  encoding: 'UTF-8',
  isDirty: false,
  lastModifiedAt: Date.now(),
};

export const DEFAULT_PIPELINE_STEPS: PipelineStep[] = [
  {
    id: 'step-1',
    type: 'regex',
    column: 'Email Address',
    params: { pattern: '[^a-zA-Z0-9@._-]', replacement: '' },
  },
  {
    id: 'step-2',
    type: 'date',
    column: 'Signup Date',
    params: { dateFormat: 'YYYY-MM-DD' },
  },
  {
    id: 'step-3',
    type: 'case',
    column: 'Customer Name',
    params: { caseMode: 'capitalize' },
  },
  {
    id: 'step-4',
    type: 'outlier',
    column: 'Revenue ($)',
    params: { zScore: 3.0 },
  },
];

export const PIPELINE_PRESETS: PipelinePreset[] = [
  {
    id: 'customer',
    name: 'Clean Customer Export',
    badge: 'Popular',
    tone: 'secondary',
    description: 'Trims whitespace, normalizes email characters, capitalizes names, and standardizes status text.',
    steps: [
      { type: 'case', column: 'Customer Name', params: { caseMode: 'trim' } },
      { type: 'case', column: 'Customer Name', params: { caseMode: 'capitalize' } },
      { type: 'regex', column: 'Email Address', params: { pattern: '[^a-zA-Z0-9@._-]', replacement: '' } },
      { type: 'case', column: 'Status', params: { caseMode: 'capitalize' } },
    ],
  },
  {
    id: 'financial',
    name: 'Financial Sanitize',
    badge: 'Strict',
    tone: 'tertiary',
    description: 'Removes currency symbols, formats numeric amounts cleanly, and filters statistical Z-Score outliers.',
    steps: [
      { type: 'regex', column: 'Revenue ($)', params: { pattern: '[$,\\s]', replacement: '' } },
      { type: 'formula', column: 'Revenue ($)', params: { formula: 'round(val, 2)' } },
      { type: 'outlier', column: 'Revenue ($)', params: { zScore: 2.5 } },
    ],
  },
  {
    id: 'dates',
    name: 'ISO Date Normalizer',
    badge: 'Standard',
    tone: 'neutral',
    description: 'Converts mixed slash and dash datetime formats to strict YYYY-MM-DD ISO 8601 strings.',
    steps: [
      { type: 'case', column: 'Signup Date', params: { caseMode: 'trim' } },
      { type: 'date', column: 'Signup Date', params: { dateFormat: 'YYYY-MM-DD' } },
    ],
  },
  {
    id: 'crm-dedup',
    name: 'CRM Contact Hygiene',
    badge: 'Workflow',
    tone: 'secondary',
    description: 'Standardizes lowercase email addresses, trims IDs, and normalizes customer names for CRM import.',
    steps: [
      { type: 'case', column: 'ID', params: { caseMode: 'trim' } },
      { type: 'case', column: 'Email Address', params: { caseMode: 'lower' } },
      { type: 'case', column: 'Customer Name', params: { caseMode: 'capitalize' } },
    ],
  },
];

export const INITIAL_HISTORY: HistorySession[] = [
  {
    id: '#CS-8921',
    fileName: 'q4_financials_final_v2.csv',
    timestamp: '2026-11-29 14:32:01',
    createdAt: Date.now() - 1000 * 60 * 60 * 3,
    rowsProcessed: 142500,
    duplicatesRemoved: 342,
    nullsResolved: 12,
    operationsSummary: 'Deduplicate, Impute Nulls, Normalize Currency',
    status: 'cleaned',
  },
  {
    id: '#CS-8920',
    fileName: 'user_signups_october.csv',
    timestamp: '2026-11-29 11:15:44',
    createdAt: Date.now() - 1000 * 60 * 60 * 6,
    rowsProcessed: 85210,
    duplicatesRemoved: 1050,
    nullsResolved: 45,
    operationsSummary: 'Trim Whitespace, Deduplicate, ISO Date',
    status: 'cleaned',
  },
  {
    id: '#CS-8919',
    fileName: 'inventory_master_list.csv',
    timestamp: '2026-11-27 18:04:12',
    createdAt: Date.now() - 1000 * 60 * 60 * 48,
    rowsProcessed: 1200450,
    duplicatesRemoved: 0,
    nullsResolved: 8412,
    operationsSummary: 'Impute Nulls, Snake Case Headers',
    status: 'warnings',
  },
  {
    id: '#CS-8918',
    fileName: 'marketing_campaign_q3.csv',
    timestamp: '2026-11-25 09:22:50',
    createdAt: Date.now() - 1000 * 60 * 60 * 96,
    rowsProcessed: 34100,
    duplicatesRemoved: 12,
    nullsResolved: 2,
    operationsSummary: 'Regex Email Clean, Capitalize Names',
    status: 'cleaned',
  },
  {
    id: '#CS-8917',
    fileName: 'product_catalog_export.csv',
    timestamp: '2026-11-18 16:45:00',
    createdAt: Date.now() - 1000 * 60 * 60 * 264,
    rowsProcessed: 512000,
    duplicatesRemoved: 450,
    nullsResolved: 0,
    operationsSummary: 'Deduplicate, Outlier Removal',
    status: 'cleaned',
  },
];

export function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/).find((line) => line.trim().length > 0) || '';
  const candidates = [',', ';', '\t', '|'];
  let best = ',';
  let maxCount = 0;

  for (const delim of candidates) {
    let inQuotes = false;
    let count = 0;
    for (let i = 0; i < firstLine.length; i++) {
      const ch = firstLine[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (!inQuotes && ch === delim) {
        count++;
      }
    }
    if (count > maxCount) {
      maxCount = count;
      best = delim;
    }
  }
  return best;
}

export function parseCsv(text: string): { headers: string[]; rows: string[][]; delimiter: string } {
  const cleanedText = text.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(cleanedText);
  const records: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleanedText.length; i++) {
    const ch = cleanedText[i];
    const next = cleanedText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField);
        records.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField);
        records.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    records.push(currentRow);
  }

  const nonEmptyRecords = records.filter((r) => !(r.length === 1 && r[0].trim() === ''));
  if (nonEmptyRecords.length === 0) {
    return { headers: [], rows: [], delimiter };
  }

  const rawHeaders = nonEmptyRecords[0].map((h, idx) => (h.trim() ? h.trim() : `column_${idx + 1}`));
  const colCount = rawHeaders.length;

  const rows = nonEmptyRecords.slice(1).map((row) => {
    const normalized = row.slice(0, colCount);
    while (normalized.length < colCount) {
      normalized.push('');
    }
    return normalized;
  });

  return { headers: rawHeaders, rows, delimiter };
}

export function serializeCsv(headers: string[], rows: string[][], delimiter = ','): string {
  const escapeField = (field: string): string => {
    const str = field ?? '';
    if (
      str.includes(delimiter) ||
      str.includes('"') ||
      str.includes('\n') ||
      str.includes('\r')
    ) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeField).join(delimiter),
    ...rows.map((row) => row.map(escapeField).join(delimiter)),
  ];
  return lines.join('\n');
}

export function isMissingValue(val: string | undefined): boolean {
  if (val === undefined || val === null) return true;
  const trimmed = val.trim();
  if (trimmed === '') return true;
  return /^(null|n\/a|na|nan|none|undefined)$/i.test(trimmed);
}

export function isSnakeCase(header: string): boolean {
  return /^[a-z][a-z0-9_]*$/.test(header);
}

export function toSnakeCase(header: string): string {
  const cleaned = header
    .trim()
    .replace(/[$€£%]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');
  return cleaned || 'column';
}

function inferColumnType(values: string[]): ColumnType {
  const nonMissing = values.filter((v) => !isMissingValue(v)).map((v) => v.trim());
  if (nonMissing.length === 0) return 'String';

  const emailMatches = nonMissing.filter((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)).length;
  if (emailMatches / nonMissing.length >= 0.6) return 'Email';

  const dateMatches = nonMissing.filter((v) => {
    if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(v)) return true;
    if (/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(v)) return true;
    return false;
  }).length;
  if (dateMatches / nonMissing.length >= 0.6) return 'Datetime';

  const numericClean = nonMissing.map((v) => v.replace(/[$,\s]/g, ''));
  const intMatches = numericClean.filter((v) => /^-?\d+$/.test(v)).length;
  if (intMatches === nonMissing.length) return 'Integer';

  const floatMatches = numericClean.filter((v) => /^-?\d+(\.\d+)?$/.test(v)).length;
  if (floatMatches / nonMissing.length >= 0.7) return 'Float';

  return 'String';
}

export function analyzeDataset(headers: string[], rows: string[][]): DatasetAnalysis {
  const seen = new Map<string, number>();
  const duplicateRowIndices = new Set<number>();
  const missingCells = new Set<string>();
  let untrimmedCount = 0;

  rows.forEach((row, rIdx) => {
    const signature = row.map((cell) => (cell ?? '').trim().toLowerCase()).join('\u0001');
    if (seen.has(signature)) {
      duplicateRowIndices.add(rIdx);
    } else {
      seen.set(signature, rIdx);
    }

    row.forEach((cell, cIdx) => {
      const val = cell ?? '';
      if (isMissingValue(val)) {
        missingCells.add(`${rIdx}:${cIdx}`);
      } else if (val !== val.trim()) {
        untrimmedCount++;
      }
    });
  });

  const nonSnakeHeadersCount = headers.filter((h) => !isSnakeCase(h)).length;

  const columnMeta: ColumnMeta[] = headers.map((name, cIdx) => {
    const colValues = rows.map((r) => r[cIdx] ?? '');
    const missingCount = colValues.filter((v) => isMissingValue(v)).length;
    return {
      index: cIdx,
      name,
      inferredType: inferColumnType(colValues),
      missingCount,
    };
  });

  const totalRows = rows.length;
  const totalCells = Math.max(1, totalRows * Math.max(1, headers.length));
  const duplicateRatio = totalRows > 0 ? duplicateRowIndices.size / totalRows : 0;
  const missingRatio = missingCells.size / totalCells;
  const untrimmedRatio = untrimmedCount / totalCells;
  const headerPenalty = headers.length > 0 ? (nonSnakeHeadersCount / headers.length) * 4 : 0;

  const rawScore =
    100 -
    duplicateRatio * 45 -
    missingRatio * 75 -
    untrimmedRatio * 18 -
    headerPenalty;

  const qualityScore = totalRows === 0 ? 100 : Math.max(0, Math.min(100, Math.round(rawScore)));
  let qualityLabel: DatasetAnalysis['qualityLabel'] = 'Needs Attention';
  if (qualityScore >= 95) qualityLabel = 'Excellent';
  else if (qualityScore >= 82) qualityLabel = 'Good';
  else if (qualityScore >= 65) qualityLabel = 'Fair';

  return {
    totalRows,
    duplicateCount: duplicateRowIndices.size,
    duplicateRowIndices,
    missingCellCount: missingCells.size,
    missingCells,
    untrimmedCount,
    nonSnakeHeadersCount,
    qualityScore,
    qualityLabel,
    columnMeta,
  };
}

export function deduplicateRows(rows: string[][]): { rows: string[][]; removedCount: number } {
  const seen = new Set<string>();
  const kept: string[][] = [];
  let removedCount = 0;

  for (const row of rows) {
    const signature = row.map((cell) => (cell ?? '').trim().toLowerCase()).join('\u0001');
    if (seen.has(signature)) {
      removedCount++;
    } else {
      seen.add(signature);
      kept.push([...row]);
    }
  }
  return { rows: kept, removedCount };
}

export function resolveMissingValues(
  headers: string[],
  rows: string[][],
  analysis: DatasetAnalysis,
  strategy: 'impute' | 'drop' = 'impute'
): { rows: string[][]; resolvedCount: number } {
  if (strategy === 'drop') {
    const kept: string[][] = [];
    let resolvedCount = 0;
    for (const row of rows) {
      const hasMissing = row.some((cell) => isMissingValue(cell));
      if (hasMissing) {
        resolvedCount += row.filter((cell) => isMissingValue(cell)).length;
      } else {
        kept.push([...row]);
      }
    }
    return { rows: kept, resolvedCount };
  }

  let resolvedCount = 0;
  const nextRows = rows.map((row) =>
    row.map((cell, cIdx) => {
      if (!isMissingValue(cell)) return cell;
      resolvedCount++;
      const colName = (headers[cIdx] || '').toLowerCase();
      const colType = analysis.columnMeta[cIdx]?.inferredType;

      if (colType === 'Email' || colName.includes('email')) return 'no-email@provided.com';
      if (colType === 'Datetime' || colName.includes('date')) return '2024-01-01';
      if (colType === 'Float' || colName.includes('revenue') || colName.includes('price') || colName.includes('amount')) {
        return '0.00';
      }
      if (colType === 'Integer' || colName.includes('id') || colName.includes('count')) return '0';
      if (colName.includes('name')) return 'Unknown User';
      if (colName.includes('status')) return 'Pending';
      return 'N/A';
    })
  );
  return { rows: nextRows, resolvedCount };
}

export function trimAllWhitespace(rows: string[][]): { rows: string[][]; trimmedCount: number } {
  let trimmedCount = 0;
  const nextRows = rows.map((row) =>
    row.map((cell) => {
      const original = cell ?? '';
      const trimmed = original.trim().replace(/\s{2,}/g, ' ');
      if (trimmed !== original) trimmedCount++;
      return trimmed;
    })
  );
  return { rows: nextRows, trimmedCount };
}

export function normalizeHeadersSnakeCase(headers: string[]): string[] {
  const used = new Map<string, number>();
  return headers.map((h) => {
    const base = toSnakeCase(h);
    const count = used.get(base) || 0;
    used.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

function formatDateValue(raw: string, targetFormat: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD-MM-YYYY'): string {
  const trimmed = raw.trim();
  if (isMissingValue(trimmed)) return raw;

  let year = '';
  let month = '';
  let day = '';

  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  const dmyOrMdyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);

  if (isoMatch) {
    year = isoMatch[1];
    month = isoMatch[2].padStart(2, '0');
    day = isoMatch[3].padStart(2, '0');
  } else if (dmyOrMdyMatch) {
    const first = parseInt(dmyOrMdyMatch[1], 10);
    const second = parseInt(dmyOrMdyMatch[2], 10);
    year = dmyOrMdyMatch[3];
    if (first > 12) {
      day = String(first).padStart(2, '0');
      month = String(second).padStart(2, '0');
    } else {
      month = String(first).padStart(2, '0');
      day = String(second).padStart(2, '0');
    }
  } else {
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return raw;
    year = String(parsed.getUTCFullYear());
    month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    day = String(parsed.getUTCDate()).padStart(2, '0');
  }

  if (targetFormat === 'YYYY-MM-DD') return `${year}-${month}-${day}`;
  if (targetFormat === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
  return `${day}-${month}-${year}`;
}

function toTitleCase(str: string): string {
  return str
    .trim()
    .split(/\s+/)
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1).toLowerCase() : ''))
    .join(' ');
}

function evaluateSafeFormula(rawVal: string, expression: string): string {
  const trimmedExpr = expression.trim();
  if (!trimmedExpr) return rawVal;
  if (isMissingValue(rawVal)) return rawVal;

  const numericVal = parseFloat(rawVal.replace(/[$,\s]/g, ''));

  // Supported safe built-ins and arithmetic expressions
  if (/^round\s*\(\s*val\s*,\s*(\d+)\s*\)$/i.test(trimmedExpr)) {
    const match = trimmedExpr.match(/^round\s*\(\s*val\s*,\s*(\d+)\s*\)$/i);
    if (!Number.isNaN(numericVal) && match) {
      return numericVal.toFixed(Math.min(6, parseInt(match[1], 10)));
    }
    return rawVal;
  }

  if (/^strip_currency$/i.test(trimmedExpr)) {
    return rawVal.replace(/[$€£,\s]/g, '');
  }

  // Allow simple arithmetic like "val * 1.1" or "val + 10" or "val / 100"
  const mathMatch = trimmedExpr.match(/^val\s*([+\-*/])\s*(-?\d+(?:\.\d+)?)$/i);
  if (mathMatch && !Number.isNaN(numericVal)) {
    const op = mathMatch[1];
    const operand = parseFloat(mathMatch[2]);
    let res = numericVal;
    if (op === '+') res = numericVal + operand;
    else if (op === '-') res = numericVal - operand;
    else if (op === '*') res = numericVal * operand;
    else if (op === '/' && operand !== 0) res = numericVal / operand;
    return Number.isInteger(res) ? String(res) : res.toFixed(2);
  }

  // Fallback string prefix/suffix like "prefix:ID-" or "replace:a:b"
  if (trimmedExpr.startsWith('prefix:')) {
    return `${trimmedExpr.slice(7)}${rawVal}`;
  }

  return rawVal;
}

export function applyPipeline(
  headers: string[],
  inputRows: string[][],
  steps: PipelineStep[]
): {
  rows: string[][];
  modifiedCellsCount: number;
  removedRowsCount: number;
  warnings: string[];
} {
  let rows = inputRows.map((r) => [...r]);
  let modifiedCellsCount = 0;
  let removedRowsCount = 0;
  const warnings: string[] = [];

  for (const step of steps) {
    const colIndex = headers.findIndex(
      (h) => h === step.column || toSnakeCase(h) === toSnakeCase(step.column)
    );
    if (colIndex === -1) {
      warnings.push(`Column "${step.column}" not found in active dataset — skipped.`);
      continue;
    }

    if (step.type === 'regex') {
      const pattern = step.params.pattern ?? '';
      const replacement = step.params.replacement ?? '';
      if (!pattern) continue;
      try {
        const re = new RegExp(pattern, 'g');
        rows = rows.map((row) => {
          const prev = row[colIndex] ?? '';
          const next = prev.replace(re, replacement);
          if (next !== prev) modifiedCellsCount++;
          const copy = [...row];
          copy[colIndex] = next;
          return copy;
        });
      } catch {
        warnings.push(`Invalid regex pattern "${pattern}" on "${step.column}".`);
      }
    } else if (step.type === 'date') {
      const targetFormat = step.params.dateFormat ?? 'YYYY-MM-DD';
      rows = rows.map((row) => {
        const prev = row[colIndex] ?? '';
        const next = formatDateValue(prev, targetFormat);
        if (next !== prev) modifiedCellsCount++;
        const copy = [...row];
        copy[colIndex] = next;
        return copy;
      });
    } else if (step.type === 'case') {
      const mode = step.params.caseMode ?? 'capitalize';
      rows = rows.map((row) => {
        const prev = row[colIndex] ?? '';
        let next = prev;
        if (!isMissingValue(prev)) {
          if (mode === 'capitalize') next = toTitleCase(prev);
          else if (mode === 'upper') next = prev.trim().toUpperCase();
          else if (mode === 'lower') next = prev.trim().toLowerCase();
          else if (mode === 'trim') next = prev.trim().replace(/\s{2,}/g, ' ');
        }
        if (next !== prev) modifiedCellsCount++;
        const copy = [...row];
        copy[colIndex] = next;
        return copy;
      });
    } else if (step.type === 'formula') {
      const expr = step.params.formula ?? '';
      rows = rows.map((row) => {
        const prev = row[colIndex] ?? '';
        const next = evaluateSafeFormula(prev, expr);
        if (next !== prev) modifiedCellsCount++;
        const copy = [...row];
        copy[colIndex] = next;
        return copy;
      });
    } else if (step.type === 'outlier') {
      const threshold = step.params.zScore ?? 3.0;
      const numericPairs = rows
        .map((row, idx) => ({
          idx,
          num: parseFloat((row[colIndex] ?? '').replace(/[$,\s]/g, '')),
        }))
        .filter((item) => !Number.isNaN(item.num));

      if (numericPairs.length >= 3) {
        const mean = numericPairs.reduce((acc, cur) => acc + cur.num, 0) / numericPairs.length;
        const variance =
          numericPairs.reduce((acc, cur) => acc + Math.pow(cur.num - mean, 2), 0) / numericPairs.length;
        const stdDev = Math.sqrt(variance);

        if (stdDev > 0) {
          const outlierIndices = new Set<number>();
          for (const pair of numericPairs) {
            const z = Math.abs((pair.num - mean) / stdDev);
            if (z > threshold) {
              outlierIndices.add(pair.idx);
            }
          }
          if (outlierIndices.size > 0) {
            removedRowsCount += outlierIndices.size;
            rows = rows.filter((_, idx) => !outlierIndices.has(idx));
          }
        }
      }
    }
  }

  return { rows, modifiedCellsCount, removedRowsCount, warnings };
}

export function formatStepSummary(step: PipelineStep): string {
  switch (step.type) {
    case 'regex':
      return `Pattern: /${step.params.pattern || ''}/ → Replace with: "${step.params.replacement ?? ''}"`;
    case 'date':
      return `Target Format: ${step.params.dateFormat || 'YYYY-MM-DD'} (Strict ISO)`;
    case 'case': {
      const label =
        step.params.caseMode === 'upper'
          ? 'UPPERCASE'
          : step.params.caseMode === 'lower'
          ? 'lowercase'
          : step.params.caseMode === 'trim'
          ? 'Trim Whitespace'
          : 'Capitalize First Letter';
      return `Operation: ${label}`;
    }
    case 'formula':
      return `Expression: ${step.params.formula || 'round(val, 2)'}`;
    case 'outlier':
      return `Method: Z-Score > ${(step.params.zScore ?? 3.0).toFixed(1)} Standard Deviations`;
  }
}

export function getStepTitle(type: PipelineStep['type']): string {
  switch (type) {
    case 'regex':
      return 'Regex Replacement';
    case 'date':
      return 'Date Formatting';
    case 'case':
      return 'Case Conversion';
    case 'formula':
      return 'Custom Formula';
    case 'outlier':
      return 'Outlier Removal';
  }
}

export function downloadCsvFile(filename: string, csvText: string): void {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
