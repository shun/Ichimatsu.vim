# パーサー設計 - ichimatsu.vim

## 1. Overview

parser.tsは、CSV/TSVファイルを解析し、構造化されたデータに変換する責務を持ちます。

## 2. Design Goals

- **RFC 4180準拠**: 引用符で囲まれたフィールドをサポート（実装済み）
- **高速**: 大容量ファイルでも高速にパース
- **拡張可能**: 将来的に複数行フィールド対応を追加可能
- **関数型**: 純粋関数、immutableなデータ構造

## 3. Type Definitions

```typescript
// 基本型
type CsvCell = string;
type CsvRow = CsvCell[];
type CsvData = CsvRow[];

// 区切り文字検出結果
type DelimiterDetectionResult = {
  delimiter: string;
  confidence: number; // 0.0 - 1.0
  columnCount: number;
};

// パースオプション
type ParseOptions = {
  delimiter?: string; // 指定されない場合は自動検出
  maxDetectionLines?: number; // 区切り文字検出に使う行数（デフォルト100）
  trimWhitespace?: boolean; // セルの前後の空白を削除（デフォルトfalse）
};
```

## 4. Core Functions

### 4.1 detectDelimiter

区切り文字を自動検出します。

```typescript
/**
 * Detect delimiter from sample lines
 *
 * Algorithm:
 * 1. Try each candidate delimiter (,  \t  |  ;)
 * 2. Count columns in each line
 * 3. Calculate consistency score (std deviation)
 * 4. Return delimiter with highest score
 */
export function detectDelimiter(
  lines: string[],
  options?: { maxLines?: number },
): DelimiterDetectionResult;
```

**アルゴリズム詳細:**

1. 候補区切り文字: `,`, `\t`, `|`, `;`
2. 各候補について:
   - 各行を区切り文字で分割
   - カラム数をカウント
   - カラム数の一貫性を評価（標準偏差が小さいほど良い）
3. 最も一貫性の高い区切り文字を返す

**エッジケース:**

- 空行は無視
- 1行しかない場合は最もカラム数が多い区切り文字を選択
- すべての候補で一貫性が低い場合は`,`をデフォルトとして返す

### 4.2 parseLine

1行を区切り文字で分割してセルの配列に変換します。RFC 4180準拠の実装。

```typescript
/**
 * Parse single line into cells with quote handling
 *
 * RFC 4180 compliant implementation
 */
export function parseLine(
  line: string,
  delimiter: string,
  options?: { trimWhitespace?: boolean },
): CsvRow;
```

**実装:**

```typescript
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
```

**機能:**

- 引用符で囲まれたフィールドの処理
- エスケープされた引用符（`""`）の処理
- 引用符内の区切り文字を無視

**処理例:**

```typescript
parseLine('"field1","field,with,comma","field3"', ",");
// => ['field1', 'field,with,comma', 'field3']

parseLine('"field with ""quotes"""', ",");
// => ['field with "quotes"']
```

### 4.3 parseLines

複数行をまとめてパースします。

```typescript
/**
 * Parse multiple lines into CSV data
 *
 * Filters out empty lines
 */
export function parseLines(
  lines: string[],
  delimiter: string,
  options?: { trimWhitespace?: boolean },
): CsvData;
```

**実装:**

```typescript
export function parseLines(
  lines: string[],
  delimiter: string,
  options?: { trimWhitespace?: boolean },
): CsvData {
  return lines
    .filter((line) => line.trim().length > 0) // 空行を除外
    .map((line) => parseLine(line, delimiter, options));
}
```

### 4.4 parse (統合関数)

ファイル全体または一部をパースする統合関数です。

```typescript
/**
 * Parse CSV/TSV data with automatic delimiter detection
 */
export function parse(
  lines: string[],
  options?: ParseOptions,
): {
  data: CsvData;
  delimiter: string;
  detectionResult: DelimiterDetectionResult;
};
```

**フロー:**

1. 区切り文字が指定されていない場合は自動検出
2. 全行をパース
3. 結果と検出情報を返す

## 5. Delimiter Detection Algorithm

### 5.1 Consistency Score Calculation

```typescript
function calculateConsistencyScore(columnCounts: number[]): number {
  if (columnCounts.length === 0) return 0;
  if (columnCounts.length === 1) return 1.0;

  const mean = columnCounts.reduce((a, b) => a + b) / columnCounts.length;
  const variance = columnCounts
    .map((count) => Math.pow(count - mean, 2))
    .reduce((a, b) => a + b) / columnCounts.length;
  const stdDev = Math.sqrt(variance);

  // Normalize: lower stdDev = higher score
  // If all rows have same column count, stdDev = 0, score = 1.0
  return 1.0 / (1.0 + stdDev);
}
```

### 5.2 Detection Example

入力:

```
name,age,city
Alice,30,Tokyo
Bob,25,Osaka
```

処理:

- `,` で分割: [3, 3, 3] → stdDev=0 → score=1.0
- `\t` で分割: [1, 1, 1] → stdDev=0 → score=1.0 (but fewer columns)
- `|` で分割: [1, 1, 1] → stdDev=0 → score=1.0 (but fewer columns)

結果: `,` を選択（最もカラム数が多い）

## 6. RFC 4180 Implementation Status

### 6.1 実装済み機能

✅ **Quoted Fields**: `"field with, comma"` ✅ **Escaped Quotes**:
`"field with ""quotes"""`

### 6.2 将来の拡張

以下の機能は将来的に実装予定：

**Multi-line Fields**:

```csv
"field with
newline"
```

現在は単一行のみサポート。複数行フィールドは将来のバージョンで対応予定。

## 7. Performance Considerations

### 7.1 Optimization Strategies

- **Early Exit**: 区切り文字検出は最初のN行のみ（デフォルト100行）
- **Lazy Evaluation**: 必要な範囲のみパース
- **String Pooling**: 同じ値のセルは文字列を共有（将来的に）

### 7.2 Benchmarks

目標パフォーマンス:

- 1万行のCSV: < 100ms
- 10万行のCSV: < 1秒
- 100万行のCSV: 仮想スクロールで対応（全体をパースしない）

## 8. Error Handling

### 8.1 Graceful Degradation

- 不正な形式でもベストエフォートでパース
- エラーは返さず、警告情報を返す

```typescript
type ParseResult = {
  data: CsvData;
  delimiter: string;
  detectionResult: DelimiterDetectionResult;
  warnings: string[]; // e.g., "Inconsistent column count in line 42"
};
```

### 8.2 Edge Cases

- **空ファイル**: 空の配列を返す
- **空行のみ**: 空の配列を返す
- **1行のみ**: 区切り文字検出は最もカラム数が多いものを選択
- **カラム数不一致**: 警告を追加、短い行は空セルで埋める

## 9. Testing Strategy

### 9.1 Unit Tests

```typescript
// Basic parsing
Deno.test("parseLine: simple CSV", () => {
  const result = parseLine("a,b,c", ",");
  assertEquals(result, ["a", "b", "c"]);
});

// Delimiter detection
Deno.test("detectDelimiter: CSV", () => {
  const lines = ["a,b,c", "1,2,3"];
  const result = detectDelimiter(lines);
  assertEquals(result.delimiter, ",");
});

// Edge cases
Deno.test("parseLine: empty cells", () => {
  const result = parseLine("a,,c", ",");
  assertEquals(result, ["a", "", "c"]);
});

Deno.test("parseLines: empty lines", () => {
  const result = parseLines(["a,b", "", "c,d"], ",");
  assertEquals(result, [["a", "b"], ["c", "d"]]);
});
```

### 9.2 Property-Based Tests

```typescript
// Round-trip test
Deno.test("parse/serialize round-trip", () => {
  const original = [["a", "b"], ["c", "d"]];
  const serialized = original.map((row) => row.join(",")).join("\n");
  const parsed = parseLines(serialized.split("\n"), ",");
  assertEquals(parsed, original);
});
```

## 10. API Summary

```typescript
// Public API
export function detectDelimiter(
  lines: string[],
  options?: { maxLines?: number },
): DelimiterDetectionResult;

export function parseLine(
  line: string,
  delimiter: string,
  options?: { trimWhitespace?: boolean },
): CsvRow;

export function parseLines(
  lines: string[],
  delimiter: string,
  options?: { trimWhitespace?: boolean },
): CsvData;

export function parse(
  lines: string[],
  options?: ParseOptions,
): ParseResult;

// Types
export type { CsvCell, CsvData, CsvRow, ParseOptions, ParseResult };
```
