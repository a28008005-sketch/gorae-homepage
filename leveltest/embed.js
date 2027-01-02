// 원생관리 안에서 레벨테스트를 열 때, 결과를 학생 명부로 넘기는 다리.
// 이 파일과 index.html 만 원생관리용이고, 나머지는 레벨테스트 원본을 그대로 복사한 것이다.
// 게임은 window.claude 의 db / downloads 를 찾아 쓰므로, 같은 모양으로 원생관리 저장소를 끼워 넣는다.
(function () {
  'use strict';
  var host = null;
  try { host = window.parent !== window && window.parent.GoraeLevelTest || null; } catch (e) { /* 다른 사이트 안에서는 쓰지 않습니다 */ }
  if (!host) { location.replace('../index.html#/leveltest'); window.LevelTestEmbed = { start: function () {} }; return; }

  var db = {
    doc: function () {
      return { set: function (g) {
        var c = Report.calc(g), name = function (x) { return x.t === '1680 완료' ? '중등 과정 상담' : x.t; };
        host.save(g, { start: name(c.start), alt: c.amb ? name(c.c[1]) : '' });
        // 명부에 올라간 기록을 이 기기에 한 번 더 쌓지 않습니다 (브라우저 저장 공간을 원생관리와 함께 씁니다)
        try { localStorage.removeItem('whale-lt-results'); } catch (e) { /* 지우지 못해도 결과는 저장됐습니다 */ }
        return Promise.resolve();
      } };
    },
    collection: function () { return { get: function () { return Promise.resolve({ docs: [] }); } }; }
  };
  var downloads = {
    save: function (f) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(f.data); a.download = f.filename; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      return Promise.resolve();
    }
  };
  window.claude = { use: function (n) { return Promise.resolve(n === 'db' ? db : n === 'downloads' ? downloads : null); } };

  // 첫 화면의 '성적표 예시 · 지난 성적표' 는 원생관리 쪽에 있으므로 아이 화면에서는 감춥니다.
  var css = document.createElement('style');
  css.textContent = '#sm,#ls{display:none}';
  document.head.appendChild(css);

  window.LevelTestEmbed = {
    start: function () {
      if (host.mode === 'sample') {
        var b = document.getElementById('sm'); b.click();
      } else if (host.mode === 'report') {
        Report.show(host.record, host.close);
      } else return;
      css.textContent += '#bk{display:none}';   // 위쪽 [닫기] 로 나갑니다
    }
  };
})();
