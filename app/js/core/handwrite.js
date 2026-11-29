/* 手書きマス（Apple Pencil・指）。1マス1つの canvas。
   Handwrite.create(el, n) → { undo(), clear(), isEmpty(), cells }
   - ペンを一度使ったら、そのマスの組では指の入力を無視する（手のひらの誤反応を防ぐ）
   - ペンの筆圧で線の太さを少し変える */
(function () {
  'use strict';

  var active = null;
  function destroyActive() { if (active) active.destroy(); active = null; }

  function create(el, n) {
    destroyActive();
    el.innerHTML = '<div class="hw-row" style="--n:' + n + '">' +
      Array.apply(null, { length: n }).map(function () { return '<div class="hw-cell"><canvas></canvas></div>'; }).join('') +
      '</div>';
    var canvases = Array.prototype.slice.call(el.querySelectorAll('canvas'));
    var strokes = canvases.map(function () { return []; }); // マスごとの線（点の配列の配列）
    var order = [];        // 書いた順のマス番号（1画もどす用）
    var penSeen = false;
    var cur = null;        // 書いている途中 { i, pts }

    function size(cv) {
      var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      return { r: r, dpr: dpr };
    }
    function lineWidth(cv, p) { return cv.width / 26 * (0.55 + 0.9 * p); }

    function drawSeg(cv, a, b) {
      var ctx = cv.getContext('2d');
      ctx.strokeStyle = '#222'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = lineWidth(cv, (a.p + b.p) / 2);
      ctx.beginPath(); ctx.moveTo(a.x * cv.width, a.y * cv.height); ctx.lineTo(b.x * cv.width, b.y * cv.height); ctx.stroke();
    }
    function drawDot(cv, a) {
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(a.x * cv.width, a.y * cv.height, lineWidth(cv, a.p) / 2, 0, Math.PI * 2); ctx.fill();
    }
    function redraw(i) {
      var cv = canvases[i];
      size(cv);
      cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
      strokes[i].forEach(function (pts) {
        if (pts.length === 1) drawDot(cv, pts[0]);
        for (var k = 1; k < pts.length; k++) drawSeg(cv, pts[k - 1], pts[k]);
      });
    }

    // 座標はマスに対する 0〜1 で持つ（回転や大きさが変わっても描き直せる）
    function point(cv, e) {
      var r = cv.getBoundingClientRect();
      var p = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
      return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, p: p };
    }

    canvases.forEach(function (cv, i) {
      cv.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'pen') penSeen = true;
        else if (penSeen && e.pointerType === 'touch') return;
        if (cur) return;
        e.preventDefault();
        size(cv);
        try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 無視 */ }
        cur = { i: i, id: e.pointerId, pts: [point(cv, e)] };
        drawDot(cv, cur.pts[0]);
      });
      cv.addEventListener('pointermove', function (e) {
        if (!cur || cur.i !== i || cur.id !== e.pointerId) return;
        e.preventDefault();
        var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        if (!evs.length) evs = [e];
        evs.forEach(function (ev) {
          var pt = point(cv, ev), last = cur.pts[cur.pts.length - 1];
          drawSeg(cv, last, pt);
          cur.pts.push(pt);
        });
      });
      function end(e) {
        if (!cur || cur.i !== i || cur.id !== e.pointerId) return;
        strokes[i].push(cur.pts);
        order.push(i);
        cur = null;
      }
      cv.addEventListener('pointerup', end);
      cv.addEventListener('pointercancel', end);
    });

    function onResize() { canvases.forEach(function (_, i) { redraw(i); }); }
    window.addEventListener('resize', onResize);
    requestAnimationFrame(onResize);

    active = {
      cells: canvases,
      undo: function () {
        if (!order.length) return;
        var i = order.pop();
        strokes[i].pop();
        redraw(i);
      },
      clear: function () {
        strokes.forEach(function (s) { s.length = 0; });
        order.length = 0;
        onResize();
      },
      isEmpty: function () { return order.length === 0; },
      destroy: function () { window.removeEventListener('resize', onResize); }
    };
    return active;
  }

  window.Handwrite = { create: create, destroyActive: destroyActive };
})();
