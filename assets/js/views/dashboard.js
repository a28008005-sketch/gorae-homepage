/* ===== 대시보드 ===== */
window.Views = window.Views || {};
Views.dashboard = (function () {

  function title() { return '대시보드'; }
  function sub() {
    var o = Store.dayOverview(U.ymd());
    return U.human(o.date) + ' · 오늘 수업 예정 ' + o.expected.length + '명 · 등록생 ' + Store.students({ active: true }).length + '명';
  }

  /* ---------- 위쪽 요약 (2026-12-28 개편) ----------
   * 숫자 네 칸은 보기(원장 · 실장 · 강사 · 알바)마다 다르고, 누르면 처리하는 곳으로 갑니다. */
  var tab = 'today';
  var TABS = [['today', '오늘 수업'], ['study', '학습 · 숙제 · 도서'], ['plan', '일정 · 운영']];
  function tabsFor() { return Shell.role() === 'assistant' ? TABS.slice(0, 2) : TABS; }

  /** 오늘 출결 — 강사 보기면 담당 학생만 */
  function mineOverview() {
    var o = Store.dayOverview(U.ymd());
    if (!Shell.teacher()) return o;
    var list = o.expected.filter(Shell.mine);
    var n = function (st) {
      return list.filter(function (s) { var r = Store.attendanceFor(s.id, o.date); return r && r.status === st; }).length;
    };
    return { date: o.date, day: o.day, expected: list, present: n('출석'), absent: n('결석') };
  }
  function pendingOf(o) {
    return o.expected.filter(function (s) { var r = Store.attendanceFor(s.id, o.date); return !r || !r.status; });
  }

  /** go: '#/주소' 면 그 화면으로, 아니면 '탭:요소' 로 대시보드 안에서 이동 */
  function goAttr(go) { return go.charAt(0) === '#' ? ' href="' + go + '"' : ' href="#/dashboard" data-jump="' + go + '"'; }
  function kpi(icon, label, val, unit, sub, go, rate) {
    return '<a class="stat kpi"' + goAttr(go) + '><div class="lbl"><i>' + Icon.svg(icon, 16) + '</i>' + label + '</div>' +
      '<div class="val">' + val + (unit ? '<small>' + unit + '</small>' : '') + '</div>' +
      (rate === undefined ? '' : '<div class="kpi-bar"><span style="width:' + Math.max(0, Math.min(100, rate)) + '%"></span></div>') +
      '<div class="sub">' + sub + '</div></a>';
  }

  function mainCards(o) {
    var role = Shell.role(), wait = pendingOf(o).length;
    var fb = Brief.feedbackList(), fbDone = fb.filter(function (x) { return x.done; }).length;
    var pay = Store.paymentSummary(U.ym(new Date()));
    var hw = Store.homeworks({ open: true }).length, over = Store.overdueLoans().length;
    var order = Views.board.orderCount();
    var card = {
      att: function () { return kpi('check', Shell.teacher() ? '담당 학생 출석' : '오늘 출석', o.present, '/ ' + o.expected.length + '명',
        wait ? '아직 체크 안 됨 ' + wait + '명' : o.expected.length ? '출결 체크 완료' : '오늘은 수업이 없습니다', 'today:quick-card', U.pct(o.present, o.expected.length)); },
      rate: Brief.rateStat,
      fb: function () { return kpi('share', '학부모 피드백', fbDone, '/ ' + fb.length + '명',
        fb.length > fbDone ? '아직 안 보낸 학생 ' + (fb.length - fbDone) + '명' : fb.length ? '모두 보냈습니다' : '출석하면 여기에 셉니다', 'today:fb-card', U.pct(fbDone, fb.length)); },
      pay: function () { return kpi('tuition', '수강료 미납', pay.list.length ? pay.unpaidCount : '-', pay.list.length ? '명' : '',
        pay.list.length ? '수납률 ' + pay.rate + '%' : '이번 달 청구서 없음', '#/tuition'); },
      order: function () { return kpi('book', '교재 주문 필요', order, '명', order ? '진도 80% 이상' : '지금 주문할 교재 없음', '#/board'); },
      hw: function () { return kpi('homework', '진행 중 숙제', hw, '건', hw ? '제출 현황 보기' : '내 준 숙제가 없습니다', '#/homework'); },
      lib: function () { return kpi('library', '대출 중 도서', Store.loans({ open: true }).length, '권', over ? '연체 ' + over + '권' : '연체 없음', '#/library'); }
    };
    var pick = { owner: ['att', 'rate', 'fb', 'pay'], manager: ['att', 'pay', 'order', 'fb'], teacher: ['att', 'fb', 'hw', 'order'], assistant: ['att', 'hw', 'lib'] }[role];
    return '<div class="kpi-grid">' + pick.map(function (k) { return card[k](); }).join('') + '</div>';
  }

  /** 지금 처리할 일 — 흩어져 있던 알림을 한 줄로 모읍니다. 이름은 적지 않습니다(아이들이 볼 수 있어서). */
  function todoCard(o) {
    var role = Shell.role(), boss = role === 'owner' || role === 'manager', list = [], today = U.ymd();
    function add(n, text, unit, go, bad) { if (n) list.push({ n: n, text: text, unit: unit, go: go, bad: bad }); }
    add(pendingOf(o).length, '출결 체크', '명', 'today:quick-card');
    add(o.expected.filter(function (s) { var r = Store.attendanceFor(s.id, o.date); return r && r.status === '결석' && !r.absentReason; }).length,
      '결석 사유 적기', '명', 'today:quick-card', true);
    if (role !== 'assistant') {
      add(Brief.feedbackList().filter(function (x) { return !x.done; }).length, '학부모 피드백', '명', 'today:fb-card');
      add(Store.counsels({ pending: true }).filter(function (c) { var s = Store.student(c.studentId); return c.followUpDate <= today && s && Shell.mine(s); }).length,
        '상담 확인', '건', '#/grades?tab=counsel', true);
      add(Brief.careList().length, '챙길 학생', '명', 'today:care-card');
      add(Growth.readyList().length, '분석표 만들기', '명', '#/board');
      add(Views.board.orderCount(), '교재 주문', '명', '#/board');
      add(Store.tasks().filter(function (t) { return !t.done && t.due && t.due <= today; }).length, '기한 된 메모', '건', 'plan:task-card', true);
    }
    if (role !== 'assistant') add(Store.levelTests({ pending: true }).length, '입회테스트 등록', '명', '#/students');
    add(Store.overdueLoans().length, '도서 연체', '권', '#/library', true);
    if (boss) {
      var pay = Store.paymentSummary(U.ym(new Date()));
      add(pay.counts.overdue, '수강료 연체', '명', '#/tuition', true);
      if (!pay.list.length && Store.students({ active: true }).length) list.push({ n: '', text: '이번 달 청구서 만들기', unit: '', go: '#/tuition' });
    }
    return '<div class="card todo" id="todo-card"><h2>지금 처리할 일</h2>' +
      (list.length
        ? '<div class="todo-list">' + list.map(function (x) {
            return '<a class="todo-i' + (x.bad ? ' bad' : '') + '"' + goAttr(x.go) + '>' + U.esc(x.text) + (x.n ? ' <b>' + x.n + x.unit + '</b>' : '') + '</a>';
          }).join('') + '</div>'
        : '<p class="hint" style="margin:0">밀린 일이 없습니다.</p>') + '</div>';
  }

  function panel(id, html) { return '<section class="stack dpanel" data-panel="' + id + '"' + (tab === id ? '' : ' hidden') + '>' + html + '</section>'; }

  /* ---------- 센텐스뱅크 서바이벌 영상 (2026-11-06 추가) ----------
   * 교재 한 권을 끝낸 날 바로 띄울 수 있게 레벨·권 버튼을 대시보드에 둡니다.
   * 화면은 GitHub Pages(dailytest/cards/survival.html)에 있고, 학습패드에는 앱으로 설치됩니다. */
  var SURVIVAL = 'https://a28008005-sketch.github.io/dailytest/cards/survival.html';
  var SURVIVAL_LV = [
    { id: '240', color: '#ffed04', ink: '#003C70' }, { id: '520', color: '#f28e02', ink: '#fff' },
    { id: '860', color: '#c6002e', ink: '#fff' }, { id: '1240', color: '#00a9ec', ink: '#fff' },
    { id: '1680', color: '#283b8d', ink: '#fff' }
  ];
  var PHONICS = 'https://a28008005-sketch.github.io/dailytest/cards/phonics.html';
  function survivalCard() {
    var rows = SURVIVAL_LV.map(function (l) {
      var vols = '';
      for (var v = 1; v <= 6; v++) {
        vols += '<a class="btn sm" target="_blank" rel="noopener" href="' + SURVIVAL + '?lv=' + l.id + '&v=' + v + '">Vol.' + v + '</a>';
      }
      return '<div class="row" style="gap:6px;margin-bottom:8px">' +
        '<span style="display:inline-block;min-width:58px;text-align:center;border-radius:999px;padding:4px 10px;font-weight:800;font-size:13px;background:' + l.color + ';color:' + l.ink + '">' + l.id + '</span>' +
        vols + '</div>';
    }).join('');
    return '<div class="card"><div class="card-h"><h2>센텐스뱅크 · 파닉스카드 서바이벌 영상</h2><div class="sp"></div>' +
        '<a class="btn" href="#/survival">학생별 기록 · 영상 전송</a>' +
        '<a class="btn primary" target="_blank" rel="noopener" href="' + SURVIVAL + '">앱 열기 →</a></div>' +
      '<div class="card-b">' +
        '<details class="help"><summary>사용 방법</summary><p>교재 한 권을 끝낸 날, 레벨·권을 눌러 바로 시작하세요. 카드가 교재 순서대로 나오고 영어 질문 → 학생 대답 → 정답 음성 순서로 진행됩니다. ' +
        '학습패드에서는 처음 연 화면의 <b>📲 이 학습패드에 앱으로 설치</b> 버튼(아이패드는 사파리 공유 → 홈 화면에 추가)으로 홈 화면에 앱을 만들어 두면 됩니다.</p></details>' +
        rows +
        // 파닉스 서바이벌 카드 (2026-11-07)
        '<div class="row" style="gap:6px;margin-top:4px">' +
          '<span style="display:inline-block;min-width:58px;text-align:center;border-radius:999px;padding:4px 10px;font-weight:800;font-size:13px;background:#3cc46b;color:#fff">파닉스</span>' +
          [1, 2, 3, 4, 5, 6].map(function (v) { return '<a class="btn sm" target="_blank" rel="noopener" href="' + PHONICS + '?lv=Phonics&v=' + v + '">Vol.' + v + '</a>'; }).join('') +
        '</div>' +
      '</div></div>';
  }

  function quickCheck(o) {
    var pending = pendingOf(o);
    if (!o.expected.length) {
      return UI.emptyBox('오늘(' + o.day + '요일)은 예정된 수업이 없습니다.', 'calendar');
    }
    if (!pending.length) {
      return '<div class="empty"><span class="big">' + Icon.svg('check', 30) + '</span>오늘 출결 체크를 모두 마쳤습니다.<br>' +
        '<span style="font-size:12.5px">출석 ' + o.present + '명 · 결석 ' + o.absent + '명</span></div>' +
        absentToday(o);
    }
    return pending.map(function (s) {
      return '<div class="att-row" data-sid="' + s.id + '">' +
        '<div class="att-who">' +
          '<span class="klass-dot" style="background:' + U.esc(Store.scheduleOf(s).color || '#cbd5e0') + '"></span>' +
          '<span><span class="nm">' + U.esc(s.name) + '</span><br>' +
          '<span class="gr">' + U.esc(Store.scheduleOf(s).className || s.grade || '') + '</span></span>' +
        '</div>' +
        '<div class="att-checks">' +
          '<button class="btn sm" data-mark="출석">출석</button>' +
          '<button class="btn sm" data-mark="결석">결석</button>' +
        '</div>' +
        '<div class="att-checks">' +
          '<button class="btn sm ghost" data-mark="출석" data-flag="지각">지각 출석</button>' +
        '</div>' +
      '</div>';
    }).join('') + absentToday(o);
  }

  /** 오늘 결석한 학생 — 결석 사유를 바로 적습니다 */
  function absentToday(o) {
    var list = o.expected.filter(function (s) {
      var r = Store.attendanceFor(s.id, o.date);
      return r && r.status === '결석';
    });
    if (!list.length) return '';
    var noReason = list.filter(function (s) { return !Store.attendanceFor(s.id, o.date).absentReason; }).length;
    return '<div class="absent-today">' +
      '<div class="absent-h"><b>오늘 결석 ' + list.length + '명</b>' +
        (noReason ? '<span class="tag warn">사유 미기입 ' + noReason + '명</span>' : '<span class="tag ok">사유 모두 기입</span>') +
      '</div>' +
      list.map(function (s) {
        var r = Store.attendanceFor(s.id, o.date);
        var sc = Store.scheduleOf(s);
        return '<div class="absent-row" data-sid="' + s.id + '">' +
          '<div class="att-who">' +
            '<span class="klass-dot" style="background:' + U.esc(sc.color || '#cbd5e0') + '"></span>' +
            '<span><span class="nm">' + U.esc(s.name) + '</span><br>' +
            '<span class="gr">' + U.esc(sc.className || s.grade || '') + '</span></span>' +
          '</div>' +
          Views.attendance.absentField(r) +
        '</div>';
      }).join('') +
    '</div>';
  }

  /** 오늘 기록된 수업 태도 */
  function attitudeToday() {
    var list = Store.attendanceOn(U.ymd()).filter(function (r) {
      var s = Store.student(r.studentId);
      return (r.attitude || []).length && (!s || Shell.mine(s));
    });
    if (!list.length) return UI.emptyBox('오늘 기록된 수업 태도가 없습니다.', 'smile');
    list.sort(function (a, b) {
      return ((b.attitude || []).some(Store.isIssue) ? 1 : 0) - ((a.attitude || []).some(Store.isIssue) ? 1 : 0);
    });
    return list.slice(0, 7).map(function (r) {
      var s = Store.student(r.studentId);
      var issue = (r.attitude || []).some(Store.isIssue);
      return '<div class="memo-item">' +
        '<div class="txt"><b>' + U.esc(s ? s.name : '(삭제된 학생)') + '</b> ' +
          '<span class="tag ' + (issue ? 'bad' : 'mint') + '">' + U.esc((r.attitude || []).join(' ')) + '</span>' +
          (r.attitudeNote ? '<br><span style="font-size:12.5px;color:#6b7b8a">' + U.esc(r.attitudeNote) + '</span>' : '') +
        '</div></div>';
    }).join('');
  }

  /** 할 일 기한 표시 — 지남 · 오늘 · 임박(3일 안) */
  function dueTag(t, today) {
    if (!t.due || t.done) return '';
    var n = U.dayDiff(today, t.due);
    return ' <span class="tag ' + (n < 0 ? 'bad' : n <= 3 ? 'warn' : 'gray') + '">' +
      (n < 0 ? Math.abs(n) + '일 지남' : n === 0 ? '오늘까지' : U.esc(U.shortDate(t.due)) + '까지') + '</span>';
  }

  function taskList(bucket) {
    var today = U.ymd();
    // 안 끝난 일 먼저, 그 안에서는 기한이 급한 순
    var list = Store.tasks(bucket).sort(function (a, b) {
      return (a.done ? 1 : 0) - (b.done ? 1 : 0) || String(a.due || '9999').localeCompare(String(b.due || '9999'));
    });
    if (!list.length) return '<div style="padding:10px 0;color:#93a4b4;font-size:12.5px">할 일이 없습니다.</div>';
    return list.map(function (t) {
      return '<div class="memo-item' + (t.done ? ' done' : '') + '">' +
        '<input type="checkbox" class="cbx" data-task="' + t.id + '"' + (t.done ? ' checked' : '') + '>' +
        '<div class="txt">' + U.esc(t.text) + dueTag(t, today) + '</div>' +
        '<button class="x-btn" data-task-del="' + t.id + '" title="삭제">&times;</button>' +
      '</div>';
    }).join('');
  }

  function unpaidList(pay) {
    var list = pay.list.filter(function (p) {
      var k = Store.paymentStatus(p).key;
      return k === 'overdue' || k === 'partial' || k === 'due';
    }).sort(function (a, b) {
      return Store.paymentStatus(b).overdue - Store.paymentStatus(a).overdue;
    });
    if (!pay.list.length) {
      return '<div class="hint">이번 달 청구서가 아직 없습니다. <a href="#/tuition" style="color:#215a86;font-weight:600">청구서를 생성</a>해 주세요.</div>';
    }
    if (!list.length) {
      return '<div class="empty" style="padding:26px 12px"><span class="big">' + Icon.svg('coin', 30) + '</span>이번 달 수강료를 모두 받았습니다.</div>';
    }
    return list.slice(0, 6).map(function (p) {
      var s = Store.student(p.studentId);
      var st = Store.paymentStatus(p);
      var remain = (Number(p.amount) || 0) - (Number(p.paidAmount) || 0);
      return '<div class="memo-item"><div class="txt"><b>' + U.esc(s ? s.name : '') + '</b> ' +
        '<span class="tag ' + (st.tag === 'ok' ? 'mint' : st.tag === 'bad' ? 'bad' : 'warn') + '">' + U.esc(st.label) + '</span>' +
        '<br><span style="font-size:12px;color:#6b7b8a">' + U.won(remain) + ' · 기한 ' + U.esc(p.dueDate || '-') + '</span></div></div>';
    }).join('') + (list.length > 6 ? '<div class="hint" style="margin-top:8px">외 ' + (list.length - 6) + '명</div>' : '');
  }

  function homeworkBox() {
    var open = Store.homeworks({ open: true });
    if (!open.length) return '<div class="hint">진행 중인 숙제가 없습니다. <a href="#/homework" style="color:#215a86;font-weight:600">숙제 내기</a></div>';
    return open.slice(0, 5).map(function (h) {
      var pr = Store.homeworkProgress(h.id);
      return '<div class="memo-item"><div class="txt"><b>' + U.esc(h.title) + '</b> ' +
        '<span class="tag ' + (pr.rate === 100 ? 'mint' : pr.rate >= 60 ? 'warn' : 'bad') + '">' + pr.rate + '%</span>' +
        '<br><span style="font-size:12px;color:#6b7b8a">제출 ' + pr.done + '/' + pr.total + '명' +
        (h.dueDate ? ' · 마감 ' + U.esc(h.dueDate) : '') + '</span></div></div>';
    }).join('') + (open.length > 5 ? '<div class="hint" style="margin-top:8px">외 ' + (open.length - 5) + '건</div>' : '');
  }

  function libraryBox() {
    var over = Store.overdueLoans();
    var open = Store.loans({ open: true });
    var waiting = Store.loans().filter(function (l) { return Store.bookReportOf(l) !== '제출완료'; }).length;
    if (!Store.books().length) {
      return '<div class="hint">등록된 도서가 없습니다. <a href="#/library" style="color:#215a86;font-weight:600">도서 등록</a></div>';
    }
    if (!open.length) return '<div class="empty" style="padding:26px 12px"><span class="big">' + Icon.svg('book', 30) + '</span>대출 중인 책이 없습니다.</div>';
    var soon = open.slice().sort(function (a, b) {
      return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
    });
    return soon.slice(0, 5).map(function (l) {
      var b = Store.book(l.bookId), st = Store.student(l.studentId);
      var late = l.dueDate && l.dueDate < U.ymd();
      return '<div class="memo-item"><div class="txt"><b>' + U.esc(st ? st.name : '') + '</b> ' +
        '<span class="tag ' + (late ? 'bad' : 'mint') + '">' +
          (late ? U.dayDiff(l.dueDate, U.ymd()) + '일 연체' : '~' + U.esc(l.dueDate || '')) + '</span>' +
        '<br><span style="font-size:12px;color:#6b7b8a">' + U.esc(b ? b.title : '(삭제된 책)') + '</span></div></div>';
    }).join('') + (over.length ? '<div class="hint" style="margin-top:8px">연체 ' + over.length + '권</div>' : '') +
      (waiting ? '<div class="hint" style="margin-top:4px">북리포트 대기 ' + waiting + '건 · <a href="#/library" style="color:#215a86;font-weight:600">학생별 독서 현황</a></div>' : '');
  }

  function buildCalendar(year, month, selectedDate) {
    var firstDay = new Date(year, month, 1);
    var lastDay = new Date(year, month + 1, 0);
    var startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    var html = '<div class="calendar-grid" id="calendar-grid">';
    var days = ['일', '월', '화', '수', '목', '금', '토'];
    var followDates = {};   // 상담 팔로우업 날짜
    Store.counsels({ pending: true }).forEach(function (c) { followDates[c.followUpDate] = true; });

    days.forEach(function(d) {
      html += '<div class="calendar-day-label">' + d + '</div>';
    });

    var date = new Date(startDate);
    var today = U.ymd();

    for (var i = 0; i < 42; i++) {
      var dateStr = String(date.getFullYear()) + '-' +
                    String(date.getMonth() + 1).padStart(2, '0') + '-' +
                    String(date.getDate()).padStart(2, '0');
      var isOtherMonth = date.getMonth() !== month;
      var isToday = dateStr === today;
      var isSelected = dateStr === selectedDate;

      var classes = 'calendar-day';
      if (isOtherMonth) classes += ' other-month';
      if (isToday) classes += ' today';
      if (isSelected) classes += ' selected';

      // 일정 표시기 생성
      var markers = '';
      var hwOnDate = Store.homeworks({ open: true }).filter(function(h) { return h.dueDate === dateStr; });
      var libOnDate = Store.loans({ open: true }).filter(function(l) { return l.dueDate === dateStr; });
      var dayOverview = Store.dayOverview(dateStr);

      // 숙제 마감 · 도서 반납 · 수업 예정을 작은 점으로 구분해 찍습니다.
      if (hwOnDate.length) markers += '<i class="dot hw" title="숙제 마감"></i>';
      if (libOnDate.length) markers += '<i class="dot lib" title="도서 반납"></i>';
      if (dayOverview.expected.length) markers += '<i class="dot cls" title="수업 예정"></i>';
      if (followDates[dateStr]) markers += '<i class="dot csl" title="상담 팔로우업"></i>';

      html += '<div class="' + classes + '" data-date="' + dateStr + '">' +
              '<span class="d">' + date.getDate() + '</span>' +
              (markers ? '<span class="dots">' + markers + '</span>' : '') +
              '</div>';
      date.setDate(date.getDate() + 1);
    }

    html += '</div>';
    return html;
  }

  function render(el) {
    var o = mineOverview();
    var role = Shell.role(), boss = role === 'owner' || role === 'manager';
    if (!tabsFor().some(function (t) { return t[0] === tab; })) tab = 'today';
    var today = U.ymd();
    var todayDate = new Date();
    var year = todayDate.getFullYear();
    var month = todayDate.getMonth();

    var calendar =
      // 업무 상세 계획 — 달력은 왼쪽, 그날 일정은 오른쪽에 붙입니다.
      '<div class="card"><div class="card-h"><h2>업무 상세 계획</h2><div class="sp"></div>' +
        '<h3 class="cal-month" id="cal-month">' + year + '년 ' + (month + 1) + '월</h3>' +
        '<div class="cal-nav-btns">' +
          '<button class="btn sm" id="prev-month" aria-label="이전 달">‹</button>' +
          '<button class="btn sm" id="next-month" aria-label="다음 달">›</button>' +
        '</div></div>' +
        '<div class="card-b cal-split">' +
          '<div>' +
            '<div id="full-calendar">' + buildCalendar(year, month, today) + '</div>' +
            '<div class="cal-legend">' +
              '<span><i class="dot hw"></i>숙제 마감</span>' +
              '<span><i class="dot lib"></i>도서 반납</span>' +
              '<span><i class="dot csl"></i>상담 팔로우업</span>' +
              '<span><i class="dot cls"></i>수업 예정</span>' +
            '</div>' +
          '</div>' +
          '<div class="cal-side">' +
            '<div id="selected-tasks"></div>' +
            '<div class="cal-upcoming-side">' +
              '<div class="cal-upcoming-h">' + Icon.svg('calendar', 12) + ' 이번주 예정</div>' +
              '<div id="upcoming-tasks"></div>' +
            '</div>' +
          '</div>' +
        '</div></div>';

    var memo = '<div class="card" id="task-card"><div class="card-h"><h2>업무 메모</h2><div class="sp"></div>' +
        '<span class="hint">오늘 / 이번주 / 미뤄두기로 나눠 기록하세요</span></div>' +
        '<div class="card-b">' +
          '<div class="task-add">' +
            '<input type="text" id="task-text" placeholder="할 일을 입력하고 Enter">' +
            '<input type="date" id="task-due" title="기한 (선택)" aria-label="기한 (선택)" style="width:150px">' +
            '<select id="task-bucket" style="width:120px">' +
              '<option value="today">오늘</option><option value="week">이번주</option><option value="later">미뤄두기</option>' +
            '</select>' +
            '<button class="btn primary" id="task-add">추가</button>' +
          '</div>' +
          '<div class="grid g-3">' +
            '<div><div class="section-title">' + Icon.svg('flame', 13) + ' 오늘</div>' + taskList('today') + '</div>' +
            '<div><div class="section-title">' + Icon.svg('calendar', 13) + ' 이번주</div>' + taskList('week') + '</div>' +
            '<div><div class="section-title">' + Icon.svg('moon', 13) + ' 미뤄두기</div>' + taskList('later') + '</div>' +
          '</div>' +
        '</div></div>';

    el.innerHTML =
      '<div class="stack dash">' +
      Shell.installBar() +
      // 상담·성적까지 나오는 창이라 알바 보기에는 두지 않습니다
      (role === 'assistant' ? '' : Brief.searchCard()) +
      mainCards(o) +
      todoCard(o) +

      '<div class="dtabs" role="tablist">' + tabsFor().map(function (t) {
        return '<button role="tab" data-dtab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + '</button>';
      }).join('') + '</div>' +

      /* 1) 오늘 수업 — 등원 · 출결 · 태도 · 피드백 */
      panel('today',
        '<div class="dash-cls">' + Views.classes.dashboardCard() + '</div>' +
        '<div class="grid g-21">' +
          '<div class="card" id="quick-card"><div class="card-h"><h2>오늘 출결 빠른 체크</h2><div class="sp"></div>' +
            '<a class="btn sm" href="#/attendance">전체 출결표 →</a></div>' +
            '<div class="card-b tight quick-scroll" id="quick">' + quickCheck(o) + '</div></div>' +
          '<div class="stack">' +
            '<div class="card"><div class="card-h"><h2>오늘 수업 태도</h2><div class="sp"></div>' +
              '<a class="btn sm" href="#/attendance">기록하기</a></div>' +
              '<div class="card-b">' + attitudeToday() + '</div></div>' +
            (role === 'assistant' ? '' : Brief.careCard()) +
          '</div>' +
        '</div>' +
        (role === 'assistant' ? '' : Brief.feedbackCard())) +

      /* 2) 학습 · 숙제 · 도서 */
      panel('study',
        Pads.card() +
        // 카카오 채널 · 제출 링크로 오늘 들어온 숙제 (목록은 숙제 영상 화면이 불러옵니다)
        '<div class="grid g-2">' +
          '<div class="card"><div class="card-h"><h2>오늘 들어온 숙제 · 카톡</h2><div class="sp"></div>' +
            '<a class="btn sm" href="#/hwvideo">전체 보기 →</a></div>' +
            '<div class="card-b" id="dash-hw"></div></div>' +
          '<div class="card"><div class="card-h"><h2>숙제 현황</h2><div class="sp"></div>' +
            '<a class="btn sm" href="#/homework">숙제 관리 →</a></div>' +
            '<div class="card-b">' + homeworkBox() + '</div></div>' +
        '</div>' +
        '<div class="grid g-2">' +
          (role === 'assistant' ? '' : Views.board.dashboardCard()) +
          '<div class="card"><div class="card-h"><h2>도서 반납</h2><div class="sp"></div>' +
            '<a class="btn sm" href="#/library">도서 대여 →</a></div>' +
            '<div class="card-b">' + libraryBox() + '</div></div>' +
        '</div>' +
        survivalCard()) +

      /* 3) 일정 · 운영 (알바 보기에는 없음) */
      (role === 'assistant' ? '' : panel('plan',
        calendar +
        (boss
          ? '<div class="grid g-21">' + memo +
              '<div class="card"><div class="card-h"><h2>수강료 미납</h2><div class="sp"></div>' +
                '<a class="btn sm" href="#/tuition">납부 관리 →</a></div>' +
                '<div class="card-b">' + unpaidList(Store.paymentSummary(U.ym(new Date()))) + '</div></div></div>'
          : memo))) +
      '</div>';

    var root = el.querySelector('.stack');
    function showTab(id) {
      tab = id;
      root.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== id; });
      root.querySelectorAll('[data-dtab]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-dtab') === id); });
    }
    UI.on(root, '[data-dtab]', 'click', function (e, b) { showTab(b.getAttribute('data-dtab')); });
    UI.on(root, '[data-jump]', 'click', function (e, b) {
      e.preventDefault();
      var go = b.getAttribute('data-jump').split(':'), t;
      showTab(go[0]);
      t = document.getElementById(go[1]);
      if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    if (role !== 'assistant') bindPlan();

    if (Views.classes && Views.classes.bindDashboard) Views.classes.bindDashboard(el);
    if (Views.hwvideo && Views.hwvideo.fillToday) Views.hwvideo.fillToday(el.querySelector('#dash-hw'));

    // 이벤트 — 다시 그릴 때마다 새로 생기는 틀(root)에 걸어 연결이 쌓이지 않게 합니다
    Brief.bind(root, function () { render(el); });
    Pads.bind(root);
    UI.on(root, '[data-mark]', 'click', function (e, btn) {
      var row = btn.closest('[data-sid]');
      var sid = row.getAttribute('data-sid');
      var patch = { status: btn.getAttribute('data-mark') };
      if (btn.getAttribute('data-flag')) patch.flags = [btn.getAttribute('data-flag')];
      Store.setAttendance(sid, U.ymd(), patch);
      UI.toast(patch.status + ' 체크 완료');
      render(el);
    });
    // 오늘 결석 · 사유 기입
    Views.attendance.bindAbsent(el, function () { return U.ymd(); }, function () { render(el); });

    /** 달력과 업무 메모 (알바 보기에는 없는 부분) */
    function bindPlan() {
      renderUpcomingTasks();
      renderSelectedTasks(today);
      function addTask() {
        var input = el.querySelector('#task-text');
        var text = input.value.trim();
        if (!text) return;
        Store.addTask(text, el.querySelector('#task-bucket').value, el.querySelector('#task-due').value);
        input.value = '';
        render(el);
      }
      el.querySelector('#task-add').addEventListener('click', addTask);
      el.querySelector('#task-text').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') addTask();
      });

      UI.on(root, '[data-task]', 'change', function (e, cb) {
        Store.updateTask(cb.getAttribute('data-task'), { done: cb.checked });
        render(el);
      });
      UI.on(root, '[data-task-del]', 'click', function (e, btn) {
        Store.deleteTask(btn.getAttribute('data-task-del'));
        render(el);
      });

      // 캘린더 네비게이션
      var currentMonth = month;
      var currentYear = year;

      el.querySelector('#prev-month').addEventListener('click', function() {
        currentMonth--;
        if (currentMonth < 0) {
          currentMonth = 11;
          currentYear--;
        }
        el.querySelector('#cal-month').textContent = currentYear + '년 ' + (currentMonth + 1) + '월';
        el.querySelector('#full-calendar').innerHTML = buildCalendar(currentYear, currentMonth, today);
      });

      el.querySelector('#next-month').addEventListener('click', function() {
        currentMonth++;
        if (currentMonth > 11) {
          currentMonth = 0;
          currentYear++;
        }
        el.querySelector('#cal-month').textContent = currentYear + '년 ' + (currentMonth + 1) + '월';
        el.querySelector('#full-calendar').innerHTML = buildCalendar(currentYear, currentMonth, today);
      });

      function addCalendarEvents() {
        UI.on(root, '[data-date]', 'click', function(e, cell) {
          var date = cell.getAttribute('data-date');
          document.querySelectorAll('[data-date]').forEach(function(c) {
            c.classList.remove('selected');
          });
          cell.classList.add('selected');
          renderSelectedTasks(date);
        });
      }
      addCalendarEvents();
    }

    /**
     * 달력에서 고른 날짜의 일정을 오른쪽 칸에 정리합니다.
     * 달력에 찍힌 점(숙제 마감·도서 반납·수업 예정)과 같은 내용을 글로 풀어 줍니다.
     */
    function renderSelectedTasks(dateStr) {
      var d = U.parseYmd(dateStr);
      var label = d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';

      var hw = Store.homeworks({ open: true }).filter(function (h) { return h.dueDate === dateStr; });
      var loans = Store.loans({ open: true }).filter(function (l) { return l.dueDate === dateStr; });
      var overview = Store.dayOverview(dateStr);
      // 상담 팔로우업 — 오늘 칸에는 날짜가 지난 것까지 함께 보여 줍니다
      var follows = Store.counsels({ pending: true }).filter(function (c) {
        return dateStr === today ? c.followUpDate <= dateStr : c.followUpDate === dateStr;
      });

      var html = '<div class="section-title">' + U.esc(label) + ' (' + U.dayOf(dateStr) + ')</div>';
      var any = false;

      if (overview.expected.length) {
        any = true;
        html += '<div class="cal-item"><i class="dot cls"></i>' +
          '<div><b>수업 ' + overview.expected.length + '명</b>' +
          '<span>' + U.esc(overview.expected.slice(0, 4).map(function (s) { return s.name; }).join(', ')) +
          (overview.expected.length > 4 ? ' 외 ' + (overview.expected.length - 4) + '명' : '') + '</span></div></div>';
      }
      hw.forEach(function (h) {
        any = true;
        var pr = Store.homeworkProgress(h.id);
        html += '<div class="cal-item"><i class="dot hw"></i>' +
          '<div><b>숙제 마감 · ' + U.esc(h.title) + '</b>' +
          '<span>제출 ' + pr.done + '/' + pr.total + '명</span></div></div>';
      });
      loans.forEach(function (l) {
        any = true;
        var b = Store.book(l.bookId), st = Store.student(l.studentId);
        html += '<div class="cal-item"><i class="dot lib"></i>' +
          '<div><b>도서 반납 · ' + U.esc(st ? st.name : '') + '</b>' +
          '<span>' + U.esc(b ? b.title : '(삭제된 책)') + '</span></div></div>';
      });

      follows.forEach(function (c) {
        any = true;
        var st = Store.student(c.studentId);
        html += '<a class="cal-item" href="#/grades?tab=counsel&student=' + encodeURIComponent(c.studentId) + '"><i class="dot csl"></i>' +
          '<div><b>상담 팔로우업 · ' + U.esc(st ? st.name : '') +
          (c.followUpDate < dateStr ? ' (' + U.dayDiff(c.followUpDate, dateStr) + '일 지남)' : '') + '</b>' +
          '<span>' + U.esc(c.topic || '') + (c.plan ? ' · ' + U.esc(c.plan.slice(0, 40)) : '') + '</span></div></a>';
      });

      if (!any) html += '<div class="empty-day">이 날은 예정된 일정이 없습니다.</div>';

      el.querySelector('#selected-tasks').innerHTML = html;
    }

    /** 오늘부터 7일 안에 걸린 숙제 마감·도서 반납·상담 확인·기한 있는 할 일을 모읍니다. */
    function renderUpcomingTasks() {
      var until = U.ymd(new Date(todayDate.getTime() + 7 * 86400000));
      var rows = [];

      Store.homeworks({ open: true }).forEach(function (h) {
        if (h.dueDate && h.dueDate >= today && h.dueDate <= until) {
          rows.push({ date: h.dueDate, text: '숙제 마감 · ' + h.title });
        }
      });
      Store.loans({ open: true }).forEach(function (l) {
        if (l.dueDate && l.dueDate >= today && l.dueDate <= until) {
          var st = Store.student(l.studentId);
          rows.push({ date: l.dueDate, text: '도서 반납 · ' + (st ? st.name : '') });
        }
      });
      Store.counsels({ pending: true }).forEach(function (c) {
        if (c.followUpDate >= today && c.followUpDate <= until) {
          var cs = Store.student(c.studentId);
          rows.push({ date: c.followUpDate, text: '상담 팔로우업 · ' + (cs ? cs.name : '') });
        }
      });
      Store.tasks().forEach(function (t) {
        if (!t.done && t.due && t.due >= today && t.due <= until) rows.push({ date: t.due, text: '할 일 · ' + t.text });
      });
      rows.sort(function (a, b) { return a.date < b.date ? -1 : 1; });

      var list = el.querySelector('#upcoming-tasks');
      list.innerHTML = rows.length
        ? rows.slice(0, 5).map(function (r) {
            return '<div class="cal-task"><b>' + U.esc(U.shortDate(r.date)) + '</b> ' + U.esc(r.text) + '</div>';
          }).join('') + (rows.length > 5 ? '<div class="cal-task empty">외 ' + (rows.length - 5) + '건</div>' : '')
        : '<div class="cal-task empty">앞으로 7일 안에 예정된 일정이 없습니다.</div>';
    }
  }

  return { title: title, sub: sub, render: render, resetTab: function () { tab = 'today'; } };
})();
