/* 中学 漢字：ドリル CSV の解析・検証・範囲の絞り込み・出題えらび。
   画面に依存しない（Node のテスト scripts/test_kanji.js からも使う）。
   ドリルの例文は公開リポジトリに入れず、iPad で CSV を読み込んで端末内に保存する。

   CSV の列：番号,ページ,漢字,例文,答え,読み（任意で 級）
     例文の対象は【カナ】で囲む。読みが複数あるときは「・」区切り */
(function (root) {
  'use strict';

  var REQUIRED = ['番号', 'ページ', '漢字', '例文', '答え', '読み'];
  var TARGET = /【([^】]+)】/g;
  var READING = /^[ぁ-ゔー]+$/;     // ひらがなパッドで入力できる文字
  var RECENT = 5;                   // 苦手の判定に使う、その問題の直近の回数

  /* ---------- CSV ---------- */
  // 引用符・改行入りのセル・CRLF・BOM に対応
  function parseCSV(text) {
    text = String(text).replace(/^﻿/, '');
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; } else q = false;
        } else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim() !== ''; }); });
  }

  // ファイル名から級を読む（漢検4級_… → '4'、準2級 → '準2'）
  function kyuFromName(name) {
    var m = String(name || '').match(/(準?\d+)級/);
    return m ? m[1] : '';
  }

  /* text：CSV の中身 / filename：級の手がかり / kyu：指定するときだけ
     → { kyu, items, errors:[{line, reason}] }（級が分からなければ kyu は ''） */
  function importCSV(text, filename, kyu) {
    var rows = parseCSV(text);
    if (!rows.length) return { kyu: '', items: [], errors: [{ line: 0, reason: '中身がありません' }] };
    var head = rows[0].map(function (h) { return h.trim(); });
    var col = {};
    head.forEach(function (h, i) { col[h] = i; });
    var missing = REQUIRED.filter(function (h) { return !(h in col); });
    if (missing.length) return { kyu: '', items: [], errors: [{ line: 1, reason: '列がありません：' + missing.join('・') }] };

    var items = [], errors = [], seen = {};
    var kyuCol = '級' in col;
    var fileKyu = kyu || kyuFromName(filename);
    for (var i = 1; i < rows.length; i++) {
      var r = rows[i], line = i + 1;
      var get = function (h) { return (r[col[h]] || '').trim(); };
      var k = String(kyu || (kyuCol && get('級').replace(/級$/, '')) || fileKyu);
      var no = Number(get('番号')), page = Number(get('ページ'));
      var s = get('例文'), w = get('答え');
      var reads = get('読み').split(/[・、,／\/]/).map(function (x) { return x.trim(); }).filter(Boolean);
      var targets = s.match(TARGET) || [];
      var reason = '';
      if (!(no > 0) || Math.round(no) !== no) reason = '番号が数字ではありません';
      else if (!(page > 0) || Math.round(page) !== page) reason = 'ページが数字ではありません';
      else if (targets.length !== 1) reason = '例文の【 】が1つではありません';
      else if (!w) reason = '答えが空です';
      else if (!reads.length) reason = '読みが空です';
      else if (reads.some(function (x) { return !READING.test(x); })) reason = '読みに ひらがな以外の文字があります';
      else if (seen[k + '-' + no]) reason = '番号が重複しています';
      if (reason) { errors.push({ line: line, no: get('番号'), reason: reason }); continue; }
      seen[k + '-' + no] = true;
      items.push({ id: k + '-' + no, kyu: k, no: no, page: page, kanji: get('漢字'), s: s, w: w, r: reads });
    }
    return { kyu: fileKyu || (items[0] && items[0].kyu) || '', items: items, errors: errors };
  }

  /* ---------- 表示用 ---------- */
  // 例文を [前, 対象, 後] に分ける。mode='read' なら対象を答え（漢字）にする
  function splitSentence(item, mode) {
    var m = item.s.match(/^(.*?)【([^】]+)】(.*)$/);
    if (!m) return [item.s, '', ''];
    return [m[1], mode === 'read' ? item.w : m[2], m[3]];
  }

  function isCorrectReading(item, given) {
    given = String(given || '').trim();
    return item.r.indexOf(given) >= 0;
  }

  /* ---------- 範囲 ---------- */
  function kyuList(data) {
    return Object.keys(data || {}).filter(function (k) { return data[k] && data[k].length; }).sort(function (a, b) {
      var na = parseFloat(a.replace('準', '')) - (a.indexOf('準') === 0 ? 0.5 : 0);
      var nb = parseFloat(b.replace('準', '')) - (b.indexOf('準') === 0 ? 0.5 : 0);
      return (isNaN(na) ? 99 : -na) - (isNaN(nb) ? 99 : -nb); // 数字の大きい級（やさしい）から
    });
  }

  function pages(items) {
    var p = {};
    items.forEach(function (it) { p[it.page] = true; });
    return Object.keys(p).map(Number).sort(function (a, b) { return a - b; });
  }

  function inRange(items, from, to) {
    return items.filter(function (it) { return it.page >= from && it.page <= to; });
  }

  /* ---------- 出題えらび ---------- */
  // 問題ごとの直近 RECENT 回（mode 別）
  function itemStats(records, mode) {
    var st = {};
    records.forEach(function (r) {
      if (r.mode !== mode) return;
      (st[r.id] || (st[r.id] = [])).push(!!r.correct);
    });
    Object.keys(st).forEach(function (id) { st[id] = st[id].slice(-RECENT); });
    return st;
  }

  // ×の割合（記録が少ないときは五分五分に寄せる：未出題は 0.5）
  function wrongRate(hist) {
    hist = hist || [];
    var ng = hist.filter(function (c) { return !c; }).length;
    return (ng + 0.5) / (hist.length + 1);
  }

  // 苦手：最後が×、または直近で2回以上×
  function isWeak(hist) {
    if (!hist || !hist.length) return false;
    var ng = hist.filter(function (c) { return !c; }).length;
    return !hist[hist.length - 1] || ng >= 2;
  }

  /* items から n 問を重みつきで重複なしに選ぶ。weakOnly なら苦手だけ。rand は省略可（テスト用） */
  function buildSet(items, records, mode, n, weakOnly, rand) {
    rand = rand || Math.random;
    var st = itemStats(records || [], mode);
    var pool = items.filter(function (it) { return !weakOnly || isWeak(st[it.id]); })
      .map(function (it) { return { it: it, w: 1 + 4 * wrongRate(st[it.id]) }; });
    var out = [];
    while (out.length < n && pool.length) {
      var sum = pool.reduce(function (a, p) { return a + p.w; }, 0), x = rand() * sum, i = 0;
      for (; i < pool.length - 1; i++) { x -= pool[i].w; if (x < 0) break; }
      out.push(pool[i].it);
      pool.splice(i, 1);
    }
    return out;
  }

  /* 出題リストを作る。opt：{ order:'seq'|'random', count:'all'|数, weighted, weakOnly }
     seq＝ページ→番号の順で先頭から count 問。random＝weighted なら苦手を多めに、でなければシャッフル */
  function pickList(items, records, mode, opt, rand) {
    rand = rand || Math.random;
    opt = opt || {};
    var st = itemStats(records || [], mode);
    var pool = opt.weakOnly ? items.filter(function (it) { return isWeak(st[it.id]); }) : items.slice();
    var n = opt.count === 'all' || !(Number(opt.count) > 0) ? pool.length : Math.min(Number(opt.count), pool.length);
    if (opt.order === 'seq') {
      return pool.sort(function (a, b) { return a.page - b.page || a.no - b.no; }).slice(0, n);
    }
    if (opt.weighted) return buildSet(pool, records, mode, n, false, rand);
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1)), t = pool[i];
      pool[i] = pool[j]; pool[j] = t;
    }
    return pool.slice(0, n);
  }

  function weakCount(items, records, mode) {
    var st = itemStats(records || [], mode);
    return items.filter(function (it) { return isWeak(st[it.id]); }).length;
  }

  /* ---------- おためし（データ未読み込みのとき。オリジナルの例文） ---------- */
  var SAMPLE = importCSV(
    '番号,ページ,漢字,例文,答え,読み\n' +
    '1,1,豪,【ゴウカ】な夕食を作る。,豪華,ごうか\n' +
    '2,1,抱,赤ちゃんを【だく】。,抱く,だく\n' +
    '3,1,鋭,【するどい】質問をする。,鋭い,するどい\n' +
    '4,1,範,テストの【ハンイ】を確かめる。,範囲,はんい\n' +
    '5,1,驚,大きな音に【おどろく】。,驚く,おどろく\n', '', 'おためし').items;

  var api = {
    parseCSV: parseCSV, importCSV: importCSV, kyuFromName: kyuFromName,
    splitSentence: splitSentence, isCorrectReading: isCorrectReading,
    kyuList: kyuList, pages: pages, inRange: inRange,
    itemStats: itemStats, wrongRate: wrongRate, isWeak: isWeak, buildSet: buildSet, pickList: pickList, weakCount: weakCount,
    SAMPLE: SAMPLE, READING: READING
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KanjiData = api;
})(this);
