// ひっ算ロジックのテスト： node scripts/test_hissan.js
// 選べるすべてのけた数の組み合わせで、各 N 問を自動で解かせて確かめる
const path = require('path');
const H = require(path.join(__dirname, '../app/js/subjects/hissan/logic.js'));
const N = Number(process.argv[2]) || 3000;

let fail = 0, total = 0;
const failMsgs = new Map();
function check(cond, msg) { if (!cond) { fail++; const k = msg.split(':')[0]; if (!failMsgs.has(k)) { failMsgs.set(k, msg); console.log('NG: ' + msg); } } }

function rowNumber(row) {
  const s = row.map(c => c.v).filter(v => v !== '' && v !== '×').join('');
  return s === '' ? NaN : Number(s);
}

// 手順どおりに1マスずつ書いていき、最終の rows と一致するか・同じマスに2回書かないか を確かめる
function solve(p, label) {
  const R = p.rows.length, C = p.cols;
  check(p.rows.every(r => r.length === C), `${label}: 行の長さがそろっていない`);
  check(C <= 8, `${label}: 列数が8をこえた (${C})`);
  const written = new Set();
  for (const st of p.steps) {
    const key = st.r + ',' + st.c;
    check(Number.isInteger(st.exp) && st.exp >= 0 && st.exp <= 9, `${label}: exp が 0〜9 でない ${st.exp}`);
    check(st.r >= 0 && st.r < R && st.c >= 0 && st.c < C, `${label}: マスが範囲外 ${key}`);
    check(!written.has(key), `${label}: 同じマスに2回書く ${key}`);
    written.add(key);
    const cell = p.rows[st.r][st.c];
    check(!cell.g, `${label}: 最初から出ている数字のマスに書く ${key}`);
    check(cell.v === st.exp, `${label}: 手順の答えとマスの数字がちがう ${key}`);
    check(['tateru', 'kakeru', 'hiku', 'orosu', 'tasu'].includes(st.kind), `${label}: kind が不正 ${st.kind}`);
    check(typeof st.ask === 'string' && st.ask && Array.isArray(st.hints) && st.hints.length >= 2, `${label}: ガイド文かヒントがない`);
    check(!/(^|[^\d])-\d/.test(st.hints.join('')), `${label}: ヒントに負の数 ${st.hints}`);
    check(!/undefined|NaN/.test(st.ask + st.hints.join('') + st.lab), `${label}: 文に undefined/NaN ${st.ask} ${st.hints}`);
  }
  // 最初から出ていない数字のマスは、すべて手順で書かれている
  p.rows.forEach((row, r) => row.forEach((cell, c) => {
    if (cell.v !== '' && !cell.g) check(written.has(r + ',' + c), `${label}: 手順のないマス ${r},${c}`);
  }));
}

// かけ算
for (let la = H.LIMITS.mul.a[0]; la <= H.LIMITS.mul.a[1]; la++) {
  for (let lb = H.LIMITS.mul.b[0]; lb <= H.LIMITS.mul.b[1]; lb++) {
    for (let i = 0; i < N; i++) {
      const p = H.gen({ op: 'mul', a: la, b: lb });
      const label = `かけ算${la}×${lb} ${p.a}×${p.b}`;
      total++;
      check(String(p.a).length === la && String(p.b).length === lb, `${label}: けた数がちがう`);
      check(!String(p.b).includes('0'), `${label}: かける数に0がある`);
      solve(p, label);
      check(rowNumber(p.rows[p.rows.length - 1]) === p.a * p.b, `${label}: 最終行が a*b でない`);
      check(p.rows.length === (lb === 1 ? 3 : 3 + lb), `${label}: 行数がちがう ${p.rows.length}`);
      // 部分積の各行が a × (かける数の各けた)
      if (lb > 1) {
        const B = String(p.b).split('').map(Number).reverse();
        B.forEach((d, i2) => check(rowNumber(p.rows[2 + i2]) === p.a * d, `${label}: 部分積${i2 + 1}行目がちがう`));
        check(p.steps.some(s => s.lab.includes(H.PLACE[lb - 1] + 'の位')), `${label}: ${H.PLACE[lb - 1]}の位のラベルがない`);
      }
    }
  }
}

// わり算
const remStats = {};
for (let la = H.LIMITS.div.a[0]; la <= H.LIMITS.div.a[1]; la++) {
  for (let lb = H.LIMITS.div.b[0]; lb <= Math.min(la, H.LIMITS.div.b[1]); lb++) {
    for (const rem of ['yes', 'no', 'rand']) {
      for (let i = 0; i < N; i++) {
        const p = H.gen({ op: 'div', a: la, b: lb, rem });
        const label = `わり算${la}÷${lb}(${rem}) ${p.a}÷${p.b}`;
        total++;
        check(String(p.a).length === la && String(p.b).length === lb, `${label}: けた数がちがう`);
        check(p.a >= p.b, `${label}: わられる数 < わる数`);
        if (rem === 'yes') check(p.a % p.b !== 0, `${label}: あまりがない`);
        if (rem === 'no') check(p.a % p.b === 0, `${label}: あまりがある`);
        solve(p, label);
        check(rowNumber(p.rows[0]) === Math.floor(p.a / p.b), `${label}: 1行目が商でない`);
        check(rowNumber(p.rows[p.rows.length - 1]) === p.a % p.b, `${label}: 最終行があまりでない`);
        // たてる手順は「大きすぎ／まだ入る」の判定に必要な cur と b を持つ
        p.steps.filter(s => s.kind === 'tateru').forEach(s =>
          check(s.exp === Math.floor(s.cur / s.b) && s.b === p.b, `${label}: たてるの cur/b がおかしい`));
        const key = `${la}÷${lb}`;
        const st = remStats[key] || (remStats[key] = { zeroQ: 0, n: 0 });
        st.n++;
        if (/0/.test(String(Math.floor(p.a / p.b)).slice(1))) st.zeroQ++;
      }
    }
  }
}

// けた数の範囲外を渡しても、条件を満たす問題を返す（無限ループしない）
[[5, 4], [1, 1], [2, 3], ['x', null]].forEach(([a, b]) => {
  const p = H.gen({ op: 'div', a, b, rem: 'yes' });
  check(p.a >= p.b && String(p.a).length >= String(p.b).length, `範囲外わり算 ${a},${b}: ${p.a}÷${p.b}`);
  const m = H.gen({ op: 'mul', a, b });
  check(m.a > 0 && m.b > 0, `範囲外かけ算 ${a},${b}`);
});

// 見当づけ：わる数のけた数に応じて丸める位がかわる
check(H.estimate(95, 23).text.includes('20') && H.estimate(95, 23).est === 4, '見当: 95÷23');
check(H.estimate(1050, 234).text.includes('200') && H.estimate(1050, 234).round === '百の位', '見当: 1050÷234');

console.log('\n商の途中に0が立つ割合（参考）');
Object.entries(remStats).forEach(([k, v]) => console.log(`  ${k}: ${(v.zeroQ / v.n * 100).toFixed(1)}%`));
console.log(`\n${total} 問を解かせた。` + (fail ? `NG ${fail} 件` : 'すべて OK'));
process.exit(fail ? 1 : 0);
