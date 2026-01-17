// Core type definitions for ichimatsu.vim

// CSV data types
export type CsvCell = string;
export type CsvRow = CsvCell[];
export type CsvData = CsvRow[];

// Buffer state
export type BufferState = {
  filepath: string;
  fileHandle: Deno.FsFile | null;
  fileSize: number;
  totalLines: number;
  encoding: string;
  lineOffsets: number[];
  delimiter?: string;
};

// Parse options and results
export type ParseOptions = {
  delimiter?: string;
  maxDetectionLines?: number;
  trimWhitespace?: boolean;
};

export type DelimiterDetectionResult = {
  delimiter: string;
  confidence: number;
  columnCount: number;
};

export type ParseResult = {
  data: CsvData;
  delimiter: string;
  detectionResult: DelimiterDetectionResult;
  warnings: string[];
};

// Read options and results
export type ReadOptions = {
  startLine: number;
  endLine: number;
  encoding?: string;
};

export type ReadResult = {
  lines: string[];
  startLine: number;
  endLine: number;
};

// Render options
export type RenderOptions = {
  minColumnWidth?: number;
  maxColumnWidth?: number;
  padding?: number;
};

export type RenderResult = {
  lines: string[];
  columnWidths: number[];
};

// Editor types
export type CellPosition = {
  row: number;
  col: number;
};

export type EditOperation =
  | { type: "updateCell"; row: number; col: number; value: string }
  | { type: "insertRow"; row: number; values: CsvRow }
  | { type: "deleteRow"; row: number }
  | { type: "insertColumn"; col: number }
  | { type: "deleteColumn"; col: number };
