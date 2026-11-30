/* 中学 国語「漢字」：メニュー（範囲えらび）・読み・書き取り・結果・記録・おうちの人用 */
(function () {
  'use strict';
  var K = window.KanjiData, esc = App.esc;
  var SUBJECT = 'chu-kokugo';
  var TITLE = '漢字';
  var PER_SET = 10;
  var store = Store.subject('chu-kanji');                 // 解答の記録
  var dataStore = Store.prefs('chu-kanji-data', {});       // 読み込んだドリル { 級: [問題] }（端末内のみ）
  var prefs = Store.prefs('chu-kanji', {});                // 設定 { kyu, from, to, style, order, count }
  var MODE_NAME = { read: '読み', write: '書き取り' };
  var KIND_NAME = { normal: '', weak: '苦手', retry: 'もう一度' };
  var STYLE_NAME = { input: '入力', card: '問題だけ' };

  function render(opts) { opts.cls = 'kanji ' + (opts.cls || ''); return App.render(opts); }
  function toSubject() { App.openSubject(SUBJECT); }

  /* ---------- データと範囲 ---------- */
  function loadData() {
    var d = dataStore.get();
    return d && typeof d === 'object' ? d : {};
  }
  function hasData() { return K.kyuList(loadData()).length > 0; }

  // 今の範囲 { kyu, items(級の全問), pages, from, to, list(範囲内), sample }
  function currentRange() {
    var data = loadData(), kyus = K.kyuList(data), p = prefs.get() || {};
    if (!kyus.length) {
      return { kyu: 'おためし', kyus: [], items: K.SAMPLE, pages: [1], from: 1, to: 1, list: K.SAMPLE, sample: true };
    }
    var kyu = kyus.indexOf(p.kyu) >= 0 ? p.kyu : kyus[0];
    var items = data[kyu], pages = K.pages(items);
    var from = pages.indexOf(p.from) >= 0 && p.kyu === kyu ? p.from : pages[0];
    var to = pages.indexOf(p.to) >= 0 && p.kyu === kyu ? p.to : pages[pages.length - 1];
    if (from > to) { var t = from; from = to; to = t; }
    return { kyu: kyu, kyus: kyus, items: items, pages: pages, from: from, to: to, list: K.inRange(items, from, to), sample: false };
  }
  // 設定（範囲・答え方・順番・問題数）は1つのオブジェクトに合成して保存する
  function getPrefs() {
    var p = prefs.get() || {};
    return {
      style: p.style === 'card' ? 'card' : 'input',
      order: p.order === 'seq' ? 'seq' : 'random',
      count: p.count === 'all' ? 'all' : Number(p.count) > 0 ? Number(p.count) : PER_SET
    };
  }
  function setPrefs(patch) {
    var p = prefs.get() || {};
    Object.keys(patch).forEach(function (k) { p[k] = patch[k]; });
    prefs.set(p);
  }
  function saveRange(kyu, from, to) { setPrefs({ kyu: kyu, from: from, to: to }); }
  function countOf(list) { var c = getPrefs().count; return c === 'all' ? list.length : Math.min(c, list.length); }
  function pickOpts(weakOnly) {
    var P = getPrefs();
    return { order: P.order, count: P.count, weighted: P.style === 'input', weakOnly: weakOnly };
  }

  function kyuLabel(k) { return /^準?\d+$/.test(k) ? k + '級' : k; }

  /* ---------- メニュー ---------- */
  function menu() {
    var R = currentRange(), recs = store.all(), P = getPrefs();
    var weakR = K.weakCount(R.list, recs, 'read'), weakW = K.weakCount(R.list, recs, 'write');
    var todayN = recs.filter(function (r) { return r.date === Store.today(); }).length;

    var rangeHTML = R.sample
      ? '<div class="kj-notice">ドリルのデータがまだ読み込まれていません。<br>今は <b>おためし5問</b> だけ練習できます。<br><small>おうちの人：下の「おうちの人用」から CSV を読み込んでください。</small></div>'
      : '<section class="kj-range">' +
        (R.kyus.length > 1 ? '<div class="kj-row"><span class="kj-lab">級</span><div class="hs-seg kj-seg">' +
          R.kyus.map(function (k) { return '<button class="hs-segbtn' + (k === R.kyu ? ' on' : '') + '" data-kyu="' + esc(k) + '">' + esc(kyuLabel(k)) + '</button>'; }).join('') +
          '</div></div>' : '<div class="kj-row"><span class="kj-lab">級</span><b class="kj-kyu">' + esc(kyuLabel(R.kyu)) + '</b></div>') +
        '<div class="kj-row"><span class="kj-lab">ページ</span>' +
        stepper('from', R.from) + '<span class="kj-tilde">〜</span>' + stepper('to', R.to) +
        '<button class="kj-all" data-all="1">全部</button></div>' +
        '<p class="kj-count">この範囲：<b>' + R.list.length + '問</b>（p' + R.pages[0] + '〜p' + R.pages[R.pages.length - 1] + ' のうち）</p>' +
        '</section>';

    var main = render({
      title: TITLE, back: toSubject,
      body:
        '<p class="lead">' + (todayN ? '今日は <b>' + todayN + '問</b> 解いた！' : '読みと書き取りの練習') + '</p>' +
        '<div class="menu">' + rangeHTML +
        optsHTML(R) +
        '<button class="mbtn big primary" data-go="read"><span class="m-title">読み ' + countOf(R.list) + '問</span><span class="m-sub">' +
          (P.style === 'card' ? '例文を読んで、答えを見て ○× をつける' : '漢字の読みを ひらがなで入力する') + '</span></button>' +
        '<button class="mbtn big primary kj-write" data-go="write"><span class="m-title">書き取り ' + countOf(R.list) + '問</span><span class="m-sub">' +
          (P.style === 'card' ? 'ノートなどに書いて、答えを見て ○× をつける' : 'マスに書いて、答えを見て ○× をつける') + '</span></button>' +
        '<h2>苦手を練習</h2>' +
        '<button class="mbtn" data-go="weak-read"' + (weakR ? '' : ' disabled') + '><span class="m-title">苦手な読み（' + weakR + '問）</span><span class="m-sub">最後に×だった・何度も×の問題</span></button>' +
        '<button class="mbtn" data-go="weak-write"' + (weakW ? '' : ' disabled') + '><span class="m-title">苦手な書き取り（' + weakW + '問）</span></button>' +
        '<button class="mbtn records" data-go="records"><span class="m-title">📒 記録を見る</span></button>' +
        '<button class="mbtn" data-go="parent"><span class="m-title">おうちの人用</span><span class="m-sub">ドリルのデータ（CSV）の読み込み・削除</span></button>' +
        '</div>'
    });

    main.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.kyu) { var p = prefs.get() || {}; saveRange(b.dataset.kyu, null, null); menu(); return; }
      if (b.dataset.step) {
        var which = b.dataset.step, dir = Number(b.dataset.dir), pg = R.pages;
        var f = R.from, t = R.to;
        if (which === 'from') f = pg[Math.max(0, Math.min(pg.length - 1, pg.indexOf(f) + dir))];
        else t = pg[Math.max(0, Math.min(pg.length - 1, pg.indexOf(t) + dir))];
        if (f > t) { if (which === 'from') t = f; else f = t; }
        saveRange(R.kyu, f, t); menu(); return;
      }
      if (b.dataset.all) { saveRange(R.kyu, R.pages[0], R.pages[R.pages.length - 1]); menu(); return; }
      if (b.dataset.set) {
        var v = b.dataset.v;
        var patch = {};
        patch[b.dataset.set] = b.dataset.set === 'count' && v !== 'all' ? Number(v) : v;
        setPrefs(patch); menu(); return;
      }
      if (b.dataset.cnt) {
        var base = P.count === 'all' ? R.list.length : P.count, d = Number(b.dataset.cnt);
        var nx = d > 0 ? Math.floor(base / 5) * 5 + 5 : Math.ceil(base / 5) * 5 - 5; // 5問ずつ（5の倍数にそろえる）
        setPrefs({ count: Math.max(1, Math.min(Math.max(1, R.list.length), nx)) }); menu(); return;
      }
      var go = b.dataset.go;
      if (go === 'records') records();
      else if (go === 'parent') parent();
      else if (go === 'read' || go === 'write') start(go, 'normal', K.pickList(R.list, store.all(), go, pickOpts(false)));
      else if (go === 'weak-read' || go === 'weak-write') {
        var m = go.slice(5);
        start(m, 'weak', K.pickList(R.list, store.all(), m, pickOpts(true)));
      }
    });
  }

  // 答え方・順番・問題数
  function optsHTML(R) {
    var P = getPrefs();
    function seg(name, values, labels) {
      return '<div class="hs-seg kj-seg">' + values.map(function (v, i) {
        var on = String(P[name]) === String(v);
        return '<button class="hs-segbtn' + (on ? ' on' : '') + '" data-set="' + name + '" data-v="' + v + '">' + labels[i] + '</button>';
      }).join('') + '</div>';
    }
    var cnt = P.count === 'all' ? '全問' : P.count + '問';
    return '<section class="kj-range kj-opts">' +
      '<div class="kj-row"><span class="kj-lab">答え方</span>' + seg('style', ['input', 'card'], ['入力して答える', '問題だけ']) + '</div>' +
      '<div class="kj-row"><span class="kj-lab">順番</span>' + seg('order', ['seq', 'random'], ['ドリルの順', 'ランダム']) + '</div>' +
      '<div class="kj-row"><span class="kj-lab">問題数</span>' + seg('count', ['all', 10, 20, 30], ['全問', '10', '20', '30']) +
      '<span class="kj-step"><button class="kj-sbtn" data-cnt="-1">−</button><b class="kj-page kj-cnt">' + cnt + '</b><button class="kj-sbtn" data-cnt="1">＋</button></span></div>' +
      '</section>';
  }

  function stepper(which, v) {
    return '<span class="kj-step"><button class="kj-sbtn" data-step="' + which + '" data-dir="-1">−</button>' +
      '<b class="kj-page">p' + v + '</b>' +
      '<button class="kj-sbtn" data-step="' + which + '" data-dir="1">＋</button></span>';
  }

  /* ---------- 出題 ---------- */
  var S = null;

  function start(mode, kind, list, style) {
    if (!list.length) { alert('この範囲に問題がありません'); return; }
    S = { mode: mode, kind: kind, style: style || getPrefs().style, list: list, idx: 0, results: [] };
    showQuestion();
  }

  function confirmQuit() {
    var midway = S && S.results.length > 0 && S.idx < S.list.length;
    if (midway && S.style === 'card') {
      // 問題だけ：問題数が多いので、やめたらそこまでの結果を出す
      if (confirm('ここでやめて、ここまでの結果を見ますか？（記録は残ります）')) result();
      return;
    }
    if (midway && !confirm('途中でやめますか？（ここまでの記録は残ります）')) return;
    menu();
  }

  function sentenceHTML(it, mode, showAnswer) {
    var p = K.splitSentence(it, mode);
    var target = '<span class="kj-target' + (mode === 'read' ? ' read' : ' write') + '">' + esc(p[1]) + '</span>';
    if (showAnswer) target += '<span class="kj-ans-inline">（' + esc(mode === 'read' ? it.r.join('・') : it.w) + '）</span>';
    return esc(p[0]) + target + esc(p[2]);
  }

  function headTitle() {
    var tags = [];
    if (S.style === 'card') tags.push('問題だけ');
    if (KIND_NAME[S.kind]) tags.push(KIND_NAME[S.kind]);
    return TITLE + '　' + MODE_NAME[S.mode] + (tags.length ? '（' + tags.join('・') + '）' : '');
  }

  function metaHTML(it) {
    return '<span class="badge kj-badge">' + esc(kyuLabel(it.kyu)) + (it.kyu === 'おためし' ? '' : '　p' + it.page) + '</span>';
  }

  /* 問題だけ：例文を出し、ボタンで答えを見せて、自分で ○× */
  function showCard() {
    var it = S.list[S.idx], total = S.list.length;
    var okN = S.results.filter(function (r) { return r.correct; }).length, ngN = S.results.length - okN;
    var ask = S.mode === 'read' ? '太字の漢字を 読んでみよう' : '線の部分を 漢字で書いてみよう（ノートなどに）';
    var main = render({
      title: headTitle(), back: confirmQuit,
      body:
        '<div class="progress kj-prog"><span class="pnum">' + (S.idx + 1) + ' / ' + total + '</span>' +
        '<span class="kj-bar"><span style="width:' + (S.idx / total * 100) + '%"></span></span>' +
        '<span class="kj-tally"><b class="ok">○' + okN + '</b> <b class="ng">×' + ngN + '</b></span></div>' +
        '<section class="qcard kj-card kj-flash">' + metaHTML(it) + '<span class="qno">' + ask + '</span>' +
        '<p class="kj-sentence kj-flash-sent" id="sent">' + sentenceHTML(it, S.mode, false) + '</p>' +
        '<div class="kj-flash-ans" id="fans" hidden></div>' +
        '<div class="kj-hw-btns" id="cbtns"><button class="kj-reveal" id="reveal">答えを見る</button></div>' +
        '</section>'
    });
    main.querySelector('#reveal').addEventListener('click', function () {
      main.querySelector('#sent').innerHTML = sentenceHTML(it, S.mode, true);
      var fans = main.querySelector('#fans');
      fans.hidden = false;
      fans.innerHTML = S.mode === 'read'
        ? '<span class="kj-flash-main">' + esc(it.r.join('・')) + '</span><span class="kj-flash-sub">' + esc(it.w) + '</span>'
        : '<span class="kj-flash-main kj-mincho">' + esc(it.w) + '</span><span class="kj-flash-sub">' + esc(it.r.join('・')) + '</span>';
      var btns = main.querySelector('#cbtns');
      btns.innerHTML =
        '<button class="kj-judge ok" data-ok="1">○ わかった</button>' +
        '<button class="kj-judge ng" data-ok="0">× わからなかった</button>';
      btns.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ok]');
        if (!b) return;
        record(it, '', b.dataset.ok === '1');
        next();
      });
    });
  }

  function showQuestion() {
    if (S.style === 'card') { showCard(); return; }
    var it = S.list[S.idx], total = S.list.length;
    var dots = S.list.map(function (_, i) {
      var r = S.results[i];
      return '<span class="dot' + (i === S.idx ? ' now' : r ? (r.correct ? ' ok' : ' ng') : '') + '"></span>';
    }).join('');
    var meta = metaHTML(it);
    var ask = S.mode === 'read' ? '太字の漢字の読みを ひらがなで書こう' : '線のカタカナ・ひらがなを 漢字で書こう（送りがなも）';

    var main = render({
      title: headTitle(), back: confirmQuit,
      body:
        '<div class="progress"><span class="pnum">' + (S.idx + 1) + ' / ' + total + '</span><span class="dots">' + dots + '</span></div>' +
        '<section class="qcard kj-card">' + meta + '<span class="qno">' + ask + '</span>' +
        '<p class="kj-sentence" id="sent">' + sentenceHTML(it, S.mode, false) + '</p>' +
        (S.mode === 'read' ? '<div class="answer-box kj-answer" id="ans"></div>' :
          '<div class="kj-write-area"><div id="hw"></div><div class="kj-model" id="model" hidden></div></div>' +
          '<div class="kj-hw-btns" id="hwbtns">' +
          '<button class="kj-tool" id="undo">↶ 1画もどす</button>' +
          '<button class="kj-tool" id="clear">ぜんぶ消す</button>' +
          '<button class="kj-tool primary" id="reveal">答えを見る</button></div>') +
        '</section>' +
        '<section class="kj-pad" id="pad"></section>'
    });

    if (S.mode === 'read') {
      Kanapad.create(main.querySelector('#pad'), main.querySelector('#ans'), function (given) {
        var ok = K.isCorrectReading(it, given);
        record(it, given, ok);
        readFeedback(it, given, ok);
      });
    } else {
      var hw = Handwrite.create(main.querySelector('#hw'), it.w.length);
      main.querySelector('#undo').addEventListener('click', function () { hw.undo(); });
      main.querySelector('#clear').addEventListener('click', function () { hw.clear(); });
      main.querySelector('#reveal').addEventListener('click', function () {
        var empty = hw.isEmpty();
        var model = main.querySelector('#model');
        model.hidden = false;
        model.innerHTML = '<div class="hw-row kj-model-row" style="--n:' + it.w.length + '">' +
          it.w.split('').map(function (c) { return '<div class="hw-cell kj-model-cell">' + esc(c) + '</div>'; }).join('') + '</div>';
        main.querySelector('#sent').innerHTML = sentenceHTML(it, 'write', true);
        main.querySelector('#hwbtns').innerHTML =
          '<p class="kj-self">' + (empty ? '書いていないので × になります' : '自分の字と くらべて ○× をつけよう') + '</p>' +
          (empty ? '' : '<button class="kj-judge ok" data-ok="1">○ 書けた</button>') +
          '<button class="kj-judge ng" data-ok="0">× まちがえた</button>';
        main.querySelector('#hwbtns').addEventListener('click', function (e) {
          var b = e.target.closest('[data-ok]');
          if (!b) return;
          var ok = b.dataset.ok === '1';
          record(it, '', ok);
          next();
        });
      });
    }
  }

  function record(it, given, ok) {
    S.results[S.idx] = { it: it, given: given, correct: ok };
    store.add({ mode: S.mode, kind: S.kind, style: S.style, id: it.id, kyu: it.kyu, page: it.page, w: it.w, s: it.s, given: given, answer: S.mode === 'read' ? it.r.join('・') : it.w, correct: ok });
  }

  function readFeedback(it, given, ok) {
    document.getElementById('sent').innerHTML = sentenceHTML(it, 'read', true);
    var ans = document.getElementById('ans');
    ans.classList.add(ok ? 'is-ok' : 'is-ng');
    var last = S.idx === S.list.length - 1;
    var pad = document.getElementById('pad');
    pad.className = 'kj-pad feedback ' + (ok ? 'ok' : 'ng');
    pad.innerHTML =
      '<div class="fb-head"><span class="mark ' + (ok ? 'ok">○' : 'ng">×') + '</span><span class="fb-title">' + (ok ? '正解！' : 'おしい！') + '</span></div>' +
      '<p class="fb-ans">' + (ok ? '' : 'あなたの答え <s>' + esc(given) + '</s> → ') + '<b>' + esc(it.w) + '</b>（' + esc(it.r.join('・')) + '）</p>' +
      '<button class="next" id="next">' + (last ? '結果を見る' : 'つぎへ') + ' ▶</button>';
    document.getElementById('next').addEventListener('click', next);
  }

  function next() {
    S.idx++;
    if (S.idx < S.list.length) showQuestion(); else result();
  }

  /* ---------- 結果 ---------- */
  function result() {
    var res = S.results, n = res.length, ok = res.filter(function (r) { return r.correct; }).length;
    var wrong = res.filter(function (r) { return !r.correct; }).map(function (r) { return r.it; });
    var face = ok === n ? '🎉' : ok >= n * 0.7 ? '😊' : '💪';
    var msg = ok === n ? '全問正解！' : ok >= n * 0.7 ? 'よくできました' : 'まちがえた問題をもう一度やってみよう';
    var mode = S.mode, kind = S.kind, style = S.style, total = S.list.length;

    var main = render({
      title: headTitle() + '　結果', back: menu,
      body:
        '<div class="result">' +
        '<div class="face">' + face + '</div>' +
        '<p class="score"><b>' + n + '問中 ' + ok + '問</b> ' + (style === 'card' ? 'わかった' : '正解') + '</p>' +
        (n < total ? '<p class="kj-count">（全' + total + '問のうち ' + n + '問で終了）</p>' : '') +
        '<p class="lead">' + msg + '</p>' +
        '<div class="result-btns">' +
        (wrong.length ? '<button class="mbtn big primary" id="retry">まちがえた ' + wrong.length + '問をもう一度</button>' : '') +
        (kind === 'normal' ? '<button class="mbtn" id="again">もう一回 ' + MODE_NAME[mode] + '</button>' : '') +
        '<button class="mbtn" id="tomenu">メニューにもどる</button>' +
        '</div>' +
        '<table class="rlist"><tbody>' +
        res.map(function (r, i) {
          return '<tr class="' + (r.correct ? 'ok' : 'ng') + '"><td class="mk">' + (r.correct ? '○' : '×') + '</td><td>' + (i + 1) + '. ' + sentenceHTML(r.it, mode, false) +
            '</td><td class="kj-rans">' + esc(r.it.w) + '（' + esc(r.it.r.join('・')) + '）' + (mode === 'read' && !r.correct ? '<br><s>' + esc(r.given) + '</s>' : '') + '</td></tr>';
        }).join('') +
        '</tbody></table></div>'
    });
    if (wrong.length) main.querySelector('#retry').addEventListener('click', function () { start(mode, 'retry', wrong, style); });
    if (kind === 'normal') main.querySelector('#again').addEventListener('click', function () {
      start(mode, 'normal', K.pickList(currentRange().list, store.all(), mode, pickOpts(false)));
    });
    main.querySelector('#tomenu').addEventListener('click', menu);
  }

  /* ---------- 記録 ---------- */
  function records() {
    var recs = store.all();
    function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '-'; }
    var byMode = ['read', 'write'].map(function (m) {
      var rs = recs.filter(function (r) { return r.mode === m; }), ok = rs.filter(function (r) { return r.correct; }).length;
      return '<tr><td>' + MODE_NAME[m] + '</td><td class="num">' + rs.length + '</td><td class="num">' + ok + '</td><td class="num">' + pct(ok, rs.length) + '</td></tr>';
    }).join('');

    // ×の多い問題
    var ng = {};
    recs.forEach(function (r) {
      if (r.correct) return;
      var k = r.mode + '|' + r.id;
      (ng[k] || (ng[k] = { r: r, n: 0 })).n++;
    });
    var worst = Object.keys(ng).map(function (k) { return ng[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 20);

    var days = {};
    recs.forEach(function (r) { var d = days[r.date] || (days[r.date] = { n: 0, ok: 0 }); d.n++; if (r.correct) d.ok++; });
    var dayKeys = Object.keys(days).sort().reverse().slice(0, 14);
    var recent = recs.slice(-50).reverse();
    function sent(r) { return sentenceHTML({ s: r.s, w: r.w, r: [] }, r.mode, false); }

    var main = render({
      title: TITLE + '　記録', back: menu,
      body: !recs.length ? '<p class="lead">まだ記録がありません。問題を解いてみよう！</p>' :
        '<div class="records">' +
        '<h2>読み・書き取り</h2>' +
        '<table class="tbl"><thead><tr><th></th><th>解いた数</th><th>正解</th><th>正解率</th></tr></thead><tbody>' + byMode + '</tbody></table>' +
        (worst.length ? '<h2>× が多い問題</h2><table class="tbl small"><thead><tr><th>×</th><th>種類</th><th>級・ページ</th><th>例文</th><th>答え</th></tr></thead><tbody>' +
          worst.map(function (x) {
            return '<tr class="ng"><td class="num">' + x.n + '</td><td>' + MODE_NAME[x.r.mode] + '</td><td>' + esc(kyuLabel(x.r.kyu)) + ' p' + x.r.page + '</td><td>' + sent(x.r) + '</td><td>' + esc(x.r.answer) + '</td></tr>';
          }).join('') + '</tbody></table>' : '') +
        '<h2>日ごとの成績</h2>' +
        '<table class="tbl"><thead><tr><th>日付</th><th>解いた数</th><th>正解</th><th>正解率</th></tr></thead><tbody>' +
        dayKeys.map(function (k) { var d = days[k]; return '<tr><td>' + k + '</td><td class="num">' + d.n + '</td><td class="num">' + d.ok + '</td><td class="num">' + pct(d.ok, d.n) + '</td></tr>'; }).join('') +
        '</tbody></table>' +
        '<h2>最近の答え（50問）</h2>' +
        '<table class="tbl small"><thead><tr><th>日付</th><th>種類</th><th>答え方</th><th>例文</th><th>答え</th><th>入力</th><th>○×</th></tr></thead><tbody>' +
        recent.map(function (r) {
          return '<tr class="' + (r.correct ? 'ok' : 'ng') + '"><td>' + r.date + '</td><td>' + MODE_NAME[r.mode] + '</td><td>' + STYLE_NAME[r.style === 'card' ? 'card' : 'input'] + '</td><td>' + sent(r) + '</td><td>' + esc(r.answer) +
            '</td><td>' + esc(r.given || '') + '</td><td class="mk">' + (r.correct ? '○' : '×') + '</td></tr>';
        }).join('') +
        '</tbody></table>' +
        '<div class="parent"><h2>おうちの人へ</h2><p class="small-note">書き取りは自己採点です。記録はこのiPadの中だけに保存されます。</p>' +
        '<button class="mbtn" id="csv">記録を CSV で書き出す</button>' +
        '<button class="mbtn danger" id="clear">記録を全部消す</button></div>' +
        '</div>'
    });
    if (!recs.length) return;
    main.querySelector('#csv').addEventListener('click', function () {
      Store.downloadCSV('漢字_記録_' + Store.today().replace(/\//g, '') + '.csv',
        ['日付', '時刻', '種類', '答え方', '級', 'ページ', '問題番号', '例文', '答え', '入力', '○×'],
        recs.map(function (r) {
          var t = new Date(r.ts);
          return [r.date, t.toTimeString().slice(0, 5), MODE_NAME[r.mode], STYLE_NAME[r.style === 'card' ? 'card' : 'input'], r.kyu, r.page, r.id, r.s, r.answer, r.given, r.correct ? '○' : '×'];
        }));
    });
    main.querySelector('#clear').addEventListener('click', function () {
      if (confirm('記録を全部消します。元にもどせません。よいですか？') && confirm('ほんとうに消しますか？')) { store.clear(); records(); }
    });
  }

  /* ---------- おうちの人用：ドリルの CSV ---------- */
  function parent(message) {
    var data = loadData(), kyus = K.kyuList(data);
    var main = render({
      title: TITLE + '　おうちの人用', back: menu,
      body:
        '<div class="records kj-parent">' +
        (message ? '<div class="kj-msg">' + message + '</div>' : '') +
        '<h2>読み込み済みのデータ</h2>' +
        (kyus.length ? '<table class="tbl"><thead><tr><th>級</th><th>問題数</th><th>ページ</th><th></th></tr></thead><tbody>' +
          kyus.map(function (k) {
            var pg = K.pages(data[k]);
            return '<tr><td>' + esc(kyuLabel(k)) + '</td><td class="num">' + data[k].length + '</td><td>p' + pg[0] + '〜p' + pg[pg.length - 1] + '</td>' +
              '<td><button class="kj-del" data-del="' + esc(k) + '">削除</button></td></tr>';
          }).join('') + '</tbody></table>' : '<p>まだありません（今はおためし5問だけ出ます）。</p>') +
        '<h2>ドリルの CSV を読み込む</h2>' +
        '<p class="small-note">列：番号, ページ, 漢字, 例文, 答え, 読み（例文の対象は【カナ】、読みが複数なら「・」区切り）。<br>' +
        '級はファイル名の「◯級」（例：漢検4級_例文データ.csv）から読み取ります。同じ級を読み込むと置きかえます。<br>' +
        'データはこの iPad の中だけに保存されます。<b>ホーム画面に追加したアプリの中で</b>読み込んでください（Safari のタブとは保存場所が別です）。</p>' +
        '<label class="mbtn primary kj-file"><span class="m-title">CSV ファイルを選ぶ</span><input type="file" id="file" accept=".csv,text/csv,text/comma-separated-values,text/plain" hidden></label>' +
        '</div>'
    });

    main.addEventListener('click', function (e) {
      var b = e.target.closest('[data-del]');
      if (!b) return;
      var k = b.dataset.del;
      if (!confirm(kyuLabel(k) + ' のデータを削除します（記録は残ります）。よいですか？')) return;
      var d = loadData();
      delete d[k];
      dataStore.set(d);
      parent(esc(kyuLabel(k)) + ' のデータを削除しました。');
    });

    main.querySelector('#file').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () { importText(String(reader.result), f.name); };
      reader.onerror = function () { parent('ファイルを読めませんでした。'); };
      reader.readAsText(f, 'utf-8');
    });
  }

  function importText(text, name) {
    var res = K.importCSV(text, name);
    if (res.items.length && !res.kyu) {
      var k = prompt('何級のデータですか？（例：4、準2）', '');
      if (!k) { parent('読み込みをやめました。'); return; }
      res = K.importCSV(text, name, k.replace(/級$/, '').trim());
    }
    var errs = res.errors.slice(0, 10).map(function (e) { return '<li>' + e.line + '行目' + (e.no ? '（番号' + esc(e.no) + '）' : '') + '：' + esc(e.reason) + '</li>'; }).join('');
    if (!res.items.length) {
      parent('<b>読み込めませんでした。</b><ul>' + errs + '</ul>');
      return;
    }
    var d = loadData();
    d[res.kyu] = res.items;
    dataStore.set(d);
    // 保存できたか確かめる（容量オーバーなど）
    var saved = loadData()[res.kyu];
    if (!saved || saved.length !== res.items.length) { parent('<b>保存できませんでした。</b>（端末の保存容量を確認してください）'); return; }
    var pg = K.pages(res.items);
    saveRange(res.kyu, pg[0], pg[pg.length - 1]);
    parent('<b>' + esc(kyuLabel(res.kyu)) + '：' + res.items.length + '問を読み込みました</b>（p' + pg[0] + '〜p' + pg[pg.length - 1] + '）' +
      (res.errors.length ? '<br>読み込めなかった行：' + res.errors.length + '行<ul>' + errs + '</ul>' : ''));
  }

  App.registerUnit(SUBJECT, { id: 'kanji', title: '漢字', icon: '漢', sub: '読み・書き取り（級とページで範囲をえらぶ）', ready: true, open: menu });
  // テスト・確認用
  window.KanjiScreens = { importText: importText, menu: menu };
})();
