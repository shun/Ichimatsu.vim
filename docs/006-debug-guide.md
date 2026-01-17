# デバッグガイド - ichimatsu.vim

## デバッグログ機能

ichimatsu.vimには詳細なデバッグログ機能が組み込まれています。

## コマンド

### デバッグログを有効化

```vim
:IchimatsuDebugEnable
```

ログレベルを指定することもできます：

```vim
:IchimatsuDebugEnable debug   " すべてのログ（デフォルト）
:IchimatsuDebugEnable info    " info以上
:IchimatsuDebugEnable warn    " warn以上
:IchimatsuDebugEnable error   " errorのみ
```

### デバッグログを無効化

```vim
:IchimatsuDebugDisable
```

### ログを表示

```vim
:IchimatsuDebugLogs
```

新しいバッファにログが表示されます。

### ログをクリア

```vim
:IchimatsuDebugClear
```

## 使用例

### 基本的なデバッグフロー

```vim
" 1. デバッグを有効化
:IchimatsuDebugEnable

" 2. CSVファイルを開く
:e test.csv

" 3. CSV表示を有効化
:IchimatsuEnable

" 4. ログを確認
:IchimatsuDebugLogs
```

### 問題が発生した場合

```vim
" 1. デバッグを有効化
:IchimatsuDebugEnable debug

" 2. 問題を再現
:IchimatsuEnable

" 3. ログを確認
:IchimatsuDebugLogs

" 4. ログをファイルに保存
:w ~/ichimatsu-debug.log
```

## ログの内容

デバッグログには以下の情報が含まれます：

- **タイムスタンプ**: ログが記録された時刻
- **ログレベル**: debug, info, warn, error
- **メッセージ**: 何が起きたか
- **データ**: 関連する詳細情報（JSON形式）

### ログ例

```
2026-01-17T10:00:00.000Z [info] Enable CSV view {"bufnr":1,"filepath":"/path/to/file.csv"}
2026-01-17T10:00:00.100Z [debug] Opening file {"path":"/path/to/file.csv"}
2026-01-17T10:00:00.200Z [debug] File opened {"totalLines":100,"fileSize":5000}
2026-01-17T10:00:00.300Z [debug] Window info {"topline":1,"botline":50,"height":50}
2026-01-17T10:00:00.400Z [debug] Read lines {"count":50}
2026-01-17T10:00:00.500Z [debug] Parsed data {"delimiter":",","rows":50,"warnings":[]}
2026-01-17T10:00:00.600Z [debug] Rendered table {"lines":50,"columnWidths":[10,5,15]}
2026-01-17T10:00:00.700Z [info] CSV view enabled successfully
```

## トラブルシューティング

### ログが表示されない

デバッグが有効になっているか確認：

```vim
:IchimatsuDebugEnable
```

### ログが多すぎる

ログレベルを上げる：

```vim
:IchimatsuDebugEnable info
```

### 古いログを削除

```vim
:IchimatsuDebugClear
```

## パフォーマンス

- ログは最大1000エントリまで保持されます
- 古いログは自動的に削除されます
- デバッグを無効にすればオーバーヘッドはほぼゼロです

## 開発者向け

TypeScriptコードからログを記録：

```typescript
import * as logger from "./logger.ts";

// デバッグログ
logger.debug("Detailed information", { data: value });

// 情報ログ
logger.info("Normal operation", { status: "ok" });

// 警告ログ
logger.warn("Something unusual", { issue: "minor" });

// エラーログ
logger.error("Operation failed", { error: e.message });
```
