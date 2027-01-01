/* ===== 학습채널방 =====
 * 고른 유튜브 영상만 보며 예습·복습하는 학생 화면(tube/)으로 이어 주는 안내입니다.
 * 영상과 문제는 tube/data.js 에 있습니다.
 */
window.Views = window.Views || {};
Views.tube = (function () {
  var PUBLIC = 'https://staff.whalejinju.kr/p/tube/';
  return {
    title: function () { return '학습채널방'; },
    sub: function () { return '고른 유튜브 영상으로 예습 · 보기 · 복습 · 워크시트'; },
    render: function (el) {
      el.innerHTML = '<div class="card"><h3>나의 학습채널방</h3>' +
        '<p>Reading is · SciShow Kids · Storyline Online · Bluey · Homeschool Pop 에서 고른 영상만 모았습니다. 영상마다 예습 · 복습 워크시트가 함께 나옵니다.</p>' +
        '<p><a class="btn primary" href="tube/" target="_blank" rel="noopener">학습채널방 열기</a></p>' +
        '<p>학생 · 학부모님께 보낼 주소 (비밀번호 없이 열립니다)<br><b>' + U.esc(PUBLIC) + '</b></p></div>';
    }
  };
})();
