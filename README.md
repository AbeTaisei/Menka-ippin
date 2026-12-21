# 麵日和（めんびより）

ラーメン作りを趣味として続けるための、スマートフォン向けWebアプリです。日々の一杯の記録、師匠との修行、自分の理想の一杯づくりを楽しめます。将来的には家族と記録を共有できるサービスを目指しています。

アプリの仕様と開発方針は [`PROJECT.md`](./PROJECT.md)、開発時のルールは [`AGENTS.md`](./AGENTS.md)、ソースコードの詳細調査と優先順位付き開発計画は [`DEVELOPMENT.md`](./DEVELOPMENT.md) を参照してください。

## 技術構成

- React 19
- TypeScript
- Vite
- Tailwind CSS 4

Figma Makeの専用実行環境には依存せず、通常のViteアプリとして起動します。

## 必要な環境

- Node.jsとnpm
- WindowsではPowerShellまたはVS Codeのターミナル

## セットアップと起動

プロジェクトルート（`package.json` がある `menka-ippin` フォルダー）で実行します。

```powershell
npm install
npm run dev
```

PowerShellで `npm.ps1` の実行が拒否された場合は、次のように `npm.cmd` を使えます。

```powershell
npm.cmd install
npm.cmd run dev
```

ターミナルに表示された `Local` のURL（通常は `http://localhost:5173`）をブラウザーで開いてください。

## 本番用ビルド

```powershell
npm run build
```

生成される `dist` フォルダーが静的サイトとして公開する成果物です。Cloudflare Pages等を使う場合は、無料枠・利用制限・課金条件を確認してから公開してください。無料プランの条件は変更される可能性があります。

型チェックは次のコマンドで実行できます。

```powershell
npx tsc --noEmit
```

## 現在の制約

- データはブラウザーの `localStorage` に保存されます。別端末や別ブラウザーとの共有はできません。
- 撮影・選択した写真は一時表示のみで、再読み込みすると消えます。名前やメモは残り、ホームの「アルバム」から写真なしでも編集できます。
- 家族グループ、招待、メンバー切り替え、修行の採点はプロトタイプです。認証やバックエンドはありません。
- 展示の第一章では、端末内で写真の色と明暗を見本と比較します。展示写真では具材や盛り付けの講評例を体験できます。具材・スープの種類や味の自動判定は行いません。通常の修行は自己チェック方式です。
- 採点のテストは Node.js 22.16 で `node --experimental-strip-types --test tests/experience.test.mjs tests/photoReview.test.mjs` を実行します。
- npm用とpnpm用のロックファイルが両方あります。依存関係を再現可能にするため、今後利用するパッケージマネージャーを統一する必要があります。

## 費用と秘密情報について

現状、アプリから有料APIやバックエンドへ接続していません。将来無料サービスを導入する場合も、無料枠や課金条件を事前に確認し、利用者の同意なく有料プランへ変更しないでください。APIキーや管理者用キーをソースコードや公開リポジトリへ記載しないでください。

## 展示用の公開

「アプリを体験する」→「麵日和とは」→「体験の流れを見る」→「第一章をはじめる」の順に進みます。展示写真を使えば、撮影せずに修行・試作・共有を体験できます。

https://abetaisei.github.io/Menka-ippin/ （GitHub Pages、main の docs）。更新時は npm run build:pages を実行し、生成した docs も変更と一緒にコミットして main に反映します。URL が変わらなければ QR は再利用できます。

[掲示用ポスター（A4 PDF）](./exhibition/Menbiyori-A4.pdf) ・ [共有用ポスター（PNG）](./exhibition/Menbiyori-poster.png) ・ [QRコード（PNG）](./exhibition/Menbiyori-QR.png) ・ [QRコード（SVG）](./menka-pages-qr.svg)

![麵日和の公開ページを開くQRコード](./menka-pages-qr.svg)
