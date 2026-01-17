// Editor operations for ichimatsu.vim

import type { CellPosition, CsvData, CsvRow, EditOperation } from "./types.ts";

/**
 * Get cell position from cursor position in rendered text
 */
export function getCellPosition(
  cursorLine: number,
  cursorCol: number,
  columnWidths: number[],
  padding: number = 2,
): CellPosition {
  const row = cursorLine;
  let col = 0;
  let currentPos = 0;

  for (let i = 0; i < columnWidths.length; i++) {
    const colEnd = currentPos + columnWidths[i] + padding;
    if (cursorCol < colEnd) {
      col = i;
      break;
    }
    currentPos = colEnd;
  }

  return { row, col };
}

/**
 * Update cell value
 */
export function updateCell(
  data: CsvData,
  row: number,
  col: number,
  value: string,
): CsvData {
  if (row < 0 || row >= data.length) {
    return data;
  }

  const newData = data.map((r, i) => {
    if (i !== row) return r;

    const newRow = [...r];
    // Extend row if necessary
    while (newRow.length <= col) {
      newRow.push("");
    }
    newRow[col] = value;
    return newRow;
  });

  return newData;
}

/**
 * Insert row
 */
export function insertRow(
  data: CsvData,
  row: number,
  values?: CsvRow,
): CsvData {
  const newRow = values ?? [];
  const newData = [...data];
  newData.splice(row, 0, newRow);
  return newData;
}

/**
 * Delete row
 */
export function deleteRow(data: CsvData, row: number): CsvData {
  if (row < 0 || row >= data.length) {
    return data;
  }
  const newData = [...data];
  newData.splice(row, 1);
  return newData;
}

/**
 * Insert column
 */
export function insertColumn(data: CsvData, col: number): CsvData {
  return data.map((row) => {
    const newRow = [...row];
    newRow.splice(col, 0, "");
    return newRow;
  });
}

/**
 * Delete column
 */
export function deleteColumn(data: CsvData, col: number): CsvData {
  return data.map((row) => {
    if (col < 0 || col >= row.length) return row;
    const newRow = [...row];
    newRow.splice(col, 1);
    return newRow;
  });
}

/**
 * Apply edit operation
 */
export function applyEdit(data: CsvData, operation: EditOperation): CsvData {
  switch (operation.type) {
    case "updateCell":
      return updateCell(data, operation.row, operation.col, operation.value);
    case "insertRow":
      return insertRow(data, operation.row, operation.values);
    case "deleteRow":
      return deleteRow(data, operation.row);
    case "insertColumn":
      return insertColumn(data, operation.col);
    case "deleteColumn":
      return deleteColumn(data, operation.col);
  }
}
