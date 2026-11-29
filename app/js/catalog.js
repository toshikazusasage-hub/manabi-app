/* 目次：コースと、まだ作っていない教科・単元の一覧。
   本物の教科・単元は app/js/subjects/ のファイルで登録する（同じ id なら本物が優先） */
(function () {
  'use strict';

  /* ---------- コース ---------- */
  App.registerCourse({
    id: 'sho', title: 'しょうがくせい', sub: '概数・ひっ算 など', color: '#FF8A3D',
    homeTitle: 'まなびアプリ', lead: 'きょうは なにを れんしゅうする？', switchLabel: 'きりかえ'
  });
  App.registerCourse({
    id: 'chu', title: '中学生', sub: '国語 など', color: '#3A5BA0', cls: 'course-chu',
    homeTitle: 'まなびアプリ 中学', lead: '今日は何を練習する？', switchLabel: '切りかえ'
  });

  /* ---------- 小学生（じゅんびちゅう） ---------- */
  App.registerSubject({ course: 'sho', id: 'kanji', title: '漢字', icon: '漢', color: '#E85D75' });
  App.registerSubject({ course: 'sho', id: 'eitango', title: '英単語', icon: 'ABC', color: '#2BB673' });

  /* ---------- 中学生 ---------- */
  // 教科は単元一覧から開く（open を持たない）
  App.registerSubject({ course: 'chu', id: 'chu-kokugo', title: '国語', icon: '国', color: '#C0392B' });
  App.unitPlaceholder('chu-kokugo', 'kanji', '漢字', '漢');
})();
