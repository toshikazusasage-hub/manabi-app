// 中学 漢字のデータ処理のテスト： node scripts/test_kanji.js [ドリルの CSV]
// CSV を渡すと、その全行が読み込めるか・読みがひらがなパッドで入力できるかも確かめる
// （ドリルの CSV は著作物なのでリポジトリに入れない）
const fs = require('fs');
const path = require('path');
const K = require(path.join(__dirname, '../app/js/subjects/chu-kokugo/kanji-data.js'));

let fail = 0;
function check(cond, msg) { if (!cond) { fail++; console.log('NG: ' + msg); } }

// 1、CSV の解析（BOM・引用符・改行入りセル・CRLF）
const rows = K.parseCSV('﻿a,b\r\n"x,1","y""z"\r\n"改\n行",2\r\n\r\n');
check(rows.length === 3, '行数 ' + rows.length);
check(rows[1][0] === 'x,1' && rows[1][1] === 'y"z', '引用符 ' + JSON.stringify(rows[1]));
check(rows[2][0] === '改\n行', '改行入りセル');

// 2、読み込みと検証
const csv = '番号,ページ,漢字,例文,答え,読み\n' +
  '1,83,握,彼は【アクリョク】が強い。,握力,あくりょく\n' +
  '2,83,贈,市に【キソウ】する。,寄贈,きそう・きぞう\n' +
  '3,84,扱,【あつかう】,扱う,アツカウ\n' +          // 読みがカタカナ → エラー
  '4,84,依,業者に依頼する。,依頼,いらい\n' +       // 【】なし → エラー
  '1,85,重,【ジュウフク】,重複,じゅうふく\n';      // 番号重複 → エラー
const res = K.importCSV(csv, '漢検4級_例文データ.csv');
check(res.kyu === '4', '級の読み取り ' + res.kyu);
check(res.items.length === 2, '正しい行数 ' + res.items.length);
check(res.errors.length === 3, 'エラー行数 ' + res.errors.length);
check(res.items[0].id === '4-1', 'id ' + res.items[0].id);
check(K.importCSV('番号,ページ\n1,2', 'x.csv').errors[0].reason.indexOf('列がありません') === 0, '列不足');
check(K.importCSV(csv, 'list.csv').kyu === '', '級が不明なら空');
check(K.importCSV(csv, 'list.csv', '3').items[0].id === '3-1', '級の指定');
check(K.kyuFromName('漢検準2級.csv') === '準2', '準2級');

// 3、表示と採点
const it = res.items[1];
check(K.splitSentence(it, 'read').join('|') === '市に|寄贈|する。', '読みの例文');
check(K.splitSentence(it, 'write')[1] === 'キソウ', '書きの例文');
check(K.isCorrectReading(it, 'きぞう') && K.isCorrectReading(it, 'きそう') && !K.isCorrectReading(it, 'きそ'), '複数の読み');

// 4、範囲と級の並び
const items = [];
for (let p = 83; p <= 90; p++) for (let i = 0; i < 3; i++) items.push({ id: '4-' + (p * 10 + i), page: p });
check(K.pages(items).length === 8, 'ページ一覧');
check(K.inRange(items, 84, 85).length === 6, '範囲の絞り込み');
check(K.kyuList({ '3': [1], '準2': [1], '4': [1], '2': [] }).join(',') === '4,3,準2', '級の並び ' + K.kyuList({ '3': [1], '準2': [1], '4': [1] }));

// 5、出題えらび：重複なし・苦手を多めに・苦手だけ
const set = K.buildSet(items, [], 'read', 10);
check(set.length === 10 && new Set(set.map(x => x.id)).size === 10, '10問・重複なし');
check(K.buildSet(items.slice(0, 4), [], 'read', 10).length === 4, '問題が少ないときは全部');
const weakId = items[0].id;
const recs = [{ id: weakId, mode: 'read', correct: false }, { id: items[1].id, mode: 'read', correct: true }, { id: weakId, mode: 'write', correct: true }];
check(K.weakCount(items, recs, 'read') === 1 && K.weakCount(items, recs, 'write') === 0, '苦手の数（読み・書き別）');
check(K.buildSet(items, recs, 'read', 10, true).map(x => x.id).join() === weakId, '苦手だけ');
let hit = 0;
for (let t = 0; t < 8000; t++) if (K.buildSet(items, recs, "read", 1).some(x => x.id === weakId)) hit++;
check(hit / 8000 > 1.1 / items.length, "×の問題が出やすい（期待 約0.056・均等なら0.042） " + (hit / 8000).toFixed(3));
check(K.SAMPLE.length === 5, 'おためし5問');

// 6、出題リスト（順番・ランダム・全問・数の指定・苦手だけ）
const mixed = [{ id: 'a', page: 85, no: 3 }, { id: 'b', page: 84, no: 2 }, { id: 'c', page: 85, no: 1 }, { id: 'd', page: 84, no: 1 }];
check(K.pickList(mixed, [], 'read', { order: 'seq', count: 'all' }).map(x => x.id).join('') === 'dbca', 'ドリルの順');
check(K.pickList(mixed, [], 'read', { order: 'seq', count: 2 }).map(x => x.id).join('') === 'db', 'ドリルの順で先頭から2問');
check(mixed.map(x => x.id).join('') === 'abcd', '元の配列を並べかえない');
check(K.pickList(mixed, [], 'read', { order: 'random', count: 99 }).length === 4, '範囲より多い数は全問');
check(K.pickList(items, [], 'read', { order: 'random', count: 'all' }).length === items.length, 'ランダム全問');
const r15 = K.pickList(items, [], 'read', { order: 'random', count: 15 });
check(r15.length === 15 && new Set(r15.map(x => x.id)).size === 15, 'ランダム15問・重複なし');
check(K.pickList(items, [], 'write', { order: 'random', count: 15, weighted: true }).length === 15, '重みつき15問');
check(K.pickList(items, recs, 'read', { order: 'seq', count: 'all', weakOnly: true }).map(x => x.id).join() === weakId, '苦手だけ（ドリルの順）');

// 7、手元のドリル CSV（引数で渡したとき）
const file = process.argv[2];
if (file) {
  const r = K.importCSV(fs.readFileSync(file, 'utf8'), path.basename(file));
  console.log(`${path.basename(file)}：${r.kyu}級 ${r.items.length}問 読み込み・エラー ${r.errors.length}行・ページ ${K.pages(r.items).join(',')}`);
  r.errors.forEach(e => console.log(`  ${e.line}行目（番号${e.no}）：${e.reason}`));
  check(r.kyu !== '', '級が分からない（ファイル名に「◯級」を入れる）');
  check(r.errors.length === 0, 'エラー行あり');
  r.items.forEach(x => check(x.w.length <= 6, '答えが長すぎる（マスに収まらない） ' + x.id + ' ' + x.w));
}

console.log(fail ? `NG ${fail} 件` : 'すべてOK');
process.exit(fail ? 1 : 0);
