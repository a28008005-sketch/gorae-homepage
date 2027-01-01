/* ===== 화면 틀 (2026-12-28 추가) =====
 * 왼쪽 메뉴 · 화면 위 탭 · 누가 쓰는 기기인지(보기) · 바탕화면 설치를 맡습니다.
 *  1) 묶음 탭   — 숙제 3개 · 학습앱 3개 · 자료 2개 화면을 메뉴 하나로 묶고, 화면 위에서 탭으로 오갑니다
 *  2) 보기      — 원장 · 실장 · 강사 · 알바에 맞춰 메뉴와 대시보드를 추려 보여 줍니다 (이 기기에만 저장)
 *                 ※ 화면을 단순하게 하는 기능입니다. 권한을 막는 자물쇠가 아닙니다.
 *  3) 설치      — PC 바탕화면 · 작업표시줄에 '고래 원생관리' 앱으로 설치합니다
 * 화면 주소(#/homework 등)는 예전 그대로입니다. */
var Shell = (function () {

  /* ---------- 1. 묶음 탭 ---------- */
  var FAMILY = {
    homework: [['homework', '숙제 내기 · 제출'], ['hwvideo', '숙제 영상'], ['speaking', '말하기 숙제 (웨일리)']],
    apps: [['vocab', '단어 학습'], ['survival', '센텐스 · 파닉스 서바이벌'], ['supernova', '슈퍼노바 (중등)']],
    resources: [['resources', '학원자료실'], ['news', '영자신문 워크시트'], ['tube', '학습채널방']]
  };
  function familyOf(route) {
    for (var k in FAMILY) {
      for (var i = 0; i < FAMILY[k].length; i++) if (FAMILY[k][i][0] === route) return k;
    }
    return '';
  }

  /** 지금 화면에 맞춰 메뉴를 강조하고 위쪽 탭을 그립니다 */
  function mark(route) {
    var fam = familyOf(route);
    document.querySelectorAll('#nav a').forEach(function (a) {
      var on = a.getAttribute('data-route') === route || (!!fam && a.getAttribute('data-family') === fam);
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var box = document.getElementById('subtabs');
    box.hidden = !fam;
    box.innerHTML = !fam ? '' : FAMILY[fam].map(function (t) {
      return '<a href="#/' + t[0] + '" data-route="' + t[0] + '"' + (t[0] === route ? ' class="on" aria-current="page"' : '') + '>' + U.esc(t[1]) + '</a>';
    }).join('');
  }

  /* ---------- 2. 보기 ---------- */
  var ROLE_KEY = 'gorae-role', TEACHER_KEY = 'gorae-role-teacher';
  var ROLES = [
    { id: 'owner', name: '원장', icon: 'stats', desc: '모든 메뉴. 출석 · 피드백 · 수강료까지 전체 현황' },
    { id: 'manager', name: '실장', icon: 'receipt', desc: '출결 · 수강료 · 교재 주문 중심. 설정 메뉴는 숨김' },
    { id: 'teacher', name: '강사', icon: 'book', desc: '담당 반 학생만 추려 출결 · 피드백 · 숙제 확인. 수강료 · 설정 숨김' },
    { id: 'assistant', name: '알바', icon: 'check', desc: '등원 확인 · 숙제 · 도서만 간단히. 학생 명부 · 성적 · 수강료 숨김' }
  ];
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 저장 못 해도 이번 화면에서는 동작 */ } }
  var role = get(ROLE_KEY), teacher = get(TEACHER_KEY);

  function meta() { return ROLES.filter(function (r) { return r.id === role; })[0] || ROLES[0]; }
  function roleId() { return meta().id; }
  /** 강사 보기에서 고른 선생님 이름 (그 밖에는 빈 값) */
  function myTeacher() { return roleId() === 'teacher' && Store.teachers().indexOf(teacher) >= 0 ? teacher : ''; }
  /** 이 학생이 지금 보기에 들어가는지 */
  function mine(s) { var t = myTeacher(); return !t || Store.scheduleOf(s).teacher === t; }

  function applyRole() {
    var id = roleId();
    document.querySelectorAll('#nav [data-hide]').forEach(function (el) {
      el.hidden = el.getAttribute('data-hide').split(' ').indexOf(id) >= 0;
    });
    document.body.setAttribute('data-role', id);
    var b = document.getElementById('role-btn');
    b.innerHTML = Icon.svg('students', 14) + '<span>' + U.esc(meta().name + (myTeacher() ? ' · ' + myTeacher() : '')) + ' 보기</span>';
    if (Views.classes.setTeacher) Views.classes.setTeacher(myTeacher());
  }

  function openRole() {
    var pick = roleId(), who = myTeacher();
    UI.modal({
      title: '이 기기는 누가 쓰나요?',
      body: '<div class="role-grid">' + ROLES.map(function (r) {
          return '<button type="button" class="role-card" data-role="' + r.id + '">' + Icon.svg(r.icon, 20) +
            '<b>' + r.name + '</b><span>' + r.desc + '</span></button>';
        }).join('') + '</div>' +
        '<div id="role-who"><div class="section-title">담당 선생님</div><div class="chips">' +
          [''].concat(Store.teachers()).map(function (t) {
            return '<button type="button" class="chip" data-who="' + U.esc(t) + '">' + U.esc(t || '전체 반') + '</button>';
          }).join('') + '</div></div>' +
        '<p class="hint" style="margin:14px 0 0">이 기기에만 적용되고 언제든 바꿀 수 있습니다. 화면을 간단하게 추리는 기능이라, 숨긴 메뉴도 보기를 바꾸면 다시 보입니다.</p>',
      footer: '<button class="btn" data-close>취소</button><button class="btn primary" id="role-save">이 보기로 쓰기</button>',
      onMount: function (w) {
        function paint() {
          w.querySelectorAll('[data-role]').forEach(function (b) {
            var on = b.getAttribute('data-role') === pick;
            b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
          });
          w.querySelectorAll('[data-who]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-who') === who); });
          w.querySelector('#role-who').hidden = pick !== 'teacher';
        }
        UI.on(w, '[data-role]', 'click', function (e, b) { pick = b.getAttribute('data-role'); paint(); });
        UI.on(w, '[data-who]', 'click', function (e, b) { who = b.getAttribute('data-who'); paint(); });
        w.querySelector('#role-save').addEventListener('click', function () {
          role = pick; teacher = who; put(ROLE_KEY, role); put(TEACHER_KEY, teacher);
          UI.close(); applyRole(); Views.dashboard.resetTab();
          if (/^#\/dashboard/.test(location.hash)) App.rerender(); else location.hash = '#/dashboard';
          UI.toast(meta().name + ' 보기로 바꿨습니다.');
        });
        paint();
      }
    });
  }

  /* ---------- 3. 바탕화면 설치 ---------- */
  var HIDE_KEY = 'gorae-install-hide', prompt = null;
  var web = /^https?:$/.test(location.protocol);
  // 학부모에게 보내는 공개 주소(/p/)에서는 설치를 권하지 않습니다
  var canOffer = web && !/^\/p(\/|$)/.test(location.pathname);

  function installed() {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  if (canOffer) {
    // 비밀번호 문지기가 막지 않도록, 실제 주소에서는 설치 정보와 아이콘을 공개 통로(/p/)로 받습니다.
    var link = document.createElement('link');
    link.rel = 'manifest';
    link.href = location.hostname === 'staff.whalejinju.kr' ? '/p/staff.webmanifest' : 'staff.webmanifest';
    document.head.appendChild(link);
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompt = e; });
    window.addEventListener('appinstalled', function () {
      prompt = null; put(HIDE_KEY, '1'); paintInstall();
      UI.close(); UI.toast('설치했습니다. 이제 바탕화면의 고래 원생관리를 누르면 열립니다.');
    });
  }
  if (web) {   // 글꼴은 늦게 와도 화면이 먼저 뜨도록 뒤에서 불러옵니다
    var font = document.createElement('link');
    font.rel = 'stylesheet';
    font.href = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.min.css';
    document.head.appendChild(font);
  }

  function install() {
    if (!prompt) { openGuide(); return; }
    var p = prompt; prompt = null;   // 브라우저가 한 번만 쓰게 합니다
    p.prompt();
  }

  function openGuide() {
    var ua = navigator.userAgent, steps, name;
    if (/iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
      name = '아이폰 · 아이패드'; steps = ['사파리에서 이 화면을 엽니다.', '<b>공유</b> 버튼을 누릅니다.', '<b>홈 화면에 추가</b>를 누릅니다.'];
    } else if (/Android/.test(ua)) {
      name = '안드로이드'; steps = ['브라우저 오른쪽 위 <b>⋮</b> 메뉴를 누릅니다.', '<b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 누릅니다.'];
    } else {
      name = 'PC';
      steps = [/Edg\//.test(ua)
        ? '엣지 오른쪽 위 <b>⋯</b> → <b>앱</b> → <b>이 사이트를 앱으로 설치</b>를 누릅니다.'
        : /Whale\//.test(ua)
          ? '웨일 주소창 오른쪽의 <b>설치 아이콘</b>을 누릅니다. 안 보이면 아래 방법을 쓰세요.'
          : '크롬 오른쪽 위 <b>⋮</b> → <b>전송, 저장, 공유</b> → <b>페이지를 앱으로 설치</b>를 누릅니다.',
        '확인 창에서 <b>설치</b>를 누르면 바탕화면에 아이콘이 생깁니다.',
        '열린 앱을 작업표시줄에서 오른쪽 클릭하고 <b>작업 표시줄에 고정</b>을 누르면 더 편합니다.'];
    }
    UI.modal({
      title: '바로가기 설치 · ' + name,
      body: '<ol class="install-steps"><li>' + steps.join('</li><li>') + '</li></ol>' +
        (name === 'PC' ? '<div class="section-title">설치 메뉴가 안 보일 때</div><p class="hint" style="margin:0">브라우저 창을 조금 줄이고, 주소창 맨 왼쪽의 <b>사이트 아이콘</b>을 바탕화면으로 끌어다 놓으세요. 두 번 누르면 바로 열리는 바로가기가 생깁니다.</p>' : '') +
        '<p class="hint" style="margin:14px 0 0">이미 설치했다면 바탕화면이나 시작 메뉴에서 <b>고래 원생관리</b>를 찾아 여세요.</p>'
    });
  }

  function paintInstall() {
    document.getElementById('install-btn').hidden = !canOffer || installed();
    var bar = document.getElementById('install-bar');
    if (bar) bar.hidden = !offerBar();
  }
  function offerBar() { return canOffer && !installed() && get(HIDE_KEY) !== '1'; }
  /** 대시보드 위쪽 설치 안내 띠 (닫으면 다시 안 나옵니다. 메뉴 아래 버튼은 남습니다) */
  function installBar() {
    return '<div class="install-bar" id="install-bar"' + (offerBar() ? '' : ' hidden') + '>' + Icon.svg('device', 18) +
      '<span><b>주소를 치지 않고 바로 여세요</b> 바탕화면에 고래 원생관리를 설치합니다.</span>' +
      '<button class="btn primary sm" data-install>설치</button>' +
      '<button class="x-btn" data-install-hide aria-label="설치 안내 닫기">&times;</button></div>';
  }

  function boot() {
    document.getElementById('role-btn').addEventListener('click', openRole);
    UI.on(document.body, '[data-install]', 'click', install);
    UI.on(document.body, '[data-install-hide]', 'click', function () { put(HIDE_KEY, '1'); paintInstall(); });
    applyRole();
    paintInstall();
  }

  return { boot: boot, mark: mark, role: roleId, teacher: myTeacher, mine: mine, applyRole: applyRole, installBar: installBar };
})();
