# アーキテクチャ設計 - ichimatsu.vim

## 1. System Architecture

### 1.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    User (Vim/Neovim)                    │
└────────────────────────┬────────────────────────────────┘
                         │
                         │ Commands (:IchimatsuEnable, etc.)
                         ▼
┌─────────────────────────────────────────────────────────┐
│              Vim Script Layer                           │
│  ┌───────────────────┐  ┌──────────────────────┐       │
│  │ plugin/           │  │ autoload/            │       │
│  │ ichimatsu.vim     │─▶│ ichimatsu.vim        │       │
│  │ (Commands)        │  │ (Core functions)     │       │
│  └───────────────────┘  └──────────┬───────────┘       │
└─────────────────────────────────────┼───────────────────┘
                                      │
                                      │ denops RPC
                                      ▼
┌─────────────────────────────────────────────────────────┐
│              TypeScript Layer (denops)                  │
│  ┌───────────────────────────────────────────────────┐ │
│  │ app.ts (Entry Point & Dispatcher)                 │ │
│  └───────────────────────────────────────────────────┘ │
│                         │                               │
│         ┌───────────────┼───────────────┐               │
│         ▼               ▼               ▼               │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐         │
│  │ parser.ts│    │buffer.ts │    │renderer  │         │
│  │          │    │          │    │.ts       │         │
│  └──────────┘    └──────────┘    └──────────┘         │
│         │               │               │               │
│         └───────────────┼───────────────┘               │
│                         ▼                               │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐         │
│  │ editor.ts│    │ writer.ts│    │ cache.ts │         │
│  └──────────┘    └──────────┘    └──────────┘         │
│                                                         │
│  ┌──────────┐    ┌──────────┐                          │
│  │ types.ts │    │ utils.ts │                          │
│  └──────────┘    └──────────┘                          │
└─────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│                  File System                            │
│              (CSV/TSV Files)                            │
└─────────────────────────────────────────────────────────┘
```

### 1.2 Component Responsibilities

#### Vim Script Layer

- **plugin/ichimatsu.vim**: コマンド定義（`:IchimatsuEnable`等）
- **autoload/ichimatsu.vim**: denops呼び出し、バッファ管理、状態保持

#### TypeScript Layer

- **app.ts**: denopsエントリポイント、RPCディスパッチャー
- **parser.ts**: CSV/TSVパース、区切り文字検出
- **buffer.ts**: ファイルI/O、仮想スクロール、チャンク読み込み
- **renderer.ts**: テーブル整形、カラム幅計算
- **editor.ts**: セル編集、行/列操作
- **writer.ts**: データシリアライズ、ファイル保存
- **cache.ts**: パース結果・カラム幅のキャッシュ
- **types.ts**: 型定義
- **utils.ts**: ユーティリティ関数

### 1.3 denops Plugin Auto-detection

ichimatsu.vimは、denopsの自動検出機能を使用してプラグインを登録します。

#### ディレクトリ構造

```
denops/
  ichimatsu/
    main.ts      # export { main } from "./app.ts"
    app.ts       # export const main: Entrypoint = ...
    parser.ts
    renderer.ts
    buffer.ts
    ...
```

#### 自動検出の仕組み

denops.vimは起動時に以下のパターンでプラグインを自動検出します：

1. `denops/<plugin_name>/main.ts` を探す
2. `main.ts` から `main` 関数をエクスポート
3. 自動的にプラグインとして登録

**メリット:**

- `plugin/ichimatsu.vim` で明示的な `denops#plugin#register()` 呼び出しが不要
- プラグインマネージャーとの互換性が高い
- シンプルな構成

**main.ts の実装:**

```typescript
export { main } from "./app.ts";
```

**app.ts の実装:**

```typescript
import type { Denops, Entrypoint } from "https://deno.land/x/denops_std@v6/mod.ts";

export const main: Entrypoint = (denops: Denops) => {
  denops.dispatcher = {
    async init(config: unknown): Promise<void> {
      // Initialize plugin
    },
    async enable(bufnr: unknown, filepath: unknown): Promise<...> {
      // Enable CSV view
    },
    // ...
  };
};
```

## 2. Data Flow

### 2.1 Enable Flow (表示モード有効化)

```
User: :IchimatsuEnable
  │
  ▼
plugin/ichimatsu.vim: IchimatsuEnable command
  │
  ▼
autoload/ichimatsu.vim: ichimatsu#enable()
  │ ├─ Save original buffer content
  │ ├─ Get file path
  │ └─ Call denops
  ▼
app.ts: enable(bufnr, filepath, options)
  │
  ▼
buffer.ts: openFile(filepath)
  │ └─ Open file handle
  │ └─ Get file size
  ▼
buffer.ts: getVisibleLines(startLine, endLine)
  │ └─ Read chunk from file
  ▼
parser.ts: detectDelimiter(lines)
  │ └─ Analyze first N lines
  ▼
parser.ts: parseLines(lines, delimiter)
  │ └─ Split into cells
  ▼
renderer.ts: calculateColumnWidths(parsedData)
  │ └─ Find max width per column
  ▼
renderer.ts: renderTable(parsedData, widths)
  │ └─ Format each row with padding
  ▼
app.ts: return formatted lines
  │
  ▼
autoload/ichimatsu.vim: receive formatted lines
  │ └─ Replace buffer content
  │ └─ Set buffer options (nomodifiable, etc.)
  ▼
User: See formatted CSV table
```

### 2.2 Scroll Flow (スクロール時の再描画)

```
User: Scroll buffer
  │
  ▼
autoload/ichimatsu.vim: CursorMoved autocmd
  │ └─ Detect visible range change
  ▼
app.ts: redraw(bufnr, startLine, endLine)
  │
  ▼
cache.ts: check cache for range
  │ ├─ Cache hit → return cached data
  │ └─ Cache miss → continue
  ▼
buffer.ts: getVisibleLines(startLine, endLine)
  │
  ▼
parser.ts: parseLines(lines, delimiter)
  │
  ▼
renderer.ts: renderTable(parsedData, cachedWidths)
  │
  ▼
cache.ts: store result
  │
  ▼
autoload/ichimatsu.vim: update buffer
```

### 2.3 Edit Flow (セル編集)

```
User: Edit cell content
  │
  ▼
autoload/ichimatsu.vim: TextChanged autocmd
  │ └─ Get cursor position
  │ └─ Get modified line
  ▼
app.ts: updateCell(bufnr, row, col, newValue)
  │
  ▼
editor.ts: getCellPosition(cursorPos, columnWidths)
  │ └─ Calculate which cell was edited
  ▼
editor.ts: updateCell(data, row, col, newValue)
  │ └─ Update in-memory data
  ▼
cache.ts: invalidate affected cache
  │
  ▼
renderer.ts: renderTable(updatedData, widths)
  │
  ▼
autoload/ichimatsu.vim: update buffer
```

### 2.4 Save Flow (ファイル保存)

```
User: :w or :IchimatsuSave
  │
  ▼
autoload/ichimatsu.vim: ichimatsu#save()
  │
  ▼
app.ts: save(bufnr, filepath)
  │
  ▼
writer.ts: serializeData(data, delimiter)
  │ └─ Convert cells back to CSV/TSV
  ▼
writer.ts: writeFile(filepath, serialized)
  │ └─ Write to file
  ▼
app.ts: return success
  │
  ▼
autoload/ichimatsu.vim: show message
```

## 3. State Management

### 3.1 Vim Script State (Buffer-local)

```vim
b:ichimatsu_enabled     " boolean: CSV mode enabled
b:ichimatsu_original    " list: original buffer lines
b:ichimatsu_filepath    " string: file path
b:ichimatsu_delimiter   " string: detected delimiter
```

### 3.2 TypeScript State (In-memory)

```typescript
type BufferState = {
  bufnr: number;
  filepath: string;
  fileHandle: Deno.FsFile | null;
  fileSize: number;
  delimiter: string;
  data: CsvRow[];
  columnWidths: number[];
};

type CacheState = {
  parsedLines: Map<string, CsvRow[]>; // key: "startLine-endLine"
  columnWidths: number[];
};
```

## 4. Performance Considerations

### 4.1 Virtual Scrolling

- ファイル全体をメモリに読み込まない
- 表示範囲（viewport）のみパース・レンダリング
- スクロール時に動的にチャンクを読み込み

### 4.2 Caching Strategy

- **Parse Cache**: 行範囲ごとにパース結果をキャッシュ
- **Column Width Cache**: カラム幅は全体で1回だけ計算
- **LRU Eviction**: メモリ制限に達したら古いキャッシュを削除

### 4.3 Lazy Evaluation

- 区切り文字検出は最初のN行のみ（デフォルト100行）
- カラム幅計算も最初のN行のみ（デフォルト1000行）

## 5. Error Handling

### 5.1 File Errors

- ファイルが存在しない → エラーメッセージ表示、モード無効化
- ファイルが読み込めない → エラーメッセージ表示、モード無効化
- ファイルが大きすぎる → 警告表示、仮想スクロールで対応

### 5.2 Parse Errors

- 不正なCSV形式 → ベストエフォートでパース、警告表示
- 区切り文字検出失敗 → デフォルト（`,`）を使用、警告表示

### 5.3 Edit Errors

- 保存失敗 → エラーメッセージ表示、データは保持
- 不正な編集 → バリデーション、エラーメッセージ表示

## 6. Extension Points

### 6.1 Parser Adapter Pattern

将来的にRFC 4180完全対応やカスタムパーサーを追加可能：

```typescript
type ParserAdapter = {
  detectDelimiter: (lines: string[]) => string;
  parseLine: (line: string, delimiter: string) => string[];
  parseLines: (lines: string[], delimiter: string) => CsvRow[];
};

// 初期実装: SimpleParser
// 将来実装: Rfc4180Parser, CustomParser
```

### 6.2 Renderer Customization

表示スタイルのカスタマイズポイント：

```typescript
type RenderOptions = {
  minColumnWidth: number;
  maxColumnWidth: number;
  padding: number;
  alignment: "left" | "right" | "center";
};
```

## 7. Testing Strategy

### 7.1 Unit Tests

- 各モジュール（parser, buffer, renderer, editor）を独立してテスト
- 純粋関数なのでテストが容易

### 7.2 Integration Tests

- app.ts経由でエンドツーエンドのフローをテスト
- モックファイルシステムを使用

### 7.3 Performance Tests

- 大容量ファイル（10万行）でのベンチマーク
- メモリ使用量の測定

## 8. Security Considerations

- ファイルパスのサニタイゼーション（パストラバーサル対策）
- ファイルサイズ制限（DoS対策）
- 権限チェック（読み取り専用ファイルの扱い）
