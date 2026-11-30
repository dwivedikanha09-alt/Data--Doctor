export type AppView = 'editor' | 'transformations' | 'history';

export type ColumnType = 'Integer' | 'Float' | 'Datetime' | 'Email' | 'String';

export interface ColumnMeta {
  index: number;
  name: string;
  inferredType: ColumnType;
  missingCount: number;
}

export interface DatasetAnalysis {
  totalRows: number;
  duplicateCount: number;
  duplicateRowIndices: Set<number>;
  missingCellCount: number;
  missingCells: Set<string>;
  untrimmedCount: number;
  nonSnakeHeadersCount: number;
  qualityScore: number;
  qualityLabel: 'Excellent' | 'Good' | 'Fair' | 'Needs Attention';
  columnMeta: ColumnMeta[];
}

export interface DatasetState {
  fileName: string;
  headers: string[];
  rows: string[][];
  originalHeaders: string[];
  originalRows: string[][];
  delimiter: string;
  encoding: string;
  isDirty: boolean;
  lastModifiedAt: number;
}

export type OperationType = 'regex' | 'date' | 'case' | 'formula' | 'outlier';

export interface PipelineStep {
  id: string;
  type: OperationType;
  column: string;
  params: {
    pattern?: string;
    replacement?: string;
    dateFormat?: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD-MM-YYYY';
    caseMode?: 'capitalize' | 'upper' | 'lower' | 'trim';
    formula?: string;
    zScore?: number;
  };
}

export interface PipelinePreset {
  id: string;
  name: string;
  badge: string;
  tone: 'secondary' | 'tertiary' | 'neutral';
  description: string;
  steps: Omit<PipelineStep, 'id'>[];
}

export interface HistorySession {
  id: string;
  fileName: string;
  timestamp: string;
  createdAt: number;
  rowsProcessed: number;
  duplicatesRemoved: number;
  nullsResolved: number;
  operationsSummary: string;
  status: 'cleaned' | 'warnings';
  csvSnapshot?: string;
}

export interface ToastNotification {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'error';
  message: string;
}
