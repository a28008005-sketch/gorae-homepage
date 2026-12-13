/* ===== 슈퍼노바 (중등 리딩·신택스·그래머) — 원장님·선생님 화면 =====
 * 1) 운영   : 반마다 수업 방식(A/B/C)을 고르고, 단체 진도 교재는 이번 유닛과 마감일을 정합니다.
 * 2) 진도   : 학생별로 세 교재가 어디까지 왔는지, 최근 점수와 멈춘 학생을 봅니다.
 * 3) 결과 확인 : 학생이 태블릿에서 푼 결과를 시간 날 때 확인하고, 필요하면 '다시 풀기'를 보냅니다.
 * 4) 수업 화면 : 단체 수업 때 전자칠판에 한 문장씩 띄웁니다.
 * 5) 자료   : 교재 자료 파일을 불러옵니다. (처음 한 번)
 */
window.Views = window.Views || {};
Views.supernova = (function () {

  var tab = 'plan', classFilter = '', onlyUnchecked = true;
  var TABS = [['plan', '운영 · 배정'], ['progress', '학생 진도'], ['review', '결과 확인'], ['teach', '수업 화면'], ['data', '자료']];

  function title() { return '슈퍼노바'; }
  function sub() {
    if (!SN.hasContent()) return '먼저 [자료] 탭에서 교재 자료 파일을 불러와 주세요';
    var n = Store.snWorks().filter(function (w) { return !w.checked; }).length;
    return '중등 리딩 · 신택스 · 그래머 — 확인 안 한 결과 ' + n + '건';
  }

  function esc(s) { return U.esc(s); }
  function classOptions(sel, withAll) {
    return (withAll ? '<option value="">전체 반</option>' : '') + Store.classes().map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
  }
  function unitOptions(book, sel) {
    var n = SN.unitCount(book), out = '<option value="">정하지 않음</option>';
    for (var u = 1; u <= n; u++) out += '<option value="' + u + '"' + (+sel === u ? ' selected' : '') + '>' + esc(SN.unitLabel(book, u)) + '</option>';
    return out;
  }
  function ago(iso) {
    if (!iso) return '-';
    var d = U.dayDiff(iso.slice(0, 10), U.ymd());
    return d <= 0 ? '오늘' : d + '일 전';
  }

  /* ---------- 1. 운영 · 배정 ---------- */
  function planView() {
    var cs = Store.classes();
    if (!cs.length) return UI.emptyBox('[반 · 시간표]에서 반을 먼저 만들어 주세요.');
    return '<div class="card" style="margin-bottom:14px"><div class="card-b sn-mode">' +
      Object.keys(SN.MODES).map(function (k) { return '<div><b>' + esc(SN.MODES[k].name) + '</b> — ' + esc(SN.MODES[k].desc) + '</div>'; }).join('') +
      '<div class="hint">개별 진도 교재는 학생이 한 유닛의 활동을 모두 마치면 다음 유닛이 자동으로 열립니다. 단체 진도 교재는 아래에서 이번 유닛을 정해 주세요.</div></div></div>' +
      cs.map(function (c) {
        var p = SN.classPlan(c.id), m = SN.MODES[p.mode] ? p.mode : 'A', n = Store.studentsInClass(c.id).length;
        return '<div class="card" style="margin-bottom:12px;border-left:5px solid ' + esc(c.color || '#215a86') + '"><div class="card-b">' +
          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:10px"><b style="font-size:16px">' + esc(c.name) + '</b><span class="hint">' + n + '명</span>' +
          '<select data-mode="' + c.id + '" style="margin-left:auto">' + Object.keys(SN.MODES).map(function (k) {
            return '<option value="' + k + '"' + (k === m ? ' selected' : '') + '>' + esc(SN.MODES[k].name) + '</option>';
          }).join('') + '</select></div>' +
          SN.BOOK_ORDER.map(function (b) {
            var who = SN.MODES[m].who[b], a = (p.assign || {})[b] || {};
            if (who !== 'class') return '<div class="hint" style="margin:6px 0"><b style="color:' + SN.BOOKS[b].color + '">' + SN.BOOKS[b].name + '</b> · 학생별 개별 진도 ([학생 진도] 탭에서 시작 유닛을 바꿀 수 있어요)</div>';
            var done = 0;
            if (a.unit) Store.studentsInClass(c.id).forEach(function (s) { if (SN.unitState(s.id, b, a.unit).complete) done++; });
            return '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0">' +
              '<b style="color:' + SN.BOOKS[b].color + ';min-width:56px">' + SN.BOOKS[b].name + '</b>' +
              '<select data-unit="' + c.id + '|' + b + '" style="max-width:340px">' + unitOptions(b, a.unit) + '</select>' +
              '<label class="hint">마감 <input type="date" data-due="' + c.id + '|' + b + '" value="' + esc(a.due || '') + '"></label>' +
              (a.unit ? '<span class="tag ' + (done === n && n ? 'ok' : 'gray') + '">완료 ' + done + '/' + n + '</span>' +
                '<button class="btn sm" data-next="' + c.id + '|' + b + '">다음 유닛으로 ▶</button>' : '') +
            '</div>';
          }).join('') +
        '</div></div>';
      }).join('');
  }
  function setAssign(classId, book, patch) {
    var p = SN.classPlan(classId);
    p.assign = p.assign || {};
    p.assign[book] = Object.assign({}, p.assign[book] || {}, patch);
    if (patch.unit) p.assign[book].at = U.ymd();
    Store.saveSnPlan(p);
  }

  /* ---------- 2. 학생 진도 ---------- */
  function progressView() {
    var list = classFilter ? Store.studentsInClass(classFilter) : Store.students({ active: true });
    var head = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><select id="sn-cls">' + classOptions(classFilter, true) + '</select>' +
      '<span class="hint">칸의 숫자는 활동별 최근 점수입니다. 초록 = ' + SN.PASS + '점 이상, 빨강 = 미만, 노랑 = 다시 풀기 보냄, 회색 = 아직 안 함</span></div>';
    if (!list.length) return head + UI.emptyBox('학생이 없습니다.');
    return head + '<div class="card"><div class="card-b" style="overflow-x:auto"><table class="sn-grid"><thead><tr><th>학생</th>' +
      SN.BOOK_ORDER.map(function (b) { return '<th>' + SN.BOOKS[b].name + '</th>'; }).join('') + '<th>마지막 학습</th></tr></thead><tbody>' +
      list.map(function (s) {
        var last = '';
        var cells = SN.BOOK_ORDER.map(function (b) {
          var cur = SN.current(s, b);
          if (!cur) return '<td>-</td>';
          if (!cur.unit) return '<td class="hint">반 진도 미정</td>';
          var st = SN.unitState(s.id, b, cur.unit);
          if (st.lastAt > last) last = st.lastAt;
          return '<td><div><b>' + cur.unit + (b === 'G' ? '단원' : '번') + '</b> <span class="hint">' + esc(SN.unitTitle(b, cur.unit)) + '</span>' +
            (cur.by === 'student' ? ' <button class="btn sm ghost" data-start="' + s.id + '|' + b + '" title="시작 유닛 바꾸기">바꾸기</button>' : '') + '</div>' +
            '<div class="sn-cell">' + st.steps.map(function (x) {
              var w = SN.latest(s.id, b, cur.unit, x);
              var cls = !w ? '' : (w.retry ? 're' : (w.pct >= SN.PASS ? 'ok' : 'low'));
              return '<span class="sn-dot ' + cls + '" title="' + esc(SN.STEPS[x].name) + '">' + esc(SN.STEPS[x].short) + (w ? ' ' + w.pct : '') + '</span>';
            }).join('') + '</div></td>';
        }).join('');
        var all = Store.snWorks({ studentId: s.id })[0];
        var lastAt = all ? all.at : '';
        var stale = !lastAt || U.dayDiff(lastAt.slice(0, 10), U.ymd()) >= 7;
        return '<tr><td><b>' + esc(s.name) + '</b><div class="hint">' + esc((Store.klass(s.classId) || {}).name || '반 없음') + ' · ' + SN.modeOf(s) + '</div></td>' + cells +
          '<td>' + ago(lastAt) + (stale ? '<span class="sn-flag">7일 이상 멈춤</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }
  function editStart(sid, book) {
    var s = Store.student(sid), p = SN.studentPlan(sid), cur = (p.start || {})[book] || 1;
    UI.modal({
      title: s.name + ' · ' + SN.BOOKS[book].name + ' 시작 유닛',
      body: '<p class="hint">이 유닛부터 차례로 진행합니다. 이미 끝낸 유닛은 건너뜁니다.</p><select id="sn-st" style="width:100%">' + unitOptions(book, cur).replace('<option value="">정하지 않음</option>', '') + '</select>',
      footer: '<button class="btn" data-close>취소</button><button class="btn primary" id="sn-st-ok">저장</button>',
      onMount: function (w) {
        w.querySelector('#sn-st-ok').addEventListener('click', function () {
          p.start = p.start || {}; p.start[book] = +w.querySelector('#sn-st').value || 1;
          Store.saveSnPlan(p); UI.close(); UI.toast('저장했습니다'); if (window.App && App.rerender) App.rerender();
        });
      }
    });
  }

  /* ---------- 3. 결과 확인 (팔로우) ---------- */
  function reviewView() {
    var ws = Store.snWorks().filter(function (w) {
      if (onlyUnchecked && w.checked) return false;
      if (classFilter && w.classId !== classFilter) return false;
      return true;
    }).slice(0, 200);
    var head = '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><select id="sn-cls">' + classOptions(classFilter, true) + '</select>' +
      '<label><input type="checkbox" id="sn-only" ' + (onlyUnchecked ? 'checked' : '') + '> 확인 안 한 것만</label>' +
      (ws.length ? '<button class="btn sm" id="sn-checkall">보이는 것 모두 확인</button>' : '') + '</div>';
    if (!ws.length) return head + UI.emptyBox(onlyUnchecked ? '확인할 결과가 없습니다.' : '아직 학생 결과가 없습니다.');
    return head + ws.map(function (w) {
      return '<div class="card" style="margin-bottom:8px"><div class="card-b" style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">' +
        '<div style="min-width:220px;flex:1"><b>' + esc(w.studentName || (Store.student(w.studentId) || {}).name || '') + '</b> · ' +
          '<span style="color:' + SN.BOOKS[w.book].color + '">' + esc(SN.unitLabel(w.book, w.unit)) + '</span> · ' + esc((SN.STEPS[w.step] || {}).name || w.step) +
          '<div class="hint">' + esc(U.shortDate ? U.shortDate(w.at.slice(0, 10)) : w.at.slice(0, 10)) + ' ' + esc(U.hhmm(w.at)) +
          (w.selfOk ? '<span class="sn-flag gray">학생이 ' + w.selfOk + '개를 "같은 뜻"으로 표시</span>' : '') +
          (w.retry ? '<span class="sn-flag">다시 풀기 보냄</span>' : '') + '</div></div>' +
        '<span class="tag ' + (w.pct >= SN.PASS ? 'ok' : 'bad') + '" style="font-size:15px">' + w.pct + '점 (' + w.score + '/' + w.total + ')</span>' +
        (w.wrong && w.wrong.length ? '<button class="btn sm ghost" data-wrong="' + w.id + '">오답 ' + w.wrong.length + '</button>' : '') +
        (w.retry ? '' : '<button class="btn sm" data-retry="' + w.id + '">다시 풀기</button>') +
        (w.checked ? '<span class="tag gray">확인함</span>' : '<button class="btn sm primary" data-check="' + w.id + '">확인</button>') +
      '</div></div>';
    }).join('');
  }
  function showWrong(id) {
    var w = Store.snWork(id);
    UI.modal({ title: (w.studentName || '') + ' · ' + SN.unitLabel(w.book, w.unit) + ' · ' + SN.STEPS[w.step].name, wide: true,
      body: w.wrong.map(function (x) {
        return '<div class="sn-wrong">' + (x.q ? '<div>' + esc(x.q) + '</div>' : '') + '<div class="sn-mine">학생 답: ' + esc(x.given || '(안 씀)') +
          (x.selfOk ? ' <span class="sn-flag gray">학생이 같은 뜻이라고 표시</span>' : '') + '</div><div class="sn-ans">정답: ' + esc(x.answer) + '</div></div>';
      }).join('') });
  }

  /* ---------- 4. 수업 화면 ---------- */
  var tBook = 'R', tUnit = 1;
  function teachView() {
    var gs = tBook === 'G' ? SN.grammarSentences(tUnit) : null;
    var list = gs ? gs.map(function (x) { return x.s; }) : SN.sentences(tUnit);
    return '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">' +
      '<select id="sn-tb">' + SN.BOOK_ORDER.map(function (b) { return '<option value="' + b + '"' + (b === tBook ? ' selected' : '') + '>' + SN.BOOKS[b].name + '</option>'; }).join('') + '</select>' +
      '<select id="sn-tu" style="max-width:380px">' + unitOptions(tBook, tUnit).replace('<option value="">정하지 않음</option>', '') + '</select>' +
      '<button class="btn primary" id="sn-present">한 문장씩 크게 보기</button></div>' +
      (gs ? '<div class="card" style="margin-bottom:10px"><div class="card-b"><b>이 단원의 문법 포인트</b><ol style="margin:6px 0 0">' + SN.content().grammar[tUnit - 1].pts.map(function (x) {
        return '<li>' + esc(x[1]) + (x[0] ? ' <span class="hint">(예문 ' + x[0] + '번)</span>' : '') + '</li>'; }).join('') + '</ol></div></div>' : '') +
      list.map(function (s, i) {
        return '<div class="sn-q"><div class="sn-qe en"><b class="sn-no">' + (i + 1) + '.</b> ' + s.ch.map(esc).join(' <b style="color:#d29b00">/</b> ') + '</div>' +
          '<div class="sn-hint">' + esc(s.ko) + '</div>' +
          (tBook === 'S' && s.ck ? '<div class="sn-hint">직독직해: ' + s.ck.map(esc).join(' / ') + '</div>' : '') + '</div>';
      }).join('');
  }
  function present(list) {
    var i = 0, showK = false, slash = true;
    var el = document.createElement('div'); el.className = 'sn-pres';
    function draw() {
      var s = list[i];
      el.innerHTML = '<div style="display:flex;justify-content:space-between"><b style="color:#F5B700">' + (i + 1) + ' / ' + list.length + '</b><button class="btn" data-x>닫기 (Esc)</button></div>' +
        '<div class="body"><div class="pe">' + (slash ? s.ch.map(esc).join('<i>/</i>') : esc(s.en)) + '</div><div class="pk">' + (showK ? esc(s.ko) : '') + '</div></div>' +
        '<div class="ctl"><button data-p>◀ 이전</button><button class="g" data-k>' + (showK ? '해석 가리기' : '해석 보기') + ' (Space)</button><button data-s>끊어읽기</button><button data-n>다음 ▶</button></div>';
    }
    function key(e) { if (e.key === 'ArrowRight') mv(1); else if (e.key === 'ArrowLeft') mv(-1); else if (e.key === ' ') { e.preventDefault(); showK = !showK; draw(); } else if (e.key === 'Escape') shut(); }
    function mv(d) { i = Math.max(0, Math.min(list.length - 1, i + d)); showK = false; draw(); }
    function shut() { document.removeEventListener('keydown', key); el.remove(); }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) shut(); else if (b.hasAttribute('data-p')) mv(-1); else if (b.hasAttribute('data-n')) mv(1);
      else if (b.hasAttribute('data-k')) { showK = !showK; draw(); } else if (b.hasAttribute('data-s')) { slash = !slash; draw(); }
    });
    document.addEventListener('keydown', key);
    document.body.appendChild(el); draw();
  }

  /* ---------- 5. 자료 ---------- */
  function dataView() {
    var rec = Store.snContent('sn1'), c = SN.content();
    return '<div class="card"><div class="card-b">' +
      (c ? '<p><span class="tag ok">불러옴</span> <b>' + esc(rec.level || 'Supernova 1') + '</b> · 문장 ' + rec.sentences + '개 · 리딩/신택스 ' + SN.unitCount('R') + '지문 · 그래머 ' + SN.unitCount('G') + '단원</p>' +
        '<p class="hint">자료는 학원 계정으로 로그인한 기기끼리만 공유됩니다. 학생용 태블릿도 같은 계정으로 로그인해 두면 자동으로 받습니다.</p>'
        : '<p><span class="tag bad">아직 없음</span> 교재 자료 파일(supernova1-data.json)을 불러와 주세요. 한 번만 하면 됩니다.</p>') +
      '<p><label class="btn primary">자료 파일 불러오기<input type="file" id="sn-file" accept=".json,application/json" hidden></label></p>' +
      (c && c.notes ? '<h4>자료 출처</h4><ul>' + c.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
      '<h4>학생용 화면</h4><p>학원 태블릿·PC에서 <a href="supernova.html" target="_blank" rel="noopener">supernova.html (학생 슈퍼노바 학습) ↗</a> 을 열고, 출결 태블릿처럼 학원 계정으로 한 번 로그인해 두세요. 학생은 출결번호 4자리로 들어갑니다.</p>' +
    '</div></div>';
  }

  /* ---------- 그리기 ---------- */
  function render(el) {
    var body = !SN.hasContent() && tab !== 'data' ? '<div class="card"><div class="card-b">교재 자료가 아직 없습니다. <button class="btn primary" data-tab="data">자료 불러오기로 가기</button></div></div>'
      : tab === 'plan' ? planView() : tab === 'progress' ? progressView() : tab === 'review' ? reviewView() : tab === 'teach' ? teachView() : dataView();
    el.innerHTML = '<div class="sn-root"><div class="sn-tabs">' + TABS.map(function (t) {
      return '<button class="btn ' + (t[0] === tab ? 'primary' : 'ghost') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '<a class="btn ghost" href="supernova.html" target="_blank" rel="noopener" style="margin-left:auto">학생 화면 열기 ↗</a></div>' + body + '</div>';
    bind(el.firstChild, el);
  }
  function rerender(el) { render(el); }

  function bind(root, el) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button,[data-tab]'); if (!b || !root.contains(b)) return;
      var d = b.dataset;
      if (d.tab) { tab = d.tab; rerender(el); return; }
      if (d.next) { var p = d.next.split('|'), a = (SN.classPlan(p[0]).assign || {})[p[1]] || {}; if (a.unit < SN.unitCount(p[1])) { setAssign(p[0], p[1], { unit: a.unit + 1, due: '' }); UI.toast('다음 유닛으로 바꿨습니다'); } rerender(el); return; }
      if (d.start) { var q = d.start.split('|'); editStart(q[0], q[1]); return; }
      if (d.wrong) { showWrong(d.wrong); return; }
      if (d.check) { var w = Store.snWork(d.check); w.checked = true; Store.saveSnWork(w); rerender(el); return; }
      if (d.retry) { var w2 = Store.snWork(d.retry); w2.retry = true; w2.checked = true; Store.saveSnWork(w2); UI.toast('학생 화면에 "다시 풀기"로 표시됩니다'); rerender(el); return; }
      if (b.id === 'sn-checkall') {
        UI.confirm('지금 보이는 결과를 모두 "확인함"으로 바꿀까요?', function () {
          root.querySelectorAll('[data-check]').forEach(function (x) { var w3 = Store.snWork(x.dataset.check); w3.checked = true; Store.saveSnWork(w3); });
          rerender(el);
        }); return;
      }
      if (b.id === 'sn-present') {
        var gs = tBook === 'G' ? SN.grammarSentences(tUnit).map(function (x) { return x.s; }) : SN.sentences(tUnit);
        if (gs.length) present(gs); return;
      }
    });
    root.addEventListener('change', function (e) {
      var t = e.target, d = t.dataset;
      if (d.mode) { var p = SN.classPlan(d.mode); p.mode = t.value; Store.saveSnPlan(p); UI.toast('수업 방식을 바꿨습니다'); rerender(el); return; }
      if (d.unit) { var a = d.unit.split('|'); setAssign(a[0], a[1], { unit: +t.value || null }); rerender(el); return; }
      if (d.due) { var b2 = d.due.split('|'); setAssign(b2[0], b2[1], { due: t.value }); return; }
      if (t.id === 'sn-cls') { classFilter = t.value; rerender(el); return; }
      if (t.id === 'sn-only') { onlyUnchecked = t.checked; rerender(el); return; }
      if (t.id === 'sn-tb') { tBook = t.value; tUnit = 1; rerender(el); return; }
      if (t.id === 'sn-tu') { tUnit = +t.value; rerender(el); return; }
      if (t.id === 'sn-file' && t.files[0]) {
        var r = new FileReader();
        r.onload = function () {
          try { var n = SN.importContent(r.result); UI.toast('자료를 불러왔습니다 (문장 ' + n + '개)'); rerender(el); }
          catch (err) { UI.toast(err.message || '파일을 읽지 못했습니다', true); }
        };
        r.readAsText(t.files[0]);
      }
    });
  }

  return { title: title, sub: sub, render: render };
})();
