// Renderer for ichimatsu.vim

import type { CsvData, CsvRow, RenderOptions, RenderResult } from "./types.ts";
import { displayWidth, max, padString } from "./utils.ts";

const DEFAULT_MIN_COLUMN_WIDTH = 3;
const DEFAULT_MAX_COLUMN_WIDTH = 50;
const DEFAULT_PADDING = 2;

/**
 * Calculate column widths from data
 */
export function calculateColumnWidths(
  data: CsvData,
  options?: RenderOptions,
): number[] {
  if (data.length === 0) return [];

  const minWidth = options?.minColumnWidth ?? DEFAULT_MIN_COLUMN_WIDTH;
  const maxWidth = options?.maxColumnWidth ?? DEFAULT_MAX_COLUMN_WIDTH;

  // Find max columns
  const maxCols = max(data.map((row) => row.length));
  const widths: number[] = new Array(maxCols).fill(minWidth);

  // Calculate max width for each column
  for (const row of data) {
    for (let col = 0; col < row.length; col++) {
      const cellWidth = displayWidth(row[col]);
      widths[col] = Math.max(widths[col], cellWidth);
    }
  }

  // Apply max width constraint
  return widths.map((w) => Math.min(w, maxWidth));
}

/**
 * Format single row with column widths
 */
export function formatRow(
  row: CsvRow,
  columnWidths: number[],
  options?: RenderOptions,
): string {
  const padding = options?.padding ?? DEFAULT_PADDING;
  const paddingStr = " ".repeat(padding);

  const cells = columnWidths.map((width, i) => {
    const cell = row[i] ?? ""; // Use empty string for missing cells
    return padString(cell, width, "left");
  });

  return cells.join(paddingStr);
}

/**
 * Render table to formatted lines
 */
export function renderTable(
  data: CsvData,
  options?: RenderOptions,
): RenderResult {
  if (data.length === 0) {
    return { lines: [], columnWidths: [] };
  }

  const columnWidths = calculateColumnWidths(data, options);
  const lines = data.map((row) => formatRow(row, columnWidths, options));

  return { lines, columnWidths };
}
