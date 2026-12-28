/* ===== 오늘 학습 앱 현황 (2026-12-27 추가) =====
 *
 * 학원 태블릿의 고래 학습패드(보카 · 스피킹 · 센텐스/파닉스카드)에서 오늘 누가 무엇을 했는지
 * 대시보드 한 칸에 모아 보여 줍니다. 기록은 각각 있던 곳에서 불러오기만 하고 새로 저장하지 않습니다.
 *  - 보카   : Store.vocabLogs (동기화된 단어 학습 기록)
 *  - 스피킹 : hello-world 워커 /api/speak/list (말하기 숙제 화면에서 한 번 넣은 비밀번호를 그대로 씀)
 *  - 카드   : gorae-homework 워커 /hw/admin/api/sv/list
 * 대시보드를 열어 두면 1분마다 다시 확인합니다.
 */
var Pads = (function () {
  var PAD = 'https://a28008005-sketch.github.io/dailytest/';
  var SPEAK_API = 'https://hello-world.a28008005.workers.dev/api/speak/list';
  var EVERY = 60000;
  var speak = null, cards = null;      // null = 아직 · { rows } · { err }
  var at = 0, day = '', timer = null, onlyTodo = false, cur = null;   // cur = 지금 화면의 틀 (대시보드는 자주 다시 그려집니다)

  function norm(s) { return String(s || '').replace(/\s+/g, ''); }
  function seoulDay(iso) { var t = new Date(iso).getTime(); return isNaN(t) ? '' : new Date(t + 9 * 3600000).toISOString().slice(0, 10); }

  /* ---------- 불러오기 ---------- */
  function loadSpeak() {
    var pw = ''; try { pw = localStorage.getItem('speak.dashPw') || ''; } catch (e) {}
    if (!pw) return Promise.resolve({ err: 'pw' });
    return fetch(SPEAK_API, { headers: { 'X-Dashboard-Password': encodeURIComponent(pw) }, cache: 'no-store' })
      .then(function (r) { if (r.status === 401) return { err: 'pw' }; return r.json().then(function (j) { return j && j.success ? { rows: j.data || [] } : { err: 'net' }; }); })
      .catch(function () { return { err: 'net' }; });
  }
  function loadCards() {
    if (!/^https?:$/.test(location.protocol)) return Promise.resolve({ err: 'net' });
    return fetch('/hw/admin/api/sv/list?days=2', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { if (!r.ok) return { err: 'net' }; return r.json().then(function (j) { return { rows: (j && j.items) || [] }; }); })
      .catch(function () { return { err: 'net' }; });
  }
  function refresh(el, force) {
    if (!force && at && Date.now() - at < EVERY - 5000 && day === U.ymd()) { paint(el); return; }
    at = Date.now(); day = U.ymd();
    // 한쪽이 느려도 먼저 온 것부터 채웁니다. 잠깐 끊긴 것이면 방금까지 보던 기록을 그대로 둡니다
    loadSpeak().then(function (r) { speak = r.err === 'net' && speak && speak.rows ? speak : r; paint(cur); });
    loadCards().then(function (r) { cards = r.err === 'net' && cards && cards.rows ? cards : r; paint(cur); });
    paint(el);
  }

  /* ---------- 학생별로 모으기 ---------- */
  function collect() {
    var t = U.ymd(), by = {}, order = [];
    function row(name, sid) {
      var k = norm(name); if (!k) return null;
      if (!by[k]) { by[k] = { name: name, sid: sid || '', due: false, voca: null, speak: null, card: null }; order.push(k); }
      return by[k];
    }
    Store.dayOverview(t).expected.forEach(function (s) { row(s.name, s.id).due = true; });
    Store.vocabLogs({ from: t, to: t }).forEach(function (v) {
      var s = Store.student(v.studentId), r = row(s ? s.name : v.name || v.studentName, v.studentId); if (!r) return;
      if (!r.voca || v.status === 'done') r.voca = v;
    });
    ((speak && speak.rows) || []).forEach(function (x) {
      if (x.date !== t) return; var r = row(x.name); if (!r) return;
      if (!r.speak || (x.status === 'done' && r.speak.status !== 'done')) r.speak = x;
    });
    ((cards && cards.rows) || []).forEach(function (x) {
      if (seoulDay(x.at) !== t) return; var r = row(x.name); if (!r) return;
      if (!r.card) r.card = { n: 0, real: false }; r.card.n++; if (x.mode === 'real') r.card.real = true;
    });
    var list = order.map(function (k) { return by[k]; });
    if (!Shell.teacher()) return list;
    // 강사 보기 — 담당 학생만 (앱 기록은 이름만 넘어오므로 명부에서 찾아 봅니다)
    return list.filter(function (r) {
      return Store.students({ active: true }).some(function (s) { return norm(s.name) === norm(r.name) && Shell.mine(s); });
    });
  }

  /* ---------- 그리기 ---------- */
  function cell(on, txt, ok) { return on ? '<span class="tag ' + (ok ? 'ok' : 'warn') + '">' + U.esc(txt) + '</span>' : '<span style="color:#a9b6c3">–</span>'; }
  function vocaTxt(v) {
    var pct = v.total ? Math.round((v.correct || 0) / v.total * 100) : null;
    var going = v.status === 'in-progress' ? '하는 중' : v.status === 'stopped' ? '중간에 멈춤' : '완료';
    return going + (pct !== null ? ' ' + pct + '%' : '');
  }
  function speakTxt(x) {
    var s = x.status === 'done' ? '완료' : x.status === 'stopped' ? '중간에 멈춤' : '하는 중';
    return s + (typeof x.total === 'number' ? ' ' + Math.round(x.total) + '점' : '');
  }
  function note() {
    var n = [];
    if (speak && speak.err === 'pw') n.push('스피킹 기록을 보려면 <a href="#/speaking" style="color:#215a86;font-weight:600">말하기 숙제</a> 화면에서 학원 비밀번호를 한 번 넣어 주세요.');
    if (speak && speak.err === 'net') n.push('스피킹 기록을 지금 불러오지 못했습니다.');
    if (cards && cards.err) n.push('카드 기록을 지금 불러오지 못했습니다.');
    return n.length ? '<p class="hint" style="margin:0 0 10px">' + n.join('<br>') + '</p>' : '';
  }
  function table() {
    var all = collect(), any = function (r) { return r.voca || r.speak || r.card; };
    if (!all.length) return note() + UI.emptyBox('오늘은 수업 예정 학생도, 학습 기록도 아직 없습니다.', 'book');
    var due = all.filter(function (r) { return r.due; }), todo = due.filter(function (r) { return !any(r); });
    var list = onlyTodo ? todo : all.slice().sort(function (a, b) { return (any(b) ? 1 : 0) - (any(a) ? 1 : 0); });
    return note() +
      '<div class="row" style="gap:8px;margin-bottom:10px;align-items:center">' +
        '<span class="tag ok">오늘 앱을 쓴 학생 ' + all.filter(any).length + '명</span>' +
        '<button class="btn sm' + (onlyTodo ? ' primary' : '') + '" data-pads-todo>수업 예정인데 아직 안 한 학생 ' + todo.length + '명</button></div>' +
      (list.length ? '<div style="overflow:auto;max-height:420px"><table class="tbl" style="width:100%;border-collapse:collapse;font-size:13.5px"><thead><tr style="text-align:left;color:#6b7785">' +
        ['학생', '보카', '스피킹', '센텐스·파닉스카드'].map(function (h) { return '<th style="padding:8px">' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
        list.map(function (r) {
          return '<tr style="border-top:1px solid #e6edf3"><td style="padding:8px"><b>' + U.esc(r.name) + '</b></td>' +
            '<td style="padding:8px">' + cell(r.voca, r.voca && vocaTxt(r.voca), r.voca && (!r.voca.status || r.voca.status === 'done')) + '</td>' +
            '<td style="padding:8px">' + (r.speak && r.speak.id ? '<a target="_blank" rel="noopener" href="' + PAD + 'speak/report.html?full=1&id=' + encodeURIComponent(r.speak.id) + '">' : '') + cell(r.speak, r.speak && speakTxt(r.speak), r.speak && r.speak.status === 'done') + (r.speak && r.speak.id ? '</a>' : '') + '</td>' +
            '<td style="padding:8px">' + cell(r.card, r.card && (r.card.real ? '실전 녹화' : '연습') + ' ' + r.card.n + '회', true) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="hint">수업 예정 학생이 모두 앱을 썼습니다.</div>');
  }
  function paint(el) {
    var box = el && el.querySelector('#pads-now'); if (!box || !document.body.contains(box)) return;
    box.innerHTML = table();
  }
  function card() {
    var a = [['pad', '', '고래 학습패드'], ['voca', '', '보카'], ['speak', '', '스피킹'], ['cards', 'survival.html', '센텐스카드'], ['cards', 'phonics.html', '파닉스카드']];
    return '<div class="card" id="pads-card"><div class="card-h"><h2>오늘 학습 앱 현황 · 태블릿</h2><div class="sp"></div>' +
        '<a class="btn" target="_blank" rel="noopener" href="' + PAD + 'pad/install.html">태블릿 설치·관리 안내</a>' +
        '<a class="btn primary" target="_blank" rel="noopener" href="' + PAD + 'pad/">학습패드 열기 →</a></div><div class="card-b">' +
      '<div class="row" style="gap:14px;margin-bottom:14px;flex-wrap:wrap">' + a.map(function (x) {
        var ic = PAD + x[0] + '/icons/' + (x[1] === 'phonics.html' ? 'phonics-' : '') + 'icon-192.png?v=set1';
        return '<a target="_blank" rel="noopener" href="' + PAD + x[0] + '/' + x[1] + '" style="text-align:center;font-size:12px;font-weight:600;color:inherit;text-decoration:none"><img src="' + ic + '" alt="" width="54" height="54" style="border-radius:14px;display:block;margin:0 auto 4px">' + x[2] + '</a>';
      }).join('') + '</div><div id="pads-now"></div></div></div>';
  }
  function bind(el) {
    cur = el;
    if (timer) clearInterval(timer);
    refresh(el, false);
    timer = setInterval(function () {
      if (!document.body.contains(el) || !el.querySelector('#pads-now')) { clearInterval(timer); timer = null; return; }
      if (!document.hidden) refresh(el, true);
    }, EVERY);
    UI.on(el.querySelector('#pads-card'), '[data-pads-todo]', 'click', function () { onlyTodo = !onlyTodo; paint(el); });
  }
  return { card: card, bind: bind };
})();
