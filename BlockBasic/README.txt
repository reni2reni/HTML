BlockBasic modular version
==========================

使い方:
1. ZIPを展開してください。
2. 展開した BlockBasic-modular フォルダー内の BlockBasic.html をブラウザーで開いてください。
3. js フォルダーは BlockBasic.html と同じ階層に置いてください。

構成:
js/01-block-definitions.js  ブロック定義・初期値
js/02-i18n.js               日本語／英語切り替え
js/03-state-storage.js      アプリ状態・Undo/Redo・基本保存
js/04-tree.js               ブロックツリー操作
js/05-expression.js         数式評価・式パーサー
js/06-palette.js            命令パレット
js/07-drag-drop.js          ドラッグ＆ドロップ
js/08-workspace.js          ワークスペース描画・編集
js/09-runtime.js            BASIC実行エンジン・描画ランタイム
js/10-app-controls.js       ツールバー・ショートカット
js/11-assets.js             色パレット・画像アトラス・画像保存読込
js/12-sprite-editor.js      スプライトキャラクターエディタ
js/13-mml-editor.js         MMLシーケンサー

注意:
- JavaScriptは元の実行順を維持した通常の script として読み込みます。
- ファイルを個別に移動・改名せず、HTMLとjsフォルダーの相対位置を維持してください。
- 各JavaScriptファイルの構文チェック（node --check）は通過しています。
- 実ブラウザー上での全機能の動作確認は未実施です。
