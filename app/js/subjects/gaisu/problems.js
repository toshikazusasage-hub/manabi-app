/* 概数：問題データ・自動生成・出題の重みづけ
 * ブラウザでは window.GaisuProblems、Node（テスト）では module.exports で使う */
(function (root) {
  'use strict';

  // 位の名前（10 の何乗か → 名前）
  var PLACE = ['一', '十', '百', '千', '一万', '十万', '百万', '千万', '一億'];
  var TYPE_NAMES = { 1: '見る位', 2: '四捨五入の意味', 3: 'はんい' };

  function pow(k) { return Math.pow(10, k); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function digitsOf(n) { return String(n).length; }
  // 10^r の位にそろえて四捨五入（r >= 1）
  function roundTo(n, r) { var u = pow(r); return Math.floor((n + u / 2) / u) * u; }
  function digitAt(n, e) { return Math.floor(n / pow(e)) % 10; }
  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------- パターン1：見る位 ----------
   * phrase: 'made'（〜の位までの概数）/ 'shisha'（〜の位を四捨五入）/ 'ue'（上から〜けた）
   * r: 答えを 10^r の倍数にそろえる。見る数字は 10^(r-1) の位 */
  function makeType1(n, phrase, p) {
    var r, text, rule;
    if (phrase === 'made') {
      r = p;
      text = fmt(n) + 'を四捨五入して、' + PLACE[p] + 'の位までの概数にしましょう。';
      rule = '「' + PLACE[p] + 'の位までの概数」は、' + PLACE[p] + 'の位の1つ下の「' + PLACE[p - 1] + 'の位」を見る';
    } else if (phrase === 'shisha') {
      r = p + 1;
      text = fmt(n) + 'の' + PLACE[p] + 'の位を四捨五入しましょう。';
      rule = '「' + PLACE[p] + 'の位を四捨五入」は、' + PLACE[p] + 'の位そのものを見る';
    } else {
      r = digitsOf(n) - p;
      text = fmt(n) + 'を四捨五入して、上から' + p + 'けたの概数にしましょう。';
      rule = '「上から' + p + 'けたの概数」は、上から' + (p + 1) + 'けた目を見る';
    }
    var d = digitAt(n, r - 1);
    var answer = roundTo(n, r);
    var lookName = phrase === 'ue' ? '上から' + (p + 1) + 'けた目' : PLACE[r - 1] + 'の位';
    return {
      type: 1, mode: 'input', phrase: phrase, p: p, n: n, r: r, look: d,
      answer: answer, text: text, rule: rule,
      note: lookName + 'が' + d + ' → ' + (d <= 4 ? '切り捨て' : '切り上げ') +
        (d >= 5 && digitAt(n, r) === 9 ? '（くり上がり）' : '')
    };
  }

  /* ---------- パターン2：四捨五入の意味 ---------- */
  // 2択：n は lo と hi のどちらに近い？
  function makeType2Near(n, r) {
    var u = pow(r), lo = Math.floor(n / u) * u, hi = lo + u, mid = lo + u / 2;
    return {
      type: 2, mode: 'choice', variant: 'near', n: n, r: r, lo: lo, hi: hi, mid: mid,
      choices: [lo, hi], answer: n < mid ? lo : hi,
      text: fmt(n) + 'は、' + fmt(lo) + 'と' + fmt(hi) + 'のどちらに近いですか。',
      note: 'まん中は' + fmt(mid) + '。' + fmt(n) + 'はまん中より' + (n < mid ? '小さい' : '大きい')
    };
  }
  // 3択：〜の位までの概数で target になるのはどれ？
  function makeType2Which(choices, p, target) {
    var correct = choices.filter(function (c) { return roundTo(c, p) === target; });
    return {
      type: 2, mode: 'choice', variant: 'which', p: p, r: p, target: target,
      choices: choices, answer: correct[0],
      text: choices.map(fmt).join('・') + 'のうち、' + PLACE[p] + 'の位までの概数で' + fmt(target) + 'になるのはどれですか。',
      note: choices.map(function (c) { return fmt(c) + '→' + fmt(roundTo(c, p)); }).join('、')
    };
  }

  /* ---------- パターン3：はんい ----------
   * phrase は パターン1と同じ。which: 'min' / 'max' */
  function makeType3(X, phrase, p, which) {
    var u, cond;
    if (phrase === 'made') { u = pow(p); cond = PLACE[p] + 'の位までの概数で'; }
    else if (phrase === 'shisha') { u = pow(p + 1); cond = PLACE[p] + 'の位を四捨五入して'; }
    else { u = pow(digitsOf(X) - p); cond = '上から' + p + 'けたの概数で'; }
    var min = X - u / 2, max = X + u / 2 - 1;
    return {
      type: 3, mode: 'input', phrase: phrase, p: p, X: X, u: u, which: which,
      min: min, max: max, answer: which === 'min' ? min : max,
      text: cond + fmt(X) + 'になる整数のうち、いちばん' + (which === 'min' ? '小さい' : '大きい') + '数はいくつですか。',
      note: fmt(min) + '以上' + fmt(X + u / 2) + '未満 → 整数なら' + fmt(min) + '〜' + fmt(max) +
        (which === 'max' ? '（' + fmt(X + u / 2) + 'は' + fmt(X + u) + 'になる）' : '')
    };
  }

  /* ---------- 収録20問（元教材そのまま） ---------- */
  var FIXED_SPEC = [
    [1, function () { return makeType1(47382, 'made', 3); }, 47000],
    [2, function () { return makeType1(47382, 'shisha', 3); }, 50000],
    [3, function () { return makeType1(47382, 'ue', 2); }, 47000],
    [4, function () { return makeType1(685210, 'made', 4); }, 690000],
    [5, function () { return makeType1(685210, 'shisha', 4); }, 700000],
    [6, function () { return makeType1(3951, 'ue', 2); }, 4000],
    [7, function () { return makeType1(29736, 'made', 2); }, 29700],
    [8, function () { return makeType1(29736, 'shisha', 2); }, 30000],
    [9, function () { return makeType1(1248500, 'ue', 3); }, 1250000],
    [10, function () { return makeType1(96512, 'made', 3); }, 97000],
    [11, function () { return makeType1(99600, 'made', 3); }, 100000],
    [12, function () { return makeType1(4049, 'ue', 1); }, 4000],
    [13, function () { return makeType2Near(36482, 3); }, 36000],
    [14, function () { return makeType2Which([7480, 7500, 8520], 3, 8000); }, 7500],
    [15, function () { return makeType3(400, 'made', 2, 'min'); }, 350],
    [16, function () { return makeType3(400, 'made', 2, 'max'); }, 449],
    [17, function () { return makeType3(6000, 'made', 3, 'min'); }, 5500],
    [18, function () { return makeType3(6000, 'made', 3, 'max'); }, 6499],
    [19, function () { return makeType3(2300, 'ue', 2, 'min'); }, 2250],
    [20, function () { return makeType3(2300, 'ue', 2, 'max'); }, 2349]
  ];
  // 元教材の「解き方」（正解したときに表示）
  var FIXED_NOTES = {
    1: '百の位が3 → 切り捨て', 2: '千の位が7 → 切り上げ', 3: '3けた目が3 → 切り捨て',
    4: '千の位が5 → 切り上げ', 5: '一万の位が8 → 切り上げ', 6: '3けた目が5 → 切り上げ（39 → 40）',
    7: '十の位が3 → 切り捨て', 8: '百の位が7 → 切り上げ（くり上がり）', 9: '4けた目が8 → 切り上げ',
    10: '百の位が5 → 切り上げ', 11: '百の位が6 → 切り上げ（99 → 100）', 12: '2けた目が0 → 切り捨て',
    13: '真ん中は36,500', 14: '7,480 → 7,000、8,520 → 9,000',
    16: '450は500になる', 18: '6,500は7,000になる', 20: '2,350は2,400になる'
  };

  function fixedProblems() {
    return FIXED_SPEC.map(function (s) {
      var q = s[1]();
      q.qid = 'kihon-' + s[0];
      q.no = s[0];
      q.expected = s[2];
      if (FIXED_NOTES[s[0]]) q.note = FIXED_NOTES[s[0]];
      return q;
    });
  }

  /* ---------- 自動生成 ---------- */
  // 上から順に数字を並べて数を作る（先頭は0にしない）
  function buildNumber(digs) { return Number(digs.join('')); }

  function genType1() {
    var phrase = pick(['made', 'shisha', 'ue']);
    var carry = Math.random() < 0.3;               // くり上がりを約3割
    var digits = randInt(4, 7);
    var p, r;
    if (phrase === 'made') { p = randInt(1, digits - 1); r = p; }
    else if (phrase === 'shisha') { p = randInt(1, digits - 2); r = p + 1; }
    else { p = randInt(1, Math.min(3, digits - 1)); r = digits - p; }

    var keepLen = digits - r;                      // 縦線より左のけた数
    var digs = [];
    for (var i = 0; i < digits; i++) digs.push(randInt(0, 9));
    digs[0] = randInt(1, 9);
    var lookIdx = keepLen;                         // ○をつける数字の位置
    if (carry) {
      var nines = randInt(1, Math.min(2, keepLen));
      for (var j = keepLen - nines; j < keepLen; j++) digs[j] = 9;
      digs[lookIdx] = randInt(5, 9);
    } else if (Math.random() < 0.35) {
      digs[lookIdx] = pick([4, 5]);                // 境目の 4 と 5 を多めに
    }
    return makeType1(buildNumber(digs), phrase, p);
  }

  function genType2() {
    if (Math.random() < 0.55) {
      var digits = randInt(4, 6), r = randInt(2, digits - 1), u = pow(r), n;
      do {
        n = randInt(pow(digits - 1), pow(digits) - 1);
        if (Math.random() < 0.4) {                 // まん中の近くを多めに
          var lo = Math.floor(n / u) * u;
          n = lo + u / 2 + pick([-1, 1]) * randInt(1, Math.max(1, u / 10));
        }
      } while (n % u === 0 || n % u === u / 2 || digitsOf(n) !== digits);
      return makeType2Near(n, r);
    }
    var p = randInt(2, 4), U = pow(p), s = U / 100;
    var target = randInt(2, 99) * U;
    var below = target - U / 2 - s * randInt(1, 30);   // すぐ下（1つ下の数になる）
    var above = target + U / 2 + s * randInt(0, 30);   // 境目ちょうど or すぐ上
    var correct = target - U / 2 + s * randInt(0, 99);
    return makeType2Which(shuffle([below, correct, above]).sort(function (a, b) { return a - b; }), p, target);
  }

  function genType3() {
    var phrase = pick(['made', 'shisha', 'ue']);
    var which = pick(['min', 'max']);
    var p, X;
    if (phrase === 'made') { p = randInt(1, 3); X = randInt(2, 99) * pow(p); }
    else if (phrase === 'shisha') { p = randInt(1, 3); X = randInt(2, 99) * pow(p + 1); }
    else {
      p = randInt(1, 3);
      // 先頭が 10…0 だと範囲の下側でけた数が変わるので避ける
      X = randInt(pow(p - 1) + 1, pow(p) - 1) * pow(randInt(1, 3));
    }
    return makeType3(X, phrase, p, which);
  }

  var GEN = { 1: genType1, 2: genType2, 3: genType3 };
  function generate(type) { var q = GEN[type](); q.qid = 'gen'; return q; }

  /* ---------- 苦手の重みづけ ----------
   * パターンごとに直近40回の×の割合（記録が少ないときは五分五分寄り）
   * 重み = 1 + 4 × ×の割合 */
  function typeStats(records) {
    var st = {};
    [1, 2, 3].forEach(function (t) {
      var rs = records.filter(function (r) { return r.type === t; }).slice(-40);
      var wrong = rs.filter(function (r) { return !r.correct; }).length;
      st[t] = { n: rs.length, wrong: wrong, rate: (wrong + 1) / (rs.length + 2) };
    });
    return st;
  }
  function weights(records) {
    var st = typeStats(records), w = {};
    [1, 2, 3].forEach(function (t) { w[t] = 1 + 4 * st[t].rate; });
    return w;
  }
  function pickType(w) {
    var total = w[1] + w[2] + w[3], x = Math.random() * total;
    if ((x -= w[1]) < 0) return 1;
    if ((x -= w[2]) < 0) return 2;
    return 3;
  }

  // 出題セットを作る（同じ問題文が重ならないように）
  function buildSet(kind, records, count) {
    count = count || 10;
    if (kind === 'kihon') return fixedProblems();
    var out = [], seen = {}, w = weights(records || []), guard = 0;
    while (out.length < count && guard++ < 500) {
      var t = kind === 'omakase' ? pickType(w) : Number(kind.replace('type', ''));
      var q = generate(t);
      if (seen[q.text]) continue;
      seen[q.text] = true;
      out.push(q);
    }
    return out;
  }

  var api = {
    PLACE: PLACE, TYPE_NAMES: TYPE_NAMES, fmt: fmt, pow: pow, roundTo: roundTo, digitAt: digitAt, digitsOf: digitsOf,
    makeType1: makeType1, makeType2Near: makeType2Near, makeType2Which: makeType2Which, makeType3: makeType3,
    fixedProblems: fixedProblems, generate: generate, typeStats: typeStats, weights: weights, buildSet: buildSet
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GaisuProblems = api;
})(this);
