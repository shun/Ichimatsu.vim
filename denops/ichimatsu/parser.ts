// CSV/TSV parser for ichimatsu.vim

import type {
  CsvData,
  CsvRow,
  DelimiterDetectionResult,
  ParseOptions,
  ParseResult,
} from "./types.ts";
import { countOccurrences, isBlank, mean, stdDev } from "./utils.ts";

const DEFAULT_DELIMITERS = [",", "\t", "|", ";"];
const DEFAULT_MAX_DETECTION_LINES = 100;

/**
 * Detect delimiter from sample lines
 */
export function detectDelimiter(
  lines: string[],
  options?: { maxLines?: number },
): DelimiterDetectionResult {
  const maxLines = options?.maxLines ?? DEFAULT_MAX_DETECTION_LINES;
  const sampleLines = lines
    .filter((line) => !isBlank(line))
    .slice(0, maxLines);

  if (sampleLines.length === 0) {
    return { delimiter: ",", confidence: 0, columnCount: 0 };
  }

  let bestDelimiter = ",";
  let bestScore = 0;
  let bestColumnCount = 0;

  for (const delimiter of DEFAULT_DELIMITERS) {
    const columnCounts = sampleLines.map((line) =>
      countOccurrences(line, delimiter) + 1
    );
    const avgColumns = mean(columnCounts);
    const consistency = calculateConsistencyScore(columnCounts);

    // Score = consistency * avgColumns (prefer more columns when consistency is equal)
    const score = consistency * avgColumns;

    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delimiter;
      bestColumnCount = Math.round(avgColumns);
    }
  }

  return {
    delimiter: bestDelimiter,
    confidence: bestScore,
    columnCount: bestColumnCount,
  };
}

/**
 * Calculate consistency score from column counts
 * Returns 1.0 for perfect consistency, lower for inconsistent data
 */
function calculateConsistencyScore(columnCounts: number[]): number {
  if (columnCounts.length === 0) return 0;
  if (columnCounts.length === 1) return 1.0;

  const sd = stdDev(columnCounts);
  // Normalize: lower stdDev = higher score
  return 1.0 / (1.0 + sd);
}

/**
 * Parse single line into cells with quote handling
 */
export function parseLine(
  line: string,
  delimiter: string,
  options?: { trimWhitespace?: boolean },
): CsvRow {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      // Check for escaped quote ""
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // Skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      cells.push(options?.trimWhitespace ? current.trim() : current);
      current = "";
    } else {
      current += char;
    }
  }

  // Add last cell
  cells.push(options?.trimWhitespace ? current.trim() : current);

  return cells;
}

/**
 * Parse multiple lines into CSV data
 */
export function parseLines(
  lines: string[],
  delimiter: string,
  options?: { trimWhitespace?: boolean },
): CsvData {
  return lines
    .filter((line) => !isBlank(line))
    .map((line) => parseLine(line, delimiter, options));
}

/**
 * Parse CSV/TSV data with automatic delimiter detection
 */
export function parse(
  lines: string[],
  options?: ParseOptions,
): ParseResult {
  const warnings: string[] = [];

  // Detect or use provided delimiter
  let delimiter: string;
  let detectionResult: DelimiterDetectionResult;

  if (options?.delimiter) {
    delimiter = options.delimiter;
    detectionResult = {
      delimiter,
      confidence: 1.0,
      columnCount: 0,
    };
  } else {
    detectionResult = detectDelimiter(lines, {
      maxLines: options?.maxDetectionLines,
    });
    delimiter = detectionResult.delimiter;

    if (detectionResult.confidence < 0.5 && detectionResult.confidence > 0) {
      warnings.push(
        `Low confidence delimiter detection (${
          detectionResult.confidence.toFixed(2)
        }). Using '${delimiter}'.`,
      );
    }
  }

  // Parse all lines
  const data = parseLines(lines, delimiter, {
    trimWhitespace: options?.trimWhitespace,
  });

  // Check for inconsistent column counts
  if (data.length > 1) {
    const columnCounts = data.map((row) => row.length);
    const maxCols = Math.max(...columnCounts);
    const minCols = Math.min(...columnCounts);

    if (maxCols !== minCols) {
      warnings.push(
        `Inconsistent column count: min=${minCols}, max=${maxCols}`,
      );
    }
  }

  return {
    data,
    delimiter,
    detectionResult,
    warnings,
  };
}
