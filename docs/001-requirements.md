# 要件定義 - ichimatsu.vim

## 1. Overview

ichimatsu.vimは、Vim/Neovimで大容量のCSV/TSVファイルをスプレッドシート風に表示・編集するためのプラグインです。

## 2. Goals

### Primary Goals

- Vim/Neovim両対応のCSV/TSVビューアー・エディタ
- 大容量ファイル（数万行以上）の高速表示
- スプレッドシート的な編集機能（セル編集、行/列操作）

### Secondary Goals

- 区切り文字の自動検出
- RFC 4180準拠のCSVパーサー（将来的に）
- JSRでの公開

## 3. Functional Requirements

### 3.1 表示機能

- **FR-1.1**: CSV/TSVファイルを整形されたテーブル形式で表示
- **FR-1.2**: カラム幅を自動計算し、見やすく整列
- **FR-1.3**: 区切り文字（`,`, `\t`, `|`, `;`等）の自動検出
- **FR-1.4**: 仮想スクロールによる大容量ファイル対応

### 3.2 編集機能

- **FR-2.1**: セル内容の編集
- **FR-2.2**: 行の追加・削除
- **FR-2.3**: 列の追加・削除
- **FR-2.4**: 編集内容のファイル保存

### 3.3 コマンド

- **FR-3.1**: `:IchimatsuEnable` - CSV表示モードを有効化
- **FR-3.2**: `:IchimatsuDisable` - CSV表示モードを無効化
- **FR-3.3**: `:IchimatsuToggle` - CSV表示モードの切り替え

## 4. Non-Functional Requirements

### 4.1 Performance

- **NFR-1.1**: 10万行のCSVファイルを1秒以内に初期表示
- **NFR-1.2**: スクロール時の再描画を100ms以内に完了
- **NFR-1.3**: メモリ使用量を表示範囲に比例させる（全体をメモリに展開しない）

### 4.2 Compatibility

- **NFR-2.1**: Vim 9.0以上をサポート
- **NFR-2.2**: Neovim 0.9以上をサポート
- **NFR-2.3**: denops.vim v6.0以上に依存

### 4.3 Maintainability

- **NFR-3.1**: TypeScript実装（class禁止、type使用）
- **NFR-3.2**: 関数型プログラミングスタイル（純粋関数、immutable）
- **NFR-3.3**: テストカバレッジ80%以上
- **NFR-3.4**: Vim scriptは最小限（コマンド定義とdenops呼び出しのみ）

### 4.4 Usability

- **NFR-4.1**: 既存のVimバッファ操作と一貫性のあるUI
- **NFR-4.2**: 元のCSV/TSVファイルを破壊しない
- **NFR-4.3**: エラーメッセージは日本語・英語両対応

## 5. Constraints

### 5.1 Technical Constraints

- **C-1.1**: denops.vimフレームワークを使用
- **C-1.2**: Deno 1.40以上が必要
- **C-1.3**: バッファ書き換え方式（virtual textは使用しない）

### 5.2 Design Constraints

- **C-2.1**: TypeScript側でclassを使用しない
- **C-2.2**: interfaceではなくtypeで型定義
- **C-2.3**: 純粋関数とimmutableなデータ構造を優先

## 6. Out of Scope (初期バージョン)

以下の機能は初期バージョンでは実装しない：

- **OS-1**: ソート・フィルタリング機能
- **OS-2**: 数式・計算機能
- **OS-3**: Excel/Googleスプレッドシートとの相互変換
- **OS-4**: 複数行にまたがるセル（RFC 4180の完全対応）
- **OS-5**: カラムの型検出・バリデーション

## 7. Success Criteria

### 7.1 Minimum Viable Product (MVP)

- CSV/TSVファイルを整形表示できる
- セルを編集してファイルに保存できる
- 1万行のファイルを快適に操作できる
- Vim/Neovim両方で動作する

### 7.2 Version 1.0

- 10万行のファイルを快適に操作できる
- 行/列の追加・削除ができる
- 区切り文字を自動検出できる
- テストカバレッジ80%以上

## 8. Risks and Mitigation

### 8.1 Performance Risks

- **Risk**: 大容量ファイルでのメモリ不足
- **Mitigation**: 仮想スクロールで表示範囲のみメモリに保持

### 8.2 Compatibility Risks

- **Risk**: Vim/Neovimのバージョン差異
- **Mitigation**: バッファ書き換え方式で両対応、denopsが差異を吸収

### 8.3 Usability Risks

- **Risk**: 編集モードと表示モードの切り替えが煩雑
- **Mitigation**: シンプルなコマンド体系、バッファローカルな状態管理

## 9. Dependencies

- **denops.vim**: v6.0以上
- **Deno**: 1.40以上
- **Vim**: 9.0以上 または Neovim 0.9以上

## 10. Timeline

- **Phase 1 (Week 1-2)**: 基盤・パーサー・バッファ管理
- **Phase 2 (Week 3)**: レンダラー・Vim連携
- **Phase 3 (Week 4)**: 編集機能・保存機能
- **Phase 4 (Week 5)**: 最適化・ドキュメント
