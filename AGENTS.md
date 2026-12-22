# AGENTS.md

川の水位よみ：レベル・説明・情報の標題などの手がかりから、川の水位の名前（水防団待機水位・氾濫注意水位・避難判断水位・氾濫危険水位・氾濫発生水位）を当てる1日5問の学習ゲーム。正解したら、同じレベルの指定河川洪水予報の標題（5つ）も選ぶ。洪水予報・水位到達情報の決まりの問題も出る。`index.html` と `data.js`（問題の種類）を GitHub Pages で公開する。

## 準備（最初に一度）

```bash
bash scripts/setup.sh   # Node.js（版は .nvmrc）を確かめ、検査の依存とブラウザを入れる。何度実行してもよい
```

Claude Code のクラウドセッションでは `.claude/settings.json` のフックが自動で実行する。

## push する前の確認

```bash
node qa/run.mjs   # 問題（31種類×3000問：選び肢・答えは1つ・答えと2段目が気象庁の表どおり・出典）・今日の5問と上級（3年分）・とことん・通しで遊ぶ・続きから・2段目・復習・幅320px・PWA・引き継ぎ・見やすさ（CI の QA と同じ）
```

## このリポジトリの決まり

- 中身は気象庁「指定河川洪水予報」<https://www.jma.go.jp/jma/kishou/know/bosai/flood.html> の「（参考）河川の水位について」の表（レベル1〜5の水位の名前）と標題の文、国土交通省 霞ヶ浦河川事務所「水位用語解説」<https://www.ktr.mlit.go.jp/kasumi/kasumi00013.html> の水位の説明に書いてあることだけ（2026-11-28・11-29 に読んだ。要点は共有フォルダ games/suii-research.md）。種類を足すときもページを読み、`qa/run.mjs` の表（`ORDER`・`ANS`・`FACT`）にも足す。
- 扱うのは、川の水位の名前とレベルの順番と、同じレベルの指定河川洪水予報の標題だけ。気象庁のページの発表基準ととる対応の表は図で読めないので使わない。用語解説の古い言葉（避難準備情報・避難勧告）は答えにしない。大雨の危険度の色（キキクルよみ kikikuru-yomi）・避難の行動（防災の判断 bousai-handan）と重ねない。
- 言い方：遊び方と「このゲームについて」と README に、問題は練習のための例で本物の川の情報ではないことと、避難は市町村の避難情報に従うことを置く（QA が見る）。
- 問題は2つの形。水位の問題（レベル `l<n>`・説明 `m<n>`・古い呼び方 `o<n>`・水位到達情報の標題 `t<n>`・洪水予報の標題 `y<n>`・となり `u<n>`/`d<n>`）は水位（5つ）から選び、正解したら2段目で同じレベルの指定河川洪水予報の標題（当たる標題は無い・氾濫注意報・氾濫警報・氾濫危険警報・氾濫特別警報／氾濫発生情報）を選ぶ。洪水予報の標題から選ぶ `y<n>` は2段目が1段目と同じ答えになるので2段目を出さない。やさしいは選び肢3つ、ふつう・むずかしいは4つ（むずかしいは答えのとなりのレベルを必ず入れる）。決まりの問題は答え1つとまちがい2〜3つで、2段目は無い。2回目のヒントはまちがいを消して2つにしぼり、要点（`key`）も見せる。
- 今日の5問（やさしい2・ふつう2・むずかしい1、種類は重ねない）・上級（むずかしい3、今日のむずかしいと別）は日本時間の日付の種で決まり、だれでも同じ。`Math.random()` は練習・とことんの種だけ。乱数は `sort` の比較の中で引かない。`KINDS`・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる。公開後は変えず、変えるときは QA の `PINS`（3日分の5問と上級）を作り直して理由を PR に書く。`data.js` を変える PR は自動ではマージされない（`hold_paths`）。
- 上級の種類は 2026-12-24 以降、前の日と重ならないよう回して選ぶ（共通部品 `hardPick`＝shared-workflows `template/parts/data/hardPick.js` の写しで、ここでは直さない。足りない種類は「ふつう」から足す）。過去の日の問題は変えない。QA が 2026-12-25 以降の上級が前の日と重ならないことを見る（incidents/2026-12-22-hard-kinds-repeat.md）。
- ★はまちがい＋ヒントの数（0で★3・1で★2・2以上で★1）。上級はヒントなし。時間制限なし。
- 好きなだけ遊べる：チケット・ライフ・回数制限・🔒で開くモードを入れない（shared-workflows `routines/game-dev.md` F1〜F7。QA が見る）。とことん（`runs.e`）はまちがえても続き、「ここで降りる」で終わる。
- 1問を深くする：`depth.js` と `qa/depth-check.mjs` は shared-workflows `template/` の写しで、ここでは直さない。自信あり・2段目「同じレベルの指定河川洪水予報の標題は？」・復習（1→3→7日後）。記録 `swy-v1`・文字 `swy-fs`・復習 `swy-depth`。
- 共有は遊ぶ人が押したときに開くリンクだけ。シェアの文に問題・答えを出さない。感想は Issue フォーム（`.github/ISSUE_TEMPLATE/feedback.yml`）を開くだけ。応援は Ko-fi へのただのリンクだけ。
- 外へ通信しない（CSP の `connect-src 'self'` を広げない）。見やすさ（`<!-- a11y:begin -->`〜`end`・`qa/a11y.mjs`）と引き継ぎ（`transfer.js`・`qa/transfer-check.mjs`）は shared-workflows `template/` の写しで、ここでは直さない。
- 画面の土台は風力階級よみ（fuuryoku-yomi）から写した（ひな形の部品は `node scripts/new-game.mjs` で入れた）。写し元の言葉が残っていないかを QA が見る。保存の読み直しは共通部品 GameStore（`<!-- store:begin -->`〜`end`。shared-workflows `template/store/store.js` の写しで、ここでは直さない）。
- PWA：画面のファイルを足したら `sw.js` の `SHELL` にも足し、中身を大きく変えたら `CACHE` の版を上げる。アイコンは `node tools/make-icons.cjs`、`og.png` は `node tools/make-og.cjs`。
- 公開リポジトリなので、個人情報・鍵を入れない。

## 公開

- GitHub Pages は `main` のルート（`/`）を公開する。PR の QA と Secret scan が ✅ になると `automerge.yml` が自動でマージする。止めたいときは下書きにするか、ラベル「自動マージしない」を付ける。
- `sw.js`・`manifest.webmanifest`・`data.js` を変える PR は自動ではマージされない（`hold_paths`）。CodeRabbit のレビューを読み、手でマージする直前に今の head へのレビューを読み直す。CodeRabbit は PR に `@coderabbitai review` とコメントして頼む。

## 共通のきまり

- PR の作り方・マージの仕方は satou-aaaaa/shared-workflows の `routines/pr.md`、全体のきまりは `routines/common.md` に従う。
- CI の部品は shared-workflows の共通部品を呼ぶ。リポジトリ側の .github/workflows には呼び出しと設定値だけを書く。
- Claude 以外の AI・人が作業するときは、shared-workflows の `routines/tool-map.md` と `routines/without-claude.md` を読む。
