/* 記録の保存（端末内 localStorage）。教科ごとにキーを分ける */
(function () {
  'use strict';
  var PREFIX = 'gakushu.v1.';
  var MAX = 5000;

  function today(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '/' + (m < 10 ? '0' : '') + m + '/' + (day < 10 ? '0' : '') + day;
  }

  function subject(name) {
    var key = PREFIX + name + '.records';
    return {
      all: function () {
        try { return JSON.parse(localStorage.getItem(key)) || []; } catch (e) { return []; }
      },
      add: function (rec) {
        var a = this.all();
        rec.ts = Date.now();
        rec.date = today();
        a.push(rec);
        if (a.length > MAX) a.splice(0, a.length - MAX);
        try { localStorage.setItem(key, JSON.stringify(a)); } catch (e) { /* 容量超過などは無視 */ }
      },
      clear: function () { localStorage.removeItem(key); }
    };
  }

  // 設定（教科ごと・1つのオブジェクト）。読めないときは def を返す
  function prefs(name, def) {
    var key = PREFIX + name + '.settings';
    return {
      get: function () {
        try { var v = JSON.parse(localStorage.getItem(key)); return v && typeof v === 'object' ? v : def; } catch (e) { return def; }
      },
      set: function (v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* 保存できなくても動かす */ } }
    };
  }

  // CSV を作ってダウンロード（Excel で文字化けしないよう BOM 付き）
  function downloadCSV(filename, header, rows) {
    var esc = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var text = '﻿' + [header].concat(rows).map(function (r) { return r.map(esc).join(','); }).join('\r\n');
    var blob = new Blob([text], { type: 'text/csv' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  window.Store = { subject: subject, prefs: prefs, today: today, downloadCSV: downloadCSV };
})();
