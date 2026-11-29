/* ひっ算：問題の生成と、方眼マス（rows）・入力手順（steps）の組み立て
 * 画面に依存しない。ブラウザでは window.HissanLogic、Node（テスト）では module.exports で使う
 *
 * 戻り値の形（makeMul / makeDiv / gen 共通）
 *   rows  : 方眼マスの2次元配列。セル = { v, g(最初から出ている), ul(下線), bar(わり算の上線), br(わり算のカッコ), memo(小さい赤数字), fade(うすく表示) }
 *   steps : 1マスずつの入力手順。{ r, c, exp(正解の数字), kind, lab, ask, hints[], carry?, memo?, cur?, b?, fade? }
 *           kind = tateru / kakeru / hiku / orosu / tasu
 */
(function (root) {
  'use strict';

  var PLACE = ['一', '十', '百', '千', '一万', '十万', '百万', '千万'];
  var LIMITS = {
    mul: { a: [1, 4], b: [1, 3] },   // かけられる数・かける数のけた数
    div: { a: [2, 4], b: [1, 3] }    // わられる数・わる数のけた数
  };

  function digits(n) { return String(n).split('').map(Number); }
  function pow10(k) { return Math.pow(10, k); }
  function randInt(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function blank() { return { v: '', g: false, ul: false, bar: false, br: false, memo: null, fade: false }; }

  /* 方眼マスを組み立てる小さな道具 */
  function sheet(W) {
    var rows = [];
    return {
      rows: rows,
      W: W,
      row: function () { var r = []; for (var c = 0; c < W; c++) r.push(blank()); rows.push(r); return rows.length - 1; },
      put: function (r, c, v, given) { rows[r][c].v = v; rows[r][c].g = !!given; },
      putNum: function (r, rightCol, n, given) {
        var d = digits(n);
        for (var k = 0; k < d.length; k++) this.put(r, rightCol - (d.length - 1 - k), d[k], given);
      },
      ul: function (r, c0, c1) { for (var c = c0; c <= c1; c++) rows[r][c].ul = true; }
    };
  }

  /* ---------- かけ算 ---------- */
  function makeMul(a, b) {
    var P = a * b, A = digits(a), B = digits(b), na = A.length, nb = B.length;
    var W = String(P).length + 1;                 // 左はしの1列は「×」用
    var s = sheet(W), steps = [];

    var r0 = s.row(); s.putNum(r0, W - 1, a, true);
    var r1 = s.row(); s.putNum(r1, W - 1, b, true);
    s.put(r1, W - 1 - nb, '×', true);
    s.ul(r1, 0, W - 1);

    var partialRows = [];
    for (var i = 0; i < nb; i++) {
      var bd = B[nb - 1 - i], pr = s.row(), carry = 0;
      partialRows.push(pr);
      var lab = nb > 1 ? 'かける（' + PLACE[i] + 'の位の ' + bd + '）' : 'かける';
      for (var k = 0; k < na; k++) {
        var ad = A[na - 1 - k], prod = ad * bd, v = prod + carry, col = W - 1 - i - k;
        var last = k === na - 1, nc = Math.floor(v / 10);
        var expr = bd + ' × ' + ad + (carry ? ' ＋ ' + carry : '');
        var h1 = (nb > 1 ? 'かける数の' + PLACE[i] + 'の位の ' + bd : 'かける数の ' + bd) +
          ' と、かけられる数の' + PLACE[k] + 'の位の ' + ad + ' を かけるよ';
        if (k === 0 && i > 0) h1 += '。' + PLACE[i] + 'の位の数を かけるときは、' + PLACE[i] + 'の位の たてのれつ から 書きはじめるよ';
        var h2 = bd + ' × ' + ad + ' = ' + prod + (carry ? '、' + prod + ' ＋ ' + carry + '（くり上がり）= ' + v : '');
        var h3 = v < 10 ? v + ' を書こう'
          : last ? v + ' の 一の位の ' + (v % 10) + ' を書こう（' + nc + ' は そのつぎに書くよ）'
          : v + ' の 一の位の ' + (v % 10) + ' を書こう。' + nc + ' は くり上がりで、となりに小さく書くよ';
        var st = { r: pr, c: col, exp: v % 10, kind: 'kakeru', lab: lab, ask: expr + ' を けいさんして、一の位の数を書こう', hints: [h1, h2, h3], carry: nc };
        s.put(pr, col, v % 10);
        if (!last && nc > 0) { s.rows[pr][col - 1].memo = nc; st.memo = { r: pr, c: col - 1, v: nc }; }
        steps.push(st);
        if (last && nc > 0) {
          s.put(pr, col - 1, nc);
          steps.push({ r: pr, c: col - 1, exp: nc, kind: 'kakeru', lab: lab, ask: 'のこりの ' + nc + ' を となりに書こう',
            hints: [v + ' の 十の位の数だよ', nc + ' を書こう'] });
        }
        carry = nc;
      }
    }

    if (nb > 1) {
      s.ul(partialRows[nb - 1], 0, W - 1);
      var fr = s.row(), PD = digits(P), c2 = 0;
      for (var j = 0; j < PD.length; j++) {
        var col2 = W - 1 - j, nums = [];
        partialRows.forEach(function (r) { var x = s.rows[r][col2].v; if (x !== '') nums.push(x); });
        var sum = nums.reduce(function (t, x) { return t + x; }, 0) + c2, nc2 = Math.floor(sum / 10);
        var only = nums.length + (c2 ? 1 : 0) === 1;
        var expr2 = nums.join(' ＋ ') + (c2 ? ' ＋ ' + c2 : '');
        var st2 = {
          r: fr, c: col2, exp: sum % 10, kind: 'tasu', lab: 'たす',
          ask: only ? 'たす数が1つだけ。そのまま 下に書こう' : 'たてに ならんだ数を たして、一の位の数を書こう',
          hints: only ? ['たてのれつ には ' + expr2 + ' しかないよ', expr2 + ' を書こう']
            : ['たてのれつ の数を ぜんぶ たそう' + (c2 ? '（くり上がりの ' + c2 + ' もわすれずに）' : ''),
              expr2 + ' = ' + sum,
              sum < 10 ? sum + ' を書こう' : sum + ' の 一の位の ' + (sum % 10) + ' を書こう。' + nc2 + ' は くり上がりだよ'],
          carry: nc2
        };
        s.put(fr, col2, sum % 10);
        if (nc2 > 0 && j < PD.length - 1) { s.rows[fr][col2 - 1].memo = nc2; st2.memo = { r: fr, c: col2 - 1, v: nc2 }; }
        steps.push(st2);
        c2 = nc2;
      }
    }
    return { rows: s.rows, steps: steps, cols: W };
  }

  /* ---------- わり算 ---------- */
  /* たてる ときの見当づけ。わる数のけた数に合わせて、上の位で丸める */
  function estimate(cur, b) {
    var n = String(b).length, q = Math.floor(cur / b);
    if (n === 1) return { est: q, text: b + ' のだんの九九で、' + cur + ' をこえない いちばん大きい答えを さがそう' };
    var u = pow10(n - 1), bR = Math.max(1, Math.round(b / u)), cR = Math.floor(cur / u);
    var est = Math.min(9, Math.floor(cR / bR));
    return {
      est: est,
      round: PLACE[n - 1] + 'の位',
      text: b + ' を ' + (bR * u) + '、' + cur + ' を ' + (cR * u) + ' とみて、' + cR + ' ÷ ' + bR + ' → ' + est + ' くらい'
    };
  }

  function tateruHints(cur, b) {
    var q = Math.floor(cur / b);
    if (q === 0) return [cur + ' の中に ' + b + ' は いくつ入るかな？', cur + ' は ' + b + ' より小さいね。1つも入らないときは…？', '0 をたてよう'];
    var e = estimate(cur, b);
    if (String(b).length === 1) {
      return [e.text,
        b + ' × ' + q + ' = ' + (b * q) + '、' + b + ' × ' + (q + 1) + ' = ' + (b * (q + 1)),
        (b * (q + 1)) + ' は ' + cur + ' より大きいから、' + q + ' をたてよう'];
    }
    var chk = e.est * b;
    var verdict = chk > cur ? ' → ' + cur + ' より大きいので、1 へらそう'
      : cur - chk >= b ? ' → ひいた のこりが ' + b + ' より大きいので、1 ふやそう'
      : ' → ちょうどいいね';
    return ['わる数を ' + e.round + 'までの がい数にして、見当をつけよう', e.text, '見当の ' + e.est + ' で たしかめよう：' + e.est + ' × ' + b + ' = ' + chk + verdict];
  }

  function makeDiv(a, b) {
    var A = digits(a), B = digits(b), n = B.length, la = A.length;
    var W = n + 1 + la;
    function colA(j) { return n + 1 + j; }
    var s = sheet(W), steps = [];

    var r0 = s.row();                                   // 商
    var r1 = s.row();
    s.putNum(r1, n - 1, b, true);
    s.rows[r1][n].br = true;
    for (var j = 0; j < la; j++) { s.put(r1, colA(j), A[j], true); s.rows[r1][colA(j)].bar = true; }

    var k = Number(A.slice(0, n).join('')) >= b ? n : n + 1;
    var p = k - 1, cur = Number(A.slice(0, k).join('')), curRow = r1;

    for (;;) {
      var q = Math.floor(cur / b);
      s.put(r0, colA(p), q);
      steps.push({ r: r0, c: colA(p), exp: q, kind: 'tateru', lab: 'たてる', cur: cur, b: b,
        ask: cur + ' ÷ ' + b + ' の 答えを たてよう（' + cur + ' の中に ' + b + ' は いくつ？）', hints: tateruHints(cur, b) });

      if (q > 0) {
        var prod = q * b, L = String(cur).length, right = colA(p);
        var pr = s.row(), carry = 0;
        for (var i = 0; i < n; i++) {
          var bd = B[n - 1 - i], v = q * bd + carry, col = right - i, last = i === n - 1, nc = Math.floor(v / 10);
          var expr = q + ' × ' + bd + (carry ? ' ＋ ' + carry : '');
          var st = { r: pr, c: col, exp: v % 10, kind: 'kakeru', lab: 'かける', carry: nc,
            ask: expr + ' を けいさんして、一の位の数を書こう',
            hints: ['たてた ' + q + ' と、わる数の' + PLACE[i] + 'の位の ' + bd + ' を かけるよ',
              q + ' × ' + bd + ' = ' + (q * bd) + (carry ? '、' + (q * bd) + ' ＋ ' + carry + '（くり上がり）= ' + v : ''),
              v < 10 ? v + ' を書こう' : v + ' の 一の位の ' + (v % 10) + ' を書こう' + (last ? '（' + nc + ' は そのつぎに書くよ）' : '。' + nc + ' は くり上がりだよ')] };
          s.put(pr, col, v % 10);
          if (!last && nc > 0) { s.rows[pr][col - 1].memo = nc; st.memo = { r: pr, c: col - 1, v: nc }; }
          steps.push(st);
          if (last && nc > 0) {
            s.put(pr, col - 1, nc);
            steps.push({ r: pr, c: col - 1, exp: nc, kind: 'kakeru', lab: 'かける', ask: 'のこりの ' + nc + ' を となりに書こう',
              hints: [v + ' の 十の位の数だよ', nc + ' を書こう'] });
          }
          carry = nc;
        }
        s.ul(pr, right - L + 1, right);

        // ひく（右から1けたずつ、くり下がりあり）
        var r = cur - prod, rr = s.row(), rl = String(r).length;
        var cd = digits(cur), pd = digits(prod), borrow = 0, moreLeft = p < la - 1;
        while (pd.length < cd.length) pd.unshift(0);
        for (var t = 0; t < L; t++) {
          var top = cd[L - 1 - t], bot = pd[L - 1 - t], tt = top - borrow, d, nbw, how;
          if (borrow && top === 0) {        // 0 からは かせないので、さらに となりから かりる（0 → 9）
            tt = 9; d = 9 - bot; nbw = 1;
            how = '0 は となりに かしたので、さらに となりから 10 かりて 10 − 1 = 9。9 − ' + bot + ' = ' + d;
          } else if (tt < bot) { d = tt + 10 - bot; nbw = 1; how = (borrow ? top + ' − 1（となりに かした）= ' + tt + '。' : '') + tt + ' から ' + bot + ' は ひけないので、となりから 10 かりて ' + (tt + 10) + ' − ' + bot + ' = ' + d; }
          else { d = tt - bot; nbw = 0; how = (borrow ? top + ' − 1（となりに かした）= ' + tt + '。' : '') + tt + ' − ' + bot + ' = ' + d; }
          var write = r === 0 ? t === 0 : t < rl;
          if (write) {
            var col3 = right - t, fade = r === 0 && moreLeft;
            s.put(rr, col3, d);
            if (fade) s.rows[rr][col3].fade = true;
            steps.push({ r: rr, c: col3, exp: d, kind: 'hiku', lab: 'ひく', fade: fade,
              ask: cur + ' − ' + prod + ' を けいさんしよう。光っている マスの数は？',
              hints: ['上の数から 下の数を、右から じゅんに ひこう', how, (fade ? '0 になったね。0 は うすく書いておくよ' : d + ' を書こう')] });
          }
          borrow = nbw;
        }
        curRow = rr; cur = r;
      }

      if (p === la - 1) break;
      p++;
      var dn = A[p];
      s.put(curRow, colA(p), dn);
      steps.push({ r: curRow, c: colA(p), exp: dn, kind: 'orosu', lab: 'おろす', ask: 'わられる数の つぎの位の数を おろそう',
        hints: ['上の わられる数の うち、まだ つかっていない いちばん左の数だよ', dn + ' をおろそう'] });
      cur = cur * 10 + dn;
    }
    return { rows: s.rows, steps: steps, cols: W };
  }

  /* ---------- 問題を作る ---------- */
  function clamp(x, lo, hi) { x = Math.round(Number(x)); return isNaN(x) ? lo : Math.max(lo, Math.min(hi, x)); }
  function randDigits(len) {     // len けたの数（1けたのときは2〜9）
    if (len === 1) return randInt(2, 9);
    return randInt(pow10(len - 1), pow10(len) - 1);
  }

  function genMul(la, lb) {
    la = clamp(la, LIMITS.mul.a[0], LIMITS.mul.a[1]);
    lb = clamp(lb, LIMITS.mul.b[0], LIMITS.mul.b[1]);
    var a = randDigits(la), b;
    if (lb === 1) b = randInt(2, 9);
    else { b = 0; for (var i = 0; i < lb; i++) b = b * 10 + randInt(1, 9); }   // かける数の各けたに 0 は出さない
    return { a: a, b: b };
  }

  /* rem: 'yes'（あまりあり）/ 'no'（あまりなし）/ 'rand' */
  function genDiv(la, lb, rem) {
    la = clamp(la, LIMITS.div.a[0], LIMITS.div.a[1]);
    lb = clamp(lb, LIMITS.div.b[0], Math.min(LIMITS.div.b[1], la));
    var lo = pow10(la - 1), hi = pow10(la) - 1;
    for (var t = 0; t < 200; t++) {
      var b = randDigits(lb);
      var want = rem === 'yes' ? true : rem === 'no' ? false : Math.random() < 0.7;
      if (!want) {
        var qlo = Math.max(2, Math.ceil(lo / b)), qhi = Math.floor(hi / b);
        if (qlo > qhi) continue;
        return { a: b * randInt(qlo, qhi), b: b };
      }
      var alo = Math.max(lo, b + 1);
      if (alo > hi) continue;
      var a = randInt(alo, hi);
      if (a % b === 0) continue;
      return { a: a, b: b };
    }
    // ここに来ることはまずないが、無限ループしないよう必ず条件を満たす数を返す
    var b2 = lb === 1 ? 2 : pow10(lb - 1) + 1;
    if (rem === 'yes') return { a: Math.max(lo, b2) + 1, b: b2 };
    return { a: b2 * Math.ceil(lo / b2), b: b2 };
  }

  function describe(op, a, b) {
    if (op === 'mul') return { text: a + ' × ' + b, answer: String(a * b) };
    var q = Math.floor(a / b), r = a % b;
    return { text: a + ' ÷ ' + b, answer: q + (r ? ' あまり ' + r : '') };
  }

  /* cfg: { op:'mul', a:けた, b:けた } または { op:'div', a:けた, b:けた, rem:'yes'|'no'|'rand' } */
  function gen(cfg) {
    var nums = cfg.op === 'div' ? genDiv(cfg.a, cfg.b, cfg.rem) : genMul(cfg.a, cfg.b);
    return make(cfg.op === 'div' ? 'div' : 'mul', nums.a, nums.b);
  }

  function make(op, a, b) {
    var built = op === 'div' ? makeDiv(a, b) : makeMul(a, b), d = describe(op, a, b);
    return { op: op, a: a, b: b, rows: built.rows, steps: built.steps, cols: built.cols, text: d.text, answer: d.answer };
  }

  var api = {
    PLACE: PLACE, LIMITS: LIMITS, makeMul: makeMul, makeDiv: makeDiv, estimate: estimate,
    genMul: genMul, genDiv: genDiv, gen: gen, make: make, describe: describe
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HissanLogic = api;
})(this);
