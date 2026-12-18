# CLAUDE.md

職業比較アプリの紹介LP。HTML / SCSS / JavaScript（フレームワーク・ライブラリなし）で、GitHub Pages にそのまま置いて公開する。

## CSS（SCSS）

- スタイルは `scss/` に書く。`css/style.css` は `npm run build` で書き出すファイルなので、直接編集しない
- SCSS を変更したら、作業の最後に必ず `npm run build` を実行し、`css/style.css` も一緒に更新する（GitHub Pages はビルドしないため、書き出した CSS もコミットする）
- 手元で確認しながら作業するときは `npm run dev`（変更を監視して自動で書き出す。ソースマップ付きで圧縮しない）。コミットの前には `npm run build`（圧縮版）を実行し直す
- HTML の確認は W3C の Nu Html Checker（vnu.jar）でエラー 0 を保つ。CSS のチェックでは、まだ対応していない新しい仕様（コンテナクエリなど）がエラーになるので使わない
- 初回は `npm install` が必要
- ブレイクポイントは `mq(md)`（768px 以上）・`mq(lg)`（1024px 以上）・`mq-down(md)`・`mq-between(md, lg)` の mixin を使う（`scss/foundation/_mixins.scss`）
- クラス名は BEM（`block__element--modifier`）。タグセレクタ（`.list a`）や、別の Block の中身を親から指定する書き方（`.btn .icon`）はしない。子要素には Element のクラスを付け、別の Block と組み合わせるときは Mix（`class="icon btn__icon"`）にする
- JS で切り替える状態だけは `is-` を使う（`is-current`、`is-visible`、`is-menu-open`）
- 色・角丸・影などの固定値は `scss/foundation/_variables.scss` の Sass 変数、画面幅で変わる値は `scss/foundation/_root.scss` の CSS 変数

## デザイン

- 支給デザイン: `docs/design/A案/`（PC・スマホのカンプとスタイルガイド）
- モック画像とスタイルガイドが食い違う箇所は、モック画像に合わせる
