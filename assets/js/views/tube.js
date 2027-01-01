/* ===== 학습채널방 =====
 * 고른 유튜브 영상으로 예습 · 보기 · 복습하고 워크시트를 뽑는 화면입니다.
 * 본체는 tube/ 폴더에 있고, 대시보드 안에 그대로 끼워 보여 줍니다.
 */
window.Views = window.Views || {};
Views.tube = (function () {
  return {
    title: function () { return '학습채널방'; },
    sub: function () { return '고른 유튜브 영상으로 예습 · 보기 · 복습 · 워크시트'; },
    render: function (el) {
      // 1분마다 오는 자동 새로고침 때 다시 그리면 보던 영상이 끊깁니다. 이미 떠 있으면 그대로 둡니다.
      if (el.querySelector('#tube-if')) return;
      el.innerHTML = '<iframe id="tube-if" class="tube-if" src="tube/index.html?in=1" title="학습채널방" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    }
  };
})();
