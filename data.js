// 川の水位よみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、気象庁「指定河川洪水予報」の「（参考）河川の水位について」の表（レベル1〜5の水位の名前）と標題の文、
// 国土交通省 関東地方整備局 霞ヶ浦河川事務所「水位用語解説」の水位の説明に書いてあることだけ
// （2026-11-28・11-29 に読んだ。要点は共有フォルダ games/suii-research.md）。
// 扱うのは「川の水位の名前（5つ）とレベルの順番」と、2段目の「同じレベルの指定河川洪水予報の標題」だけ。
// 大雨の危険度の色（キキクルよみ kikikuru-yomi）・避難の行動（防災の判断 bousai-handan）とは重ねない。
// 1問は、手がかり（レベル・説明・古い呼び方・水位到達情報の標題・となりの水位）から水位の名前を選ぶ（正解したら2段目
// 「同じレベルの指定河川洪水予報の標題は？」）か、情報の決まりの問いに答える。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    flood: ["気象庁「指定河川洪水予報」", "https://www.jma.go.jp/jma/kishou/know/bosai/flood.html"],
    yogo: ["国土交通省 霞ヶ浦河川事務所「水位用語解説」", "https://www.ktr.mlit.go.jp/kasumi/kasumi00013.html"],
  };

  // 気象庁「（参考）河川の水位について」の表：レベル1〜5の水位の名前（下から順）
  const LEVELS = ["水防団待機水位", "氾濫注意水位", "避難判断水位", "氾濫危険水位", "氾濫発生水位"];

  // 2段目「同じレベルの指定河川洪水予報の標題は？」の5つ。標題はレベル2〜5の4つで、レベル1には無い。
  // sub にレベルの数や水位の名前を書かない（書くと1段目の答えから2段目が分かる。前のゲームの CodeRabbit の指摘）
  const GROUPS = {
    nashi: { name: "当たる標題は無い", sub: "どの標題も当たらない" },
    chui: { name: "氾濫注意報", sub: "指定河川洪水予報の標題" },
    keiho: { name: "氾濫警報", sub: "指定河川洪水予報の標題" },
    kiken: { name: "氾濫危険警報", sub: "指定河川洪水予報の標題" },
    tokubetsu: { name: "氾濫特別警報／氾濫発生情報", sub: "指定河川洪水予報の標題" },
  };
  const GRP_WHY = {
    nashi: "指定河川洪水予報の標題は、レベル2からレベル5までの4つです。レベル1の水防団待機水位に当たる標題はありません。",
    chui: "氾濫注意水位はレベル2です。指定河川洪水予報のレベル2の標題は、氾濫注意報です。",
    keiho: "避難判断水位はレベル3です。指定河川洪水予報のレベル3の標題は、氾濫警報です。",
    kiken: "氾濫危険水位はレベル4です。指定河川洪水予報のレベル4の標題は、氾濫危険警報です。",
    tokubetsu: "氾濫発生水位はレベル5です。指定河川洪水予報のレベル5の標題は、氾濫特別警報／氾濫発生情報です。",
  };
  const GK = ["nashi", "chui", "keiho", "kiken", "tokubetsu"];
  const grpOf = (s) => GK[s];

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // 数の選び肢のまちがいを n 個選ぶ。正解より小さいまちがいの個数を、取れる範囲で等しい確率で決める（そうしないと、正解がいつも大きさの真ん中になり「真ん中を選べば当たる」）。数でない・上下が足りないときは今までどおり a の先頭から
  // 2027-01-02 より前の日の問題は、作ったときのまま（rankOn。QA の PINS が見張る）
  let rankOn = true;
  const numOf = (x) => { const m = String(x).replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.\d+)?/g); return m && m.length === 1 ? parseFloat(m[0]) : NaN; };
  function pickByRank(R, ans, a, n) {
    const x = numOf(ans), v = a.map(numOf);
    if (rankOn && !isNaN(x) && a.length >= n && v.every((y) => !isNaN(y) && y !== x)) {
      const lo = a.filter((_, i) => v[i] < x), hi = a.filter((_, i) => v[i] > x);
      const min = Math.max(0, n - hi.length), max = Math.min(n, lo.length);
      if (min <= max) { const r = ri(R, min, max); return [...lo.slice(0, r), ...hi.slice(0, n - r)]; }
    }
    return a.slice(0, n);
  }
  const MEDIA = { hyou: "水位の表", yogo: "用語解説", joho: "川の情報", kimari: "情報の決まり" };

  // 水位の選び肢：やさしいは3つ、ふつう・むずかしいは4つ。むずかしいは答えのとなりのレベルを必ず入れる
  function distract(R, a, lv) {
    const all = LEVELS.map((_, i) => i).filter((i) => i !== a), nb = all.filter((i) => Math.abs(i - a) === 1);
    if (lv === 0) return pickN(R, all, 2);
    if (lv === 2) { const n1 = pickN(R, nb, 1); return [...n1, ...pickN(R, all.filter((i) => !n1.includes(i)), 2)]; }
    return pickN(R, all, 3);
  }
  // 水位を選ぶ問題。st：答えのレベル（0〜4）、sit：問いの言い方、col：MEDIA の名前
  function act(st, sit, col) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = distract(R, st, lv);
      return { type: "act", media: MEDIA[col], q: sit[si], opts: shuffle(R, [st, ...ds]).map((i) => LEVELS[i]), ans: LEVELS[st], rev: false, v: `${si}:${ds.join(".")}` };
    };
  }
  // A：水位の名前を答える問題。two：2段目（同じレベルの洪水予報の標題）を出すか
  const A = (id, lv, st, col, src, name, look, key, why, sit, two = true) =>
    ({ id, lv, a: st, ans: LEVELS[st], grp: two ? grpOf(st) : null, col, name, look, key, why, src: [src], make: act(st, sit, col) });
  const L = (n) => `レベル${n}`;
  // レベルから名前
  const lvQ = (n) => [`気象庁の表で、${L(n)}の水位の名前は？`, `川の水位の表。${L(n)}に当たる水位は？`, `${L(n)}と書いてある水位は、どれ？`, `水位の${L(n)}。名前はどれ？`];
  const lvA = (id, lv, n, look) => A(id, lv, n - 1, "hyou", "flood", `${L(n)}：${LEVELS[n - 1]}`, look, `${L(n)}の水位は${LEVELS[n - 1]}です。`,
    `気象庁の「河川の水位について」の表では、${L(n)}は${LEVELS[n - 1]}です。`, lvQ(n));
  // 説明から名前（霞ヶ浦河川事務所の用語解説の文を短くしたもの）
  const imiQ = (c) => [`「${c}」。この水位の名前は？`, `用語解説：${c}。どれ？`, `${c}。これはどの水位？`, `水位の説明「${c}」。名前は？`];
  // 古い呼び方（用語解説がかっこで添えている名前）から名前
  const oldQ = (c) => [`用語解説で、名前のあとに（${c}）と書いてある水位は？`, `かっこの中の呼び方「${c}」。今の名前は？`, `「${c}」とも書かれる水位は、どれ？`, `「${c}」と呼ばれていた水位の、今の名前は？`];
  // 水位到達情報の標題から名前（同じレベル）
  const tochiQ = (c) => [`水位到達情報の「${c}」。同じレベルの水位は？`, `「${c}」と同じレベルの水位は、どれ？`, `水位到達情報の標題「${c}」と同じレベルの水位は？`, `「${c}」が出た。同じレベルの水位は？`];
  // 指定河川洪水予報の標題から名前（同じレベル。2段目は1段目と同じ答えになるので出さない）
  const yohoQ = (c) => [`指定河川洪水予報の「${c}」。同じレベルの水位は？`, `「${c}」と同じレベルの水位は、どれ？`, `洪水予報の標題「${c}」と同じレベルの水位は？`, `「${c}」が出た。同じレベルの水位は？`];
  // となりの水位
  const upQ = (b) => [`${b}の1つ上のレベルの水位は？`, `${b}より1つ高いレベルの水位は、どれ？`, `レベルが${b}の次に高い水位は？`, `${b}から1つレベルが上がると？`];
  const downQ = (b) => [`${b}の1つ下のレベルの水位は？`, `${b}より1つ低いレベルの水位は、どれ？`, `レベルが${b}の1つ手前の水位は？`, `${b}から1つレベルが下がると？`];
  const nbA = (id, lv, base, d, look) => { const st = base + d, b = LEVELS[base];
    return A(id, lv, st, "hyou", "flood", `${b}の1つ${d > 0 ? "上" : "下"}：${LEVELS[st]}`, look, `${b}は${L(base + 1)}、${LEVELS[st]}は${L(st + 1)}です。`,
      `気象庁の表では、${b}は${L(base + 1)}、その1つ${d > 0 ? "上" : "下"}の${L(st + 1)}は${LEVELS[st]}です。`, d > 0 ? upQ(b) : downQ(b)); };

  // 決まりの問題。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  function fact(col, sit, ans, ws0, more = []) {
    return (R, lv) => {
      const ws = rankOn ? [...ws0, ...more] : ws0, si = ri(R, 0, sit.length - 1), ds = pickByRank(R, ans, shuffle(R, ws), lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA[col], q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  const F = (id, lv, col, src, name, look, key, why, sit, ans, ws, more) => ({ id, lv, a: -1, ans, grp: null, col, name, look, key, why, src: [src], make: fact(col, sit, ans, ws, more) });

  const KINDS = [
    // ---- やさしい ----
    lvA("l1", 0, 1, "いちばん低いレベルの水位です。"),
    lvA("l5", 0, 5, "表のいちばん高いレベルです。"),
    A("m2", 0, 1, "yogo", "yogo", "災害のおそれ：氾濫注意水位", "「注意」が名前に入る水位です。", "雨などで水位が上がり、災害が起きるおそれがある水位が氾濫注意水位です。",
      "水位用語解説では、氾濫注意水位を、雨などで川の水位が上がり、災害が発生するおそれがある水位としています。", imiQ("雨などで水位が上がり、災害が起きるおそれがある水位")),
    A("t5", 0, 4, "joho", "flood", "氾濫発生情報：氾濫発生水位", "名前に同じ言葉が入っています。", "水位到達情報の氾濫発生情報はレベル5。氾濫発生水位もレベル5です。",
      "水位到達情報のレベル5の標題は氾濫発生情報です。気象庁の表では、レベル5の水位は氾濫発生水位です。", tochiQ("氾濫発生情報")),
    A("y2", 0, 1, "joho", "flood", "氾濫注意報：氾濫注意水位", "「注意」という言葉が同じです。", "指定河川洪水予報の氾濫注意報はレベル2。氾濫注意水位もレベル2です。",
      "指定河川洪水予報のレベル2の標題は氾濫注意報です。気象庁の表では、レベル2の水位は氾濫注意水位です。", yohoQ("氾濫注意報"), false),
    nbA("u1", 0, 0, 1, "レベル1の次はレベル2です。"),
    F("kazu", 0, "hyou", "flood", "川の水位はレベル1〜5の5つ", "表の行を数えます。", "気象庁の表では、川の水位はレベル1からレベル5までの5つです。",
      "気象庁の「河川の水位について」の表は、水防団待機水位（レベル1）から氾濫発生水位（レベル5）までの5つです。",
      ["気象庁の表で、川の水位はいくつのレベルに分かれている？", "水防団待機水位から氾濫発生水位まで、水位のレベルはいくつある？", "川の水位の表のレベルは、全部でいくつ？"], "5つ", ["2つ", "3つ", "4つ", "7つ", "10こ"]),
    F("hinan", 0, "kimari", "flood", "洪水予報が出たら避難指示などに気をつける", "市町村が出す避難の情報です。", "指定河川洪水予報が出たら、市町村からの避難指示（警戒レベル4）などに気をつけます。",
      "気象庁のページでは、指定河川洪水予報が発表された場合には、市町村からの避難指示（警戒レベル4）等に留意するとしています。",
      ["指定河川洪水予報が出たとき、気をつける市町村からの情報は？", "洪水予報が発表されたら、市町村からの何に気をつける？", "気象庁のページで、洪水予報が出たら気をつけるよう書いてある情報は？"], "避難指示（警戒レベル4）など", ["花粉の情報", "熱中症の情報", "乾燥注意報", "大雪の予報", "気温の予報"]),
    // ---- ふつう ----
    lvA("l2", 1, 2, "名前に「注意」が入ります。"),
    lvA("l3", 1, 3, "名前に「避難」が入ります。"),
    lvA("l4", 1, 4, "名前に「危険」が入ります。"),
    A("m1", 1, 0, "yogo", "yogo", "水防体制の目安：水防団待機水位", "水防団が待つ、いちばん低いレベルです。", "水防体制を組む目安にしている水位が、水防団待機水位です。",
      "水位用語解説では、水防団待機水位を、水防体制を組む目安としている水位としています。", imiQ("水防体制を組む目安にしている水位")),
    A("o2", 1, 1, "yogo", "yogo", "警戒水位：氾濫注意水位", "レベル2の水位です。", "用語解説は、氾濫注意水位に（警戒水位）と添えています。",
      "水位用語解説では、氾濫注意水位の名前に（警戒水位）と添えています。レベル2の水位です。", oldQ("警戒水位")),
    A("o4", 1, 3, "yogo", "yogo", "危険水位：氾濫危険水位", "名前に「危険」が入ります。", "用語解説は、氾濫危険水位に（危険水位）と添えています。",
      "水位用語解説では、氾濫危険水位の名前に（危険水位）と添えています。レベル4の水位です。", oldQ("危険水位")),
    A("t2", 1, 1, "joho", "flood", "氾濫注意情報：氾濫注意水位", "「注意」という言葉が同じです。", "水位到達情報の氾濫注意情報はレベル2。氾濫注意水位もレベル2です。",
      "水位到達情報のレベル2の標題は氾濫注意情報です。気象庁の表では、レベル2の水位は氾濫注意水位です。", tochiQ("氾濫注意情報")),
    A("y3", 1, 2, "joho", "flood", "氾濫警報：避難判断水位", "レベル3の標題です。", "指定河川洪水予報の氾濫警報はレベル3。避難判断水位もレベル3です。",
      "指定河川洪水予報のレベル3の標題は氾濫警報です。気象庁の表では、レベル3の水位は避難判断水位です。", yohoQ("氾濫警報"), false),
    nbA("u3", 1, 2, 1, "避難判断水位はレベル3です。"),
    F("yoho4", 1, "kimari", "flood", "指定河川洪水予報の標題は4つ", "レベル2から5までです。", "指定河川洪水予報の標題は、レベル2からレベル5までの4つです。",
      "気象庁のページでは、指定河川洪水予報の標題は、氾濫注意報・氾濫警報・氾濫危険警報・氾濫特別警報/氾濫発生情報の4つです。",
      ["指定河川洪水予報の標題は、いくつある？", "氾濫注意報から氾濫特別警報まで、洪水予報の標題はいくつ？", "指定河川洪水予報の標題は、全部でいくつ？"], "4つ", ["2つ", "3つ", "5つ", "6つ", "8つ"], ["1つ"]),
    F("shu2", 1, "kimari", "flood", "氾濫警報は指定河川洪水予報の標題", "「警報」が付く方です。", "氾濫警報は、指定河川洪水予報の標題（レベル3）です。",
      "気象庁のページでは、指定河川洪水予報の標題を、レベル2氾濫注意報・レベル3氾濫警報などとしています。",
      ["「氾濫警報」は、どの情報の標題？", "標題が「氾濫警報」になるのは、どの情報？", "「レベル3氾濫警報」を出すのは、どの情報？"], "指定河川洪水予報", ["水位到達情報", "大雨警報", "土砂災害警戒情報", "高潮警報", "竜巻注意情報"]),
    F("keikaku", 1, "yogo", "yogo", "堤防の設計に使う計画高水位", "「計画」が名前に入ります。", "河川計画や事業では、堤防設計の水位である計画高水位を使います。",
      "水位用語解説では、河川計画や事業実施においては、堤防設計水位である計画高水位を使うとしています。",
      ["河川計画で使う、堤防設計の水位の名前は？", "堤防を設計するときの水位は？", "水位用語解説で「堤防設計水位」と説明されている水位は？"], "計画高水位", ["水防団待機水位", "氾濫注意水位", "平均水位", "最低水位", "満潮位"]),
    // ---- むずかしい ----
    A("m3", 2, 2, "yogo", "yogo", "避難の時間を考えて決める：避難判断水位", "名前に「避難」が入ります。", "避難の情報や避難場所を開くのにかかる時間などを考えて決めた水位が、避難判断水位です。",
      "水位用語解説では、避難判断水位を、避難の情報の発表や避難場所の開設などにかかる時間や、川ごとの水位の上がり方を考えて決めた水位としています。", imiQ("避難の情報や避難場所を開く時間を考えて決めた水位")),
    A("m4", 2, 3, "yogo", "yogo", "あふれる前に避難を終える：氾濫危険水位", "あふれる手前の、とても危ない水位です。", "あふれる前に避難を終えられるよう、水位の上がる速さと時間を考えて決めた水位が氾濫危険水位です。",
      "水位用語解説では、氾濫危険水位を、水があふれるまでに避難を終えられるよう、水位の上がる速さと避難にかかる時間を考えて決めた水位としています。", imiQ("あふれる前に避難を終えられるよう決めた水位")),
    A("o1", 2, 0, "yogo", "yogo", "指定水位：水防団待機水位", "いちばん低いレベルです。", "用語解説は、水防団待機水位に（指定水位）と添えています。",
      "水位用語解説では、水防団待機水位の名前に（指定水位）と添えています。レベル1の水位です。", oldQ("指定水位")),
    A("o3", 2, 2, "yogo", "yogo", "特別警戒水位：避難判断水位", "レベル3の水位です。", "用語解説は、避難判断水位に（特別警戒水位）と添えています。",
      "水位用語解説では、避難判断水位の名前に（特別警戒水位）と添えています。レベル3の水位です。", oldQ("特別警戒水位")),
    A("t3", 2, 2, "joho", "flood", "氾濫警戒情報：避難判断水位", "水位到達情報のレベル3です。", "水位到達情報の氾濫警戒情報はレベル3。避難判断水位もレベル3です。",
      "水位到達情報のレベル3の標題は氾濫警戒情報です。気象庁の表では、レベル3の水位は避難判断水位です。", tochiQ("氾濫警戒情報")),
    A("t4", 2, 3, "joho", "flood", "氾濫危険情報：氾濫危険水位", "水位到達情報のレベル4です。", "水位到達情報の氾濫危険情報はレベル4。氾濫危険水位もレベル4です。",
      "水位到達情報のレベル4の標題は氾濫危険情報です。気象庁の表では、レベル4の水位は氾濫危険水位です。", tochiQ("氾濫危険情報")),
    A("y4", 2, 3, "joho", "flood", "氾濫危険警報：氾濫危険水位", "洪水予報のレベル4です。", "指定河川洪水予報の氾濫危険警報はレベル4。氾濫危険水位もレベル4です。",
      "指定河川洪水予報のレベル4の標題は氾濫危険警報です。気象庁の表では、レベル4の水位は氾濫危険水位です。", yohoQ("氾濫危険警報"), false),
    nbA("d3", 2, 2, -1, "避難判断水位はレベル3です。"),
    nbA("d5", 2, 4, -1, "氾濫発生水位はレベル5です。"),
    F("toitsu", 2, "kimari", "flood", "標題をレベルでそろえると、川の種類にかかわらず同じ対応", "どの川でも、です。", "水位到達情報も警戒レベルに対応し、川の種類にかかわらず統一的な対応をとれます。",
      "気象庁のページでは、水位到達情報も5段階の警戒レベルに対応した標題で、河川の種類にかかわらず統一的な対応をとることができるとしています。",
      ["水位到達情報の標題をレベルに対応させると、何ができる？", "洪水予報と水位到達情報の標題をレベルでそろえると、何が良い？", "気象庁のページで、標題をレベルに合わせた理由は？"], "川の種類にかかわらず同じ対応がとれる", ["水位をはからなくてよくなる", "雨の量を予報しなくてよくなる", "大きな川だけ対応すればよくなる", "標題を毎回変えられる", "避難の情報が要らなくなる"]),
    F("shu1", 2, "kimari", "flood", "氾濫警戒情報は水位到達情報の標題", "「警報」ではなく「情報」です。", "氾濫警戒情報は、水位到達情報の標題（レベル3）です。",
      "気象庁のページでは、水位周知河川の水位到達情報の標題を、レベル2氾濫注意情報・レベル3氾濫警戒情報などとしています。",
      ["「氾濫警戒情報」は、どの情報の標題？", "標題が「氾濫警戒情報」になるのは、どの情報？", "「レベル3氾濫警戒情報」を出すのは、どの情報？"], "水位到達情報", ["指定河川洪水予報", "大雨警報", "土砂災害警戒情報", "高潮警報", "竜巻注意情報"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "l3|2026-11-30:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const dt = String(tag).match(/\d{4}-\d{2}-\d{2}/);
    rankOn = !dt || dt[0] >= "2027-01-02";
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: k.grp ? GRP_WHY[k.grp] : "", src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-24 から上級の種類は前の日と重ならないよう回して選ぶ（上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-24";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const SUY = { KINDS, BY, GROUPS, GRP_WHY, LV, SRC, LEVELS, ORGS: LEVELS, MEDIA, grpOf, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = SUY; else root.SUY = SUY;
})(typeof self !== "undefined" ? self : this);
