/* 概数：解き方の図（縦線と○、数直線）。hint=true のときは答えを出さずに途中まで */
(function () {
  'use strict';
  var G = window.GaisuProblems;
  var fmt = G.fmt;
  var LBL = ['一', '十', '百', '千', '万', '十万', '百万', '千万', '億'];

  function steps(list) {
    return '<ol class="steps">' + list.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>';
  }

  /* ---------- パターン1：縦線と○ ---------- */
  function type1(q, hint) {
    var n = q.n, r = q.r, ans = q.answer, d = q.look;
    var sn = String(n), sa = String(ans);
    var maxE = Math.max(sn.length, sa.length) - 1;
    var up = d >= 5;

    function row(s, kind) {
      var len = s.length, html = '';
      for (var e = maxE; e >= 0; e--) {
        var ch = e < len ? s.charAt(len - 1 - e) : '';
        var cls = 'cell';
        if (kind === 'label') { cls = 'cell lbl'; ch = e < sn.length ? LBL[e] : ''; }
        else if (!ch) cls += ' empty';
        else if (kind === 'q') cls += e >= r ? ' keep' : (e === r - 1 ? ' look' : ' rest');
        else {
          var orig = e < sn.length ? sn.charAt(sn.length - 1 - e) : '';
          cls += e >= r ? (up && ch !== orig ? ' changed' : ' keep') : ' zero';
        }
        html += '<span class="' + cls + '">' + ch + '</span>';
        if (e % 3 === 0 && e > 0) html += '<span class="comma">' + (kind !== 'label' && e < len ? ',' : '') + '</span>';
        if (e === r) html += '<span class="vline' + (kind === 'q' ? '' : ' faint') + '"></span>';
      }
      return '<div class="digit-row">' + html + '</div>';
    }

    var kept = Math.floor(n / Math.pow(10, r));
    var lineStep = q.phrase === 'ue' ? '上から' + q.p + 'けた目の右に たて線をひく' : G.PLACE[r] + 'の位の右に たて線をひく';
    var list = [q.rule, lineStep, '線のすぐ右の数字に ○ → <b class="red">' + d + '</b>'];
    if (!hint) {
      list.push(d <= 4
        ? '<b>' + d + '</b> は 0〜4 なので <b class="blue">切り捨て</b>（線の左は そのまま）'
        : '<b>' + d + '</b> は 5〜9 なので <b class="red">切り上げ</b>（線の左に 1 をたす：' + kept + ' → ' + (kept + 1) + '）');
      list.push('線より右は ぜんぶ 0 にする → <b class="ans">' + fmt(ans) + '</b>');
    }
    return '<div class="fig fig1">' +
      '<div class="digits">' + row(sn, 'q') + row('', 'label') +
      (hint ? '' : '<div class="arrow-down">↓</div>' + row(sa, 'a')) + '</div>' +
      steps(list) + '</div>';
  }

  /* ---------- 数直線（共通） ---------- */
  function numberLine(o) {
    var W = 680, pad = 70, Y = o.y || 100;
    var H = Y + 70;
    function x(v) { return pad + (v - o.min) / (o.max - o.min) * (W - 2 * pad); }
    var s = '<svg class="nline" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">';
    if (o.band) {
      s += '<rect x="' + x(o.band.from) + '" y="' + (Y - 7) + '" width="' + (x(o.band.to) - x(o.band.from)) + '" height="14" rx="3" class="band ' + (o.band.cls || '') + '"/>';
    }
    s += '<line x1="20" y1="' + Y + '" x2="' + (W - 14) + '" y2="' + Y + '" class="axis"/>';
    s += '<polygon points="' + (W - 6) + ',' + Y + ' ' + (W - 18) + ',' + (Y - 7) + ' ' + (W - 18) + ',' + (Y + 7) + '" class="axis-head"/>';
    (o.ticks || []).forEach(function (t) {
      var tx = x(t.v);
      s += '<line x1="' + tx + '" y1="' + (Y - 12) + '" x2="' + tx + '" y2="' + (Y + 12) + '" class="tick ' + (t.cls || '') + '"/>';
      s += '<text x="' + tx + '" y="' + (Y + 36) + '" class="tlabel ' + (t.cls || '') + '">' + t.label + '</text>';
      if (t.sub) s += '<text x="' + tx + '" y="' + (Y + 58) + '" class="tsub ' + (t.cls || '') + '">' + t.sub + '</text>';
    });
    if (o.band) {
      if (o.band.closedL != null) s += '<circle cx="' + x(o.band.from) + '" cy="' + Y + '" r="9" class="dot-closed"/>';
      if (o.band.openR != null) s += '<circle cx="' + x(o.band.to) + '" cy="' + Y + '" r="9" class="dot-open"/>';
    }
    (o.points || []).forEach(function (p, i) {
      var px = x(p.v), ly = Y - 30 - (p.level || 0) * 30;
      s += '<line x1="' + px + '" y1="' + (ly + 6) + '" x2="' + px + '" y2="' + (Y - 4) + '" class="leader ' + (p.cls || '') + '"/>';
      s += '<polygon points="' + px + ',' + (Y - 2) + ' ' + (px - 7) + ',' + (Y - 14) + ' ' + (px + 7) + ',' + (Y - 14) + '" class="pmark ' + (p.cls || '') + '"/>';
      s += '<text x="' + px + '" y="' + ly + '" class="plabel ' + (p.cls || '') + '">' + p.label + '</text>';
    });
    return s + '</svg>';
  }

  /* ---------- パターン2 ---------- */
  function type2(q, hint) {
    if (q.variant === 'near') {
      var nearLo = q.answer === q.lo;
      var svg = numberLine({
        min: q.lo, max: q.hi, y: 80,
        ticks: [
          { v: q.lo, label: fmt(q.lo), cls: !hint && nearLo ? 'hit' : '' },
          { v: q.mid, label: fmt(q.mid), sub: 'まん中', cls: 'mid' },
          { v: q.hi, label: fmt(q.hi), cls: !hint && !nearLo ? 'hit' : '' }
        ],
        band: hint ? null : { from: nearLo ? q.lo : q.n, to: nearLo ? q.n : q.hi, cls: 'near' },
        points: [{ v: q.n, label: fmt(q.n), cls: 'me' }]
      });
      var list = ['まず まん中の数を見つける → <b>' + fmt(q.mid) + '</b>'];
      if (!hint) {
        list.push(fmt(q.n) + ' は まん中より <b>' + (nearLo ? '小さい' : '大きい') + '</b>');
        list.push('だから <b class="ans">' + fmt(q.answer) + '</b> に近い');
      } else list.push(fmt(q.n) + ' は まん中より 小さい？ 大きい？');
      return '<div class="fig">' + svg + steps(list) + '</div>';
    }
    // which：3択
    var U = Math.pow(10, q.p), T = q.target;
    var svg2 = numberLine({
      min: T - U, max: T + U, y: 130,
      ticks: [
        { v: T - U, label: fmt(T - U) },
        { v: T - U / 2, label: fmt(T - U / 2), sub: 'まん中', cls: 'mid' },
        { v: T, label: fmt(T), cls: 'hit' },
        { v: T + U / 2, label: fmt(T + U / 2), sub: 'まん中', cls: 'mid' },
        { v: T + U, label: fmt(T + U) }
      ],
      band: hint ? null : { from: T - U / 2, to: T + U / 2, closedL: true, openR: true, cls: 'range' },
      points: q.choices.map(function (c, i) {
        return { v: c, label: fmt(c), level: i, cls: !hint && c === q.answer ? 'me' : 'other' };
      })
    });
    var list2 = ['「' + G.PLACE[q.p] + 'の位までの概数で' + fmt(T) + '」になるのは、' + fmt(T - U / 2) + ' 以上 ' + fmt(T + U / 2) + ' 未満'];
    if (!hint) {
      q.choices.forEach(function (c) {
        var rr = G.roundTo(c, q.p);
        list2.push(fmt(c) + ' → ' + fmt(rr) + (rr === T ? ' <b class="ans">○</b>' : ''));
      });
    } else list2.push('それぞれの数が どこにあるか 数直線で見てみよう');
    return '<div class="fig">' + svg2 + steps(list2) + '</div>';
  }

  /* ---------- パターン3 ---------- */
  function type3(q, hint) {
    var X = q.X, u = q.u;
    var lo = X - u / 2, hi = X + u / 2;
    var svg = numberLine({
      min: X - u, max: X + u, y: 70,
      ticks: [
        { v: X - u, label: fmt(X - u) },
        { v: lo, label: hint ? '？' : fmt(lo), sub: hint ? '' : 'ふくむ●', cls: 'mid' },
        { v: X, label: fmt(X), cls: 'hit' },
        { v: hi, label: hint ? '？' : fmt(hi), sub: hint ? '' : 'ふくまない○', cls: 'mid' },
        { v: X + u, label: fmt(X + u) }
      ],
      band: hint ? null : { from: lo, to: hi, closedL: true, openR: true, cls: 'range' }
    });
    var list;
    if (hint) {
      list = [fmt(X) + ' になる数は、' + fmt(X - u) + ' と ' + fmt(X) + ' の まん中から、' + fmt(X) + ' と ' + fmt(X + u) + ' の まん中まで',
        '「以上」は ふくむ（●）、「未満」は ふくまない（○）'];
    } else {
      list = [fmt(X) + ' になるのは <b>' + fmt(lo) + ' 以上 ' + fmt(hi) + ' 未満</b>',
        '整数なら <b>' + fmt(q.min) + ' 〜 ' + fmt(q.max) + '</b>'];
      if (q.which === 'max') list.push(fmt(hi) + ' は ' + fmt(X + u) + ' になってしまうので ふくまない');
      list.push('いちばん' + (q.which === 'min' ? '小さい' : '大きい') + '数は <b class="ans">' + fmt(q.answer) + '</b>');
    }
    return '<div class="fig">' + svg + steps(list) + '</div>';
  }

  function render(q, hint) {
    return q.type === 1 ? type1(q, hint) : q.type === 2 ? type2(q, hint) : type3(q, hint);
  }

  window.GaisuDiagrams = { render: render };
})();
