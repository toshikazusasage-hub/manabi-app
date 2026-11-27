/* 画面の切り替えとホーム画面。教科は App.registerSubject で登録する */
(function () {
  'use strict';
  var subjects = [];
  var root;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* opts: { title, back: 関数 or null, body: HTML, cls } → 本文の要素を返す */
  function render(opts) {
    if (window.Numpad) Numpad.detachAll();
    root.className = 'screen ' + (opts.cls || '');
    root.innerHTML =
      '<header class="bar">' +
      (opts.back ? '<button class="back" id="btn-back">← もどる</button>' : '<span class="back-space"></span>') +
      '<h1>' + esc(opts.title) + '</h1><span class="back-space"></span></header>' +
      '<main class="body">' + opts.body + '</main>';
    if (opts.back) root.querySelector('#btn-back').addEventListener('click', opts.back);
    window.scrollTo(0, 0);
    return root.querySelector('main');
  }

  function registerSubject(s) { subjects.push(s); }

  function home() {
    var main = render({
      title: 'まなびアプリ',
      body:
        '<p class="lead">きょうは なにを れんしゅうする？</p>' +
        '<div class="tiles">' +
        subjects.map(function (s, i) {
          return '<button class="tile" data-i="' + i + '" style="--c:' + s.color + '"' + (s.ready ? '' : ' disabled') + '>' +
            '<span class="tile-icon">' + s.icon + '</span>' +
            '<span class="tile-title">' + esc(s.title) + '</span>' +
            (s.ready ? '' : '<span class="tile-soon">じゅんびちゅう</span>') + '</button>';
        }).join('') +
        '</div>'
    });
    main.addEventListener('click', function (e) {
      var b = e.target.closest('.tile');
      if (b && !b.disabled) subjects[Number(b.dataset.i)].open();
    });
  }

  // まだ作っていない教科（ホームに「じゅんびちゅう」で表示）
  function placeholder(title, icon, color) { registerSubject({ id: title, title: title, icon: icon, color: color, ready: false }); }

  document.addEventListener('DOMContentLoaded', function () {
    root = document.getElementById('app');
    placeholder('漢字', '漢', '#E85D75');
    placeholder('英単語', 'ABC', '#2BB673');
    placeholder('計算', '＋−', '#3D8BFF');
    home();
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch(function () { /* オフライン非対応の環境でも動かす */ });
    }
  });

  window.App = { render: render, registerSubject: registerSubject, home: home, esc: esc };
})();
