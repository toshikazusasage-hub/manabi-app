/* ひっ算：メニュー（けた数えらび）・問題・結果・きろく の画面 */
(function () {
  'use strict';
  var H = window.HissanLogic, esc = App.esc;
  var store = Store.subject('hissan');
  var prefs = Store.prefs('hissan', null);
  var TITLE = 'ひっ算れんしゅう帳';
  var PER_SET = 5;
  var KIND_NAME = { tateru: 'たてる', kakeru: 'かける', hiku: 'ひく', orosu: 'おろす', tasu: 'たす' };
  var LEGEND = { mul: ['kakeru', 'tasu'], div: ['tateru', 'kakeru', 'hiku', 'orosu'] };
  var PRESETS = {
    mul: [[2, 1], [3, 1], [2, 2], [3, 2]],
    div: [[2, 1], [3, 1], [3, 2], [4, 2]]
  };
  var REM_LABEL = { rand: 'ランダム', yes: 'あり', no: 'なし' };

  /* ---------- 設定（けた数）：保存と復元 ---------- */
  function loadSettings() {
    var d = { op: 'mul', mul: { a: 2, b: 1 }, div: { a: 2, b: 1, rem: 'rand' } };
    var s = prefs.get() || {};
    var L = H.LIMITS;
    function pick(v, lo, hi, def) { v = Number(v); return v >= lo && v <= hi && Math.round(v) === v ? v : def; }
    var m = s.mul || {}, dv = s.div || {};
    d.op = s.op === 'div' ? 'div' : 'mul';
    d.mul.a = pick(m.a, L.mul.a[0], L.mul.a[1], 2);
    d.mul.b = pick(m.b, L.mul.b[0], L.mul.b[1], 1);
    d.div.a = pick(dv.a, L.div.a[0], L.div.a[1], 2);
    d.div.b = pick(dv.b, L.div.b[0], Math.min(L.div.b[1], d.div.a), 1);
    d.div.rem = REM_LABEL[dv.rem] ? dv.rem : 'rand';
    d.guide = s.guide !== false;     // ガイド（説明・色分け・ヒント）。記録がないときは「あり」
    return d;
  }
  var settings = loadSettings();
  function saveSettings() { prefs.set(settings); }
  function cfgOf() {
    var o = settings.op, c = settings[o];
    var cfg = o === 'div' ? { op: 'div', a: c.a, b: c.b, rem: c.rem } : { op: 'mul', a: c.a, b: c.b };
    cfg.guide = settings.guide;
    return cfg;
  }
  function cfgLabel(cfg) {
    return (cfg.op === 'div' ? cfg.a + 'けた÷' + cfg.b + 'けた（あまり' + REM_LABEL[cfg.rem] + '）' : cfg.a + 'けた×' + cfg.b + 'けた') +
      (cfg.guide === false ? '・ガイドなし' : '');
  }

  /* キーボード（Mac で確認する用）。筆算の画面がなくなったら自動で外れる */
  var keyHandler = null;
  function setKeys(fn) {
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    keyHandler = null;
    if (!fn) return;
    keyHandler = function (e) {
      if (!document.getElementById('hs-pad')) { setKeys(null); return; }
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); fn(Number(e.key)); }
    };
    document.addEventListener('keydown', keyHandler);
  }
  function render(opts) { setKeys(null); opts.cls = 'hissan ' + (opts.cls || ''); return App.render(opts); }

  /* ---------- メニュー ---------- */
  function seg(name, values, current, labelFn, disabledFn) {
    return '<div class="hs-seg" data-name="' + name + '">' + values.map(function (v) {
      var dis = disabledFn && disabledFn(v);
      return '<button class="hs-segbtn' + (String(v) === String(current) ? ' on' : '') + '" data-v="' + v + '"' + (dis ? ' disabled' : '') + '>' + labelFn(v) + '</button>';
    }).join('') + '</div>';
  }
  function range(lo, hi) { var a = []; for (var i = lo; i <= hi; i++) a.push(i); return a; }
  function keta(v) { return v + 'けた'; }

  function menu() {
    var recs = store.all();
    var todayN = recs.filter(function (r) { return r.date === Store.today(); }).length;
    var op = settings.op, c = settings[op], L = H.LIMITS[op];
    var sample = H.gen(cfgOf());

    var body =
      (todayN ? '<p class="lead">きょうは <b>' + todayN + 'もん</b> といたよ！</p>' : '<p class="lead">ひっ算の れんしゅう をしよう</p>') +
      '<div class="menu hs-menu">' +
      seg('op', ['mul', 'div'], op, function (v) { return v === 'mul' ? '× かけ算' : '÷ わり算'; }) +
      '<div class="hs-panel">' +
      (op === 'mul'
        ? '<div class="hs-row"><span class="hs-rowlab">かけられる数</span>' + seg('a', range(L.a[0], L.a[1]), c.a, keta) + '</div>' +
          '<div class="hs-row"><span class="hs-rowlab">かける数</span>' + seg('b', range(L.b[0], L.b[1]), c.b, keta) + '</div>'
        : '<div class="hs-row"><span class="hs-rowlab">わられる数</span>' + seg('a', range(L.a[0], L.a[1]), c.a, keta) + '</div>' +
          '<div class="hs-row"><span class="hs-rowlab">わる数</span>' + seg('b', range(L.b[0], L.b[1]), c.b, keta, function (v) { return v > c.a; }) + '</div>' +
          '<div class="hs-row"><span class="hs-rowlab">あまり</span>' + seg('rem', ['rand', 'yes', 'no'], c.rem, function (v) { return REM_LABEL[v]; }) + '</div>') +
      '<div class="hs-row"><span class="hs-rowlab">よく使う</span><div class="hs-presets">' +
      PRESETS[op].map(function (p) {
        var on = p[0] === c.a && p[1] === c.b;
        return '<button class="hs-preset' + (on ? ' on' : '') + '" data-a="' + p[0] + '" data-b="' + p[1] + '">' + p[0] + 'けた' + (op === 'mul' ? '×' : '÷') + p[1] + 'けた</button>';
      }).join('') + '</div></div>' +
      '<div class="hs-row"><span class="hs-rowlab">ガイド</span>' +
      seg('guide', ['on', 'off'], settings.guide ? 'on' : 'off', function (v) { return v === 'on' ? 'あり' : 'なし'; }) + '</div>' +
      '<p class="hs-guide-note">' + (settings.guide ? 'つぎに やることを 1つずつ おしえてくれるよ' : 'せつめい・色分け・ヒント・くり上がりの数なしで、自分の力で とこう') + '</p>' +
      '<p class="hs-sample">れい：<b>' + esc(sample.text) + '</b></p>' +
      '</div>' +
      '<button class="mbtn big primary hs-start" id="hs-start"><span class="m-title">' + PER_SET + 'もん はじめる</span><span class="m-sub">' + esc(cfgLabel(cfgOf())) + '</span></button>' +
      '<button class="mbtn records" id="hs-records"><span class="m-title">📒 きろくを見る</span></button>' +
      '</div>';

    var main = render({ title: TITLE, back: App.home, body: body });
    main.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.id === 'hs-start') { startSet(cfgOf()); return; }
      if (b.id === 'hs-records') { records(); return; }
      var cur = settings[settings.op];
      if (b.classList.contains('hs-preset')) { cur.a = Number(b.dataset.a); cur.b = Number(b.dataset.b); }
      else if (b.classList.contains('hs-segbtn')) {
        var name = b.parentNode.dataset.name, v = b.dataset.v;
        if (name === 'op') settings.op = v;
        else if (name === 'guide') settings.guide = v === 'on';
        else if (name === 'rem') cur.rem = v;
        else cur[name] = Number(v);
        if (settings.op === 'div' && cur.b > cur.a) cur.b = cur.a;   // わる数のけた数 ≦ わられる数のけた数
      } else return;
      saveSettings();
      menu();
    });
  }

  /* ---------- 問題 ---------- */
  var S = null;   // 出題中のセット

  function startSet(cfg) {
    S = { cfg: cfg, idx: 0, results: [], list: [] };
    showProblem();
  }

  function confirmQuit() {
    if (S && S.results.length > 0 && S.results.length < PER_SET && !confirm('とちゅうで やめますか？（ここまでの きろくは のこります）')) return;
    menu();
  }

  function showProblem() {
    var p = S.list[S.idx] || (S.list[S.idx] = H.gen(S.cfg));
    var P = { p: p, step: 0, miss: 0, hintLv: 0, missTotal: 0, hintTotal: 0, reveal: 0, done: false };
    var guide = S.cfg.guide !== false;
    function kcls(kind) { return 'k-' + (guide ? kind : 'none'); }   // ガイドなしは 色分けしない
    var dots = range(0, PER_SET - 1).map(function (i) {
      var r = S.results[i];
      return '<span class="dot' + (i === S.idx ? ' now' : r ? (r.perfect ? ' ok' : ' ng') : '') + '"></span>';
    }).join('');

    var main = render({
      title: 'ひっ算　' + (p.op === 'mul' ? 'かけ算' : 'わり算'), back: confirmQuit,
      body:
        '<div class="progress"><span class="pnum">' + (S.idx + 1) + ' / ' + PER_SET + '</span><span class="dots">' + dots + '</span></div>' +
        '<div class="hs-quiz">' +
        '<section class="hs-paper" id="hs-paper">' +
        '<p class="hs-q">' + esc(p.text) + '</p>' +
        '<div class="hs-grid" id="hs-grid"></div>' +
        (guide ? '<div class="hs-legend">' + LEGEND[p.op].map(function (k) { return '<span class="hs-chip k-' + k + '">' + KIND_NAME[k] + '</span>'; }).join('') + '</div>' : '') +
        '</section>' +
        '<section class="hs-side" id="hs-side"></section>' +
        '</div>'
    });

    var grid = main.querySelector('#hs-grid'), paper = main.querySelector('#hs-paper'), side = main.querySelector('#hs-side');

    // セルの大きさを列数と画面幅に合わせる
    function fit() {
      if (!document.body.contains(grid)) { window.removeEventListener('resize', fit); return; }
      var w = paper.clientWidth - 24;
      var size = Math.max(30, Math.min(68, Math.floor(w / p.cols)));
      grid.style.setProperty('--c', size + 'px');
    }
    grid.style.gridTemplateColumns = 'repeat(' + p.cols + ', var(--c))';
    window.addEventListener('resize', fit);

    function drawGrid(flashWrong) {
      var st = p.steps[P.step];
      var written = {}, memos = {};
      for (var i = 0; i < P.step; i++) {
        var s = p.steps[i];
        written[s.r + ',' + s.c] = s.kind;
        if (s.memo && guide) memos[s.memo.r + ',' + s.memo.c] = s.memo.v;   // ガイドなしは くり上がりも出さない
      }
      // 下線は、その行を書きはじめてから出す（先の行の線が見えると まよう）
      var started = {};
      Object.keys(written).forEach(function (k) { started[k.split(',')[0]] = true; });
      if (st && !P.done) started[st.r] = true;
      var html = '';
      p.rows.forEach(function (row, r) {
        row.forEach(function (cell, c) {
          var key = r + ',' + c, kind = written[key], cls = ['hs-cell'], v = '';
          if (cell.g) { cls.push('g'); v = cell.v; if (cell.v === '×') cls.push('op'); }
          else if (kind) { cls.push('w', kcls(kind)); v = cell.v; if (cell.fade) cls.push('fade'); }
          if (cell.ul && (started[r] || row.some(function (x) { return x.g; }))) cls.push('ul');
          if (cell.bar) cls.push('topline');
          if (cell.br) cls.push('br');
          if (!P.done && st && st.r === r && st.c === c) { cls.push('active', kcls(st.kind)); if (flashWrong != null) { cls.push('wrong'); v = flashWrong; } }
          html += '<div class="' + cls.join(' ') + '">' + (v === '' ? '' : '<span class="hs-v">' + v + '</span>') +
            (memos[key] != null ? '<span class="hs-memo">' + memos[key] + '</span>' : '') + '</div>';
        });
      });
      grid.innerHTML = html;
    }

    function drawSide(fb) {
      if (P.done) { drawDone(); return; }
      var st = p.steps[P.step];
      var pad = '<div class="hs-pad" id="hs-pad">' +
        [7, 8, 9, 4, 5, 6, 1, 2, 3, 0].map(function (d) { return '<button class="key' + (d === 0 ? ' zero' : '') + '" data-d="' + d + '">' + d + '</button>'; }).join('') +
        '</div>';
      if (!guide) {
        side.innerHTML =
          '<div class="hs-guide k-none">' +
          '<div class="hs-guide-head"><span class="hs-lab">ガイドなし</span></div>' +
          '<p class="hs-ask">光っている マスに 数字を入れよう</p>' +
          (fb ? '<p class="hs-fb">' + esc(fb) + '</p>' : '') +
          (P.miss >= 2 ? '<div class="hs-guide-btns"><button class="hs-reveal" id="hs-reveal">こたえを入れる</button></div>' : '') +
          '</div>' + pad;
        setKeys(input);
        return;
      }
      var hints = st.hints.slice(0, P.hintLv).map(function (h, i) { return '<li>' + esc(h) + '</li>'; }).join('');
      side.innerHTML =
        '<div class="hs-guide k-' + st.kind + '">' +
        '<div class="hs-guide-head"><span class="hs-lab">' + esc(st.lab) + '</span><span class="hs-count">' + (P.step + 1) + ' / ' + p.steps.length + '</span></div>' +
        '<p class="hs-ask">' + esc(st.ask) + '</p>' +
        (fb ? '<p class="hs-fb">' + esc(fb) + '</p>' : '') +
        (hints ? '<ol class="hs-hints">' + hints + '</ol>' : '') +
        '<div class="hs-guide-btns">' +
        (P.hintLv < st.hints.length ? '<button class="hint-btn" id="hs-hint">💡 ヒント' + (P.hintLv ? 'をもっと' : '') + '</button>' : '') +
        (P.miss >= 2 ? '<button class="hs-reveal" id="hs-reveal">こたえを入れる</button>' : '') +
        '</div></div>' + pad;
      setKeys(input);
    }

    function feedback(st, d) {
      if (!guide) return 'ちがうよ。もう一度 考えてみよう';
      if (st.kind === 'tateru') {
        var m = d * st.b;
        if (m > st.cur) return d + ' × ' + st.b + ' = ' + m + ' で、' + st.cur + ' より 大きすぎるよ。もっと 小さい数を たてよう';
        return st.cur + ' − ' + m + ' = ' + (st.cur - m) + ' で、まだ ' + st.b + ' が 入るよ。もっと 大きい数を たてよう';
      }
      if (st.kind === 'kakeru') return 'ちがうよ。かけ算と、くり上がりの数を たしかめよう';
      if (st.kind === 'hiku') return 'ちがうよ。ひけないときは、となりから 10 かりるよ';
      if (st.kind === 'tasu') return 'ちがうよ。くり上がりの数も たしたかな？';
      return 'ちがうよ。わられる数の つぎの位の数を そのまま おろそう';
    }

    function advance() {
      P.step++; P.miss = 0; P.hintLv = 0;
      if (P.step >= p.steps.length) P.done = true;
      drawGrid(); drawSide();
    }

    function input(d) {
      if (P.done) return;
      var st = p.steps[P.step];
      if (d === st.exp) { advance(); return; }
      P.miss++; P.missTotal++;
      drawGrid(d);
      drawSide(feedback(st, d));
      setTimeout(function () { if (!P.done && p.steps[P.step] === st) drawGrid(); }, 700);
    }

    side.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.d != null) input(Number(b.dataset.d));
      else if (b.id === 'hs-hint') { P.hintLv++; P.hintTotal++; drawSide(); }
      else if (b.id === 'hs-reveal') { P.reveal++; advance(); }
      else if (b.id === 'hs-next') next();
    });

    function drawDone() {
      var perfect = P.missTotal === 0 && P.reveal === 0;
      var last = S.idx === PER_SET - 1;
      if (!S.results[S.idx]) {
        S.results[S.idx] = { p: p, perfect: perfect, miss: P.missTotal, hints: P.hintTotal, reveal: P.reveal };
        store.add({ op: p.op, a: p.a, b: p.b, text: p.text, answer: p.answer, cfg: cfgLabel(S.cfg),
          miss: P.missTotal, hints: P.hintTotal, reveal: P.reveal, guide: guide, correct: perfect });
      }
      side.innerHTML =
        '<div class="feedback ' + (perfect ? 'ok' : 'ng') + '">' +
        '<div class="fb-head"><span class="mark ' + (perfect ? 'ok' : 'ng') + '">' + (perfect ? '○' : '👍') + '</span>' +
        '<span class="fb-title">' + (perfect ? 'ノーミス！ すごい！' : 'できた！ よくがんばったね') + '</span></div>' +
        '<p class="fb-ans">' + esc(p.text) + ' = <b>' + esc(p.answer) + '</b></p>' +
        (perfect ? '' : '<p class="fb-note">まちがい ' + P.missTotal + 'かい' + (P.reveal ? '・こたえを入れた ' + P.reveal + 'かい' : '') + '</p>') +
        '<button class="next" id="hs-next">' + (last ? 'けっかを見る' : 'つぎの もんだい') + ' ▶</button>' +
        '</div>';
      setKeys(null);
    }

    function next() {
      S.idx++;
      if (S.idx < PER_SET) showProblem(); else result();
    }

    drawGrid(); drawSide(); fit();
  }

  /* ---------- 結果 ---------- */
  function result() {
    var res = S.results, ok = res.filter(function (r) { return r.perfect; }).length, n = res.length;
    var face = ok === n ? '🎉' : ok >= n * 0.6 ? '😊' : '💪';
    var msg = ok === n ? 'ぜんぶ ノーミス！ すごい！' : ok >= n * 0.6 ? 'よくできました！' : 'ゆっくりで いいよ。もう一回やってみよう';
    var cfg = S.cfg;
    var main = render({
      title: 'ひっ算　けっか', back: menu,
      body:
        '<div class="result">' +
        '<div class="face">' + face + '</div>' +
        '<p class="score"><b>' + n + 'もん中 ' + ok + 'もん</b> ノーミス</p>' +
        '<p class="lead">' + msg + '</p>' +
        '<div class="result-btns">' +
        '<button class="mbtn big primary" id="again">もう一回（' + esc(cfgLabel(cfg)) + '）</button>' +
        '<button class="mbtn" id="tomenu">けた数を えらびなおす</button>' +
        '</div>' +
        '<table class="rlist"><tbody>' +
        res.map(function (r, i) {
          return '<tr class="' + (r.perfect ? 'ok' : 'ng') + '"><td class="mk">' + (r.perfect ? '○' : '△') + '</td><td>' + (i + 1) + '. ' + esc(r.p.text) + ' = ' + esc(r.p.answer) +
            '</td><td class="num">' + (r.perfect ? '' : 'まちがい ' + r.miss + (r.reveal ? '・こたえ ' + r.reveal : '')) + '</td></tr>';
        }).join('') +
        '</tbody></table></div>'
    });
    main.querySelector('#again').addEventListener('click', function () { startSet(cfg); });
    main.querySelector('#tomenu').addEventListener('click', menu);
  }

  /* ---------- きろく ---------- */
  function records() {
    var recs = store.all();
    var days = {};
    recs.forEach(function (r) { var d = days[r.date] || (days[r.date] = { n: 0, ok: 0 }); d.n++; if (r.correct) d.ok++; });
    var dayKeys = Object.keys(days).sort().reverse().slice(0, 14);
    var byCfg = {};
    recs.forEach(function (r) { var k = byCfg[r.cfg] || (byCfg[r.cfg] = { n: 0, ok: 0 }); k.n++; if (r.correct) k.ok++; });
    var recent = recs.slice(-50).reverse();
    function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '-'; }

    var main = render({
      title: 'ひっ算　きろく', back: menu,
      body: !recs.length ? '<p class="lead">まだ きろくが ありません。問題を といてみよう！</p>' :
        '<div class="records">' +
        '<h2>けた数ごとの ノーミス</h2>' +
        '<table class="tbl"><thead><tr><th>しゅるい</th><th>といた数</th><th>ノーミス</th><th>わりあい</th></tr></thead><tbody>' +
        Object.keys(byCfg).sort().map(function (k) { var d = byCfg[k]; return '<tr><td>' + esc(k) + '</td><td class="num">' + d.n + '</td><td class="num">' + d.ok + '</td><td class="num">' + pct(d.ok, d.n) + '</td></tr>'; }).join('') +
        '</tbody></table>' +
        '<h2>日ごとの せいせき</h2>' +
        '<table class="tbl"><thead><tr><th>日付</th><th>といた数</th><th>ノーミス</th><th>わりあい</th></tr></thead><tbody>' +
        dayKeys.map(function (k) { var d = days[k]; return '<tr><td>' + k + '</td><td class="num">' + d.n + '</td><td class="num">' + d.ok + '</td><td class="num">' + pct(d.ok, d.n) + '</td></tr>'; }).join('') +
        '</tbody></table>' +
        '<h2>さいきんの もんだい（50もん）</h2>' +
        '<table class="tbl small"><thead><tr><th>日付</th><th>もんだい</th><th>こたえ</th><th>まちがい</th><th>ヒント</th><th>○</th></tr></thead><tbody>' +
        recent.map(function (r) {
          return '<tr class="' + (r.correct ? 'ok' : 'ng') + '"><td>' + r.date + '</td><td>' + esc(r.text) + '</td><td class="num">' + esc(r.answer) +
            '</td><td class="num">' + r.miss + (r.reveal ? '（こたえ ' + r.reveal + '）' : '') + '</td><td class="num">' + r.hints + '</td><td class="mk">' + (r.correct ? '○' : '△') + '</td></tr>';
        }).join('') +
        '</tbody></table>' +
        '<div class="parent"><h2>おうちの人へ</h2><p class="small-note">○＝まちがいなし・こたえを入れていない問題。記録はこのiPadの中だけに保存されます。</p>' +
        '<button class="mbtn" id="csv">きろくを CSV で書き出す</button>' +
        '<button class="mbtn danger" id="clear">きろくを ぜんぶ けす</button></div>' +
        '</div>'
    });
    if (!recs.length) return;
    main.querySelector('#csv').addEventListener('click', function () {
      Store.downloadCSV('ひっ算_きろく_' + Store.today().replace(/\//g, '') + '.csv',
        ['日付', '時刻', 'しゅるい', '問題', '答え', 'まちがい', 'ヒント', 'こたえを入れた', 'ノーミス'],
        recs.map(function (r) {
          var t = new Date(r.ts);
          return [r.date, t.toTimeString().slice(0, 5), r.cfg, r.text, r.answer, r.miss, r.hints, r.reveal, r.correct ? '○' : ''];
        }));
    });
    main.querySelector('#clear').addEventListener('click', function () {
      if (confirm('きろくを ぜんぶ けします。元にもどせません。よいですか？') && confirm('ほんとうに けしますか？')) { store.clear(); records(); }
    });
  }

  App.registerSubject({ id: 'hissan', title: 'ひっ算', icon: '×÷', color: '#3D8BFF', ready: true, open: menu });
})();
