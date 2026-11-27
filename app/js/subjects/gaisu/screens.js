/* 概数：メニュー・問題・結果・きろく の画面 */
(function () {
  'use strict';
  var G = window.GaisuProblems, D = window.GaisuDiagrams, esc = App.esc, fmt = G.fmt;
  var store = Store.subject('gaisu');
  var TITLE = '概数（がいすう）';
  var TYPE_DESC = {
    1: '「〜の位までの」「〜の位を四捨五入」「上から〜けた」',
    2: '「どちらに近い？」「どれになる？」',
    3: '「いちばん小さい数・大きい数」'
  };
  var KIND_LABEL = { omakase: 'おまかせ', kihon: 'きほんの20もん', type1: 'パターン1', type2: 'パターン2', type3: 'パターン3', retry: 'もう一度' };

  function typeBadge(t) { return '<span class="badge t' + t + '">' + t + ' ' + G.TYPE_NAMES[t] + '</span>'; }

  /* ---------- メニュー ---------- */
  function menu() {
    var recs = store.all();
    var st = G.typeStats(recs);
    var weak = 0, worst = 0;
    [1, 2, 3].forEach(function (t) {
      if (st[t].n >= 5 && st[t].wrong >= 2 && st[t].rate > worst) { worst = st[t].rate; weak = t; }
    });
    var todayN = recs.filter(function (r) { return r.date === Store.today(); }).length;

    var main = App.render({
      title: TITLE, back: App.home, cls: 'gaisu',
      body:
        (todayN ? '<p class="lead">きょうは <b>' + todayN + 'もん</b> といたよ！</p>' : '<p class="lead">四捨五入の れんしゅう をしよう</p>') +
        '<div class="menu">' +
        '<button class="mbtn big primary" data-kind="omakase"><span class="m-title">おまかせ 10もん</span><span class="m-sub">にがてな問題を 多めに出すよ</span></button>' +
        '<button class="mbtn big" data-kind="kihon"><span class="m-title">きほんの 20もん</span><span class="m-sub">プリントと同じ問題</span></button>' +
        '<h2>パターンをえらぶ</h2>' +
        [1, 2, 3].map(function (t) {
          return '<button class="mbtn type t' + t + '" data-kind="type' + t + '">' +
            '<span class="m-num">' + t + '</span><span class="m-body"><span class="m-title">' + G.TYPE_NAMES[t] +
            (weak === t ? ' <span class="weak">にがて</span>' : '') + '</span>' +
            '<span class="m-sub">' + TYPE_DESC[t] + '</span></span></button>';
        }).join('') +
        '<button class="mbtn records" data-kind="records"><span class="m-title">📒 きろくを見る</span></button>' +
        '</div>'
    });
    main.addEventListener('click', function (e) {
      var b = e.target.closest('[data-kind]');
      if (!b) return;
      if (b.dataset.kind === 'records') records();
      else startQuiz(b.dataset.kind, G.buildSet(b.dataset.kind, store.all(), 10));
    });
  }

  /* ---------- 問題 ---------- */
  var S = null; // 出題中の状態

  function startQuiz(kind, list) {
    S = { kind: kind, list: list, idx: 0, results: [] };
    showQuestion();
  }

  function confirmQuit() {
    if (S && S.results.length > 0 && S.idx < S.list.length && !confirm('とちゅうで やめますか？（ここまでの きろくは のこります）')) return;
    menu();
  }

  function showQuestion() {
    var q = S.list[S.idx], total = S.list.length;
    var hintUsed = false;
    var dots = S.list.map(function (_, i) {
      var r = S.results[i];
      return '<span class="dot' + (i === S.idx ? ' now' : r ? (r.correct ? ' ok' : ' ng') : '') + '"></span>';
    }).join('');

    var main = App.render({
      title: TITLE + '　' + KIND_LABEL[S.kind], back: confirmQuit, cls: 'gaisu',
      body:
        '<div class="progress"><span class="pnum">' + (S.idx + 1) + ' / ' + total + '</span><span class="dots">' + dots + '</span></div>' +
        '<div class="quiz" id="quiz">' +
        '<section class="qcard">' + typeBadge(q.type) + (q.no ? '<span class="qno">きほん ' + q.no + '</span>' : '') +
        '<p class="qtext">' + esc(q.text) + '</p>' +
        (q.mode === 'input' ? '<div class="answer-box" id="ans"></div>' : '') +
        '<button class="hint-btn" id="hint">💡 ヒントを見る</button>' +
        '<div id="hint-area"></div>' +
        '</section>' +
        '<section class="pad" id="pad"></section>' +
        '</div>'
    });

    main.querySelector('#hint').addEventListener('click', function () {
      hintUsed = true;
      this.remove();
      main.querySelector('#hint-area').innerHTML = '<div class="hint">' + D.render(q, true) + '</div>';
    });

    var pad = main.querySelector('#pad');
    function submit(given) { answer(q, given, hintUsed); }
    if (q.mode === 'input') {
      Numpad.create(pad, main.querySelector('#ans'), submit);
    } else {
      pad.innerHTML = '<p class="choose">えらんでね</p><div class="choices">' +
        q.choices.map(function (c) { return '<button class="choice" data-v="' + c + '">' + fmt(c) + '</button>'; }).join('') + '</div>';
      pad.addEventListener('click', function (e) {
        var b = e.target.closest('.choice');
        if (b) submit(Number(b.dataset.v));
      });
    }
  }

  function answer(q, given, hintUsed) {
    var correct = given === q.answer;
    S.results[S.idx] = { q: q, given: given, correct: correct };
    store.add({ qid: q.qid, type: q.type, text: q.text, given: given, answer: q.answer, correct: correct, hint: hintUsed, kind: S.kind });

    var quiz = document.getElementById('quiz');
    quiz.classList.add('answered');
    var hintArea = document.getElementById('hint-area'), hintBtn = document.getElementById('hint');
    if (hintBtn) hintBtn.remove();
    if (!correct && hintArea) hintArea.innerHTML = '';   // まちがいのときは下に全部の図を出す
    var ansBox = document.getElementById('ans');
    if (ansBox) ansBox.classList.add(correct ? 'is-ok' : 'is-ng');

    var last = S.idx === S.list.length - 1;
    var pad = document.getElementById('pad');
    pad.className = 'feedback ' + (correct ? 'ok' : 'ng');
    pad.innerHTML = correct
      ? '<div class="fb-head"><span class="mark ok">○</span><span class="fb-title">せいかい！</span></div>' +
        '<p class="fb-ans">こたえ <b>' + fmt(q.answer) + '</b></p>' +
        '<p class="fb-note">' + esc(q.note) + '</p>' +
        '<button class="next" id="next">' + (last ? 'けっかを見る' : 'つぎへ') + ' ▶</button>'
      : '<div class="fb-head"><span class="mark ng">×</span><span class="fb-title">おしい！ 図で たしかめよう</span></div>' +
        '<p class="fb-ans">あなたの答え <s>' + fmt(given) + '</s> → せいかいは <b>' + fmt(q.answer) + '</b></p>' +
        D.render(q, false) +
        '<button class="next" id="next">わかった！ ' + (last ? 'けっかを見る' : 'つぎへ') + ' ▶</button>';
    var next = document.getElementById('next');
    next.addEventListener('click', function () {
      S.idx++;
      if (S.idx < S.list.length) showQuestion(); else result();
    });
    if (!correct) pad.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- 結果 ---------- */
  function result() {
    var res = S.results, ok = res.filter(function (r) { return r.correct; }).length, n = res.length;
    var wrong = res.filter(function (r) { return !r.correct; }).map(function (r) { return r.q; });
    var face = ok === n ? '🎉' : ok >= n * 0.7 ? '😊' : '💪';
    var msg = ok === n ? 'ぜんもん せいかい！ すごい！' : ok >= n * 0.7 ? 'よくできました！' : 'まちがえた問題を もう一度やってみよう';
    var byType = [1, 2, 3].map(function (t) {
      var rs = res.filter(function (r) { return r.q.type === t; });
      if (!rs.length) return '';
      var k = rs.filter(function (r) { return r.correct; }).length;
      return '<li>' + typeBadge(t) + ' <b>' + k + '</b> / ' + rs.length + '</li>';
    }).join('');
    var kind = S.kind;

    var main = App.render({
      title: TITLE + '　けっか', back: menu, cls: 'gaisu',
      body:
        '<div class="result">' +
        '<div class="face">' + face + '</div>' +
        '<p class="score"><b>' + n + 'もん中 ' + ok + 'もん</b> せいかい</p>' +
        '<p class="lead">' + msg + '</p>' +
        '<ul class="by-type">' + byType + '</ul>' +
        '<div class="result-btns">' +
        (wrong.length ? '<button class="mbtn big primary" id="retry">まちがえた ' + wrong.length + 'もんを もう一度</button>' : '') +
        (kind !== 'retry' ? '<button class="mbtn" id="again">もう一回 ' + KIND_LABEL[kind] + '</button>' : '') +
        '<button class="mbtn" id="tomenu">メニューにもどる</button>' +
        '</div>' +
        '<table class="rlist"><tbody>' +
        res.map(function (r, i) {
          return '<tr class="' + (r.correct ? 'ok' : 'ng') + '"><td class="mk">' + (r.correct ? '○' : '×') + '</td><td>' + (i + 1) + '. ' + esc(r.q.text) +
            '</td><td class="num">' + fmt(r.given) + (r.correct ? '' : ' → ' + fmt(r.q.answer)) + '</td></tr>';
        }).join('') +
        '</tbody></table></div>'
    });
    if (wrong.length) main.querySelector('#retry').addEventListener('click', function () { startQuiz('retry', wrong); });
    if (kind !== 'retry') main.querySelector('#again').addEventListener('click', function () { startQuiz(kind, G.buildSet(kind, store.all(), 10)); });
    main.querySelector('#tomenu').addEventListener('click', menu);
  }

  /* ---------- きろく ---------- */
  function records() {
    var recs = store.all();
    var typeRows = [1, 2, 3].map(function (t) {
      var rs = recs.filter(function (r) { return r.type === t; });
      var ng = rs.filter(function (r) { return !r.correct; }).length;
      return { t: t, n: rs.length, ng: ng, ok: rs.length - ng };
    });
    var maxNg = Math.max(1, typeRows[0].ng, typeRows[1].ng, typeRows[2].ng);

    var days = {};
    recs.forEach(function (r) { var d = days[r.date] || (days[r.date] = { n: 0, ok: 0 }); d.n++; if (r.correct) d.ok++; });
    var dayKeys = Object.keys(days).sort().reverse().slice(0, 14);
    var recent = recs.slice(-50).reverse();
    function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '-'; }

    var main = App.render({
      title: TITLE + '　きろく', back: menu, cls: 'gaisu',
      body: !recs.length ? '<p class="lead">まだ きろくが ありません。問題を といてみよう！</p>' :
        '<div class="records">' +
        '<h2>パターン別の × の数</h2>' +
        '<div class="bars">' + typeRows.map(function (r) {
          return '<div class="bar-row">' + typeBadge(r.t) +
            '<div class="bar-track"><div class="bar t' + r.t + '" style="width:' + (r.ng / maxNg * 100) + '%"></div></div>' +
            '<span class="bar-num">×' + r.ng + '</span>' +
            '<span class="bar-sub">' + r.n + 'もん中 ○' + r.ok + '（' + pct(r.ok, r.n) + '）</span></div>';
        }).join('') + '</div>' +
        '<h2>日ごとの せいせき</h2>' +
        '<table class="tbl"><thead><tr><th>日付</th><th>といた数</th><th>せいかい</th><th>せいかいりつ</th></tr></thead><tbody>' +
        dayKeys.map(function (k) { var d = days[k]; return '<tr><td>' + k + '</td><td class="num">' + d.n + '</td><td class="num">' + d.ok + '</td><td class="num">' + pct(d.ok, d.n) + '</td></tr>'; }).join('') +
        '</tbody></table>' +
        '<h2>さいきんの 答え（50もん）</h2>' +
        '<table class="tbl small"><thead><tr><th>日付</th><th>問題</th><th>答え</th><th>正解</th><th>○×</th><th>種類</th></tr></thead><tbody>' +
        recent.map(function (r) {
          return '<tr class="' + (r.correct ? 'ok' : 'ng') + '"><td>' + r.date + '</td><td>' + esc(r.text) + (r.hint ? ' 💡' : '') + '</td><td class="num">' + fmt(r.given) +
            '</td><td class="num">' + fmt(r.answer) + '</td><td class="mk">' + (r.correct ? '○' : '×') + '</td><td>' + r.type + '</td></tr>';
        }).join('') +
        '</tbody></table>' +
        '<div class="parent"><h2>おうちの人へ</h2><p class="small-note">💡＝ヒントを見てから答えた問題。記録はこのiPadの中だけに保存されます。</p>' +
        '<button class="mbtn" id="csv">きろくを CSV で書き出す</button>' +
        '<button class="mbtn danger" id="clear">きろくを ぜんぶ けす</button></div>' +
        '</div>'
    });
    if (!recs.length) return;
    main.querySelector('#csv').addEventListener('click', function () {
      Store.downloadCSV('概数_きろく_' + Store.today().replace(/\//g, '') + '.csv',
        ['日付', '時刻', '問題番号', '種類', '問題', '答え', '正解', '○×', 'ヒント'],
        recs.map(function (r) {
          var t = new Date(r.ts);
          return [r.date, t.toTimeString().slice(0, 5), r.qid, r.type, r.text, r.given, r.answer, r.correct ? '○' : '×', r.hint ? 'あり' : ''];
        }));
    });
    main.querySelector('#clear').addEventListener('click', function () {
      if (confirm('きろくを ぜんぶ けします。元にもどせません。よいですか？') && confirm('ほんとうに けしますか？')) { store.clear(); records(); }
    });
  }

  App.registerSubject({ id: 'gaisu', title: '概数', icon: '≒', color: '#FF8A3D', ready: true, open: menu });
})();
