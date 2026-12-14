/* ===== 슈퍼노바 학생 화면 =====
 * ① 학원 태블릿·PC: 학생이 학부모 휴대폰 뒤 4자리를 누르고, 자기 이름을 고른 뒤
 *    오늘 할 리딩·신택스·그래머 활동을 풀면 결과가 원생관리로 바로 올라갑니다.
 *    기기는 출결 태블릿처럼 학원 계정으로 한 번 로그인해 둡니다.
 * ② 집 (QR): supernova.html#h=학생코드 로 열면 학원 계정 없이 그 학생 것만 받습니다.
 *    서버 함수(supabase/supernova-home.sql)가 코드를 확인해 주고, 결과도 그 학생 이름으로만 올립니다.
 */
var SNStudent = (function () {

  var DIGITS = 4, IDLE_MS = 5 * 60 * 1000;
  var root = null, code = '', me = null, act = null, ctx = null, idleTimer = null;
  var home = null;   // 집 접속일 때 { code } — 학원 계정 없이 서버 함수로만 주고받습니다
  var PENDING_KEY = 'sn_home_pending';

  function $(s) { return root.querySelector(s); }
  function digits(v) { return String(v || '').replace(/[^0-9]/g, ''); }
  function esc(s) { return U.esc(s); }

  function idle() { if (home) return; clearTimeout(idleTimer); idleTimer = setTimeout(logout, IDLE_MS); }
  function logout() {
    clearTimeout(idleTimer); act = null; code = '';
    if (home) { $('#sn-body').innerHTML = '<div class="snk-pad-wrap"><h2>오늘 공부 끝!</h2><p>' + esc(me ? me.name : '') + ', 수고했어요. 결과는 선생님께 전달됐어요.</p><button class="btn primary" data-act="home">다시 보기</button></div>'; return; }
    me = null; showPad();
  }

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
    else if (w) { cls = w.pct >= SN.PASS ? 'done' : 'low'; tail = st === 'lec' ? w.pct + '% 시청' : w.pct + '점'; }
    else if (st === 'lec') tail = '먼저 보기';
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
  /* ---------- 강의 보기 ---------- */
  var lecCtl = null;
  function openLecture(u, start) {
    idle(); u = +u;
    var L = SN.lecOf(u); if (!L) { UI.toast('이 지문에는 아직 강의가 없어요.'); return; }
    ctx = { book: 'R', unit: u, step: 'lec' }; act = null;
    window.scrollTo(0, 0);
    $('#sn-body').innerHTML = '<div class="snk-act snk-lecpage"><div class="snk-act-h"><button type="button" class="btn ghost" data-act="lecout">← 목록</button>' +
      '<div><b>강의 보기</b><span>' + esc(SN.unitLabel('R', u)) + ' · ' + SN.mmss(L.dur) + '</span></div></div>' +
      '<p class="sn-hint">강의를 끝까지 보고 [다 봤어요]를 눌러 주세요. 구간 버튼을 누르면 그 부분으로 바로 가요. 유튜브 톱니바퀴에서 속도도 바꿀 수 있어요.</p>' +
      SN.lecHtml(u, start) +
      '<div class="snk-lecbar"><div class="snk-lecprog"><i id="sn-lecp" style="width:0"></i></div><span id="sn-lect">시청 0%</span></div>' +
      '<div class="snk-submit"><button type="button" class="btn primary lg" data-act="lecdone">다 봤어요</button></div></div>';
    if (lecCtl && lecCtl.stop) lecCtl.stop();
    lecCtl = SN.bindLecture($('#sn-body'), function (wsec) {
      idle();
      var pct = Math.min(100, Math.round(wsec / L.dur * 100));
      $('#sn-lecp').style.width = pct + '%'; $('#sn-lect').textContent = '시청 ' + pct + '%';
    });
  }
  function lecDone() {
    var L = SN.lecOf(ctx.unit); if (!L) return showHome();
    var live = lecCtl && lecCtl.live(), pct = live ? Math.min(100, Math.round(lecCtl.watched() / L.dur * 100)) : 100;
    if (live && pct < SN.PASS && !confirm('아직 ' + pct + '%만 봤어요. 그래도 끝낼까요? (80% 이상 봐야 완료로 표시돼요)')) return;
    var w = SN.saveResult(me, 'R', ctx.unit, 'lec', { score: pct >= SN.PASS ? 1 : 0, total: 1, pct: pct, wrong: [] }, { watched: pct, tracked: !!live });
    if (home) homeSend(w); else if (window.Sync) Sync.push();
    if (lecCtl && lecCtl.stop) lecCtl.stop(); lecCtl = null;
    UI.toast(pct >= SN.PASS ? '강의 시청 완료! 이제 문제를 풀어 봐요.' : '시청 기록을 남겼어요.');
    showHome();
  }

  function openStep(book, u, st) {
    if (st === 'lec') { openLecture(u); return; }
    idle();
    ctx = { book: book, unit: +u, step: st };
    act = SN.build(book, +u, st);
    if (!act || !act.items.length) { UI.toast('이 활동에는 문제가 없어요.'); return; }
    window.scrollTo(0, 0);
    var head = '<div class="snk-act-h"><button type="button" class="btn ghost" data-act="home">← 목록</button>' +
      '<div><b>' + esc(SN.STEPS[st].name) + '</b><span>' + esc(SN.unitLabel(book, +u)) + '</span></div></div>';
    var submit = '<div class="snk-submit"><button type="button" class="btn primary lg" data-act="grade">채점하기</button></div>';
    if (act.passage) {
      // 리딩: 교재처럼 본문을 왼쪽(휴대폰은 위)에 두고 문제를 풉니다
      $('#sn-body').innerHTML = '<div class="snk-act snk-split">' + head +
        '<div class="snk-cols"><aside class="snk-passage" id="sn-pass"><button type="button" class="snk-pass-tg" data-act="pass">본문 접기 ▲</button>' + SN.passageHtml(+u, { mask: act.mask }) + '</aside>' +
        '<div class="snk-qs"><div class="sn-act" id="sn-act">' + act.html() + '</div>' + submit + '</div></div></div>';
    } else if (act.paged) {
      // 신택스: 한 문장씩 크게
      $('#sn-body').innerHTML = '<div class="snk-act snk-paged">' + head +
        '<div class="snk-pager"><button type="button" class="btn" data-act="prev">◀ 이전</button><span id="sn-pg"></span><button type="button" class="btn primary" data-act="next">다음 ▶</button></div>' +
        '<div class="sn-act" id="sn-act">' + act.html() + '</div>' + submit + '</div>';
      page = 0; showPage();
    } else {
      $('#sn-body').innerHTML = '<div class="snk-act">' + head + '<div class="sn-act" id="sn-act">' + act.html() + '</div>' + submit + '</div>';
    }
    SN.bindActivity($('#sn-act'));
  }
  var page = 0;
  function cards() { return [].slice.call(root.querySelectorAll('#sn-act > .sn-q')); }
  function showPage() {
    var cs = cards(); if (!cs.length) return;
    page = Math.max(0, Math.min(cs.length - 1, page));
    cs.forEach(function (c, i) { c.style.display = i === page ? '' : 'none'; });
    var pg = $('#sn-pg'); if (pg) pg.innerHTML = '<b>' + (page + 1) + '</b> / ' + cs.length + ' 문장';
    var prev = root.querySelector('[data-act=prev]'), next = root.querySelector('[data-act=next]'), sub = root.querySelector('.snk-paged .snk-submit');
    if (prev) prev.disabled = page === 0;
    if (next) next.style.visibility = page === cs.length - 1 ? 'hidden' : 'visible';
    if (sub) sub.style.display = page === cs.length - 1 ? '' : 'none';
  }
  function doGrade() {
    var r = SN.grade(act, $('#sn-act'));
    var w = SN.saveResult(me, ctx.book, ctx.unit, ctx.step, r);
    if (home) homeSend(w); else if (window.Sync) Sync.push();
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
      if (home) homeSend(w); else if (window.Sync) Sync.push();
    }
    showHome();
  }

  /* ---------- 집 접속 (QR) ---------- */
  function cloudCfg() { return (window.Sync && Sync.defaults) ? Sync.defaults() : { url: '', anonKey: '' }; }
  function homeCall(name, args) { var c = cloudCfg(); return Cloud.rpc(c.url, c.anonKey, name, args); }
  function pending() { try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]'); } catch (e) { return []; } }
  function setPending(list) { try { localStorage.setItem(PENDING_KEY, JSON.stringify(list)); } catch (e) {} }
  function homeStatus(msg, bad) { var el = document.getElementById('sn-status'); if (el) { el.textContent = msg || ''; el.className = 'snk-status' + (bad ? ' bad' : ''); } }
  /** 결과 한 건을 서버로 보냅니다. 못 보내면 기기에 두었다가 다음에 다시 보냅니다. */
  function homeSend(w) {
    var list = pending().filter(function (x) { return x.id !== w.id; });
    list.push({ id: w.id, data: w }); setPending(list);
    return homeFlush();
  }
  function homeFlush() {
    var list = pending(); if (!list.length || !home) return Promise.resolve();
    var one = list[0];
    return homeCall('sn_home_save', { p_code: home.code, p_id: one.id, p_data: one.data }).then(function (ok) {
      if (!ok) throw new Error('저장을 받아 주지 않았어요');
      setPending(pending().filter(function (x) { return x.id !== one.id; }));
      homeStatus('결과를 선생님께 보냈어요');
      return homeFlush();
    }).catch(function (e) { homeStatus('결과를 아직 못 보냈어요 (' + (e.message || '연결 오류') + ') — 인터넷이 되면 다시 보냅니다', true); });
  }
  function homeAsk(msg) {
    $('#sn-body').innerHTML = '<div class="snk-pad-wrap"><h2>집에서 슈퍼노바</h2><p class="snk-msg">' + esc(msg || '선생님께 받은 학생 코드를 넣어 주세요.') + '</p>' +
      '<input id="sn-hcode" class="sn-map en" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="학생 코드 8자리" style="max-width:260px;text-align:center;font-size:22px;letter-spacing:3px">' +
      '<p><button class="btn primary lg" data-act="hgo">들어가기</button></p></div>';
  }
  function homeBoot(c) {
    home = { code: String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '') };
    $('#sn-gear') && ($('#sn-gear').style.display = 'none');
    if (home.code.length < 8) { homeAsk(); return; }
    $('#sn-body').innerHTML = '<div class="snk-pad-wrap"><h2>불러오는 중…</h2></div>';
    homeCall('sn_home_get', { p_code: home.code }).then(function (res) {
      if (!res || !res.rows || !res.student) { homeAsk('코드가 맞지 않아요. 선생님께 받은 코드를 다시 확인해 주세요.'); return; }
      Store.applyRemote(res.rows);
      var s = Store.student(res.student);
      if (!s) { homeAsk('학생 정보를 찾지 못했어요. 선생님께 말씀드려 주세요.'); return; }
      try { history.replaceState(null, '', location.pathname + '#h=' + home.code); } catch (e) {}
      me = s; showHome(); homeFlush();
    }).catch(function (e) { homeAsk(e.message || '연결하지 못했어요. 인터넷을 확인해 주세요.'); });
  }
  function homeCodeFromUrl() {
    var m = (location.hash || '').match(/[#&]h=([A-Za-z0-9]+)/) || (location.search || '').match(/[?&]h=([A-Za-z0-9]+)/);
    return m ? m[1] : (/[#&?]home\b/.test(location.hash + location.search) ? '' : null);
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
      if (a === 'lecout') { if (lecCtl && lecCtl.stop) lecCtl.stop(); lecCtl = null; showHome(); }
      if (a === 'lecdone') lecDone();
      if (a === 'lecat') { openLecture(b.dataset.u, +b.dataset.t); return; }
      if (a === 'grade') doGrade();
      if (a === 'prev') { page--; showPage(); window.scrollTo(0, 0); }
      if (a === 'next') { page++; showPage(); window.scrollTo(0, 0); }
      if (a === 'pass') { var ps = root.querySelector('#sn-pass'); var shut = ps.classList.toggle('shut'); b.textContent = shut ? '본문 펼치기 ▼' : '본문 접기 ▲'; }
      if (a === 'after') after(b.dataset.id);
      if (a === 'hgo') { var v = root.querySelector('#sn-hcode'); homeBoot(v ? v.value : ''); }
    });
    root.addEventListener('input', idle);
    document.addEventListener('keydown', function (e) {
      if (home && e.key === 'Enter' && e.target && e.target.id === 'sn-hcode') { homeBoot(e.target.value); return; }
      if (me || home) return;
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
    var hc = homeCodeFromUrl();
    if (hc !== null) { homeBoot(hc); Store.onChange(function () { if (me && !act) showHome(); }); return; }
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

  return { press: press, login: login, openStep: openStep, logout: logout, homeBoot: homeBoot, homeFlush: homeFlush };
})();
