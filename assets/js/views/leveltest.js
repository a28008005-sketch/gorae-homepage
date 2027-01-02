/* ===== 입회 레벨테스트 (2027-01-02 추가) =====
 * 아이가 푸는 화면은 leveltest/ 폴더(게임 원본)에 있고, 여기서는 그 화면을 전체 창으로 띄웁니다.
 * 테스트가 끝나면 결과가 Store.levelTests 에 저장되어 학생 명부 위쪽 '등록을 기다리는 아이'에 나타나고,
 * 거기서 정회원 · 일반회원 · 대기회원 가운데 골라 회원으로 등록합니다. */
window.Views = window.Views || {};
Views.leveltest = (function () {

  /* ---------- 기록 줄여 담기 ----------
   * 문항 기록은 한 번에 60~100줄입니다. 칸 이름을 빼고 값만 저장해 브라우저 저장 공간을 아낍니다. */
  var COLS = ['k', 't', 'v', 'n', 'u', 'x', 'h', 's', 'ms', 'm', 'edit'];
  var KEEP = ['hero', 'mode', 'ko', 'pearl', 'rel', 'ms', 'comment'];
  function pack(g, r) {
    var rec = { id: g.id, name: g.name, grade: g.grade || '', at: g.at, end: g.end || g.at, start: r.start, alt: r.alt,
      gates: g.f && g.f.gates || [], log: g.log.map(function (a) { return COLS.map(function (c) { return a[c] === undefined ? null : a[c]; }); }) };
    KEEP.forEach(function (k) { if (g[k] !== undefined) rec[k] = g[k]; });
    return rec;
  }
  function unpack(rec) {
    var g = { id: rec.id, name: rec.name, grade: rec.grade, at: rec.at, end: rec.end, done: true, f: { gates: rec.gates || [] },
      log: rec.log.map(function (row) { var a = {}; COLS.forEach(function (c, i) { if (row[i] !== null && row[i] !== undefined) a[c] = row[i]; }); return a; }) };
    KEEP.forEach(function (k) { if (rec[k] !== undefined) g[k] = rec[k]; });
    return g;
  }

  /* ---------- 전체 창 ---------- */
  var layer = null;
  /** mode: test(아이가 풀기) · sample(예시 성적표) · report(저장된 성적표) */
  function open(mode, rec) {
    if (!/^https?:$/.test(location.protocol)) { UI.toast('파일로 연 화면에서는 레벨테스트가 열리지 않습니다. 원생관리 주소로 접속해 주세요.', true); return; }
    if (layer) return;
    var saved = false;
    layer = document.createElement('div');
    layer.className = 'lt-full';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', '레벨테스트');
    layer.innerHTML = '<div class="lt-bar"><b>' + (mode === 'test' ? '고래영어 레벨테스트' : mode === 'sample' ? '성적표 예시' : U.esc(rec.name) + ' 입회테스트 성적표') + '</b>' +
      '<span id="lt-state" role="status"></span><button class="btn sm" id="lt-close">' + (mode === 'test' ? '나가기' : '닫기') + '</button></div>';
    function shut() {
      layer.remove(); layer = null;
      window.GoraeLevelTest = null;
      document.body.classList.remove('lt-on');
      if (mode === 'test' && saved && location.hash !== '#/students') location.hash = '#/students';
      else App.rerender();
    }
    window.GoraeLevelTest = {
      mode: mode, record: rec ? unpack(rec) : null, close: shut,
      save: function (g, r) {
        Store.saveLevelTest(pack(g, r));
        saved = true;
        layer.querySelector('#lt-state').textContent = mode === 'test' ? '결과가 학생 명부에 올라갔습니다.' : '고친 내용을 저장했습니다.';
      }
    };
    var f = document.createElement('iframe');
    f.title = '레벨테스트 화면';
    f.allow = 'microphone; autoplay';
    f.src = 'leveltest/index.html';
    layer.appendChild(f);
    document.body.appendChild(layer);
    document.body.classList.add('lt-on');
    layer.querySelector('#lt-close').addEventListener('click', function () {
      if (mode === 'test' && !saved && !window.confirm('테스트를 나갈까요? 풀던 문제는 이 기기에서 [이어서 하기]로 다시 열 수 있습니다.')) return;
      shut();
    });
    f.addEventListener('load', function () { f.contentWindow.focus(); });
  }

  /* ---------- 회원으로 등록 ---------- */
  var JOIN = [
    ['등록생', '수업을 시작합니다. 출결 · 숙제 · 수강료에 바로 들어갑니다.'],
    ['일반회원', '명부에만 올립니다. 출결 · 수강료에는 들어가지 않습니다.'],
    ['대기생', '자리를 기다립니다. 출결 · 수강료에는 들어가지 않습니다.']
  ];
  /** 게임의 학년(초3)을 명부의 학년(3학년)으로 */
  function gradeOf(g) { return String(g || '').replace(/^초(\d)$/, '$1학년'); }
  function squash(n) { return String(n || '').replace(/\s/g, ''); }

  function register(id) {
    var t = Store.levelTest(id);
    if (!t) return;
    var pick = '';
    var same = Store.students({ includeArchived: true }).filter(function (s) { return squash(s.name) === squash(t.name); });
    UI.modal({
      title: t.name + ' 회원 등록',
      body: '<p class="lt-line">추천 시작 <b>' + U.esc(t.start) + '</b>' + (t.alt ? ' <span class="hint">또는 ' + U.esc(t.alt) + '</span>' : '') + '</p>' +
        (same.length ? '<label class="fld" style="margin-bottom:14px">명부에 같은 이름이 있습니다<select id="lt-who">' + UI.options(
          same.map(function (s) { return { value: s.id, label: '기존 학생에 연결: ' + [s.name, s.grade, Store.statusLabel(s.status), s.parentPhone ? '학부모 ' + String(s.parentPhone).replace(/\D/g, '').slice(-4) : ''].filter(Boolean).join(' · ') }; })
            .concat([{ value: 'new', label: '이름만 같은 다른 아이입니다. 새로 등록' }]), '', '골라 주세요') + '</select></label>' : '') +
        '<div class="section-title" style="margin-top:0">회원 분류</div>' +
        '<div class="lt-join">' + JOIN.map(function (j) {
          return '<button type="button" class="role-card" data-join="' + j[0] + '" aria-pressed="false"><b>' + Store.statusLabel(j[0]) + '</b><span>' + j[1] + '</span></button>';
        }).join('') + '</div>' +
        '<div class="form-grid" style="margin-top:14px">' +
          '<label class="fld">학생 이름 *<input type="text" id="lt-name" value="' + U.esc(t.name) + '"></label>' +
          '<label class="fld">학년<select id="lt-grade">' + UI.options(Store.GRADES, gradeOf(t.grade), '선택 안 함') + '</select></label>' +
          '<label class="fld full">학부모 연락처<input type="tel" id="lt-phone" placeholder="010-0000-0000"></label>' +
        '</div>' +
        '<p class="hint" style="margin:12px 0 0">반 · 수업 요일 · 수강료는 등록한 뒤 학생 이름을 눌러 [정보 수정]에서 넣습니다. 회원 분류도 거기서 언제든 바꿀 수 있습니다.</p>',
      footer: '<button class="btn" data-close>취소</button><button class="btn primary" id="lt-save">등록</button>',
      onMount: function (w) {
        var who = w.querySelector('#lt-who');
        function choose(v) {
          pick = v;
          w.querySelectorAll('[data-join]').forEach(function (b) {
            var on = b.getAttribute('data-join') === v;
            b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
          });
        }
        UI.on(w, '[data-join]', 'click', function (e, b) { choose(b.getAttribute('data-join')); });
        if (who) who.addEventListener('change', function () {
          var s = Store.student(who.value);
          if (!s) return;
          w.querySelector('#lt-name').value = s.name;
          w.querySelector('#lt-grade').value = s.grade || gradeOf(t.grade);
          w.querySelector('#lt-phone').value = s.parentPhone || '';
          choose(JOIN.some(function (j) { return j[0] === s.status; }) ? s.status : '');
        });
        w.querySelector('#lt-save').addEventListener('click', function () {
          var name = w.querySelector('#lt-name').value.trim();
          if (who && !who.value) { UI.toast('기존 학생인지 새로 등록할 아이인지 골라 주세요.', true); return; }
          if (!pick) { UI.toast('회원 분류를 골라 주세요.', true); return; }
          if (!name) { UI.toast('학생 이름을 입력해 주세요.', true); return; }
          var old = who && who.value !== 'new' ? Store.student(who.value) : null;
          var rec = { id: old ? old.id : null, name: name, grade: w.querySelector('#lt-grade').value, status: pick,
            parentPhone: w.querySelector('#lt-phone').value.trim() };
          if (old) rec.archived = false;   // 퇴원 처리했던 아이가 다시 오면 명부에 다시 보이게
          var sid = Store.saveStudent(rec), cur = Store.levelTest(id);
          if (cur) Store.saveLevelTest(Object.assign({}, cur, { studentId: sid }));
          UI.close();
          UI.toast(name + ' 학생을 ' + Store.statusLabel(pick) + '으로 등록했습니다.');
          App.rerender();
        });
      }
    });
  }

  function remove(id) {
    var t = Store.levelTest(id);
    if (!t) return;
    UI.confirm('<b>' + U.esc(t.name) + '</b> 입회테스트 기록을 삭제할까요?<br><span style="color:#6b7b8a;font-size:13px">성적표도 함께 지워지며 되돌릴 수 없습니다. 학생 명부의 학생 정보는 그대로 남습니다.</span>',
      function () { Store.deleteLevelTest(id); UI.toast('삭제했습니다.'); App.rerender(); }, { danger: true, yes: '삭제', title: '입회테스트 기록 삭제' });
  }

  /* ---------- 다른 화면에 끼워 넣는 조각 ---------- */
  function day(t) { return U.ymd(new Date(t.at)); }
  function startCell(t) { return '<b>' + U.esc(t.start) + '</b>' + (t.alt ? '<br><span class="hint">또는 ' + U.esc(t.alt) + '</span>' : ''); }

  /** 학생 명부 맨 위 — 테스트는 봤지만 아직 회원으로 등록하지 않은 아이들 */
  function pendingCard() {
    var list = Store.levelTests({ pending: true });
    if (!list.length) return '';
    return '<div class="card" id="lt-pending" style="margin-bottom:16px"><div class="card-h"><h2>입회테스트를 본 아이 · 등록 전 ' + list.length + '명</h2></div>' +
      '<div class="table-wrap"><table class="tbl" style="min-width:auto"><thead><tr><th>이름</th><th>학년</th><th>응시일</th><th>추천 시작</th><th></th></tr></thead><tbody>' +
      list.map(function (t) {
        return '<tr><td class="nm">' + U.esc(t.name) + '</td><td>' + U.esc(gradeOf(t.grade) || '-') + '</td><td>' + U.esc(day(t)) + '</td><td>' + startCell(t) + '</td>' +
          '<td class="lt-act"><button class="btn sm" data-lt-open="' + U.esc(t.id) + '">성적표</button> <button class="btn sm primary" data-lt-join="' + U.esc(t.id) + '">회원 등록</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }

  /** 학생 상세 — 이 학생의 입회테스트 */
  function studentSection(studentId) {
    var list = Store.levelTests({ studentId: studentId });
    if (!list.length) return '';
    return '<div class="section-title">입회 레벨테스트</div>' + list.map(function (t) {
      return '<div class="memo-item"><span class="dt">' + U.shortDate(day(t)) + '</span><div class="txt">추천 시작 <b>' + U.esc(t.start) + '</b>' +
        (t.alt ? ' <span class="hint">또는 ' + U.esc(t.alt) + '</span>' : '') + '</div><button class="btn sm" data-lt-open="' + U.esc(t.id) + '">성적표</button></div>';
    }).join('');
  }

  function bind(el) {
    el.querySelectorAll('[data-lt-open]').forEach(function (b) { b.addEventListener('click', function () { var t = Store.levelTest(b.getAttribute('data-lt-open')); if (t) open('report', t); }); });
    el.querySelectorAll('[data-lt-join]').forEach(function (b) { b.addEventListener('click', function () { register(b.getAttribute('data-lt-join')); }); });
    el.querySelectorAll('[data-lt-del]').forEach(function (b) { b.addEventListener('click', function () { remove(b.getAttribute('data-lt-del')); }); });
  }

  /* ---------- 화면 ---------- */
  function title() { return '입회 레벨테스트'; }
  function sub() {
    return '본 아이 ' + Store.levelTests().length + '명 · 등록 전 ' + Store.levelTests({ pending: true }).length + '명';
  }
  function render(el) {
    var list = Store.levelTests();
    el.innerHTML = '<div class="stack">' +
      '<div class="card"><div class="card-b lt-start">' +
        '<div><h2>신규생 레벨테스트</h2><p>아이에게 이 기기를 건네고 시작하세요. 끝나면 추천 시작 교재와 권, 성적표가 학생 명부에 자동으로 올라갑니다.</p>' +
        '<p class="hint">마이크로 말하기는 크롬에서 됩니다. 추천 시작 권은 추정치이니 첫 수업에서 한 번 더 확인해 주세요.</p></div>' +
        '<div class="lt-btns"><button class="btn primary" id="lt-go">테스트 시작</button><button class="btn" id="lt-sample">성적표 예시</button></div>' +
      '</div></div>' +
      '<div class="card"><div class="card-h"><h2>입회테스트 기록</h2></div>' +
      (list.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>이름</th><th>학년</th><th>응시일</th><th>추천 시작</th><th>회원 분류</th><th></th></tr></thead><tbody>' +
        list.map(function (t) {
          var s = t.studentId && Store.student(t.studentId);
          return '<tr><td class="nm">' + U.esc(s ? s.name : t.name) + '</td><td>' + U.esc(gradeOf(t.grade) || '-') + '</td><td>' + U.esc(day(t)) + '</td><td>' + startCell(t) + '</td>' +
            '<td>' + (s ? UI.statusTag(s.status) : '<span class="tag warn">등록 전</span>') + '</td>' +
            '<td class="lt-act"><button class="btn sm" data-lt-open="' + U.esc(t.id) + '">성적표</button> ' +
            (s ? '' : '<button class="btn sm primary" data-lt-join="' + U.esc(t.id) + '">회원 등록</button> ') +
            '<button class="btn sm ghost" data-lt-del="' + U.esc(t.id) + '">삭제</button></td></tr>';
        }).join('') + '</tbody></table></div>'
        : UI.emptyBox('아직 레벨테스트를 본 아이가 없습니다.', 'flag')) +
      '</div></div>';
    el.querySelector('#lt-go').addEventListener('click', function () { open('test'); });
    el.querySelector('#lt-sample').addEventListener('click', function () { open('sample'); });
    bind(el);
  }

  return { title: title, sub: sub, render: render, bind: bind, pendingCard: pendingCard, studentSection: studentSection, pack: pack, unpack: unpack };
})();
