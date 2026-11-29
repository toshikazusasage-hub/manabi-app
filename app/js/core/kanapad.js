/* ひらがな入力パッド（50音表の並び・大きいボタン）。使い方は Numpad と同じ：
   Kanapad.create(el, display, onSubmit(文字列)) */
(function () {
  'use strict';
  var MAX = 16;
  // 50音表：右から あ か さ … の列（上から あ い う え お）
  var COLS = [
    ['あ', 'い', 'う', 'え', 'お'], ['か', 'き', 'く', 'け', 'こ'], ['さ', 'し', 'す', 'せ', 'そ'],
    ['た', 'ち', 'つ', 'て', 'と'], ['な', 'に', 'ぬ', 'ね', 'の'], ['は', 'ひ', 'ふ', 'へ', 'ほ'],
    ['ま', 'み', 'む', 'め', 'も'], ['や', '', 'ゆ', '', 'よ'], ['ら', 'り', 'る', 'れ', 'ろ'],
    ['わ', '', '', '', 'を'], ['ん', 'ー', '゛', '゜', '小']
  ];
  var DAKU = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ',
    た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ', う: 'ゔ' };
  var HANDAKU = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
  var SMALL = { あ: 'ぁ', い: 'ぃ', う: 'ぅ', え: 'ぇ', お: 'ぉ', つ: 'っ', や: 'ゃ', ゆ: 'ゅ', よ: 'ょ', わ: 'ゎ' };

  function invert(m) { var r = {}; Object.keys(m).forEach(function (k) { r[m[k]] = k; }); return r; }
  var UNDAKU = invert(DAKU), UNHANDAKU = invert(HANDAKU), UNSMALL = invert(SMALL);

  // 直前の文字に ゛ ゜ 小 をつける（もう一度おすと元にもどる）
  function modify(ch, k) {
    if (k === '゛') return DAKU[ch] || DAKU[UNHANDAKU[ch]] || UNDAKU[ch] || ch;
    if (k === '゜') return HANDAKU[ch] || HANDAKU[UNDAKU[ch]] || UNHANDAKU[ch] || ch;
    if (k === '小') return SMALL[ch] || UNSMALL[ch] || ch;
    return ch;
  }

  var activeKeyHandler = null;

  function create(el, display, onSubmit) {
    var value = '';
    // 表示は右から左（50音表と同じ）。grid の列を逆順に並べる
    var cells = [];
    for (var row = 0; row < 5; row++) {
      for (var c = COLS.length - 1; c >= 0; c--) {
        var k = COLS[c][row];
        var mod = k === '゛' || k === '゜' || k === '小';
        cells.push(k ? '<button class="kkey' + (mod ? ' kmod' : '') + '" data-k="' + k + '">' + k + '</button>' : '<span class="kkey-empty"></span>');
      }
    }
    el.innerHTML =
      '<div class="kanapad"><div class="kgrid">' + cells.join('') + '</div>' +
      '<div class="kctl">' +
      '<button class="key key-sub" data-k="bs">1文字けす</button>' +
      '<button class="key key-sub" data-k="clr">ぜんぶけす</button>' +
      '<button class="key key-ok" data-k="ok">こたえる</button>' +
      '</div></div>';

    function render() {
      display.innerHTML = value ? App.esc(value) : '<span class="placeholder">ここに読みがな</span>';
      el.querySelector('[data-k="ok"]').disabled = !value;
    }
    function press(k) {
      if (k === 'bs') value = value.slice(0, -1);
      else if (k === 'clr') value = '';
      else if (k === 'ok') { if (value) { detach(); onSubmit(value); } return; }
      else if (k === '゛' || k === '゜' || k === '小') {
        if (value) value = value.slice(0, -1) + modify(value.slice(-1), k);
      } else if (value.length < MAX) value += k;
      render();
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]');
      if (b && !b.disabled) press(b.dataset.k);
    });
    function detach() { if (activeKeyHandler) document.removeEventListener('keydown', activeKeyHandler); activeKeyHandler = null; }
    detach();
    // Mac で確認するとき：ひらがなの直接入力・Backspace・Enter
    activeKeyHandler = function (e) {
      if (e.isComposing) return;
      if (e.key === 'Backspace') { press('bs'); e.preventDefault(); }
      else if (e.key === 'Enter') { press('ok'); e.preventDefault(); }
      else if (/^[ぁ-ゔー]$/.test(e.key)) press(e.key);
    };
    document.addEventListener('keydown', activeKeyHandler);
    render();
    return { press: press, value: function () { return value; } };
  }

  function detachAll() { if (activeKeyHandler) document.removeEventListener('keydown', activeKeyHandler); activeKeyHandler = null; }

  window.Kanapad = { create: create, detachAll: detachAll, modify: modify };
})();
