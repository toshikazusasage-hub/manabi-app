/* 数字入力パッド（大きいボタン）。Mac で確認するときはキーボードでも入力できる */
(function () {
  'use strict';
  var MAX_DIGITS = 10;
  var activeKeyHandler = null;

  function fmt(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* el: 入れる場所 / display: 答えを表示する要素 / onSubmit(数値) */
  function create(el, display, onSubmit) {
    var value = '';
    var keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '00', '000'];
    el.innerHTML =
      '<div class="numpad">' +
      keys.map(function (k) { return '<button class="key" data-k="' + k + '">' + k + '</button>'; }).join('') +
      '<button class="key key-sub" data-k="bs">1もじ<br>けす</button>' +
      '<button class="key key-sub" data-k="clr">ぜんぶ<br>けす</button>' +
      '<button class="key key-ok" data-k="ok">こたえる</button>' +
      '</div>';

    function render() {
      display.innerHTML = value ? fmt(value) : '<span class="placeholder">ここに答え</span>';
      el.querySelector('[data-k="ok"]').disabled = !value;
    }
    function press(k) {
      if (k === 'bs') value = value.slice(0, -1);
      else if (k === 'clr') value = '';
      else if (k === 'ok') { if (value) { detach(); onSubmit(Number(value)); } return; }
      else {
        if (!value && k.charAt(0) === '0') return;      // 先頭の0は入れない
        if ((value + k).length > MAX_DIGITS) return;
        value += k;
      }
      render();
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]');
      if (b && !b.disabled) press(b.dataset.k);
    });
    function detach() { if (activeKeyHandler) document.removeEventListener('keydown', activeKeyHandler); activeKeyHandler = null; }
    detach();
    activeKeyHandler = function (e) {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('bs');
      else if (e.key === 'Enter') press('ok');
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', activeKeyHandler);
    render();
    return { detach: detach };
  }

  function detachAll() { if (activeKeyHandler) document.removeEventListener('keydown', activeKeyHandler); activeKeyHandler = null; }

  window.Numpad = { create: create, detachAll: detachAll };
})();
