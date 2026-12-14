/* ===== 슈퍼노바 학생 화면 (학원 태블릿·PC 전용) =====
 * 학생이 학부모 휴대폰 뒤 4자리를 누르고, 자기 이름을 고른 뒤
 * 오늘 할 리딩·신택스·그래머 활동을 풀면 결과가 원생관리로 바로 올라갑니다.
 * 기기는 출결 태블릿처럼 학원 계정으로 한 번 로그인해 둡니다.
 */
var SNStudent = (function () {

  var DIGITS = 4, IDLE_MS = 5 * 60 * 1000;
  var root = null, code = '', me = null, act = null, ctx = null, idleTimer = null;

  function $(s) { return root.querySelector(s); }
  function digits(v) { return String(v || '').replace(/[^0-9]/g, ''); }
  function esc(s) { return U.esc(s); }

  function idle() { clearTimeout(idleTimer); idleTimer = setTimeout(logout, IDLE_MS); }
  function logout() { clearTimeout(idleTimer); me = null; act = null; code = ''; showPad(); }

  function matches(last4) {
    return Store.students({ active: true }).filter(function (s) {
      var list = String(s.parentPhone || '').match(/0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)/g) || [s.parentPhone];
      return list.some(function (one) { var p = digits(one); return p.length >= DIGITS && p.slice(-DIGITS) === last4; });
    });
  }

  /* ---------- 1. 번호 ---------- */
  function showPad(msg) {
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '←'];
    var dots = '';
    for (var i = 0; i < DIGITS; i++) dots += '<span class="snk-dot' + (i < code.length ? ' on' : '') + '">' + (i < code.length ? '●' : '') + '</span>';
    $('#sn-body').innerHTML =
      '<div class="snk-pad-wrap"><h2>슈퍼노바 학습</h2><p class="sn-hint">출결번호(부모님 휴대폰 뒤 4자리)를 눌러 주세요</p>' +
      '<div class="snk-dots">' + dots + '</div><p class="snk-msg">' + (msg ? esc(msg) : '&nbsp;') + '</p>' +
      '<div class="snk-pad">' + keys.map(function (k) { return '<button type="button" class="snk-key" data-k="' + k + '">' + k + '</button>'; }).join('') + '</div></div>';
    $('#sn-who').textContent = '';
  }
  function press(k) {
    if (k === 'C') code = ''; else if (k === '←') code = code.slice(0, -1);
    else if (/^[0-9]$/.test(k) && code.length < DIGITS) code += k;
    if (code.length === DIGITS) {
      var list = matches(code); code = '';
      if (!list.length) { showPad('번호가 맞는 학생이 없어요. 다시 눌러 주세요.'); return; }
      if (list.length === 1) { login(list[0]); return; }
      $('#sn-body').innerHTML = '<div class="snk-pad-wrap"><h2>이름을 골라 주세요</h2><div class="snk-names">' +
        list.map(function (s) { return '<button type="button" class="btn primary snk-name" data-sid="' + s.id + '">' + esc(s.name) + '</button>'; }).join('') +
        '</div><button type="button" class="btn ghost" data-act="pad">처음으로</button></div>';
      return;
    }
    showPad();
  }

  function login(s) { me = s; idle(); showHome(); }

  /* ---------- 2. 오늘 할 것 ---------- */
  function stepChip(book, u, st) {
    var w = SN.latest(me.id, book, u, st), name = SN.STEPS[st].name;
    var cls = 'todo', tail = '할 차례';
    if (w && w.retry) { cls = 'retry'; tail = '다시 풀기'; }
    else if (w) { cls = w.pct >= SN.PASS ? 'done' : 'low'; tail = w.pct + '점'; }
    return '<button type="button" class="snk-step ' + cls + '" data-book="' + book + '" data-unit="' + u + '" data-step="' + st + '"><b>' + esc(name) + '</b><span>' + tail + '</span></button>';
  }
  function bookCard(book) {
    var B = SN.BOOKS[book], cur = SN.current(me, book);
    var head = '<div class="snk-book-h" style="--c:' + B.color + '"><b>' + B.name + '</b><span>' + (SN.whoOf(me, book) === 'class' ? '반 단체 진도' : '내 진도') + '</span></div>';
    if (!cur) return '<div class="snk-book">' + head + '<p class="sn-hint">자료가 아직 없어요.</p></div>';
    if (!cur.unit) return '<div class="snk-book">' + head + '<p class="sn-hint">선생님이 아직 이번 범위를 정하지 않았어요.</p></div>';
    var st = SN.unitState(me.id, book, cur.unit);
    return '<div class="snk-book">' + head +
      '<div class="snk-unit">' + esc(SN.unitLabel(book, cur.unit)) + '</div>' +
      (cur.from && cur.to > cur.from ? '<div class="sn-hint">이번 범위 ' + cur.from + '~' + cur.to + '번 · ' + cur.done + '/' + (cur.to - cur.from + 1) + ' 끝냄</div>' : '') +
      (cur.due ? '<div class="sn-hint">마감 ' + esc(cur.due) + '</div>' : '') +
      '<div class="snk-steps">' + st.steps.map(function (x) { return stepChip(book, cur.unit, x); }).join('') + '</div>' +
      (st.complete ? '<div class="snk-done">이 유닛을 다 했어요' + (cur.by === 'student' ? ' · 다음 유닛이 열렸어요' : '') + '</div>' : '') +
    '</div>';
  }
  function showHome() {
    act = null; idle();
    $('#sn-who').textContent = me.name + ' · ' + SN.MODES[SN.modeOf(me)].name.split(' · ')[0] + '반 방식';
    if (!SN.hasContent()) {
      $('#sn-body').innerHTML = '<div class="snk-pad-wrap"><h2>' + esc(me.name) + '</h2><p>아직 교재 자료가 이 기기에 없어요. 선생님께 말씀드려 주세요.</p><button class="btn" data-act="out">끝내기</button></div>';
      return;
    }
    $('#sn-body').innerHTML = '<div class="snk-home"><h2>' + esc(me.name) + ', 오늘 할 공부예요</h2>' +
      '<div class="snk-books">' + SN.BOOK_ORDER.map(bookCard).join('') + '</div>' +
      '<div class="snk-foot"><button type="button" class="btn ghost" data-act="out">끝내기</button></div></div>';
  }

  /* ---------- 3. 풀기 ---------- */
  function openStep(book, u, st) {
    idle();
    ctx = { book: book, unit: +u, step: st };
    act = SN.build(book, +u, st);
    if (!act || !act.items.length) { UI.toast('이 활동에는 문제가 없어요.'); return; }
    window.scrollTo(0, 0);
    $('#sn-body').innerHTML = '<div class="snk-act"><div class="snk-act-h"><button type="button" class="btn ghost" data-act="home">← 목록</button>' +
      '<div><b>' + esc(SN.STEPS[st].name) + '</b><span>' + esc(SN.unitLabel(book, +u)) + '</span></div></div>' +
      '<div class="sn-act" id="sn-act">' + act.html() + '</div>' +
      '<div class="snk-submit"><button type="button" class="btn primary lg" data-act="grade">채점하기</button></div></div>';
    SN.bindActivity($('#sn-act'));
  }
  function doGrade() {
    var r = SN.grade(act, $('#sn-act'));
    var w = SN.saveResult(me, ctx.book, ctx.unit, ctx.step, r);
    if (window.Sync) Sync.push();
    var selfable = r.wrong.some(function (x) { return x.self; });
    $('#sn-body').innerHTML = '<div class="snk-act"><div class="snk-act-h"><div><b>' + esc(SN.STEPS[ctx.step].name) + ' 결과</b><span>' + esc(SN.unitLabel(ctx.book, ctx.unit)) + '</span></div></div>' +
      SN.resultHtml(r) +
      (selfable ? '<p class="sn-hint">뜻을 쓰는 문제는 말이 조금 달라도 맞을 수 있어요. 같은 뜻이면 아래에서 표시해 주세요. 선생님이 나중에 확인해요.</p><div class="snk-self">' +
        r.wrong.map(function (x, i) { return x.self ? '<label><input type="checkbox" data-self="' + i + '"> ' + esc(x.answer) + ' ↔ 내 답 「' + esc(x.given || '') + '」 같은 뜻이에요</label>' : ''; }).join('') + '</div>' : '') +
      '<div class="snk-submit"><button type="button" class="btn primary lg" data-act="after" data-id="' + w.id + '">확인</button></div></div>';
    window.scrollTo(0, 0);
  }
  function after(id) {
    var boxes = root.querySelectorAll('[data-self]:checked');
    if (boxes.length) {
      var w = Store.snWork(id);
      boxes.forEach(function (b) { var x = w.wrong[+b.dataset.self]; if (x) x.selfOk = true; });
      w.selfOk = boxes.length;
      w.score = Math.min(w.total, w.score + boxes.length);
      w.pct = Math.round(w.score / w.total * 100);
      Store.saveSnWork(w);
      if (window.Sync) Sync.push();
    }
    showHome();
  }

  function bind() {
    root.addEventListener('click', function (e) {
      idle();
      var b = e.target.closest('[data-k],[data-sid],[data-act],.snk-step');
      if (!b) return;
      if (b.dataset.k) { press(b.dataset.k); return; }
      if (b.dataset.sid) { login(Store.student(b.dataset.sid)); return; }
      if (b.classList.contains('snk-step')) { openStep(b.dataset.book, b.dataset.unit, b.dataset.step); return; }
      var a = b.dataset.act;
      if (a === 'pad') { code = ''; showPad(); }
      if (a === 'out') logout();
      if (a === 'home') showHome();
      if (a === 'grade') doGrade();
      if (a === 'after') after(b.dataset.id);
    });
    root.addEventListener('input', idle);
    document.addEventListener('keydown', function (e) {
      if (me) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      if (e.key === 'Backspace') press('←');
    });
    var gear = document.getElementById('sn-gear'), t = null;
    if (gear) {
      gear.addEventListener('pointerdown', function () { t = setTimeout(function () { AuthUI.openPanel(); }, 2000); });
      ['pointerup', 'pointerleave'].forEach(function (ev) { gear.addEventListener(ev, function () { clearTimeout(t); }); });
    }
  }

  function boot() {
    root = document.getElementById('sn-app');
    bind();
    showPad();
    Sync.onStatus(function (s) {
      var el = document.getElementById('sn-status');
      if (el) el.textContent = Sync.statusMessage ? (Sync.statusMessage() || '') : '';
      if (s === 'signedout' && Sync.isCloud()) AuthUI.gate(Sync.statusMessage() || '이 기기를 학원 계정으로 로그인해 주세요.');
    });
    Sync.init().then(function () { AuthUI.gate(); if (me && !act) showHome(); });
    Store.onChange(function () { if (me && !act) showHome(); });
  }
  document.addEventListener('DOMContentLoaded', boot);

  return { press: press, login: login, openStep: openStep, logout: logout };
})();
