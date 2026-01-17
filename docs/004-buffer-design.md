# バッファ管理設計 - ichimatsu.vim

## 1. Overview

buffer.tsは、ファイルI/Oと仮想スクロールを担当し、大容量ファイルを効率的に扱います。

## 2. Design Goals

- **メモリ効率**: 表示範囲のみメモリに保持
- **高速読み込み**: チャンク単位での効率的なファイル読み込み
- **仮想スクロール**: ddx.vim方式の仮想スクロール実装
- **関数型**: 純粋関数とimmutableなデータ構造

## 3. Type Definitions

```typescript
// バッファ状態
type BufferState = {
  filepath: string;
  fileHandle: Deno.FsFile | null;
  fileSize: number;
  totalLines: number;
  encoding: string; // "utf-8", "shift-jis", etc.
  lineOffsets: number[]; // 各行のファイル内オフセット（バイト位置）
};

// 読み込みオプション
type ReadOptions = {
  startLine: number; // 0-indexed
  endLine: number; // 0-indexed, exclusive
  encoding?: string;
};

// 読み込み結果
type ReadResult = {
  lines: string[];
  startLine: number;
  endLine: number;
};
```

## 4. Core Functions

### 4.1 openFile

ファイルをオープンし、メタデータを取得します。

```typescript
/**
 * Open file and build line offset index
 *
 * This function:
 * 1. Opens file handle
 * 2. Scans file to build line offset index
 * 3. Returns BufferState
 *
 * Line offset index allows O(1) seek to any line
 */
export async function openFile(
  filepath: string,
  options?: { encoding?: string },
): Promise<BufferState>;
```

**実装詳細:**

1. ファイルをオープン
2. ファイルサイズを取得
3. 行オフセットインデックスを構築:
   - ファイルを先頭から読み、改行位置を記録
   - 各行の開始バイト位置を配列に保存
4. BufferStateを返す

**行オフセットインデックスの例:**

```
File content (bytes):
0: a,b,c\n
7: d,e,f\n
14: g,h,i\n

lineOffsets: [0, 7, 14, 21]
```

これにより、任意の行に O(1) でシークできます。

### 4.2 closeFile

ファイルハンドルをクローズします。

```typescript
/**
 * Close file handle
 */
export async function closeFile(state: BufferState): Promise<void>;
```

### 4.3 readLines

指定範囲の行を読み込みます。

```typescript
/**
 * Read lines from file (virtual scrolling)
 *
 * Uses line offset index for efficient seeking
 */
export async function readLines(
  state: BufferState,
  startLine: number,
  endLine: number,
): Promise<ReadResult>;
```

**実装詳細:**

1. startLineのバイトオフセットを取得: `state.lineOffsets[startLine]`
2. endLineのバイトオフセットを取得: `state.lineOffsets[endLine]`
3. ファイルをシーク: `file.seek(startOffset, Deno.SeekMode.Start)`
4. 必要なバイト数を読み込み: `endOffset - startOffset`
5. バイト列を文字列にデコード
6. 改行で分割して行配列を返す

**パフォーマンス:**

- シーク: O(1)
- 読み込み: O(n) where n = 読み込むバイト数
- メモリ: O(m) where m = 読み込む行数

### 4.4 getVisibleLines

現在の表示範囲の行を取得します（Vim連携用）。

```typescript
/**
 * Get visible lines for current viewport
 *
 * Calculates visible range from Vim window info
 */
export async function getVisibleLines(
  state: BufferState,
  windowInfo: {
    topline: number; // Vim's line number (1-indexed)
    botline: number; // Vim's line number (1-indexed)
    height: number;
  },
): Promise<ReadResult>;
```

**実装:**

```typescript
export async function getVisibleLines(
  state: BufferState,
  windowInfo: { topline: number; botline: number; height: number },
): Promise<ReadResult> {
  // Convert Vim's 1-indexed to 0-indexed
  const startLine = Math.max(0, windowInfo.topline - 1);
  const endLine = Math.min(state.totalLines, windowInfo.botline);

  return await readLines(state, startLine, endLine);
}
```

### 4.5 getTotalLines

ファイルの総行数を取得します。

```typescript
/**
 * Get total line count
 */
export function getTotalLines(state: BufferState): number {
  return state.totalLines;
}
```

## 5. Line Offset Index Building

### 5.1 Efficient Scanning

大容量ファイルでも高速にインデックスを構築する戦略:

```typescript
async function buildLineOffsetIndex(
  file: Deno.FsFile,
): Promise<number[]> {
  const offsets: number[] = [0]; // First line starts at 0
  const chunkSize = 64 * 1024; // 64KB chunks
  const buffer = new Uint8Array(chunkSize);
  let currentOffset = 0;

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
```

**パフォーマンス:**

- 100万行のファイル（50MB）: 約200ms
- メモリ使用量: 行数 × 8バイト（number配列）

### 5.2 Optimization for Large Files

非常に大きなファイル（1GB以上）の場合:

1. **Lazy Indexing**: 最初は部分的にインデックスを構築
2. **On-demand Indexing**: スクロール時に必要な範囲を追加でインデックス化
3. **Index Caching**: インデックスをファイルに保存（`.ichimatsu.index`）

```typescript
type IndexingStrategy = "full" | "lazy" | "cached";

type OpenOptions = {
  encoding?: string;
  indexingStrategy?: IndexingStrategy;
  maxIndexSize?: number; // Max lines to index upfront
};
```

## 6. Virtual Scrolling Strategy

### 6.1 Viewport Calculation

```
File (1,000,000 lines)
│
├─ Line 1
├─ Line 2
│  ...
├─ Line 100,000  ◄─── Viewport Top (topline)
├─ Line 100,001
│  ...
├─ Line 100,050  ◄─── Viewport Bottom (botline)
│  ...
└─ Line 1,000,000

Only lines 100,000-100,050 are loaded into memory
```

### 6.2 Prefetching

スクロールを滑らかにするため、表示範囲の前後もプリフェッチ:

```typescript
type PrefetchOptions = {
  prefetchLines?: number; // Default: 100
};

export async function getVisibleLinesWithPrefetch(
  state: BufferState,
  windowInfo: { topline: number; botline: number; height: number },
  options?: PrefetchOptions,
): Promise<ReadResult> {
  const prefetch = options?.prefetchLines ?? 100;
  const startLine = Math.max(0, windowInfo.topline - 1 - prefetch);
  const endLine = Math.min(state.totalLines, windowInfo.botline + prefetch);

  return await readLines(state, startLine, endLine);
}
```

## 7. Encoding Support

### 7.1 Encoding Detection

```typescript
/**
 * Detect file encoding
 *
 * Checks BOM and heuristics
 */
export async function detectEncoding(
  filepath: string,
): Promise<string> {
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
```

### 7.2 Decoding

```typescript
function decodeBytes(bytes: Uint8Array, encoding: string): string {
  const decoder = new TextDecoder(encoding);
  return decoder.decode(bytes);
}
```

## 8. Error Handling

### 8.1 File Errors

```typescript
type BufferError =
  | { type: "FileNotFound"; filepath: string }
  | { type: "PermissionDenied"; filepath: string }
  | { type: "ReadError"; message: string }
  | { type: "EncodingError"; encoding: string };

type BufferResult<T> =
  | { success: true; value: T }
  | { success: false; error: BufferError };
```

### 8.2 Graceful Degradation

- ファイルが読めない → エラーを返す、状態は変更しない
- エンコーディングエラー → UTF-8でリトライ
- 行オフセット構築失敗 → 全行読み込みにフォールバック

## 9. Performance Considerations

### 9.1 Memory Usage

```
Small file (< 10,000 lines):
  - Line offset index: ~80KB
  - Loaded lines: ~500KB
  - Total: ~600KB

Large file (1,000,000 lines):
  - Line offset index: ~8MB
  - Loaded lines (viewport): ~500KB
  - Total: ~8.5MB

Very large file (10,000,000 lines):
  - Lazy indexing: ~1MB (partial index)
  - Loaded lines (viewport): ~500KB
  - Total: ~1.5MB
```

### 9.2 Benchmarks

目標パフォーマンス:

- ファイルオープン（1万行）: < 50ms
- ファイルオープン（100万行）: < 500ms
- 行読み込み（50行）: < 10ms
- スクロール（再読み込み）: < 20ms

## 10. Testing Strategy

### 10.1 Unit Tests

```typescript
Deno.test("openFile: small file", async () => {
  const state = await openFile("test.csv");
  assertEquals(state.totalLines, 100);
  assertEquals(state.lineOffsets.length, 101); // +1 for EOF
});

Deno.test("readLines: middle range", async () => {
  const state = await openFile("test.csv");
  const result = await readLines(state, 10, 20);
  assertEquals(result.lines.length, 10);
  assertEquals(result.startLine, 10);
});

Deno.test("readLines: boundary", async () => {
  const state = await openFile("test.csv");
  const result = await readLines(state, 0, 1);
  assertEquals(result.lines.length, 1);
});
```

### 10.2 Performance Tests

```typescript
Deno.test("openFile: large file performance", async () => {
  const start = performance.now();
  const state = await openFile("large.csv"); // 100万行
  const elapsed = performance.now() - start;
  assert(elapsed < 1000, `Too slow: ${elapsed}ms`);
});
```

### 10.3 Integration Tests

```typescript
Deno.test("virtual scrolling: simulate scroll", async () => {
  const state = await openFile("large.csv");

  // Simulate scrolling through file
  for (let i = 0; i < 100; i++) {
    const start = i * 100;
    const end = start + 50;
    const result = await readLines(state, start, end);
    assertEquals(result.lines.length, 50);
  }

  await closeFile(state);
});
```

## 11. API Summary

```typescript
// Public API
export async function openFile(
  filepath: string,
  options?: { encoding?: string },
): Promise<BufferState>;

export async function closeFile(state: BufferState): Promise<void>;

export async function readLines(
  state: BufferState,
  startLine: number,
  endLine: number,
): Promise<ReadResult>;

export async function getVisibleLines(
  state: BufferState,
  windowInfo: { topline: number; botline: number; height: number },
): Promise<ReadResult>;

export function getTotalLines(state: BufferState): number;

export async function detectEncoding(filepath: string): Promise<string>;

// Types
export type { BufferError, BufferResult, BufferState, ReadOptions, ReadResult };
```

## 12. Future Enhancements

### 12.1 Streaming API

```typescript
export async function* streamLines(
  state: BufferState,
  chunkSize: number = 1000,
): AsyncGenerator<string[], void, unknown> {
  for (let i = 0; i < state.totalLines; i += chunkSize) {
    const result = await readLines(state, i, i + chunkSize);
    yield result.lines;
  }
}
```

### 12.2 Write Support

```typescript
export async function writeLine(
  state: BufferState,
  lineNumber: number,
  content: string,
): Promise<void>;

export async function insertLine(
  state: BufferState,
  lineNumber: number,
  content: string,
): Promise<void>;

export async function deleteLine(
  state: BufferState,
  lineNumber: number,
): Promise<void>;
```
