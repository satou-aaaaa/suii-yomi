// アプリのアイコン（icon-192.png・icon-512.png）を作る。紺の地に、川の波と、高さの目盛り（水位のレベル）。
// 使い方: node tools/make-icons.cjs（qa/ の playwright を使う）
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "qa", "node_modules", "playwright"));
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  for (const s of [192, 512]) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" fill="#123554"/>
      <g stroke-linecap="round"><path d="M78 16 V84" stroke="#fffdf7" stroke-width="5"/><path d="M70 24 H78 M70 38 H78 M70 52 H78 M70 66 H78" stroke="#fffdf7" stroke-width="4"/><path d="M8 62 q8 -8 16 0 t16 0 t16 0 t16 0 V92 H8 Z" fill="#7fc4ef" stroke="none"/><path d="M8 62 q8 -8 16 0 t16 0 t16 0 t16 0" fill="none" stroke="#f6d77a" stroke-width="5"/></g></svg></body>`);
    await p.screenshot({ path: path.join(__dirname, "..", `icon-${s}.png`), clip: { x: 0, y: 0, width: s, height: s } });
  }
  await b.close();
})();
