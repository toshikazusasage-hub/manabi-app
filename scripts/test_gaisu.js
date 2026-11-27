// 概数の問題ロジックのテスト： node scripts/test_gaisu.js
const path = require('path');
const G = require(path.join(__dirname, '../app/js/subjects/gaisu/problems.js'));

let fail = 0;
function check(cond, msg) { if (!cond) { fail++; console.log('NG: ' + msg); } }

// 1、収録20問の正解が元教材と一致するか
const fixed = G.fixedProblems();
check(fixed.length === 20, '収録問題が20問ではない');
fixed.forEach(q => check(q.answer === q.expected, `問${q.no} 計算=${q.answer} 元教材=${q.expected}  ${q.text}`));

// 2、自動生成の整合（各パターン2000問）
function bruteRound(n, r) { const s = String(n); const u = 10 ** r; const rest = n % u; return rest >= u / 2 ? n - rest + u : n - rest; }
let carryCount = 0;
for (const t of [1, 2, 3]) {
  const texts = new Set();
  for (let i = 0; i < 2000; i++) {
    const q = G.generate(t);
    texts.add(q.text);
    check(Number.isInteger(q.answer) && q.answer > 0, `答えが正の整数でない ${q.text} → ${q.answer}`);
    if (t === 1) {
      check(q.answer === bruteRound(q.n, q.r), `パターン1 ${q.text}`);
      check(String(q.answer).length >= String(q.n).length, `パターン1 けたが減った ${q.text}`);
      if (q.look >= 5 && G.digitAt(q.n, q.r) === 9) carryCount++;
    }
    if (t === 2) {
      check(q.choices.includes(q.answer), `パターン2 正解が選択肢にない ${q.text}`);
      if (q.variant === 'near') {
        check(q.n !== q.mid, `パターン2 まん中ちょうど ${q.text}`);
        check(Math.abs(q.n - q.answer) < Math.abs(q.n - q.choices.find(c => c !== q.answer)), `パターン2 近い方でない ${q.text}`);
      } else {
        const hits = q.choices.filter(c => G.roundTo(c, q.p) === q.target);
        check(hits.length === 1, `パターン2 正解が1つでない ${q.text}`);
        check(new Set(q.choices).size === 3, `パターン2 選択肢が重複 ${q.text}`);
      }
    }
    if (t === 3) {
      // 総当たりで範囲を確認（min-1, min, max, max+1）
      const rnd = n => q.phrase === 'ue' ? G.roundTo(n, String(n).length - q.p) : G.roundTo(n, Math.log10(q.u));
      check(rnd(q.min) === q.X && rnd(q.max) === q.X, `パターン3 範囲内が${q.X}にならない ${q.text}`);
      check(rnd(q.min - 1) !== q.X && rnd(q.max + 1) !== q.X, `パターン3 範囲外が${q.X}になる ${q.text}`);
    }
  }
  console.log(`パターン${t}: 2000問中 ${texts.size} 種類`);
}
console.log(`パターン1のくり上がり率: ${(carryCount / 2000 * 100).toFixed(0)}%`);

// 3、重みづけ：パターン3を多く間違えると3の重みが最大になる
const recs = [];
for (let i = 0; i < 20; i++) recs.push({ type: 1, correct: true }, { type: 2, correct: true }, { type: 3, correct: i % 3 === 0 });
const w = G.weights(recs);
check(w[3] > w[1] && w[3] > w[2], '重みづけ ' + JSON.stringify(w));
console.log('重み例:', JSON.stringify(w));

console.log(fail === 0 ? 'すべてOK' : `NG ${fail}件`);
process.exit(fail ? 1 : 0);
