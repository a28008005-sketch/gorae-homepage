/* ===== 학생 명부 ===== */
window.Views = window.Views || {};
Views.students = (function () {

  var filter = { q: '', status: '', grade: '', day: '', classId: '' };

  function title() { return '학생 명부'; }
  function sub() {
    var all = Store.students();
    return ['등록생', '일반회원', '대기생'].map(function (v) {
      return Store.statusLabel(v) + ' ' + all.filter(function (s) { return s.status === v; }).length + '명';
    }).join(' · ') + ' · 전체 ' + all.length + '명';
  }

  /* ---------- 목록 ---------- */
  function matches(s) {
    if (filter.status && s.status !== filter.status) return false;
    if (filter.grade && s.grade !== filter.grade) return false;
    if (filter.classId) {
      if (filter.classId === '__none__') { if (s.classId) return false; }
      else if (s.classId !== filter.classId) return false;
    }
    if (filter.day && Store.scheduleOf(s).days.indexOf(filter.day) < 0) return false;
    if (filter.q) {
      var hay = [s.name, s.grade, s.phone, s.parentPhone, s.parentEmail, s.note].join(' ').toLowerCase();
      if (hay.indexOf(filter.q.toLowerCase()) < 0) return false;
    }
    return true;
  }

  function rows() {
    var list = Store.students().filter(matches);
    if (!list.length) return '<tr><td colspan="8">' + UI.emptyBox('조건에 맞는 학생이 없습니다.', 'search') + '</td></tr>';
    var today = U.ymd();
    return list.map(function (s) {
      var rec = Store.attendanceFor(s.id, today);
      var sum = Store.summarize(s.id, U.ym(new Date()) + '-01', today);
      var sc = Store.scheduleOf(s);
    var voc = Store.vocabSummary(s.id, U.daysAgo(29), U.ymd());
    var subs = Store.submissions({ studentId: s.id });
    var subDone = subs.filter(function (x) { return x.status !== '미제출'; }).length;
    var myLoans = Store.loans({ studentId: s.id });
    var myOpen = myLoans.filter(function (l) { return !l.returnDate; });
      return '<tr class="clickable" data-open="' + s.id + '">' +
        '<td class="nm">' + U.esc(s.name) + '</td>' +
        '<td>' + U.esc(s.grade || '-') + '</td>' +
        '<td>' + (sc.className
            ? '<span class="klass-dot" style="background:' + U.esc(sc.color) + '"></span>' + U.esc(sc.className)
            : '<span style="color:#b3c1cd">미배정</span>') + '</td>' +
        '<td>' + U.esc(sc.days.join('·') || '-') + (sc.time ? ' <span class="tag gray">' + U.esc(sc.time) + '</span>' : '') + '</td>' +
        '<td>' + UI.statusTag(s.status) + '</td>' +
        '<td>' + UI.attTag(rec) + '</td>' +
        '<td class="num">' + (sum.total ? sum.rate + '%' : '-') + '</td>' +
        '<td>' + U.esc(U.phone(s.parentPhone) || '-') + '</td>' +
      '</tr>';
    }).join('');
  }

  function statusOptions() {
    return Store.STATUS.map(function (v) { return { value: v, label: Store.statusLabel(v) }; });
  }

  /* ---------- 등록 / 수정 폼 ---------- */
  function form(s) {
    s = s || {};
    var ac = Store.get().academy;
    return '<div class="form-grid">' +
      '<label class="fld">학생 이름 *<input type="text" id="f-name" value="' + U.esc(s.name || '') + '" placeholder="홍길동"></label>' +
      '<label class="fld">학년<select id="f-grade">' + UI.options(Store.GRADES, s.grade, '선택 안 함') + '</select></label>' +
      '<label class="fld">회원 분류<select id="f-status">' + UI.options(statusOptions(), s.status || '등록생') + '</select></label>' +
      '<label class="fld">반<select id="f-class"><option value="">반 미배정</option>' +
        Store.classes().map(function (c) {
          return '<option value="' + c.id + '"' + (s.classId === c.id ? ' selected' : '') + '>' +
            U.esc(c.name) + (c.days && c.days.length ? ' (' + U.esc(c.days.join('')) + (c.time ? ' ' + U.esc(c.time) : '') + ')' : '') +
            '</option>';
        }).join('') + '</select></label>' +
      '<label class="fld full" id="own-sched">개인 수업 요일 <span style="font-weight:400">(반에 넣으면 반 시간표를 따릅니다)</span>' +
        '<div class="chips" id="f-days">' + Store.WEEKDAYS.map(function (d) {
          var on = (s.days || []).indexOf(d) >= 0;
          return '<button type="button" class="chip' + (on ? ' on blue' : '') + '" data-day="' + d + '">' + d + '</button>';
        }).join('') + '</div></label>' +
      '<label class="fld">개인 수업 시간<select id="f-time">' + UI.options(ac.times, s.time, '선택 안 함') + '</select></label>' +
      '<label class="fld">학생 연락처<input type="tel" id="f-phone" value="' + U.esc(s.phone || '') + '" placeholder="010-0000-0000"></label>' +
      '<label class="fld">학부모 연락처<input type="tel" id="f-pphone" value="' + U.esc(s.parentPhone || '') + '" placeholder="010-0000-0000"></label>' +
      '<label class="fld">학부모 이메일<input type="email" id="f-pmail" value="' + U.esc(s.parentEmail || '') + '" placeholder="parent@email.com"></label>' +
      '<label class="fld">월 수강료 <span style="font-weight:400">(비우면 기본값 ' + U.num(ac.defaultFee) + '원)</span>' +
        '<input type="number" id="f-fee" step="1000" value="' + (s.fee === undefined || s.fee === '' ? '' : U.esc(s.fee)) + '" placeholder="' + U.num(ac.defaultFee) + '"></label>' +
      '<label class="fld">납부일 <span style="font-weight:400">(매월)</span>' +
        '<input type="number" id="f-bday" min="1" max="31" value="' + (s.billingDay || '') + '" placeholder="' + U.esc(ac.billingDay) + '"></label>' +
      '<label class="fld">권장 도서 레벨 <span style="font-weight:400">(대여 때 책 레벨과 비교)</span><select id="f-rlv"><option value="">정하지 않음</option>' +
        [1, 2, 3, 4, 5].map(function (n) {
          return '<option value="' + n + '"' + (+s.readLevel === n ? ' selected' : '') + '>Lv' + n + ' · ' + Worksheet.LEVELS[n].name + '</option>';
        }).join('') + '</select></label>' +
      '<label class="fld">레벨 메모<input type="text" id="f-rlvnote" value="' + U.esc(s.readLevelNote || '') + '" placeholder="예: AR 1.5 ~ 2.2 권장"></label>' +
      '<label class="fld full">특이사항<textarea id="f-note" placeholder="알레르기, 등하원 방법, 성향 등">' + U.esc(s.note || '') + '</textarea></label>' +
    '</div>';
  }

  function openForm(id) {
    var s = id ? Store.student(id) : null;
    UI.modal({
      title: s ? U.esc(s.name) + ' 정보 수정' : '학생 등록',
      body: form(s),
      footer: (s ? '<button class="btn danger" id="f-del">삭제</button><div class="sp"></div>' : '') +
        '<button class="btn" data-close>취소</button><button class="btn primary" id="f-save">저장</button>',
      onMount: function (w) {
        var days = (s && s.days ? s.days.slice() : []);
        UI.on(w, '[data-day]', 'click', function (e, btn) {
          var d = btn.getAttribute('data-day');
          var i = days.indexOf(d);
          if (i >= 0) { days.splice(i, 1); btn.classList.remove('on', 'blue'); }
          else { days.push(d); btn.classList.add('on', 'blue'); }
        });

        w.querySelector('#f-save').addEventListener('click', function () {
          var name = w.querySelector('#f-name').value.trim();
          if (!name) { UI.toast('학생 이름을 입력해 주세요.', true); return; }
          Store.saveStudent({
            id: s ? s.id : null,
            name: name,
            grade: w.querySelector('#f-grade').value,
            status: w.querySelector('#f-status').value,
            classId: w.querySelector('#f-class').value,
            days: days,
            time: w.querySelector('#f-time').value,
            phone: w.querySelector('#f-phone').value.trim(),
            parentPhone: w.querySelector('#f-pphone').value.trim(),
            parentEmail: w.querySelector('#f-pmail').value.trim(),
            fee: w.querySelector('#f-fee').value === '' ? '' : Number(w.querySelector('#f-fee').value),
            billingDay: w.querySelector('#f-bday').value === '' ? '' : Number(w.querySelector('#f-bday').value),
            readLevel: w.querySelector('#f-rlv').value,
            readLevelNote: w.querySelector('#f-rlvnote').value.trim(),
            note: w.querySelector('#f-note').value.trim()
          });
          UI.close();
          UI.toast(s ? '수정했습니다.' : name + ' 학생을 등록했습니다.');
          App.rerender();
        });

        if (s) {
          w.querySelector('#f-del').addEventListener('click', function () {
            UI.close();
            UI.confirm(
              '<b>' + U.esc(s.name) + '</b> 학생을 삭제할까요?<br>' +
              '<span style="color:#6b7b8a;font-size:13px">출결 · 수강료 · 메모 기록이 모두 함께 삭제되며 되돌릴 수 없습니다.<br>' +
              '기록을 남기려면 대신 회원 분류를 <b>퇴원생</b>으로 바꿔 주세요.</span>',
              function () {
                Store.deleteStudent(s.id);
                UI.toast('삭제했습니다.');
                App.rerender();
              }, { danger: true, yes: '완전 삭제', title: '학생 삭제' }
            );
          });
        }
      }
    });
  }

  /* ---------- 상세 ---------- */
  /** 학생 상세의 '성적 · 상담' 칸 — 최근 시험 3건, 최근 상담 3건, 기다리는 팔로우업 */
  function counselSection(s) {
    var gs = Store.grades({ studentId: s.id });
    var cs = Store.counsels({ studentId: s.id });
    var due = cs.filter(Store.isFollowUpPending);
    var sid = encodeURIComponent(s.id);
    return '<div class="section-title">성적 · 상담</div>' +
      '<div class="grid g-2" style="gap:14px">' +
        '<div><div class="hint" style="margin-bottom:6px">최근 시험 · 전체 ' + gs.length + '건 ' +
          '<a href="#" data-goto="#/grades?tab=records&student=' + sid + '">모두 보기 →</a></div>' +
          (gs.length ? gs.slice(0, 3).map(function (g) {
            return '<div class="memo-item"><span class="dt">' + U.esc(String(g.registeredAt || '').slice(5, 10) || '-') + '</span>' +
              '<div class="txt">' + U.esc(g.exam) + (g.score ? ' · <b>' + U.esc(g.score) + '</b>' : '') + '</div></div>';
          }).join('') : '<div class="hint">가져온 시험 기록이 없습니다.</div>') +
        '</div>' +
        '<div><div class="hint" style="margin-bottom:6px">최근 상담 · 전체 ' + cs.length + '건 ' +
          '<a href="#" data-goto="#/grades?tab=counsel&student=' + sid + '">상담 이력 →</a></div>' +
          (due.length ? '<div style="margin-bottom:6px"><span class="tag warn">팔로우업 대기 ' + due.length + '건 · 다음 ' +
            U.esc(U.shortDate(due.map(function (c) { return c.followUpDate; }).sort()[0])) + '</span></div>' : '') +
          (cs.length ? cs.slice(0, 3).map(function (c) {
            return '<div class="memo-item"><span class="dt">' + U.shortDate(c.date) + '</span>' +
              '<div class="txt">' + (c.topic ? '<span class="tag mint">' + U.esc(c.topic) + '</span> ' : '') +
              U.esc(String(c.content || '').slice(0, 50)) + '</div></div>';
          }).join('') : '<div class="hint">상담 기록이 없습니다.</div>') +
        '</div>' +
      '</div>';
  }

  function openDetail(id) {
    var s = Store.student(id);
    if (!s) return;
    var monthStart = U.ym(new Date()) + '-01';
    var sum = Store.summarize(s.id, monthStart, U.ymd());
    var recent = Store.attendanceRange(s.id, U.daysAgo(30), U.ymd()).slice(-10).reverse();
    var memos = Store.memos(s.id).slice(0, 5);
    var pay = Store.paymentHistory(s.id);
    var sc = Store.scheduleOf(s);
    var voc = Store.vocabSummary(s.id, U.daysAgo(29), U.ymd());
    var subs = Store.submissions({ studentId: s.id });
    var subDone = subs.filter(function (x) { return x.status !== '미제출'; }).length;
    var myLoans = Store.loans({ studentId: s.id });
    var myOpen = myLoans.filter(function (l) { return !l.returnDate; });

    var body =
      '<div class="grid g-2" style="gap:18px">' +
        '<div><dl class="kv">' +
          '<dt>학년</dt><dd>' + U.esc(s.grade || '-') + '</dd>' +
          '<dt>반</dt><dd>' + (sc.className
              ? '<span class="klass-dot" style="background:' + U.esc(sc.color) + '"></span>' + U.esc(sc.className)
              : '미배정') + '</dd>' +
          '<dt>수업</dt><dd>' + U.esc(sc.days.join('·') || '-') + (sc.time ? ' / ' + U.esc(sc.time) : '') + '</dd>' +
          '<dt>회원 분류</dt><dd>' + UI.statusTag(s.status) + '</dd>' +
          '<dt>학생 연락처</dt><dd>' + U.esc(U.phone(s.phone) || '-') + '</dd>' +
          '<dt>학부모</dt><dd>' + U.esc(U.phone(s.parentPhone) || '-') + '</dd>' +
          '<dt>이메일</dt><dd>' + U.esc(s.parentEmail || '-') + '</dd>' +
          '<dt>월 수강료</dt><dd>' + U.won(Store.feeOf(s)) + ' · 매월 ' +
            (s.billingDay || Store.get().academy.billingDay) + '일</dd>' +
          '<dt>특이사항</dt><dd>' + (s.note ? U.esc(s.note) : '-') + '</dd>' +
        '</dl></div>' +
        '<div>' +
          '<div class="section-title" style="margin-top:0">이번 달 요약</div>' +
          '<div class="report-stats" style="grid-template-columns:repeat(2,1fr)">' +
            '<div class="report-stat"><div class="v">' + sum.rate + '%</div><div class="l">출석률</div></div>' +
            '<div class="report-stat"><div class="v">' + sum.present + '/' + sum.total + '</div><div class="l">출석 / 수업</div></div>' +
            '<div class="report-stat"><div class="v">' + sum.homework + '</div><div class="l">숙제 완료</div></div>' +
            '<div class="report-stat"><div class="v">' + sum.attitudeIssues + '</div><div class="l">태도 주의</div></div>' +
            '<div class="report-stat"><div class="v">' + (voc.total ? voc.accuracy + '%' : '-') + '</div><div class="l">단어 정답률</div></div>' +
            '<div class="report-stat"><div class="v">' + subDone + '/' + subs.length + '</div><div class="l">숙제 제출</div></div>' +
          '</div>' +
          '<div class="hint" style="margin-top:8px">지각 ' + sum.flags['지각'] + ' · 외출 ' + sum.flags['외출'] + ' · 조퇴 ' + sum.flags['조퇴'] + '</div>' +
        '</div>' +
      '</div>' +

      Views.leveltest.studentSection(s.id) +

      '<div class="section-title">최근 출결 (30일)</div>' +
      (recent.length ? '<div class="table-wrap"><table class="tbl" style="min-width:auto">' +
        '<thead><tr><th>날짜</th><th>출결</th><th>수업 태도</th><th>플래너</th><th>계획실천</th><th>숙제</th><th>비고</th></tr></thead><tbody>' +
        recent.map(function (r) {
          var att = r.attitude || [];
          return '<tr><td>' + U.shortDate(r.date) + '</td><td>' + UI.attTag(r) + '</td>' +
            '<td>' + (att.length
              ? '<span class="tag ' + (att.some(Store.isIssue) ? 'warn' : 'ok') + '">' + U.esc(att.join(' ')) + '</span>'
              : '–') + '</td>' +
            '<td>' + (r.planner ? '○' : '–') + '</td><td>' + (r.planDone ? '○' : '–') + '</td>' +
            '<td>' + (r.homework ? '○' : '–') + '</td><td>' +
              (r.status === '결석' && r.absentReason ? '<span class="tag bad">사유: ' + U.esc(r.absentReason) + '</span> ' : '') +
              U.esc(r.note || '') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div class="hint">기록이 없습니다.</div>') +

      '<div class="section-title">단어 학습 · 숙제 · 도서</div>' +
      '<div class="grid g-3" style="gap:12px">' +
        '<div><div class="hint" style="margin-bottom:6px">최근 30일 단어 학습</div>' +
          (voc.sessions
            ? '<b style="font-size:15px">' + voc.accuracy + '%</b> <span class="hint">' +
              voc.sessions + '회 · ' + U.num(voc.total) + '단어 · ' + voc.minutes + '분</span>'
            : '<span class="hint">기록 없음</span>') + '</div>' +
        '<div><div class="hint" style="margin-bottom:6px">숙제</div>' +
          (subs.length
            ? '<b style="font-size:15px">' + U.pct(subDone, subs.length) + '%</b> <span class="hint">' +
              subDone + '/' + subs.length + '건 제출</span>'
            : '<span class="hint">받은 숙제 없음</span>') + '</div>' +
        '<div><div class="hint" style="margin-bottom:6px">도서' +
            (Worksheet.LEVELS[+s.readLevel] ? ' · 권장 Lv' + s.readLevel : '') + '</div>' +
          '<b style="font-size:15px">' + myLoans.length + '권</b> <span class="hint">누적 대출' +
          (myOpen.length ? ' · 대출 중 ' + myOpen.length + '권' : '') +
          (myLoans.length ? ' · 북리포트 ' + Store.readingOf(s.id).rate + '%' : '') + '</span></div>' +
      '</div>' +
      (myOpen.length
        ? '<div class="chips" style="margin-top:10px">' + myOpen.map(function (l) {
            var b = Store.book(l.bookId);
            var late = l.dueDate && l.dueDate < U.ymd();
            return '<span class="chip static' + (late ? ' on bad' : '') + '">' +
              U.esc(b ? b.title : '(삭제된 책)') + ' · ~' + U.esc(l.dueDate || '') + '</span>';
          }).join('') + '</div>'
        : '') +

      '<div class="section-title">수강료 납부 이력</div>' +
      (pay.list.length
        ? '<div class="row" style="gap:6px;margin-bottom:8px">' +
            '<span class="tag blue">누적 청구 ' + U.won(pay.billed) + '</span>' +
            '<span class="tag ok">수납 ' + U.won(pay.collected) + '</span>' +
            (pay.outstanding > 0 ? '<span class="tag bad">미수납 ' + U.won(pay.outstanding) + '</span>' : '') +
          '</div>' +
          '<div class="table-wrap"><table class="tbl" style="min-width:auto">' +
          '<thead><tr><th>청구월</th><th class="num">청구액</th><th class="num">납부액</th><th>상태</th><th>납부일</th></tr></thead><tbody>' +
          pay.list.slice(0, 8).map(function (p) {
            var st = Store.paymentStatus(p);
            return '<tr><td>' + U.humanMonth(p.month) + '</td>' +
              '<td class="num">' + U.num(p.amount) + '</td>' +
              '<td class="num">' + U.num(p.paidAmount || 0) + '</td>' +
              '<td><span class="tag ' + st.tag + '">' + U.esc(st.label) + '</span></td>' +
              '<td>' + U.esc(p.paidDate || '-') + '</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '<div class="hint">청구 기록이 없습니다. 수강료 납부 화면에서 청구서를 생성해 주세요.</div>') +

      counselSection(s) +

      '<div class="section-title">메모</div>' +
      '<div class="row" style="margin-bottom:8px">' +
        '<input type="text" id="d-memo" placeholder="짧은 학습 메모 (상담은 [상담 기록]으로 남겨 주세요)" style="flex:1">' +
        '<button class="btn" id="d-memo-add">추가</button></div>' +
      '<div id="d-memo-list">' +
        (memos.length ? memos.map(function (m) {
          return '<div class="memo-item"><span class="dt">' + U.shortDate(m.date) + '</span>' +
            '<div class="txt">' + U.esc(m.text) + '</div>' +
            '<button class="x-btn" data-memo-del="' + m.id + '">&times;</button></div>';
        }).join('') : '<div class="hint">메모가 없습니다.</div>') +
      '</div>';

    UI.modal({
      title: s.name, wide: true, body: body,
      footer: '<button class="btn" id="d-share">학부모 리포트 →</button>' +
              '<button class="btn" id="d-counsel">상담 기록</button>' +
              '<div class="sp"></div>' +
              '<button class="btn" data-close>닫기</button>' +
              '<button class="btn primary" id="d-edit">정보 수정</button>',
      onMount: function (w) {
        w.querySelector('#d-edit').addEventListener('click', function () { UI.close(); openForm(s.id); });
        w.querySelector('#d-share').addEventListener('click', function () {
          UI.close();
          location.hash = '#/grades?tab=report&student=' + encodeURIComponent(s.id);
        });
        w.querySelector('#d-counsel').addEventListener('click', function () {
          UI.close();
          Views.grades.openCounselForm({ studentId: s.id });
        });
        Views.leveltest.bind(w);
        UI.on(w, '[data-goto]', 'click', function (e, a) {
          e.preventDefault();
          UI.close();
          location.hash = a.getAttribute('data-goto');
        });
        function addMemo() {
          var input = w.querySelector('#d-memo');
          var t = input.value.trim();
          if (!t) return;
          Store.addMemo({ studentId: s.id, text: t });
          UI.close(); openDetail(s.id);
        }
        w.querySelector('#d-memo-add').addEventListener('click', addMemo);
        w.querySelector('#d-memo').addEventListener('keydown', function (e) { if (e.key === 'Enter') addMemo(); });
        UI.on(w, '[data-memo-del]', 'click', function (e, btn) {
          Store.deleteMemo(btn.getAttribute('data-memo-del'));
          UI.close(); openDetail(s.id);
        });
      }
    });
  }

  /* ---------- 렌더 ---------- */
  function render(el) {
    el.innerHTML = Views.leveltest.pendingCard() +
      '<div class="card">' +
        '<div class="card-h">' +
          '<h2>학생 목록</h2><div class="sp"></div>' +
          '<button class="btn" id="csv">CSV 내보내기</button>' +
          '<button class="btn primary" id="add">+ 학생 등록</button>' +
        '</div>' +
        '<div class="card-b" style="padding-bottom:8px">' +
          '<div class="row">' +
            '<input type="search" id="q" placeholder="이름 · 연락처 · 특이사항 검색" value="' + U.esc(filter.q) + '" style="flex:1;min-width:180px">' +
            '<select id="f-st" style="width:120px">' + UI.options(statusOptions(), filter.status, '전체 회원') + '</select>' +
            '<select id="f-gr" style="width:120px">' + UI.options(Store.GRADES, filter.grade, '전체 학년') + '</select>' +
            '<select id="f-cl" style="width:140px">' +
              UI.options(Store.classes().map(function (c) { return { value: c.id, label: c.name }; })
                .concat([{ value: '__none__', label: '반 미배정' }]), filter.classId, '전체 반') + '</select>' +
            '<select id="f-dy" style="width:110px">' + UI.options(Store.WEEKDAYS, filter.day, '전체 요일') + '</select>' +
          '</div>' +
        '</div>' +
        '<div class="table-wrap"><table class="tbl">' +
          '<thead><tr><th>이름</th><th>학년</th><th>반</th><th>수업</th><th>분류</th><th>오늘 출결</th><th>이달 출석률</th><th>학부모 연락처</th></tr></thead>' +
          '<tbody id="rows">' + rows() + '</tbody>' +
        '</table></div>' +
      '</div>';

    Views.leveltest.bind(el);
    el.querySelector('#add').addEventListener('click', function () { openForm(null); });
    UI.on(el, '[data-open]', 'click', function (e, tr) { openDetail(tr.getAttribute('data-open')); });

    function refresh() { el.querySelector('#rows').innerHTML = rows(); }
    el.querySelector('#q').addEventListener('input', function (e) { filter.q = e.target.value; refresh(); });
    el.querySelector('#f-st').addEventListener('change', function (e) { filter.status = e.target.value; refresh(); });
    el.querySelector('#f-gr').addEventListener('change', function (e) { filter.grade = e.target.value; refresh(); });
    el.querySelector('#f-cl').addEventListener('change', function (e) { filter.classId = e.target.value; refresh(); });
    el.querySelector('#f-dy').addEventListener('change', function (e) { filter.day = e.target.value; refresh(); });

    el.querySelector('#csv').addEventListener('click', function () {
      var head = ['이름', '학년', '반', '요일', '시간', '회원분류', '학생연락처', '학부모연락처',
                  '학부모이메일', '월수강료', '납부일', '특이사항'];
      var body = Store.students().filter(matches).map(function (s) {
        var sc = Store.scheduleOf(s);
    var voc = Store.vocabSummary(s.id, U.daysAgo(29), U.ymd());
    var subs = Store.submissions({ studentId: s.id });
    var subDone = subs.filter(function (x) { return x.status !== '미제출'; }).length;
    var myLoans = Store.loans({ studentId: s.id });
    var myOpen = myLoans.filter(function (l) { return !l.returnDate; });
        return [s.name, s.grade, sc.className, sc.days.join('·'), sc.time, Store.statusLabel(s.status),
                s.phone, s.parentPhone, s.parentEmail,
                Store.feeOf(s), s.billingDay || Store.get().academy.billingDay, s.note];
      });
      U.download('고래영어_학생명부_' + U.ymd() + '.csv', U.toCsv([head].concat(body)), 'text/csv');
      UI.toast('CSV 파일을 내려받았습니다.');
    });
  }

  return { title: title, sub: sub, render: render, openDetail: openDetail };
})();
