// Buffer management for ichimatsu.vim

import type { BufferState, ReadResult } from "./types.ts";

/**
 * Open file and build line offset index
 */
export async function openFile(
  filepath: string,
  options?: { encoding?: string },
): Promise<BufferState> {
  const encoding = options?.encoding ?? "utf-8";

  // Open file
  const fileHandle = await Deno.open(filepath, { read: true });

  // Get file size
  const stat = await fileHandle.stat();
  const fileSize = stat.size;

  // Build line offset index
  const lineOffsets = await buildLineOffsetIndex(fileHandle);

  return {
    filepath,
    fileHandle,
    fileSize,
    totalLines: lineOffsets.length - 1, // Last offset is EOF
    encoding,
    lineOffsets,
  };
}

/**
 * Build line offset index by scanning file
 */
async function buildLineOffsetIndex(file: Deno.FsFile): Promise<number[]> {
  const offsets: number[] = [0]; // First line starts at 0
  const chunkSize = 64 * 1024; // 64KB chunks
  const buffer = new Uint8Array(chunkSize);
  let currentOffset = 0;

  // Reset file position
  await file.seek(0, Deno.SeekMode.Start);

  while (true) {
    const bytesRead = await file.read(buffer);
    if (bytesRead === null) break;

    // Scan for newlines in chunk
    for (let i = 0; i < bytesRead; i++) {
      if (buffer[i] === 0x0A) { // \n
        offsets.push(currentOffset + i + 1);
      }
    }

    currentOffset += bytesRead;
  }

  return offsets;
}

/**
 * Close file handle
 */
export function closeFile(state: BufferState): void {
  if (state.fileHandle) {
    state.fileHandle.close();
  }
}

/**
 * Read lines from file (virtual scrolling)
 */
export async function readLines(
  state: BufferState,
  startLine: number,
  endLine: number,
): Promise<ReadResult> {
  if (!state.fileHandle) {
    throw new Error("File not open");
  }

  // Clamp to valid range
  const start = Math.max(0, startLine);
  const end = Math.min(state.totalLines, endLine);

  if (start >= end) {
    return { lines: [], startLine: start, endLine: start };
  }

  // Get byte offsets
  const startOffset = state.lineOffsets[start];
  const endOffset = state.lineOffsets[end];
  const bytesToRead = endOffset - startOffset;

  // Seek and read
  await state.fileHandle.seek(startOffset, Deno.SeekMode.Start);
  const buffer = new Uint8Array(bytesToRead);
  await state.fileHandle.read(buffer);

  // Decode and split into lines
  const decoder = new TextDecoder(state.encoding);
  const text = decoder.decode(buffer);
  const lines = text.split("\n");

  // Remove last empty line if present (from trailing \n)
  if (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }

  return {
    lines,
    startLine: start,
    endLine: end,
  };
}

/**
 * Get visible lines for current viewport
 */
export async function getVisibleLines(
  state: BufferState,
  windowInfo: {
    topline: number; // Vim's line number (1-indexed)
    botline: number; // Vim's line number (1-indexed)
    height: number;
  },
): Promise<ReadResult> {
  // Convert Vim's 1-indexed to 0-indexed
  const startLine = Math.max(0, windowInfo.topline - 1);
  const endLine = Math.min(state.totalLines, windowInfo.botline);

  return await readLines(state, startLine, endLine);
}

/**
 * Get total line count
 */
export function getTotalLines(state: BufferState): number {
  return state.totalLines;
}

/**
 * Detect file encoding
 */
export async function detectEncoding(filepath: string): Promise<string> {
  const file = await Deno.open(filepath, { read: true });
  const buffer = new Uint8Array(4);
  await file.read(buffer);
  file.close();

  // Check BOM
  if (buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF) {
    return "utf-8";
  }
  if (buffer[0] === 0xFF && buffer[1] === 0xFE) {
    return "utf-16le";
  }
  if (buffer[0] === 0xFE && buffer[1] === 0xFF) {
    return "utf-16be";
  }

  // Default to UTF-8
  return "utf-8";
}
