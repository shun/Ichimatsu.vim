# ichimatsu.vim

denopsとTypeScriptで構築された、Vim/Neovim用の高性能CSV/TSVビューア・エディタ。

## 機能

- 📊 **スプレッドシート風の表示**: CSV/TSVファイルを適切な列揃えで整形されたテーブルとして表示
- ⚡ **高性能**: 大規模ファイル（10万行以上）に対応した仮想スクロール
- 🔄 **Vim/Neovim互換**: バッファ書き換え方式により両エディタで動作
- 🎯 **自動検出**: デリミタ（`,`, `\t`, `|`, `;`）を自動検出
- 📝 **RFC 4180対応**: デリミタを含む引用フィールドやエスケープされた引用符に対応
- 🌏 **全角文字対応**: CJK文字（日本語、中文、한국어）の適切な配置
- 🔄 **スクロール時の自動再描画**: スクロール時に自動的にビューを更新（50msデバウンス、lazyredraw最適化）
- 🧪 **十分なテスト**: TDDアプローチによる120以上のテスト

## 必要要件

- Vim 9.0以上 または Neovim 0.9以上
- [denops.vim](https://github.com/vim-denops/denops.vim) v6.0以上
- [Deno](https://deno.land/) 1.40以上

## インストール

### [vim-plug](https://github.com/junegunn/vim-plug)を使用

```vim
Plug 'vim-denops/denops.vim'
Plug 'shun/ichimatsu.vim'
```

### [dein.vim](https://github.com/Shougo/dein.vim)を使用

```vim
call dein#add('vim-denops/denops.vim')
call dein#add('shun/ichimatsu.vim')
```

### [lazy.nvim](https://github.com/folke/lazy.nvim)を使用

```lua
{
  'shun/ichimatsu.vim',
  dependencies = { 'vim-denops/denops.vim' },
  cmd = { 'IchimatsuEnable', 'IchimatsuToggle' },
}
```

## 使い方

### 基本コマンド

| コマンド            | 説明                                   |
| ------------------- | -------------------------------------- |
| `:IchimatsuEnable`  | 現在のバッファでCSVビューを有効化      |
| `:IchimatsuDisable` | CSVビューを無効化し元の内容を復元      |
| `:IchimatsuToggle`  | CSVビューのオン/オフを切り替え         |
| `:IchimatsuRedraw`  | CSVビューを再描画（スクロール後に便利）|
| `:IchimatsuInfo`    | バッファ情報を表示                     |

### クイックスタート

1. CSV/TSVファイルを開く:
   ```vim
   :e data.csv
   ```

2. CSVビューを有効化:
   ```vim
   :IchimatsuEnable
   ```

3. 生データビューに戻す:
   ```vim
   :IchimatsuToggle
   ```

### 例

**元のCSV:**

```csv
name,age,city
Alice,30,Tokyo
Bob,25,Osaka
```

**整形後のビュー:**

```
name   age  city 
Alice  30   Tokyo
Bob    25   Osaka
```

## 設定

### 再描画の最適化

スクロール時の再描画動作をカスタマイズできます：

```vim
" 設定（デフォルト値）
let g:ichimatsu_config = {
      \ 'log_file': '/tmp/ichimatsu/ichimatsu.jsonl',
      \ 'redraw_debounce': 50,
      \ 'redraw_threshold': 5,
      \ }
```

**推奨設定**:
```vim
" カスタムログファイル
let g:ichimatsu_config = {'log_file': '~/.cache/ichimatsu.log'}

" 高速レスポンス重視
let g:ichimatsu_config = {'redraw_debounce': 30, 'redraw_threshold': 3}

" バランス重視（デフォルト）
let g:ichimatsu_config = {'redraw_debounce': 50, 'redraw_threshold': 5}

" 安定性重視
let g:ichimatsu_config = {'redraw_debounce': 100, 'redraw_threshold': 10}
```

## アーキテクチャ

ichimatsu.vimはVim scriptとTypeScriptを明確に分離しています:

- **Vim Scriptレイヤー**: 最小限のコマンド定義とdenops統合
- **TypeScriptレイヤー**: 重い処理（パース、レンダリング、ファイルI/O）
- **仮想スクロール**: 大規模ファイルの可視部分のみを読み込み
- **関数型設計**: 純粋関数、不変データ構造

## パフォーマンス

MacBook Pro M1でのベンチマーク:

| ファイルサイズ | 行数      | 開く時間          | スクロール時間 |
| -------------- | --------- | ----------------- | -------------- |
| 1 MB           | 10,000    | ~50ms             | ~10ms          |
| 10 MB          | 100,000   | ~500ms            | ~20ms          |
| 100 MB         | 1,000,000 | 仮想スクロール    | ~20ms          |

## 開発

### テストの実行

```bash
deno task test
```

### 型チェック

```bash
deno task check
```

### リント

```bash
deno task lint
```

### フォーマット

```bash
deno task fmt
```

## 設計原則

- **TDD**: すべての機能はテスト駆動開発
- **関数型プログラミング**: 純粋関数、クラスなし
- **型安全性**: strictモードのTypeScript
- **パフォーマンス優先**: 仮想スクロール、キャッシング
- **Vim互換性**: VimとNeovimの両方で動作

## ロードマップ

### v1.0（現在）

- ✅ CSV/TSV表示
- ✅ デリミタ自動検出
- ✅ 仮想スクロール
- ✅ RFC 4180準拠（引用フィールド、エスケープされた引用符）
- ✅ 全角文字対応（CJK）
- ✅ スクロール時の自動再描画
- ✅ 基本的な編集（セル、行、列）
- ✅ ファイル保存

### v1.1（予定）

- [ ] 複数行フィールド対応（RFC 4180）
- [ ] ソートとフィルタリング
- [ ] 列の型検出
- [ ] Undo/Redo対応

### v2.0（将来）

- [ ] 数式対応
- [ ] 異なる形式へのエクスポート
- [ ] 外部ツールとの統合

## コントリビューション

コントリビューションを歓迎します！以下をお願いします:

1. テストを先に書く（TDD）
2. 関数型プログラミングスタイルに従う
3. `interface`や`class`ではなく`type`を使用
4. 提出前にテストとリントを実行

## ライセンス

MITライセンス - 詳細はLICENSEファイルを参照

## 謝辞

- [csvview.nvim](https://github.com/hat0uma/csvview.nvim) - CSV表示のインスピレーション
- [ddx.vim](https://github.com/Shougo/ddx.vim) - 仮想スクロールのリファレンス
- [denops.vim](https://github.com/vim-denops/denops.vim) - Denoベースのプラグインフレームワーク

## 作者

shun ([@shun](https://github.com/shun))
