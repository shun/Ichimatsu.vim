# 設定ガイド - ichimatsu.vim

## 設定方法

### ログファイルの設定

`init.vim` または `.vimrc` に以下を追加：

```vim
" ログファイルのパスを設定（ログ機能が有効になります）
let g:ichimatsu_log_file = expand('~/.cache/ichimatsu.log')

" ログレベルを設定（オプション）
let g:ichimatsu_log_level = 'debug'  " debug, info, warn, error
```

### ログレベル

- `debug` - すべてのログ（デフォルト）
- `info` - 情報、警告、エラー
- `warn` - 警告とエラー
- `error` - エラーのみ

## 設定例

### 基本設定

```vim
" ~/.config/nvim/init.vim

" ログを有効化
let g:ichimatsu_log_file = expand('~/.cache/ichimatsu.log')
let g:ichimatsu_log_level = 'info'
```

### 開発用設定

```vim
" デバッグ用の詳細ログ
let g:ichimatsu_log_file = expand('~/ichimatsu-debug.log')
let g:ichimatsu_log_level = 'debug'
```

### ログ無効化

```vim
" ログファイルを設定しなければログは無効
" let g:ichimatsu_log_file = ''
```

## ログファイルの確認

### コマンドで確認

```vim
" ログファイルのパスを表示
:IchimatsuDebugLogFile

" ログをバッファに表示
:IchimatsuDebugLogs

" ログファイルを直接開く
:e ~/.cache/ichimatsu.log
```

### ターミナルで確認

```bash
# リアルタイムでログを監視
tail -f ~/.cache/ichimatsu.log

# 最新のログを表示
tail -n 50 ~/.cache/ichimatsu.log

# エラーのみ表示
grep '\[error\]' ~/.cache/ichimatsu.log
```

## ログ管理

### ログをクリア

```vim
" メモリ内のログをクリア
:IchimatsuDebugClear

" ログファイルをクリア
:IchimatsuDebugClearFile
```

### ログレベルを変更

```vim
" 実行時に変更
:IchimatsuDebugEnable debug
:IchimatsuDebugEnable info
:IchimatsuDebugEnable warn
:IchimatsuDebugEnable error
```

## トラブルシューティング

### ログが出力されない

1. ログファイルが設定されているか確認：
   ```vim
   :IchimatsuDebugLogFile
   ```

2. ディレクトリが存在するか確認：
   ```bash
   mkdir -p ~/.cache
   ```

3. 書き込み権限があるか確認：
   ```bash
   touch ~/.cache/ichimatsu.log
   ```

### ログファイルが大きくなりすぎた

```bash
# ログファイルを削除
rm ~/.cache/ichimatsu.log

# または Vim から
:IchimatsuDebugClearFile
```

### ログレベルを変更したい

```vim
" vimrc を編集
let g:ichimatsu_log_level = 'info'

" または実行時に変更
:IchimatsuDebugEnable info
```

## 推奨設定

### 通常使用

```vim
" 問題が発生したときのみログを確認
let g:ichimatsu_log_file = expand('~/.cache/ichimatsu.log')
let g:ichimatsu_log_level = 'warn'
```

### 開発・デバッグ

```vim
" 詳細なログを記録
let g:ichimatsu_log_file = expand('~/ichimatsu-debug.log')
let g:ichimatsu_log_level = 'debug'
```

### 本番環境

```vim
" ログを無効化（パフォーマンス優先）
" g:ichimatsu_log_file を設定しない
```

## ログの内容

ログには以下の情報が記録されます：

- タイムスタンプ（ISO 8601形式）
- ログレベル
- メッセージ
- 関連データ（JSON形式）

### ログ例

```
2026-01-17T10:00:00.000Z [info] Enable CSV view {"bufnr":1,"filepath":"/path/to/file.csv"}
2026-01-17T10:00:00.100Z [debug] Opening file {"path":"/path/to/file.csv"}
2026-01-17T10:00:00.200Z [debug] File opened {"totalLines":100,"fileSize":5000}
2026-01-17T10:00:00.300Z [info] CSV view enabled successfully
```
