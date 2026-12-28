/* ===== 대시보드 도우미 (2026-12-27 추가) =====
 * 이미 쌓이고 있는 출결 · 숙제 · 상담 · 성적 기록을 대시보드에서 바로 쓰게 묶습니다.
 *  1) 학생 한눈에 보기 — 이름을 치면 수업·출결·숙제·상담·성적을 한 창에
 *  2) 먼저 챙길 학생   — 결석 · 태도 · 숙제 · 상담 확인일에서 신호를 찾아 급한 순으로
 *  3) 학부모 피드백    — 수업 메모 몇 단어를 학부모님께 보낼 문장으로 (복사 · 문자)
 * 새 컬렉션은 만들지 않습니다. 피드백을 보냈다는 표시(feedbackAt)는 그날 출결 기록에 남습니다.
 * 문장은 정해진 틀로 만듭니다. 적지 않은 내용을 지어내지 않습니다.
 */
var Brief = (function () {

  var DAYS_BACK = 30;       // 결석 · 지각을 세는 기간
  var ABSENT_MANY = 3;      // 결석이 이만큼이면 신호
  var LATE_MANY = 3;
  var ISSUE_MANY = 2;       // 최근 14일 태도 주의
  var HW_MISSED = 2;        // 최근 14일 마감 지난 미제출
  var FOLD_KEY = 'gorae-dash-care-open';
  var careAll = false;

  function careOpen() { try { return localStorage.getItem(FOLD_KEY) === '1'; } catch (e) { return false; } }
  function setCareOpen(on) { try { localStorage.setItem(FOLD_KEY, on ? '1' : '0'); } catch (e) { /* 저장 못 해도 동작에는 지장 없음 */ } }

  /** 마감이 지났는데 안 낸 숙제 */
  function missedHomework(sid, from) {
    var today = U.ymd();
    return Store.submissions({ studentId: sid }).filter(function (x) {
      if (x.status !== '미제출') return false;
      var h = Store.homework(x.homeworkId);
      return h && h.dueDate && h.dueDate < today && h.dueDate >= from;
    }).map(function (x) { return Store.homework(x.homeworkId); });
  }

  /* ---------- 1. 먼저 챙길 학생 ---------- */
  /** 한 학생의 신호 목록 [{ w: 무게, t: 문구, bad: 급함 }] */
  function signals(s) {
    var today = U.ymd(), out = [];
    var sum = Store.summarize(s.id, U.daysAgo(DAYS_BACK - 1), today);
    var marked = sum.records.filter(function (r) { return r.status; });
    var last = marked[marked.length - 1], prev = marked[marked.length - 2];

    if (last && prev && last.status === '결석' && prev.status === '결석') {
      out.push({ w: 5, t: '연속 결석 (' + U.shortDate(prev.date) + ', ' + U.shortDate(last.date) + ')', bad: true });
    }
    if (sum.absent >= ABSENT_MANY) out.push({ w: 3 + sum.absent, t: '30일 결석 ' + sum.absent + '회', bad: true });
    if (last && last.status === '결석' && last.absentReason === '연락 없음') out.push({ w: 4, t: '연락 없이 결석', bad: true });
    if (sum.flags['지각'] >= LATE_MANY) out.push({ w: 2, t: '30일 지각 ' + sum.flags['지각'] + '회' });

    var from = U.daysAgo(13);
    var issues = sum.records.filter(function (r) { return r.date >= from && (r.attitude || []).some(Store.isIssue); }).length;
    if (issues >= ISSUE_MANY) out.push({ w: 2, t: '2주 태도 주의 ' + issues + '회' });

    var missed = missedHomework(s.id, from).length;
    if (missed >= HW_MISSED) out.push({ w: 2, t: '2주 숙제 미제출 ' + missed + '건' });

    Store.counsels({ studentId: s.id, pending: true }).forEach(function (c) {
      if (c.followUpDate < today) out.push({ w: 3, t: '상담 확인 ' + U.dayDiff(c.followUpDate, today) + '일 지남', bad: true });
    });
    return out;
  }

  function careList() {
    return Store.students({ active: true }).filter(Shell.mine).map(function (s) {
      var sig = signals(s);
      return { s: s, sig: sig, w: sig.reduce(function (a, x) { return a + x.w; }, 0) };
    }).filter(function (x) { return x.sig.length; })
      .sort(function (a, b) { return b.w - a.w || U.byName(a.s, b.s); });
  }

  /** 접어 두면 이름이 안 보입니다 — 아이들이 보는 화면일 수 있어서 처음에는 접혀 있습니다 */
  function careCard() {
    var list = careList(), open = careOpen();
    var show = careAll ? list : list.slice(0, 6);
    return '<div class="card" id="care-card"><div class="card-h"><h2>먼저 챙길 학생</h2>' +
        '<span class="tag ' + (list.length ? 'warn' : 'ok') + '">' + list.length + '명</span><div class="sp"></div>' +
        (list.length ? '<button class="btn sm" data-care-fold aria-expanded="' + open + '">' + (open ? '접기' : '이름 보기') + '</button>' : '') + '</div>' +
      (!list.length
        ? '<div class="card-b"><p class="hint" style="margin:0">지금 따로 챙길 신호가 없습니다. 결석이 잦거나 숙제가 밀리면 여기에 나옵니다.</p></div>'
        : !open ? ''
        : '<div class="card-b">' + show.map(function (x) {
            var sc = Store.scheduleOf(x.s);
            return '<div class="care-row"><div class="care-who"><b>' + U.esc(x.s.name) + '</b><span>' + U.esc(sc.className || x.s.grade || '') + '</span></div>' +
              '<div class="chips">' + x.sig.map(function (g) { return '<span class="tag ' + (g.bad ? 'bad' : 'warn') + '">' + U.esc(g.t) + '</span>'; }).join('') + '</div>' +
              '<div class="care-act"><button class="btn sm" data-brief="' + U.esc(x.s.id) + '">한눈에 보기</button>' +
              '<button class="btn sm" data-brief-csl="' + U.esc(x.s.id) + '">상담 기록</button></div></div>';
          }).join('') +
          (list.length > 6 ? '<button class="btn sm ghost" data-care-all style="margin-top:8px">' + (careAll ? '6명만 보기' : '나머지 ' + (list.length - 6) + '명 더 보기') + '</button>' : '') +
        '</div>') +
      '</div>';
  }

  /* ---------- 2. 학생 한눈에 보기 ---------- */
  function searchCard() {
    return '<div class="card brief-search"><label for="brief-q">' + Icon.svg('search', 16) + '<b>학생 한눈에 보기</b></label>' +
      '<input type="search" id="brief-q" autocomplete="off" placeholder="학생 이름을 입력하세요">' +
      '<div class="chips" id="brief-hits"></div></div>';
  }
  function hits(q) {
    q = String(q || '').replace(/\s/g, '');
    if (!q) return [];
    return Store.students({ active: true }).filter(function (s) { return String(s.name || '').replace(/\s/g, '').indexOf(q) >= 0; });
  }

  function line(label, main, more) {
    return '<div class="brief-line"><div class="k">' + label + '</div><div><b>' + main + '</b>' +
      (more ? '<span>' + more + '</span>' : '') + '</div></div>';
  }

  function openBrief(sid) {
    var s = Store.student(sid);
    if (!s) return;
    var e = U.esc, today = U.ymd(), sc = Store.scheduleOf(s);
    var sum = Store.summarize(sid, U.daysAgo(DAYS_BACK - 1), today);
    var bd = Store.board(sid), book = bd && bd.current && bd.current.title ? bd.current.title : '';
    var pct = book && Views.board && Views.board._bookState ? Views.board._bookState(sid).p : 0;
    var noted = sum.records.filter(function (r) { return r.note; }).slice(-1)[0];
    var lastAbs = sum.records.filter(function (r) { return r.status === '결석'; }).slice(-1)[0];
    var missed = missedHomework(sid, U.daysAgo(DAYS_BACK - 1));
    var subs = Store.submissions({ studentId: sid });
    var done = subs.filter(function (x) { return x.status !== '미제출'; }).length;
    var csl = Store.counsels({ studentId: sid }), next = csl.filter(Store.isFollowUpPending).slice(-1)[0];
    var gr = Store.grades({ studentId: sid }).slice(0, 3);
    var voc = Store.vocabSummary(sid, U.daysAgo(DAYS_BACK - 1), today);
    var sig = signals(s);

    UI.modal({
      title: s.name + ' 한눈에 보기',
      body:
        '<p class="hint" style="margin:0 0 10px">' + e([s.grade, sc.className, sc.teacher ? sc.teacher + ' 선생님' : '', sc.days.join('·')].filter(Boolean).join(' · ') || '반 미배정') + ' · 최근 30일 기준</p>' +
        (sig.length ? '<div class="chips" style="margin-bottom:10px">' + sig.map(function (g) { return '<span class="tag ' + (g.bad ? 'bad' : 'warn') + '">' + e(g.t) + '</span>'; }).join('') + '</div>' : '') +
        line('수업', book ? e(book) + (pct ? ' · ' + pct + '%' : '') : '교재 진도 기록 없음', noted ? e(U.shortDate(noted.date) + ' 메모: ' + noted.note) : '') +
        line('출결', sum.total ? '출석 ' + sum.present + ' · 결석 ' + sum.absent + ' · 지각 ' + sum.flags['지각'] : '출결 기록 없음',
          lastAbs ? e('마지막 결석 ' + U.shortDate(lastAbs.date) + (lastAbs.absentReason ? ' (' + lastAbs.absentReason + ')' : '')) : '') +
        line('숙제', subs.length ? '제출 ' + done + '/' + subs.length + '건' : '받은 숙제 없음',
          missed.length ? e('밀린 숙제: ' + missed.slice(0, 3).map(function (h) { return h.title; }).join(', ') + (missed.length > 3 ? ' 외 ' + (missed.length - 3) + '건' : '')) : '') +
        line('단어', voc.total ? '정답률 ' + voc.accuracy + '% · ' + voc.sessions + '회' : '단어 기록 없음', '') +
        line('상담', csl.length ? e(U.shortDate(csl[0].date) + ' ' + (csl[0].topic || '')) : '상담 기록 없음',
          [csl.length ? e(String(csl[0].content || '').slice(0, 90)) : '', next ? e('다음 확인 ' + U.shortDate(next.followUpDate) + (next.plan ? ' · ' + next.plan : '')) : ''].filter(Boolean).join('<br>')) +
        line('성적', gr.length ? e(gr[0].exam + (gr[0].score ? ' · ' + gr[0].score : '')) : '시험 기록 없음',
          gr.slice(1).map(function (g) { return e(g.exam + (g.score ? ' · ' + g.score : '')); }).join('<br>')),
      footer: '<button class="btn" id="br-detail">학생 상세</button><button class="btn" id="br-csl">상담 기록</button>' +
        '<button class="btn primary" id="br-fb">학부모 피드백 쓰기</button>',
      onMount: function (w) {
        w.querySelector('#br-detail').addEventListener('click', function () { UI.close(); Views.students.openDetail(sid); });
        w.querySelector('#br-csl').addEventListener('click', function () { UI.close(); Views.grades.openCounselForm({ studentId: sid }); });
        w.querySelector('#br-fb').addEventListener('click', function () { openFeedback(sid); });
      }
    });
  }

  /* ---------- 3. 학부모 피드백 ---------- */
  // '못함 · 필요'가 있으면 챙길 점, 없으면 칭찬 낱말을 먼저 봅니다 ("연습 열심히 함", "실수 줄어듦"은 칭찬)
  var NEED = /필요|부족|보완|미제출|안 ?함|못/;
  var PRAISE = /좋아|잘|성실|줄어|늘었|향상|열심|통과|적극|완료/;
  var WEAK = /어려|실수|헷갈|약함|느림|졸음|졸았|산만|틀림|틀렸/;
  var GOOD_CHIPS = ['숙제 성실', '발음 좋아짐', '집중 잘함', '단어 시험 통과', '발표 적극적'];
  var NEED_CHIPS = ['단어 복습 필요', '숙제 보완 필요', '듣기 연습 필요', '문장 쓰기 연습 필요'];

  function parts(memo) {
    var good = [], need = [];
    String(memo || '').split(/[\/\n]+/).forEach(function (t) {
      t = t.trim();
      if (t) (NEED.test(t) || (!PRAISE.test(t) && WEAK.test(t)) ? need : good).push(t);
    });
    return { good: good, need: need };
  }

  /** 메모 → 학부모님께 보낼 글. 적은 내용만 담습니다. */
  function compose(s, memo) {
    var ac = Store.get().academy, p = parts(memo);
    var out = ['안녕하세요, ' + [ac.name, ac.campus].filter(Boolean).join(' ') + '입니다.'];
    out.push(s.name + ' 학생의 오늘 수업 소식을 전해드립니다.');
    if (p.good.length) out.push('\n[오늘 잘한 점]\n' + p.good.map(function (t) { return '- ' + t; }).join('\n'));
    if (p.need.length) out.push('\n[조금 더 챙길 점]\n' + p.need.map(function (t) { return '- ' + t; }).join('\n') + '\n이 부분은 수업에서도 계속 살펴보겠습니다.');
    out.push('\n궁금하신 점은 편하게 말씀해 주세요. 감사합니다.');
    return out.join('\n');
  }

  function openFeedback(sid) {
    var s = Store.student(sid);
    if (!s) return;
    var day = U.ymd(), rec = Store.attendanceFor(sid, day) || {};
    var tel = String(s.parentPhone || '').split(/[,\/]/).map(function (t) { return t.replace(/[^0-9]/g, ''); }).filter(Boolean).join(',');
    var chip = function (t) { return '<button type="button" class="chip" data-fb-chip="' + U.esc(t) + '">' + U.esc(t) + '</button>'; };
    UI.modal({
      title: s.name + ' 학부모 피드백',
      body:
        '<label class="fld">오늘 수업 메모 <span class="hint">( / 로 나눠 짧게 적으세요)</span>' +
          '<input type="text" id="fb-memo" placeholder="예: 발음 좋아짐 / 숙제 성실 / 단어 복습 필요" value="' + U.esc(rec.note || '') + '"></label>' +
        '<div class="chips" style="margin:8px 0 14px">' + GOOD_CHIPS.concat(NEED_CHIPS).map(chip).join('') + '</div>' +
        '<label class="fld">보낼 글 <span class="hint">(직접 고쳐도 됩니다)</span><textarea id="fb-text" style="min-height:230px;line-height:1.65"></textarea></label>' +
        '<label class="check on" style="display:inline-flex;margin-top:10px"><input type="checkbox" id="fb-keep" checked>메모를 오늘 출결 비고에도 남기기</label>' +
        '<p class="hint" style="margin:8px 0 0">출결 비고는 학부모 공유 리포트에도 나옵니다.</p>',
      footer: (tel ? '<a class="btn" id="fb-sms">문자 앱으로 보내기</a>' : '') + '<button class="btn primary" id="fb-copy">복사해서 카톡에 붙이기</button>',
      onMount: function (w) {
        var memo = w.querySelector('#fb-memo'), text = w.querySelector('#fb-text'), touched = false;
        function draw() { if (!touched) text.value = compose(s, memo.value); }
        function finish(msg) {
          var patch = { feedbackAt: new Date().toISOString() };
          if (w.querySelector('#fb-keep').checked && memo.value.trim()) patch.note = memo.value.trim();
          Store.setAttendance(sid, day, patch);
          UI.close(); UI.toast(msg); App.rerender();
        }
        function ready() {
          if (memo.value.trim() || touched) return true;
          UI.toast('수업 메모를 먼저 적어 주세요.', true); memo.focus(); return false;
        }
        draw();
        memo.addEventListener('input', draw);
        text.addEventListener('input', function () { touched = true; });
        w.querySelector('#fb-keep').addEventListener('change', function (e) { e.target.parentNode.classList.toggle('on', e.target.checked); });
        UI.on(w, '[data-fb-chip]', 'click', function (e, b) {
          var list = memo.value.split('/').map(function (t) { return t.trim(); }).filter(Boolean);
          var t = b.getAttribute('data-fb-chip'), i = list.indexOf(t);
          if (i >= 0) list.splice(i, 1); else list.push(t);
          memo.value = list.join(' / ');
          if (touched) UI.toast('보낼 글을 직접 고치셔서, 글에는 자동으로 넣지 않았습니다.');
          draw();
        });
        w.querySelector('#fb-copy').addEventListener('click', function () {
          if (!ready()) return;
          U.copy(text.value).then(function () { finish('복사했습니다. 카톡에 붙여 넣어 주세요.'); })
            .catch(function () { UI.toast('복사에 실패했습니다. 직접 선택해 복사해 주세요.', true); });
        });
        var sms = w.querySelector('#fb-sms');
        if (sms) sms.addEventListener('click', function (e) {
          if (!ready()) { e.preventDefault(); return; }
          sms.href = 'sms:' + tel + '?body=' + encodeURIComponent(text.value);
          setTimeout(function () { finish('문자 앱을 열었습니다.'); }, 300);
        });
      }
    });
  }

  function feedbackList() {
    return Store.attendanceOn(U.ymd()).filter(function (r) {
        var s = Store.student(r.studentId);
        return r.status === '출석' && s && Shell.mine(s);
      })
      .map(function (r) { return { s: Store.student(r.studentId), done: !!r.feedbackAt }; })
      .sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || U.byName(a.s, b.s); });
  }

  /** 오늘 출석한 학생 — 피드백을 썼는지 한눈에 */
  function feedbackCard() {
    var list = feedbackList();
    var done = list.filter(function (x) { return x.done; }).length;
    return '<div class="card" id="fb-card"><div class="card-h"><h2>오늘 학부모 피드백</h2>' +
        (list.length ? '<span class="tag ' + (done === list.length ? 'ok' : 'blue') + '">' + done + '/' + list.length + '명</span>' : '') +
        '<div class="sp"></div><span class="hint">이름을 누르면 메모로 글을 만듭니다</span></div><div class="card-b">' +
      (list.length
        ? '<div class="chips">' + list.map(function (x) {
            return '<button class="chip' + (x.done ? ' on mint' : '') + '" data-brief-fb="' + U.esc(x.s.id) + '">' + (x.done ? '✓ ' : '') + U.esc(x.s.name) + '</button>';
          }).join('') + '</div>'
        : '<p class="hint" style="margin:0">오늘 출석한 학생이 아직 없습니다. 출석을 체크하면 이름이 나옵니다.</p>') +
      '</div></div>';
  }

  /* ---------- 이번 달 출석률 (지난달과 비교) ---------- */
  function monthRate(month) {
    var p = 0, a = 0;
    Store.get().attendance.forEach(function (r) {
      if (r.deleted || String(r.date || '').slice(0, 7) !== month) return;
      if (r.status === '출석') p++; else if (r.status === '결석') a++;
    });
    return { n: p + a, rate: U.pct(p, p + a) };
  }
  function rateStat() {
    var now = new Date(), cur = monthRate(U.ym(now));
    var old = monthRate(U.ym(new Date(now.getFullYear(), now.getMonth() - 1, 1)));
    var diff = Math.round((cur.rate - old.rate) * 10) / 10;
    return '<a class="stat kpi" href="#/stats"><div class="lbl"><i>' + Icon.svg('stats', 16) + '</i>이번 달 출석률</div>' +
      '<div class="val">' + (cur.n ? cur.rate + '<small>%</small>' : '-') + '</div>' +
      (cur.n ? '<div class="kpi-bar"><span style="width:' + cur.rate + '%"></span></div>' : '') +
      (cur.n && old.n ? '<div class="sub">지난달 ' + old.rate + '% · ' + (diff > 0 ? '▲ ' + diff : diff < 0 ? '▼ ' + Math.abs(diff) : '변화 없음') + (diff ? '%p' : '') + '</div>' : '<div class="sub">' + (cur.n ? '지난달 기록 없음' : '이번 달 출결 기록 없음') + '</div>') + '</a>';
  }

  /** root 는 대시보드를 그릴 때마다 새로 생기는 틀이라 연결이 쌓이지 않습니다 */
  function bind(root, redraw) {
    UI.on(root, '[data-brief]', 'click', function (e, b) { openBrief(b.getAttribute('data-brief')); });
    UI.on(root, '[data-brief-fb]', 'click', function (e, b) { openFeedback(b.getAttribute('data-brief-fb')); });
    UI.on(root, '[data-brief-csl]', 'click', function (e, b) { Views.grades.openCounselForm({ studentId: b.getAttribute('data-brief-csl') }); });
    UI.on(root, '[data-care-fold]', 'click', function () { setCareOpen(!careOpen()); redraw(); });
    UI.on(root, '[data-care-all]', 'click', function () { careAll = !careAll; redraw(); });
    var q = root.querySelector('#brief-q'), box = root.querySelector('#brief-hits');
    if (!q) return;   // 알바 보기에는 학생 찾기 칸이 없습니다
    q.addEventListener('input', function () {
      var list = hits(q.value);
      box.innerHTML = !q.value.trim() ? '' : list.length
        ? list.slice(0, 8).map(function (s) {
            return '<button class="chip" data-brief="' + U.esc(s.id) + '">' + U.esc(s.name) + (s.grade ? ' · ' + U.esc(s.grade) : '') + '</button>';
          }).join('')
        : '<span class="hint">등록생 중에 그 이름이 없습니다.</span>';
    });
    q.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.isComposing) return;
      var list = hits(q.value);
      if (list.length === 1) openBrief(list[0].id);
    });
  }

  return { searchCard: searchCard, careCard: careCard, feedbackCard: feedbackCard, feedbackList: feedbackList, rateStat: rateStat, bind: bind,
    openBrief: openBrief, openFeedback: openFeedback, compose: compose, signals: signals, careList: careList };
})();
