/* 画面の切り替えとホーム画面。
   構成は「コース → 教科 → 単元」。
   - コース：App.registerCourse（小学生・中学生など。js/catalog.js で登録）
   - 教科　：App.registerSubject（course を省略すると 'sho'）
     open があれば教科タイルから直接開く。なければ単元一覧を core が作る
   - 単元　：App.registerUnit(教科id, {...}) */
(function () {
  'use strict';
  var courses = [];
  var subjects = [];
  var root;
  var prefs;          // 最後に選んだコース
  var current = null; // 今のコース

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* opts: { title, back: 関数 or null, action: {label, onClick} or null, body: HTML, cls } → 本文の要素を返す */
  function render(opts) {
    if (window.Numpad) Numpad.detachAll();
    if (window.Kanapad) Kanapad.detachAll();
    if (window.Handwrite) Handwrite.destroyActive();
    root.className = 'screen ' + (opts.cls || '');
    root.innerHTML =
      '<header class="bar">' +
      (opts.back ? '<button class="back" id="btn-back">← もどる</button>' : '<span class="back-space"></span>') +
      '<h1>' + esc(opts.title) + '</h1>' +
      (opts.action ? '<button class="back bar-action" id="btn-action">' + esc(opts.action.label) + '</button>' : '<span class="back-space"></span>') +
      '</header>' +
      '<main class="body">' + opts.body + '</main>';
    if (opts.back) root.querySelector('#btn-back').addEventListener('click', opts.back);
    if (opts.action) root.querySelector('#btn-action').addEventListener('click', opts.action.onClick);
    window.scrollTo(0, 0);
    return root.querySelector('main');
  }

  /* ---------- 登録 ---------- */
  function registerCourse(c) { courses.push(c); }

  function findSubject(id) {
    for (var i = 0; i < subjects.length; i++) if (subjects[i].id === id) return subjects[i];
    return null;
  }

  function registerSubject(s) {
    var old = findSubject(s.id);
    s.course = s.course || 'sho';
    s.units = (old && old.units) || s.units || [];
    if (old) subjects[subjects.indexOf(old)] = s; // じゅんびちゅうの仮登録を本物で置きかえる
    else subjects.push(s);
  }

  function registerUnit(subjectId, u) {
    var s = findSubject(subjectId);
    if (!s) throw new Error('教科が未登録：' + subjectId);
    for (var i = 0; i < s.units.length; i++) {
      if (s.units[i].id === u.id) { s.units[i] = u; return; }
    }
    s.units.push(u);
  }

  // 教科が開けるか（open がある、または単元が1つ以上。準備中の単元も一覧で見せる）
  function subjectReady(s) {
    if (s.open) return s.ready !== false;
    return s.units.length > 0;
  }

  /* ---------- 画面 ---------- */
  function tilesHTML(items, readyFn) {
    return '<div class="tiles">' +
      items.map(function (s, i) {
        var ok = readyFn(s);
        return '<button class="tile" data-i="' + i + '" style="--c:' + s.color + '"' + (ok ? '' : ' disabled') + '>' +
          '<span class="tile-icon">' + s.icon + '</span>' +
          '<span class="tile-title">' + esc(s.title) + '</span>' +
          (ok ? '' : '<span class="tile-soon">じゅんびちゅう</span>') + '</button>';
      }).join('') +
      '</div>';
  }

  function setCourse(c) {
    current = c;
    document.body.className = c.cls || '';
    prefs.set({ course: c.id });
  }

  function courseSelect() {
    document.body.className = '';
    var main = render({
      title: 'まなびアプリ',
      back: current ? home : null,
      body:
        '<p class="lead">だれが つかう？</p>' +
        '<div class="courses">' +
        courses.map(function (c, i) {
          return '<button class="course-btn" data-i="' + i + '" style="--c:' + c.color + '">' +
            '<span class="course-title">' + esc(c.title) + '</span>' +
            (c.sub ? '<span class="course-sub">' + esc(c.sub) + '</span>' : '') + '</button>';
        }).join('') +
        '</div>'
    });
    main.addEventListener('click', function (e) {
      var b = e.target.closest('.course-btn');
      if (!b) return;
      setCourse(courses[Number(b.dataset.i)]);
      home();
    });
  }

  function home() {
    if (!current) { courseSelect(); return; }
    var mine = subjects.filter(function (s) { return s.course === current.id; });
    // 使える教科を先に（登録順は保つ）
    var list = mine.filter(subjectReady).concat(mine.filter(function (s) { return !subjectReady(s); }));
    var main = render({
      title: current.homeTitle || 'まなびアプリ',
      action: courses.length > 1 ? { label: current.switchLabel || 'きりかえ', onClick: courseSelect } : null,
      body: '<p class="lead">' + esc(current.lead || '') + '</p>' + tilesHTML(list, subjectReady)
    });
    main.addEventListener('click', function (e) {
      var b = e.target.closest('.tile');
      if (!b || b.disabled) return;
      var s = list[Number(b.dataset.i)];
      if (s.open) s.open(); else unitMenu(s);
    });
  }

  // 単元一覧（教科に open がないとき core が作る）
  function unitMenu(s) {
    var main = render({
      title: s.title,
      back: home,
      body:
        '<div class="menu units" style="--c:' + s.color + '">' +
        s.units.map(function (u, i) {
          return '<button class="mbtn unit" data-i="' + i + '"' + (u.ready ? '' : ' disabled') + '>' +
            '<span class="unit-icon">' + (u.icon || s.icon) + '</span>' +
            '<span class="m-body"><span class="m-title">' + esc(u.title) + '</span>' +
            (u.ready ? (u.sub ? '<span class="m-sub">' + esc(u.sub) + '</span>' : '') : '<span class="m-sub">準備中</span>') +
            '</span></button>';
        }).join('') +
        '</div>'
    });
    main.addEventListener('click', function (e) {
      var b = e.target.closest('.unit');
      if (b && !b.disabled) s.units[Number(b.dataset.i)].open();
    });
  }

  // 教科を開く（単元から教科の一覧にもどるときに使う）
  function openSubject(id) {
    var s = findSubject(id);
    if (!s) home(); else if (s.open) s.open(); else unitMenu(s);
  }

  // まだ作っていない単元（「じゅんびちゅう」で表示。本物を registerUnit すると置きかわる）
  function unitPlaceholder(subjectId, id, title, icon) {
    registerUnit(subjectId, { id: id, title: title, icon: icon, ready: false });
  }

  document.addEventListener('DOMContentLoaded', function () {
    root = document.getElementById('app');
    prefs = Store.prefs('app', {});
    var saved = prefs.get().course;
    courses.forEach(function (c) { if (c.id === saved) current = c; });
    if (!current && courses.length === 1) current = courses[0];
    if (current) document.body.className = current.cls || '';
    home();
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      // 新しい版に入れかわったら1回だけ読み込み直す（アプリを開き直さなくても最新になる）
      var hadController = !!navigator.serviceWorker.controller, reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController || reloaded) return;
        reloaded = true;
        location.reload();
      });
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        // ホーム画面のアプリは開いたままのことが多いので、前面に戻ったときも更新を確かめる
        document.addEventListener('visibilitychange', function () { if (!document.hidden) reg.update().catch(function () {}); });
      }).catch(function () { /* オフライン非対応の環境でも動かす */ });
    }
  });

  window.App = {
    render: render, home: home, esc: esc,
    registerCourse: registerCourse, registerSubject: registerSubject, registerUnit: registerUnit, unitPlaceholder: unitPlaceholder, openSubject: openSubject
  };
})();
