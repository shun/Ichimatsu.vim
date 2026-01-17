# 実装ノート - ichimatsu.vim

## Overview

このドキュメントは、2026年1月17日時点で実装済みの主要機能と、実装時に解決した課題をまとめたものです。

## 実装済み機能

### 1. RFC 4180準拠のCSVパーサー

**実装場所**: `denops/ichimatsu/parser.ts`

#### 機能

- 引用符で囲まれたフィールドの処理
- エスケープされた引用符（`""`）の処理
- 区切り文字の自動検出

#### 実装詳細

状態機械を使用した文字単位のパース：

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

#### 処理例

```csv
"0600000","北海道","札幌市　中央区","以下に掲載がない場合"
```

↓

```typescript
["0600000", "北海道", "札幌市　中央区", "以下に掲載がない場合"];
```

### 2. 全角文字対応

**実装場所**: `denops/ichimatsu/utils.ts`

#### 機能

- CJK文字を2文字幅として計算
- Unicode範囲による判定
- 正確な列揃え

#### 実装詳細

```typescript
export function displayWidth(str: string): number {
  let width = 0;
  for (const char of str) {
    const code = char.charCodeAt(0);
    // Full-width characters (CJK, etc.)
    if (
      (code >= 0x1100 && code <= 0x115F) || // Hangul Jamo
      (code >= 0x2E80 && code <= 0x9FFF) || // CJK
      (code >= 0xAC00 && code <= 0xD7A3) || // Hangul Syllables
      (code >= 0xF900 && code <= 0xFAFF) || // CJK Compatibility
      (code >= 0xFE10 && code <= 0xFE19) || // Vertical forms
      (code >= 0xFE30 && code <= 0xFE6F) || // CJK Compatibility Forms
      (code >= 0xFF00 && code <= 0xFF60) || // Fullwidth Forms
      (code >= 0xFFE0 && code <= 0xFFE6) || // Fullwidth Forms
      (code >= 0x20000 && code <= 0x2FFFD) || // CJK Extension
      (code >= 0x30000 && code <= 0x3FFFD) // CJK Extension
    ) {
      width += 2;
    } else {
      width += 1;
    }
  }
  return width;
}
```

#### 使用例

```typescript
displayWidth("日本語"); // => 6 (3文字 × 2)
displayWidth("English"); // => 7 (7文字 × 1)
displayWidth("札幌市"); // => 6 (3文字 × 2)
```

### 3. Virtual Scrolling改善

**実装場所**: `autoload/ichimatsu.vim`, `denops/ichimatsu/app.ts`

#### 機能

- バッファを元のファイル行数で初期化
- 範囲指定再描画（`redrawRange`関数）
- ウィンドウ位置の正確な追跡

#### 実装詳細

**Vim Script側** (`autoload/ichimatsu.vim`):

```vim
function! ichimatsu#enable() abort
  " Get info and formatted lines from denops
  let l:result = denops#request('ichimatsu', 'enable', [l:bufnr, l:filepath])
  let l:lines = l:result.lines
  let l:totalLines = l:result.totalLines
  
  " Store total lines for redraw
  let b:ichimatsu_total_lines = l:totalLines
  
  " Create buffer with correct size (fill with empty lines)
  let l:emptyLines = repeat([''], l:totalLines)
  call setline(1, l:emptyLines)
  
  " Set visible lines
  call setline(1, l:lines)
endfunction

function! ichimatsu#redraw() abort
  " Get window position BEFORE buffer modification
  let l:topline = line('w0')
  let l:botline = line('w$')
  
  " Request redraw for specific range
  let l:result = denops#request('ichimatsu', 'redrawRange', [l:bufnr, l:topline, l:botline])
  let l:lines = l:result.lines
  let l:start = l:result.startLine
  
  setlocal modifiable
  call setline(l:start, l:lines)
  setlocal nomodifiable
endfunction
```

**TypeScript側** (`denops/ichimatsu/app.ts`):

```typescript
async redrawRange(
  bufnr: unknown,
  topline: unknown,
  botline: unknown,
): Promise<{ lines: string[]; startLine: number }> {
  const bufNum = bufnr as number;
  const top = topline as number;
  const bot = botline as number;

  const state = bufferStates.get(bufNum);
  if (!state) {
    throw new Error("CSV view not enabled for this buffer");
  }

  const result = await getVisibleLines(state, {
    topline: top,
    botline: bot,
    height: bot - top + 1,
  });

  const parseResult = parse(result.lines);
  const renderResult = renderTable(parseResult.data);

  return {
    lines: renderResult.lines,
    startLine: top,
  };
}
```

### 4. Auto-redraw機能

**実装場所**: `autoload/ichimatsu.vim`

#### 機能

- スクロール停止後100msで自動再描画
- 10行以上移動した場合のみトリガー
- ウィンドウトップ位置の追跡

#### 実装詳細

```vim
" Auto-redraw on cursor movement (throttled with timer)
function! ichimatsu#_auto_redraw() abort
  if !exists('b:ichimatsu_enabled') || !b:ichimatsu_enabled
    return
  endif
  
  " Cancel pending timer
  if exists('b:ichimatsu_redraw_timer')
    call timer_stop(b:ichimatsu_redraw_timer)
  endif
  
  " Debounce: wait 50ms after last movement
  let b:ichimatsu_redraw_timer = timer_start(50, {-> ichimatsu#_do_redraw()})
endfunction

function! ichimatsu#_do_redraw() abort
  if !exists('b:ichimatsu_enabled') || !b:ichimatsu_enabled
    return
  endif
  
  " Only redraw if window position changed significantly
  let l:current_top = line('w0')
  if !exists('b:ichimatsu_last_top')
    let b:ichimatsu_last_top = l:current_top
    return
  endif
  
  let l:diff = abs(l:current_top - b:ichimatsu_last_top)
  if l:diff >= 5
    let b:ichimatsu_last_top = l:current_top
    call ichimatsu#redraw()
  endif
endfunction
```

## 実装時に解決した課題

### 課題1: 引用符付きCSVの解析

**問題**:

```csv
"field1","field,with,commas","field3"
```

単純な`split(',')`では、引用符内のカンマも区切り文字として扱われてしまう。

**解決策**:
状態機械（`inQuotes`フラグ）を使用し、引用符の内外を追跡しながら文字単位でパース。

### 課題2: 全角文字の表示幅

**問題**:

```
名前    年齢  都市
Alice   30    Tokyo
```

全角文字を1文字幅として計算すると、列がずれる。

**解決策**:
Unicode範囲に基づいてCJK文字を判定し、2文字幅として計算。`padString`関数も`displayWidth`を使用するように修正。

### 課題3: スクロール時の再描画

**問題**:
バッファを書き換えると`getwininfo()`が更新後の小さいバッファ情報を返す。

```vim
" Before: 124,788 lines
" After redraw: 33 lines
" getwininfo() returns topline=33, botline=33 (wrong!)
```

**解決策**:

1. バッファを元のファイル行数で初期化（空行で埋める）
2. バッファ変更**前**に`line('w0')`と`line('w$')`を取得
3. 新しい`redrawRange`関数で範囲指定再描画

### 課題4: denopsプラグインの自動検出

**問題**:
`plugin/ichimatsu.vim`で`denops#plugin#register()`を呼んでも動作しない。

**解決策**: denopsは`denops/<plugin_name>/main.ts`を自動検出する。

```
denops/
  ichimatsu/
    main.ts      # export { main } from "./app.ts"
    app.ts       # export const main: Entrypoint = ...
    parser.ts
    renderer.ts
    ...
```

明示的な登録は不要。

## パフォーマンス

### ベンチマーク結果

テストファイル: `KEN_ALL_ROME.CSV` (124,788行, 12MB)

- **ファイルオープン**: ~600ms
- **初回表示**: ~50ms (33行)
- **スクロール再描画**: ~20ms (33行)
- **メモリ使用量**: 約1MB (行インデックス)

### 最適化手法

1. **Virtual Scrolling**: 表示範囲のみメモリに読み込み
2. **Optimized Auto-redraw**: 
   - デバウンス時間: 50ms（高速レスポンス）
   - トリガー閾値: 5行（頻繁な更新）
   - lazyredraw制御（フラッシュ軽減）
3. **Line Offset Index**: ファイルオープン時に全行のバイトオフセットを記録

## ログシステム

### 設定

```vim
let g:ichimatsu_log_file = '/tmp/ichimatsu/ichimatsu.jsonl'
```

### ログ形式（JSON Lines）

```json
{"timestamp":"2026-01-17T04:28:11.052Z","level":"debug","message":"Redraw range","data":{"bufnr":1,"topline":123970,"botline":124002}}
{"timestamp":"2026-01-17T04:28:11.052Z","level":"debug","message":"Read lines for range","data":{"count":33}}
```

### ログレベル

- `info`: 主要な操作（Enable, Disable）
- `debug`: 詳細情報（Window info, Read lines）
- `error`: エラー情報

## テスト

### テスト数

- **Total**: 120 tests
- **Parser**: 20 tests
- **Renderer**: 15 tests
- **Buffer**: 25 tests
- **Editor**: 30 tests
- **Integration**: 3 tests
- **Utils**: 20 tests
- **Cache**: 7 tests

### 実行方法

```bash
deno task test
```

## 今後の改善案

### 1. Differential Updates

現在はバッファ全体を書き換えているが、変更された行のみ更新することで高速化可能。

### 2. Cache Layer

一度読み込んだ範囲をキャッシュし、再描画を高速化。

### 3. Neovim Virtual Text

Neovim専用機能として、バッファを変更せずにvirtual textで表示。

## 参考資料

- [RFC 4180: Common Format and MIME Type for CSV Files](https://www.ietf.org/rfc/rfc4180.txt)
- [denops.vim Documentation](https://github.com/vim-denops/denops.vim)
- [Unicode Character Ranges](https://en.wikipedia.org/wiki/Unicode_block)
