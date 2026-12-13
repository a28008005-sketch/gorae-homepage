/* ===== 말하기 숙제 (웨일리 스피킹) =====
 *
 * 아이들이 웨일리 스피킹 앱으로 한 말하기 숙제 결과와 월간 분석지를 원생관리 안에서 봅니다.
 * 기록은 dailytest 저장소의 hello-world 워커(/api/speak/*)에 있고, 이 화면은 불러와 보여 주기만 합니다.
 * 워커는 원생관리와 같은 학원 비밀번호(X-Dashboard-Password)로만 열립니다.
 * 비밀번호는 이 기기에 한 번만 입력하면 기억합니다.
 */
window.Views = window.Views || {};
Views.speaking = (function () {

  var API = 'https://hello-world.a28008005.workers.dev';
  var APP = 'https://a28008005-sketch.github.io/dailytest/speak/';
  var REPORT = APP + 'report.html?full=1&id=';
  var MONTHLY = APP + 'monthly.html';
  var PW_KEY = 'speak.dashPw';

  var tab = 'list';        // list | monthly
  var days = '7';
  var q = '';
  var rows = null;         // 불러온 목록 (null = 아직)
  var loadError = '';
  var needPw = false;

  function title() { return '말하기 숙제'; }
  function sub() {
    if (!rows) return '웨일리 스피킹 숙제 결과 · 월간 분석지';
    return '최근 ' + inRange().length + '건';
  }

  /* ---------- 비밀번호 ---------- */
  function pw() { try { return localStorage.getItem(PW_KEY) || ''; } catch (e) { return ''; } }
  function setPw(v) { try { if (v) localStorage.setItem(PW_KEY, v); else localStorage.removeItem(PW_KEY); } catch (e) {} }

  /* ---------- 불러오기 ---------- */
  function load(el) {
    if (!pw()) { needPw = true; draw(el); return; }
    loadError = '';
    fetch(API + '/api/speak/list', { headers: { 'X-Dashboard-Password': encodeURIComponent(pw()) }, cache: 'no-store' })
      .then(function (r) {
        if (r.status === 401) { var e = new Error('pw'); throw e; }
        return r.json();
      })
      .then(function (j) {
        if (!j || !j.success) throw new Error((j && j.error) || '불러오지 못했습니다.');
        rows = j.data || []; needPw = false; draw(el);
      })
      .catch(function (e) {
        if (e.message === 'pw') { setPw(''); needPw = true; loadError = '비밀번호가 맞지 않습니다. 다시 입력해 주세요.'; }
        else loadError = '말하기 숙제 기록을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요. (' + e.message + ')';
        rows = null; draw(el);
      });
  }

  /* ---------- 거르기 ---------- */
  function today() { return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); }
  function since() { return days === 'all' ? '' : new Date(Date.now() + 9 * 3600000 - (Number(days) - 1) * 86400000).toISOString().slice(0, 10); }
  function inRange() {
    var s = since();
    return (rows || []).filter(function (r) { return !s || String(r.date || '') >= s; });
  }
  function filtered() {
    var t = q.trim();
    return inRange().filter(function (r) { return !t || String(r.name || '').indexOf(t) >= 0; });
  }

  /* ---------- 그리기 ---------- */
  function score(v) {
    if (typeof v !== 'number') return '<span class="tag warn">점수 없음</span>';
    var c = v >= 85 ? '#16a34a' : v >= 70 ? '#ca8a04' : '#dc2626';
    return '<b style="color:' + c + ';font-size:16px">' + Math.round(v) + '점</b>';
  }
  var STATUS = { done: '완료', stopped: '중간에 멈춤', recording: '하는 중' };

  function rowHtml(r) {
    var link = REPORT + encodeURIComponent(r.id);
    return '<div class="sp-row" data-id="' + U.esc(r.id) + '">' +
      '<div class="sp-who"><b>' + U.esc(r.name || '') + '</b><span>' + U.esc(String(r.date || '').slice(5).replace('-', '/')) + ' · ' + U.esc(r.level || '') + ' ' + U.esc(r.dayLabel || '') + '</span></div>' +
      '<div class="sp-score">' + score(r.total) + '</div>' +
      '<div class="sp-meta"><span class="tag blue">읽기 ' + (r.read || 0) + '/' + (r.count || 0) + '</span><span class="tag mint">AI 대화 ' + (r.talk || 0) + '</span>' +
        '<span class="tag' + (r.status === 'done' ? ' ok' : ' warn') + '">' + U.esc(STATUS[r.status] || r.status || '') + (r.durationSec ? ' · ' + Math.max(1, Math.round(r.durationSec / 60)) + '분' : '') + '</span></div>' +
      '<div class="sp-act"><a class="btn sm primary" target="_blank" rel="noopener" href="' + link + '">결과 보기</a>' +
        '<button class="btn sm ghost" data-copy="' + U.esc(link) + '">주소 복사</button></div>' +
      '</div>';
  }

  function listHtml() {
    var list = filtered();
    if (!list.length) return UI.emptyBox(rows && rows.length ? '조건에 맞는 숙제가 없습니다.' : '아직 말하기 숙제가 없습니다. 아이가 앱에서 숙제를 마치면 여기에 쌓입니다.', 'inbox');
    var out = '', day = '';
    list.forEach(function (r) {
      if (r.date !== day) { day = r.date; out += '<div class="att-label" style="margin:14px 0 6px;font-weight:600">' + U.esc(day) + '</div>'; }
      out += rowHtml(r);
    });
    return out;
  }

  function statsHtml() {
    var all = inRange(), td = (rows || []).filter(function (r) { return r.date === today(); });
    var sc = all.filter(function (r) { return typeof r.total === 'number'; });
    var avg = sc.length ? Math.round(sc.reduce(function (s, r) { return s + r.total; }, 0) / sc.length) : null;
    var kids = {}; all.forEach(function (r) { kids[r.name] = 1; });
    return '<div class="grid g-4" style="margin-bottom:16px">' +
      '<div class="stat"><div class="lbl">오늘 숙제</div><div class="val">' + td.length + '<small>건</small></div><div class="sub">완료 ' + td.filter(function (r) { return r.status === 'done'; }).length + '건</div></div>' +
      '<div class="stat"><div class="lbl">' + (days === 'all' ? '전체' : '최근 ' + days + '일') + '</div><div class="val">' + all.length + '<small>건</small></div><div class="sub">참여 학생 ' + Object.keys(kids).length + '명</div></div>' +
      '<div class="stat"><div class="lbl">평균 발음 점수</div><div class="val">' + (avg == null ? '-' : avg) + '<small>' + (avg == null ? '' : '점') + '</small></div><div class="sub">점수가 있는 숙제 ' + sc.length + '건</div></div>' +
      '<div class="stat accent"><div class="lbl">AI 대화까지</div><div class="val">' + all.filter(function (r) { return r.talk > 0; }).length + '<small>건</small></div><div class="sub">부모님 대화 음성이 만들어진 숙제</div></div>' +
      '</div>';
  }

  function pwHtml() {
    return '<div class="card" style="max-width:460px"><div class="card-h"><h2>학원 비밀번호</h2></div><div class="card-b">' +
      '<p class="hint" style="margin:0 0 12px;line-height:1.7">말하기 숙제 기록은 원생관리와 같은 <b>학원 비밀번호</b>로 열립니다. 이 기기에서 한 번만 입력하면 다음부터는 묻지 않습니다.</p>' +
      (loadError ? '<p style="margin:0 0 10px;color:#a8453f">' + U.esc(loadError) + '</p>' : '') +
      '<input type="password" id="sp-pw" autocomplete="current-password" placeholder="학원 비밀번호" style="width:100%;margin-bottom:10px">' +
      '<button class="btn primary" id="sp-pw-go" style="width:100%">들어가기</button></div></div>';
  }

  function monthlyHtml() {
    return '<div class="card"><div class="card-h" style="flex-wrap:wrap"><h2>월간 분석지</h2><div class="sp"></div>' +
      '<a class="btn sm ghost" target="_blank" rel="noopener" href="' + MONTHLY + '">새 창으로 열기 ↗</a></div>' +
      '<div class="card-b" style="padding:0"><iframe id="sp-monthly" src="' + MONTHLY + '" title="월간 분석지" ' +
      'style="display:block;width:100%;height:calc(100vh - 230px);min-height:640px;border:0;border-radius:0 0 14px 14px;background:#fff"></iframe></div></div>' +
      '<p class="hint" style="margin:10px 2px 0;line-height:1.7">학생을 고르고 <b>선생님 한마디</b>를 적은 뒤, <b>부모님께 카톡 보내기</b> 또는 <b>인쇄</b>를 누르세요. ' +
      '인쇄가 작게 나오면 <b>새 창으로 열기</b>에서 인쇄해 주세요.</p>';
  }

  function draw(el) {
    var head = '<div class="seg" style="margin-bottom:16px">' +
      [['list', '숙제 결과'], ['monthly', '월간 분석지']].map(function (t) {
        return '<button data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (needPw || !pw()) { el.innerHTML = head + pwHtml(); bind(el); return; }
    if (tab === 'monthly') { el.innerHTML = head + monthlyHtml(); bind(el); return; }
    if (rows === null && loadError) {
      el.innerHTML = head + '<div class="card"><div class="card-b"><p style="margin:0 0 12px;color:#a8453f">' + U.esc(loadError) + '</p>' +
        '<button class="btn primary" id="sp-retry">다시 불러오기</button></div></div>';
      bind(el); return;
    }
    if (rows === null) { el.innerHTML = head + '<div class="card"><div class="card-b hint">불러오는 중…</div></div>'; bind(el); return; }
    el.innerHTML = head + statsHtml() +
      '<div class="card"><div class="card-h" style="flex-wrap:wrap"><h2>숙제 기록</h2><div class="sp"></div>' +
        '<input type="text" id="sp-q" placeholder="학생 이름 검색" value="' + U.esc(q) + '" style="width:140px">' +
        '<div class="seg">' + [['7', '7일'], ['30', '30일'], ['all', '전체']].map(function (d) {
          return '<button data-days="' + d[0] + '" class="' + (days === d[0] ? 'on' : '') + '">' + d[1] + '</button>'; }).join('') + '</div>' +
        '<button class="btn sm ghost" id="sp-reload">새로고침</button>' +
      '</div><div class="card-b" id="sp-list">' + listHtml() + '</div></div>';
    bind(el);
  }

  /* ---------- 동작 ---------- */
  function copy(text) {
    var done = function () { UI.toast('주소를 복사했습니다'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { window.prompt('복사해 주세요', text); });
    else window.prompt('복사해 주세요', text);
  }

  function bind(el) {
    Array.prototype.forEach.call(el.querySelectorAll('[data-tab]'), function (b) {
      b.addEventListener('click', function () { tab = b.getAttribute('data-tab'); draw(el); if (tab === 'list' && rows === null && !loadError && pw()) load(el); });
    });
    var go = el.querySelector('#sp-pw-go'), inp = el.querySelector('#sp-pw');
    if (go) {
      var submit = function () { var v = inp.value.trim(); if (!v) return; setPw(v); needPw = false; loadError = ''; rows = null; draw(el); load(el); };
      go.addEventListener('click', submit);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
      inp.focus();
    }
    var fr = el.querySelector('#sp-monthly');
    if (fr) fr.addEventListener('load', function () {
      try { fr.contentWindow.postMessage({ type: 'whale-pw', pw: pw() }, 'https://a28008005-sketch.github.io'); } catch (e) {}
    });
    var rt = el.querySelector('#sp-retry'); if (rt) rt.addEventListener('click', function () { loadError = ''; rows = null; draw(el); load(el); });
    var rl = el.querySelector('#sp-reload'); if (rl) rl.addEventListener('click', function () { rows = null; draw(el); load(el); });
    var qi = el.querySelector('#sp-q');
    if (qi) qi.addEventListener('input', function () { q = qi.value; el.querySelector('#sp-list').innerHTML = listHtml(); bindCopy(el); });
    Array.prototype.forEach.call(el.querySelectorAll('[data-days]'), function (b) {
      b.addEventListener('click', function () { days = b.getAttribute('data-days'); draw(el); });
    });
    bindCopy(el);
  }
  function bindCopy(el) {
    Array.prototype.forEach.call(el.querySelectorAll('[data-copy]'), function (b) {
      b.addEventListener('click', function () { copy(b.getAttribute('data-copy')); });
    });
  }

  function render(el) {
    draw(el);
    if (tab === 'list' && pw()) { rows = null; loadError = ''; draw(el); load(el); }
  }

  return { title: title, sub: sub, render: render };
})();
