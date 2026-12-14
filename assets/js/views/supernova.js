/* ===== 슈퍼노바 (중등 리딩·신택스·노바 그래머·문법노트) — 원장님·선생님 화면 =====
 * 1) 운영 · 배정 : 반마다 수업 방식(A/B/C)을 고르고, 단체 진도 교재는 지문 범위(예: 1~6번)와 마감일을 정합니다.
 * 2) 수업 화면   : 전자칠판용 — 단어 체크 → 본문(해석·끊어읽기·직독직해·문법노트) → 문제 풀이, 한 문장씩 + 판서 펜, 워크북 인쇄
 * 3) 결과 확인   : 학생이 태블릿에서 푼 결과를 시간 날 때 확인하고 '다시 풀기'를 보냅니다.
 * 4) 리포트      : 기간별(오늘·주·월·전체) 학습/미학습, 이번 주 우수 학생, 교재별 도달·진행·보강, 학부모 안내 문장
 * 5) 학생 진도   : 학생별로 교재가 어디까지 왔는지, 멈춘 학생
 * 6) 자료        : 교재 자료 파일 불러오기 (처음 한 번)
 */
window.Views = window.Views || {};
Views.supernova = (function () {

  var tab = 'plan', classFilter = '', onlyUnchecked = true, period = 'week', pickSid = '';
  var tUnit = 1, tPart = 'voca', fontStep = 0;
  var TABS = [['plan', '운영 · 배정'], ['teach', '수업 화면'], ['review', '결과 확인'], ['report', '리포트'], ['progress', '학생 진도'], ['data', '자료']];

  function title() { return '슈퍼노바'; }
  function sub() {
    if (!SN.hasContent()) return '먼저 [자료] 탭에서 교재 자료 파일을 불러와 주세요';
    var n = Store.snWorks().filter(function (w) { return !w.checked; }).length;
    return '중등 리딩 · 신택스 · 노바 그래머 — 확인 안 한 결과 ' + n + '건';
  }

  function esc(s) { return U.esc(s); }
  function classOptions(sel, withAll) {
    return (withAll ? '<option value="">전체 반</option>' : '') + Store.classes().map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
  }
  function unitOptions(book, sel, none) {
    var n = SN.unitCount(book), out = none ? '<option value="">정하지 않음</option>' : '';
    for (var u = 1; u <= n; u++) out += '<option value="' + u + '"' + (+sel === u ? ' selected' : '') + '>' + esc(SN.unitLabel(book, u)) + '</option>';
    return out;
  }
  function passageOptions(sel) {
    var n = SN.unitCount('R'), out = '';
    for (var u = 1; u <= n; u++) out += '<option value="' + u + '"' + (+sel === u ? ' selected' : '') + '>' + u + '. ' + esc(SN.unitTitle('R', u)) + '</option>';
    return out;
  }
  function numOptions(book, from, sel) {
    var n = SN.unitCount(book), out = '';
    for (var u = from; u <= Math.min(n, from + 14); u++) out += '<option value="' + u + '"' + (+sel === u ? ' selected' : '') + '>' + u + (book === 'N' ? '파트' : '번') + '까지</option>';
    return out;
  }
  function ago(iso) {
    if (!iso) return '-';
    var d = U.dayDiff(iso.slice(0, 10), U.ymd());
    return d <= 0 ? '오늘' : d + '일 전';
  }
  function level(pct) { return pct == null ? '' : pct >= SN.PASS ? 'ok' : pct >= 60 ? 'mid' : 'low'; }
  function levelName(pct) { return pct == null ? '-' : pct >= SN.PASS ? '도달' : pct >= 60 ? '진행' : '보강'; }

  /* ---------- 1. 운영 · 배정 ---------- */
  function planView() {
    var cs = Store.classes();
    if (!cs.length) return UI.emptyBox('[반 · 시간표]에서 반을 먼저 만들어 주세요.');
    return '<div class="card" style="margin-bottom:14px"><div class="card-b sn-mode">' +
      Object.keys(SN.MODES).map(function (k) { return '<div><b>' + esc(SN.MODES[k].name) + '</b> — ' + esc(SN.MODES[k].desc) + '</div>'; }).join('') +
      '<div class="hint">본사 시간표 예시처럼 하루 6지문(예: 1~6번)을 범위로 정하면, 학생 화면에는 범위 안에서 아직 안 끝낸 지문이 차례로 나옵니다. 개별 진도 교재는 한 지문을 끝내면 다음 지문이 자동으로 열립니다.</div></div></div>' +
      cs.map(function (c) {
        var p = SN.classPlan(c.id), m = SN.MODES[p.mode] ? p.mode : 'A', kids = Store.studentsInClass(c.id), n = kids.length;
        return '<div class="card" style="margin-bottom:12px;border-left:5px solid ' + esc(c.color || '#215a86') + '"><div class="card-b">' +
          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:10px"><b style="font-size:16px">' + esc(c.name) + '</b><span class="hint">' + n + '명</span>' +
          '<select data-mode="' + c.id + '" style="margin-left:auto">' + Object.keys(SN.MODES).map(function (k) {
            return '<option value="' + k + '"' + (k === m ? ' selected' : '') + '>' + esc(SN.MODES[k].name) + '</option>';
          }).join('') + '</select></div>' +
          SN.BOOK_ORDER.map(function (b) {
            var who = SN.MODES[m].who[b], a = (p.assign || {})[b] || {};
            if (who !== 'class') return '<div class="hint" style="margin:6px 0"><b style="color:' + SN.BOOKS[b].color + '">' + SN.BOOKS[b].name + '</b> · 학생별 개별 진도 ([학생 진도] 탭에서 시작 번호를 바꿀 수 있어요)</div>';
            var done = 0, to = a.unit ? Math.max(a.unit, a.to || a.unit) : 0;
            if (a.unit) kids.forEach(function (s) { var all = true; for (var u = a.unit; u <= to; u++) if (!SN.unitState(s.id, b, u).complete) { all = false; break; } if (all) done++; });
            return '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0">' +
              '<b style="color:' + SN.BOOKS[b].color + ';min-width:84px">' + SN.BOOKS[b].name + '</b>' +
              '<select data-unit="' + c.id + '|' + b + '" style="max-width:300px">' + unitOptions(b, a.unit, true) + '</select>' +
              (a.unit ? '<select data-to="' + c.id + '|' + b + '">' + numOptions(b, a.unit, to) + '</select>' : '') +
              '<label class="hint">마감 <input type="date" data-due="' + c.id + '|' + b + '" value="' + esc(a.due || '') + '"></label>' +
              (a.unit ? '<span class="tag ' + (done === n && n ? 'ok' : 'gray') + '">범위 끝낸 학생 ' + done + '/' + n + '</span>' +
                '<button class="btn sm" data-next="' + c.id + '|' + b + '">다음 범위로 ▶</button>' : '') +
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

  /* ---------- 2. 수업 화면 (전자칠판) ---------- */
  var PARTS = [['lec', '강의 영상'], ['voca', '단어 체크'], ['text', '본문'], ['comp', '내용 확인'], ['quiz', '문제 풀이'], ['note', '문법노트']];
  function teachView() {
    var S = SN.sentences(tUnit), c = SN.content(), fs = 18 + fontStep * 3;
    var head = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">' +
      '<select id="sn-tu" style="max-width:420px">' + passageOptions(tUnit) + '</select>' +
      '<button class="btn sm ghost" id="sn-fm" title="글씨 작게">가−</button><button class="btn sm ghost" id="sn-fp" title="글씨 크게">가+</button>' +
      '<button class="btn primary" id="sn-present">한 문장씩 크게 보기 (판서 펜)</button>' +
      '<button class="btn" id="sn-wb">워크북 인쇄</button></div>' +
      '<div class="sn-tabs">' + PARTS.map(function (x) { return '<button class="btn sm ' + (x[0] === tPart ? 'primary' : 'ghost') + '" data-part="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    var body = '';
    if (tPart === 'lec') {
      body = SN.lecOf(tUnit) ? '<p class="hint">교실 TV로 강의를 함께 보거나, 필요한 구간만 골라 틀어 주세요. 오른쪽 목록의 ★는 출제포인트, [ ]는 구문·오답포인트 문장입니다.</p>' + SN.lecHtml(tUnit)
        : '<p class="hint">이 지문에는 아직 강의 영상이 연결되지 않았습니다. 자료 파일에 강의 링크를 넣으면 여기서 바로 틀 수 있습니다.</p>';
    } else if (tPart === 'voca') {
      var w = c.pv[tUnit] || [];
      body = '<p class="hint">아는 단어를 손들게 하고, 모르는 단어는 카드를 눌러 표시하세요. 표시한 카드는 뜻이 보입니다. 🔊 를 누르면 읽어 줍니다.</p><div class="sn-vgrid">' +
        (w.length ? w.map(function (x) { return '<div class="sn-vc"><b class="en" style="font-size:' + (fs + 4) + 'px">' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span><button class="sn-say" data-say="' + esc(x[0]) + '" aria-label="듣기">🔊</button></div>'; }).join('') : '<p class="hint">이 지문과 연결된 단어장 단어가 없습니다.</p>') + '</div>';
    } else if (tPart === 'text') {
      body = '<details class="sn-bookwrap"><summary>리딩 교재 지문 그대로 보기</summary>' + SN.passageHtml(tUnit) + '</details>' + '<div class="sn-tgl"><label><input type="checkbox" data-tg="slash" checked> 끊어읽기</label><label><input type="checkbox" data-tg="ko"> 해석</label><label><input type="checkbox" data-tg="ck"> 직독직해</label><label><input type="checkbox" data-tg="sv"> 문장 성분 (S·V·O·C·M)</label><label><input type="checkbox" data-tg="note" checked> 문법노트 표시</label></div>' +
        '<div id="sn-text" class="sn-text no-ko no-ck no-sv" style="font-size:' + fs + 'px">' + S.map(function (s) {
          var nt = SN.noteOf(s.k);
          return '<div class="sn-ts"><span class="sn-tn">' + String(s.k).padStart(3, '0') + '</span><div><div class="en sn-te"><span class="sl">' + s.ch.map(esc).join('<i>/</i>') + '</span><span class="pl">' + esc(s.en) + '</span></div>' +
            (s.sv && s.sv.length ? '<div class="en sn-tsv">' + SN.svHtml(s) + '</div>' : '') +
            '<div class="sn-tk">' + esc(s.ko) + '</div>' + (s.ck ? '<div class="sn-tc">' + s.ck.map(esc).join(' / ') + '</div>' : '') +
            (nt ? '<div class="sn-tnote">문법노트 · ' + esc(nt) + '</div>' : '') + '</div><button class="sn-say" data-say="' + esc(s.en) + '" aria-label="듣기">🔊</button></div>';
        }).join('') + '</div>';
    } else if (tPart === 'comp') {
      var cq = SN.compOf(tUnit), cn = ['①', '②', '③', '④', '⑤'];
      body = !cq ? '<p class="hint">이 지문에는 내용 확인 문항이 없습니다.</p>' :
        '<p class="hint">본사 강의노트 문항입니다. 본문에 근거가 있는 문항만 남겼고, 정답은 본문으로 확인했습니다. 학생 답을 들은 뒤 [정답]을 누르세요.</p><div style="font-size:' + fs + 'px">' +
        (cq.tf || []).map(function (t, i) {
          return '<div class="sn-q"><div class="sn-qe en"><b class="sn-no">' + (i + 1) + '.</b> ' + esc(t[0]) + ' <span class="sn-opt"><button type="button" data-ans="' + (t[1] ? 1 : 0) + '">T</button><button type="button" data-ans="' + (t[1] ? 0 : 1) + '">F</button></span> <button class="btn sm ghost" data-reveal>정답</button></div></div>';
        }).join('') +
        (cq.mc ? '<div class="sn-q"><div class="sn-qe en"><b class="sn-no">' + ((cq.tf || []).length + 1) + '.</b> ' + esc(cq.mc.q) + ' <button class="btn sm ghost" data-reveal>정답</button><div class="sn-choices sn-col">' +
          cq.mc.o.map(function (o, j) { return '<span class="sn-opt"><button type="button" data-ans="' + (j === cq.mc.a ? 1 : 0) + '">' + cn[j] + ' ' + esc(o) + '</button></span>'; }).join('') + '</div></div></div>' : '') + '</div>';
    } else if (tPart === 'quiz') {
      body = '<p class="hint">노바 그래머 Part 2 어법 선택을 함께 풀어 봅니다. 학생 답을 들은 뒤 [정답]을 누르세요.</p><div style="font-size:' + fs + 'px">' +
        S.map(function (s) {
          var ps = SN.gparts(s); if (!ps) return '';
          return '<div class="sn-q"><div class="sn-qe en"><b class="sn-no">' + String(s.k).padStart(3, '0') + '</b> ' + ps.map(function (p) {
            return typeof p === 'string' ? esc(p) : '<span class="sn-opt">' + p.opts.map(function (x, j) { return '<button type="button" data-ans="' + (j === p.ans ? 1 : 0) + '">' + esc(x) + '</button>'; }).join('') + '</span>';
          }).join('') + ' <button class="btn sm ghost" data-reveal>정답</button></div><div class="sn-hint">' + esc(s.ko) + '</div></div>';
        }).join('') + '</div>';
    } else {
      var notes = [];
      c.grammar.forEach(function (g) { g.pts.forEach(function (x) { if (x[0] && +c.kToP[x[0]] === tUnit) notes.push({ part: g, k: x[0], label: x[1] }); }); });
      body = notes.length ? notes.map(function (x) {
        var s = S.filter(function (y) { return y.k === x.k; })[0];
        return '<div class="sn-q"><div class="sn-tnote" style="font-size:15px">' + esc(x.part.t) + ' · ' + esc(x.label) + '</div><div class="sn-qe en" style="font-size:' + fs + 'px">' + esc(s.ch.join(' / ')) + '</div><div class="sn-hint">' + esc(s.ko) + '</div></div>';
      }).join('') : '<p class="hint">이 지문에는 문법노트가 붙은 문장이 없습니다.</p>';
    }
    return head + body;
  }

  function present(list) {
    var i = 0, showK = false, slash = true, pen = false;
    var el = document.createElement('div'); el.className = 'sn-pres';
    el.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;position:relative;z-index:2"><b id="pr-c" style="color:#F5B700"></b><span id="pr-n" class="sn-pres-note"></span><button class="btn" data-x>닫기 (Esc)</button></div>' +
      '<div class="body"><div class="pe" id="pr-e"></div><div class="pk" id="pr-k"></div></div>' +
      '<canvas class="sn-pen" id="pr-pen"></canvas>' +
      '<div class="ctl"><button data-p>◀ 이전</button><button class="g" data-k>해석 (Space)</button><button data-s>끊어읽기</button><button data-say>🔊 듣기</button><button data-pen>✏ 판서 펜</button><button data-clr>지우기</button><button data-n>다음 ▶</button></div>';
    var cv = el.querySelector('#pr-pen'), cx = null, drawing = false;
    function sizeCv() { cv.width = el.clientWidth; cv.height = el.clientHeight; cx = cv.getContext('2d'); cx.lineWidth = 4; cx.lineCap = 'round'; cx.strokeStyle = '#F5B700'; }
    function clr() { if (cx) cx.clearRect(0, 0, cv.width, cv.height); }
    function draw() {
      var s = list[i];
      el.querySelector('#pr-c').textContent = (i + 1) + ' / ' + list.length + ' · ' + String(s.k).padStart(3, '0');
      el.querySelector('#pr-n').textContent = SN.noteOf(s.k) ? '문법노트 · ' + SN.noteOf(s.k) : '';
      el.querySelector('#pr-e').innerHTML = slash ? s.ch.map(esc).join('<i>/</i>') : esc(s.en);
      el.querySelector('#pr-k').textContent = showK ? s.ko : '';
      el.querySelector('[data-k]').textContent = showK ? '해석 가리기 (Space)' : '해석 보기 (Space)';
      el.querySelector('[data-pen]').classList.toggle('on', pen);
      cv.style.pointerEvents = pen ? 'auto' : 'none';
    }
    function mv(d) { i = Math.max(0, Math.min(list.length - 1, i + d)); showK = false; clr(); draw(); }
    function key(e) { if (e.key === 'ArrowRight') mv(1); else if (e.key === 'ArrowLeft') mv(-1); else if (e.key === ' ') { e.preventDefault(); showK = !showK; draw(); } else if (e.key === 'Escape') shut(); }
    function shut() { document.removeEventListener('keydown', key); window.removeEventListener('resize', sizeCv); try { speechSynthesis.cancel(); } catch (x) {} el.remove(); }
    cv.addEventListener('pointerdown', function (e) { drawing = true; cx.beginPath(); cx.moveTo(e.offsetX, e.offsetY); });
    cv.addEventListener('pointermove', function (e) { if (drawing) { cx.lineTo(e.offsetX, e.offsetY); cx.stroke(); } });
    ['pointerup', 'pointerleave'].forEach(function (ev) { cv.addEventListener(ev, function () { drawing = false; }); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) shut(); else if (b.hasAttribute('data-p')) mv(-1); else if (b.hasAttribute('data-n')) mv(1);
      else if (b.hasAttribute('data-k')) { showK = !showK; draw(); } else if (b.hasAttribute('data-s')) { slash = !slash; draw(); }
      else if (b.hasAttribute('data-say')) say(list[i].en);
      else if (b.hasAttribute('data-pen')) { pen = !pen; draw(); } else if (b.hasAttribute('data-clr')) clr();
    });
    document.addEventListener('keydown', key);
    window.addEventListener('resize', sizeCv);
    document.body.appendChild(el); sizeCv(); draw();
  }
  function say(text) {
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.speak(u); } catch (e) { UI.toast('이 기기에서는 읽어 주기가 안 됩니다'); }
  }

  /* 워크북 인쇄 — 본사 CS 과제 유형(직독직해·어법·빈칸·배열) + 단어 시험. 정답지는 골라서. 날짜는 찍지 않습니다. */
  var WB_TYPES = [['read', '본문 + 해석'], ['kor', '해석 쓰기'], ['comp', '내용 확인 (T/F·객관식)'], ['svoc', '문장 성분 표시'], ['chunk', '직독직해 쓰기'], ['gram', '어법 선택'], ['order', '문장 배열 영작'], ['blank', '빈칸 채우기'], ['voca', '단어 시험']];
  function workbookDialog() {
    var ac = Store.get().academy || {}, camp = [ac.name, ac.campus].filter(Boolean).join(' ');
    UI.modal({ title: '워크북 인쇄', wide: true,
      body: '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px">지문 <select id="wb-from">' + passageOptions(tUnit) + '</select> 부터 <select id="wb-to">' + numOptions('R', tUnit, Math.min(SN.unitCount('R'), tUnit + 5)) + '</select></div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px">' + WB_TYPES.map(function (t, i) { return '<label><input type="checkbox" data-wb="' + t[0] + '"' + (i >= 4 && i <= 7 ? ' checked' : '') + '> ' + t[1] + '</label>'; }).join('') + '</div>' +
        '<p><label><input type="checkbox" id="wb-ak" checked> 정답지 함께 인쇄 (맨 뒤에 따로 모음)</label></p><p>인쇄물 아래 캠퍼스명 <input id="wb-camp" value="' + esc(camp) + '" style="width:260px"></p><p class="hint">인쇄일(날짜)은 찍지 않습니다.</p>',
      footer: '<button class="btn" data-close>닫기</button><button class="btn primary" id="wb-go">인쇄하기</button>',
      onMount: function (w) {
        w.querySelector('#wb-from').addEventListener('change', function () { var f = +this.value; w.querySelector('#wb-to').innerHTML = numOptions('R', f, Math.min(SN.unitCount('R'), f + 5)); });
        w.querySelector('#wb-go').addEventListener('click', function () {
          var sel = [].slice.call(w.querySelectorAll('[data-wb]:checked')).map(function (x) { return x.dataset.wb; });
          if (!sel.length) { UI.toast('인쇄할 유형을 골라 주세요', true); return; }
          printWorkbook(+w.querySelector('#wb-from').value, +w.querySelector('#wb-to').value, sel, w.querySelector('#wb-ak').checked, w.querySelector('#wb-camp').value.trim());
        });
      } });
  }
  function workbookHtml(from, to, sel, withAk, camp) {
    var c = SN.content(), page = '', ak = '';
    var foot = camp ? '<div class="foot">' + esc(camp) + '</div>' : '';
    var has = function (k) { return sel.indexOf(k) >= 0; };
    for (var p = from; p <= to; p++) {
      var S = SN.sentences(p), h = '', k = '', pn = p;
      var hd = function (what) { return '<div class="head"><b>SUPERNOVA 1 · ' + pn + '. ' + esc(SN.unitTitle('R', pn)) + '</b><span>' + what + ' · 이름 __________</span></div>'; };
      if (has('read')) h += '<h2>본문 + 해석</h2><ol>' + S.map(function (s) { return '<li><span class="en">' + esc(s.ch.join(' / ')) + '</span><br><span class="ko">' + esc(s.ko) + '</span></li>'; }).join('') + '</ol>';
      if (has('kor')) { h += '<h2>해석 쓰기</h2><ol>' + S.map(function (s) { return '<li class="en">' + esc(s.en) + '<div class="wl"></div></li>'; }).join('') + '</ol>'; k += '<h2>해석</h2><ol>' + S.map(function (s) { return '<li>' + esc(s.ko) + '</li>'; }).join('') + '</ol>'; }
      if (has('comp') && SN.compOf(p)) {
        var cq = SN.compOf(p), cn = ['①', '②', '③', '④', '⑤'];
        h += '<h2>내용 확인 — 맞으면 T, 틀리면 F / 알맞은 답 고르기</h2><ol>' + (cq.tf || []).map(function (t) { return '<li class="en">' + esc(t[0]) + ' &nbsp;( T / F )</li>'; }).join('') +
          (cq.mc ? '<li class="en">' + esc(cq.mc.q) + '<br>' + cq.mc.o.map(function (o, j) { return cn[j] + ' ' + esc(o); }).join('<br>') + '</li>' : '') + '</ol>';
        k += '<h2>내용 확인</h2><ol>' + (cq.tf || []).map(function (t) { return '<li class="ak">' + (t[1] ? 'T' : 'F') + '</li>'; }).join('') + (cq.mc ? '<li class="ak">' + cn[cq.mc.a] + '</li>' : '') + '</ol>';
      }
      if (has('svoc')) {
        var sq = S.filter(function (s) { return s.sv && s.sv.length; });
        h += '<h2>문장 성분 — 주어 S · 동사 V · 목적어 O · 보어 C · 목적격보어 OC · 수식어 M 을 단어 위에 쓰세요</h2><ol>' + sq.map(function (s) { return '<li class="en sv-blank">' + esc(s.en) + '</li>'; }).join('') + '</ol>';
        k += '<h2>문장 성분</h2><ol>' + sq.map(function (s) { return '<li class="en">' + SN.svHtml(s) + '</li>'; }).join('') + '</ol>';
      }
      if (has('chunk')) { h += '<h2>직독직해 — 끊어 읽은 덩어리마다 뜻을 쓰세요</h2><ol>' + S.map(function (s) { return '<li class="en">' + esc(s.ch.join(' / ')) + '<div class="wl"></div></li>'; }).join('') + '</ol>'; k += '<h2>직독직해</h2><ol>' + S.map(function (s) { return '<li>' + esc((s.ck || []).join(' / ')) + '</li>'; }).join('') + '</ol>'; }
      if (has('gram')) {
        var gq = S.filter(SN.gparts);
        h += '<h2>어법 선택 — 알맞은 것에 ○</h2><ol>' + gq.map(function (s) { return '<li class="en">' + SN.gparts(s).map(function (x) { return typeof x === 'string' ? esc(x) : '[ ' + x.opts.map(esc).join(' / ') + ' ]'; }).join('') + '</li>'; }).join('') + '</ol>';
        k += '<h2>어법 선택</h2><ol>' + gq.map(function (s) { return '<li class="en ak">' + SN.gparts(s).filter(function (x) { return typeof x !== 'string'; }).map(function (x) { return esc(x.opts[x.ans]); }).join(', ') + '</li>'; }).join('') + '</ol>';
      }
      if (has('order')) {
        h += '<h2>문장 배열 영작 — 우리말에 맞게 쓰세요</h2><ol>' + S.map(function (s) { return '<li>' + esc(s.ko) + '<br><span class="en">' + SN.shuffle(SN.chunksOf(s), s.k * 7 + 3).map(function (t) { return '[ ' + esc(t[0]) + ' ]'; }).join(' ') + '</span><div class="wl"></div></li>'; }).join('') + '</ol>';
        k += '<h2>문장 배열</h2><ol>' + S.map(function (s) { return '<li class="en ak">' + esc(s.en) + '</li>'; }).join('') + '</ol>';
      }
      if (has('blank')) {
        var bq = S.filter(function (s) { return s.bl; });
        h += '<h2>빈칸 채우기</h2><ol>' + bq.map(function (s) { var t = s.en.split(' '), a = s.bl[0], l = s.bl[1]; return '<li>' + esc(s.ko) + '<br><span class="en">' + t.map(function (x, j) { if (j >= a && j < a + l) { var sp = SN.tokSplit(x); return esc(sp[0]) + new Array(Math.max(6, sp[1].length + 3) + 1).join('_') + esc(sp[2]); } return esc(x); }).join(' ') + '</span></li>'; }).join('') + '</ol>';
        k += '<h2>빈칸</h2><ol>' + bq.map(function (s) { return '<li class="en ak">' + esc(s.en.split(' ').slice(s.bl[0], s.bl[0] + s.bl[1]).map(function (x) { return SN.tokSplit(x)[1]; }).join(' ')) + '</li>'; }).join('') + '</ol>';
      }
      if (has('voca') && (c.pv[p] || []).length) {
        var vs = SN.shuffle(c.pv[p], p * 13);
        h += '<h2>단어 시험 — 뜻을 쓰세요</h2><ol class="two">' + vs.map(function (x) { return '<li><b class="en">' + esc(x[0][0]) + '</b> ____________</li>'; }).join('') + '</ol>';
        k += '<h2>단어</h2><ol class="two">' + vs.map(function (x) { return '<li>' + esc(x[0][0]) + ' — <span class="ak">' + esc(x[0][1]) + '</span></li>'; }).join('') + '</ol>';
      }
      page += '<section>' + hd('워크북') + h + foot + '</section>';
      if (withAk && k) ak += '<section>' + hd('정답') + k + foot + '</section>';
    }
    var css = 'body{font-family:"Noto Sans KR",sans-serif;color:#111;margin:0}section{padding:14mm 14mm 10mm;break-after:page}.head{display:flex;justify-content:space-between;border-bottom:2.5px solid #003C70;padding-bottom:5px;font-size:14px}h2{font-size:14px;color:#003C70;margin:14px 0 6px;border-left:4px solid #F5B700;padding-left:6px}ol{margin:0;padding-left:24px;font-size:13px;line-height:1.75}li{margin:4px 0;break-inside:avoid}.ko{color:#555}.wl{border-bottom:1px solid #999;height:1.9em}.ak{color:#0a6b3a;font-weight:700}.two{columns:2}.foot{text-align:right;color:#999;font-size:10px;margin-top:10px}.sv-blank{line-height:2.9;padding-top:6px}.sn-svw{display:inline-block;text-align:center;line-height:1.1;vertical-align:bottom}.sn-svw em{display:block;font-style:normal;font-size:10px;font-weight:800;color:#c0392b}';
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>슈퍼노바 워크북</title><style>' + css + '</style></head><body>' + page + ak + '</body></html>';
  }
  function printWorkbook(from, to, sel, withAk, camp) {
    var fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(fr);
    fr.onload = function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { UI.toast('인쇄 창을 열지 못했습니다', true); } setTimeout(function () { fr.remove(); }, 60000); };
    fr.srcdoc = workbookHtml(from, to, sel, withAk, camp);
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
      var B = SN.BOOKS[w.book] || {}, St = SN.STEPS[w.step] || {};
      return '<div class="card" style="margin-bottom:8px"><div class="card-b" style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">' +
        '<div style="min-width:220px;flex:1"><b>' + esc(w.studentName || (Store.student(w.studentId) || {}).name || '') + '</b> · ' +
          '<span style="color:' + (B.color || '#555') + '">' + esc(B.name ? SN.unitLabel(w.book, w.unit) : w.book + ' ' + w.unit) + '</span> · ' + esc(St.name || w.step) + (w.from === 'home' ? ' <span class="tag">집</span>' : '') +
          '<div class="hint">' + esc(String(w.at).slice(5, 10).replace('-', '/')) + ' ' + esc(U.hhmm(w.at)) +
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
    UI.modal({ title: (w.studentName || '') + ' · ' + SN.unitLabel(w.book, w.unit) + ' · ' + (SN.STEPS[w.step] || {}).name, wide: true,
      body: w.wrong.map(function (x) {
        return '<div class="sn-wrong">' + (x.q ? '<div>' + esc(x.q) + '</div>' : '') + '<div class="sn-mine">학생 답: ' + esc(x.given || '(안 씀)') +
          (x.selfOk ? ' <span class="sn-flag gray">학생이 같은 뜻이라고 표시</span>' : '') + '</div><div class="sn-ans">정답: ' + esc(x.answer) + '</div></div>';
      }).join('') });
  }

  /* ---------- 4. 리포트 ---------- */
  function sinceOf(per) {
    var t = new Date(); t.setHours(0, 0, 0, 0);
    if (per === 'today') return t.toISOString();
    if (per === 'week') { t.setDate(t.getDate() - (t.getDay() + 6) % 7); return t.toISOString(); }
    if (per === 'month') { t.setDate(1); return t.toISOString(); }
    return '';
  }
  function statsOf(sid, from) {
    var ws = Store.snWorks({ studentId: sid }).filter(function (w) { return !from || w.at >= from; });
    var sum = 0; ws.forEach(function (w) { sum += w.pct; });
    return { n: ws.length, avg: ws.length ? Math.round(sum / ws.length) : null, ws: ws };
  }
  function bookProfile(sid, b) {
    var max = SN.unitCount(b), done = 0, sum = 0, n = 0;
    var units = {};
    Store.snWorks({ studentId: sid, book: b }).forEach(function (w) { units[w.unit] = 1; });
    Object.keys(units).forEach(function (u) {
      var st = SN.unitState(sid, b, +u);
      if (st.complete) done++;
      if (st.avg != null) { sum += st.avg; n++; }
    });
    return { done: done, max: max, avg: n ? Math.round(sum / n) : null };
  }
  var PNAME = { today: '오늘', week: '이번 주', month: '이번 달', all: '지금까지' };
  function parentMessage(s) {
    var m = statsOf(s.id, sinceOf(period));
    var parts = [], weak = [];
    SN.BOOK_ORDER.forEach(function (b) {
      var p = bookProfile(s.id, b); if (p.avg == null) return;
      parts.push(SN.BOOKS[b].name + ' ' + p.done + SN.BOOKS[b].unitWord + ' 완료(평균 ' + p.avg + '점, ' + levelName(p.avg) + ')');
      if (p.avg < 60) weak.push(SN.BOOKS[b].name);
    });
    return '어머님, ' + s.name + ' 학생의 슈퍼노바 학습 소식 전해 드려요. ' + PNAME[period] + ' ' + m.n + '개 활동을 했고' + (m.avg != null ? ' 평균 ' + m.avg + '점입니다.' : ' 아직 점수가 없습니다.') +
      (parts.length ? ' 교재별로는 ' + parts.join(', ') + '입니다.' : '') +
      (weak.length ? ' ' + weak.join('·') + '은(는) 수업 시간에 한 번 더 짚어 주겠습니다.' : ' 지금처럼 꾸준히 이어가도록 응원 부탁드립니다.');
  }
  function reportView() {
    var list = classFilter ? Store.studentsInClass(classFilter) : Store.students({ active: true }), from = sinceOf(period), wk = sinceOf('week');
    var rows = list.map(function (s) { var m = statsOf(s.id, from); return { s: s, n: m.n, avg: m.avg }; });
    var studied = rows.filter(function (r) { return r.n; }).length;
    var best = list.map(function (s) { var m = statsOf(s.id, wk); return { s: s, n: m.n, avg: m.avg }; })
      .filter(function (r) { return r.n && r.avg >= SN.PASS; }).sort(function (a, b) { return b.n - a.n || b.avg - a.avg; }).slice(0, 3);
    if (!list.some(function (s) { return s.id === pickSid; })) pickSid = rows[0] ? rows[0].s.id : '';
    var me = pickSid ? Store.student(pickSid) : null;
    var head = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
      ['today', 'week', 'month', 'all'].map(function (k, i) { return '<button class="btn sm ' + (k === period ? 'primary' : 'ghost') + '" data-period="' + k + '">' + ['오늘', '주', '월', '전체'][i] + '</button>'; }).join('') +
      '<select id="sn-cls">' + classOptions(classFilter, true) + '</select>' +
      '<span class="hint">' + PNAME[period] + ' 학습 ' + studied + '명 / ' + rows.length + '명</span>' +
      (best.length ? '<span class="sn-best">★ 이번 주 우수 ' + best.map(function (r) { return esc(r.s.name) + ' (' + r.n + '개 · ' + r.avg + '점)'; }).join(', ') + '</span>' : '') + '</div>';
    var left = '<div class="card"><div class="card-b" style="padding:6px"><table class="sn-grid"><thead><tr><th>학생</th><th>활동</th><th>평균</th><th>상태</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr class="sn-pick' + (r.s.id === pickSid ? ' on' : '') + '" data-pick="' + r.s.id + '"><td><b>' + esc(r.s.name) + '</b>' + (best.some(function (b) { return b.s.id === r.s.id; }) ? ' ★' : '') + '</td><td>' + r.n + '</td><td>' + (r.avg == null ? '-' : r.avg) + '</td><td>' + (r.n ? '<span class="tag ok">학습</span>' : '<span class="tag bad">미학습</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    var right = '';
    if (me) {
      var m = statsOf(me.id, from);
      right = '<div class="card"><div class="card-b"><div style="display:flex;align-items:baseline;gap:10px"><b style="font-size:18px">' + esc(me.name) + '</b><span class="hint">' + esc((Store.klass(me.classId) || {}).name || '') + ' · ' + SN.modeOf(me) + ' 방식</span></div>' +
        '<h4>교재별 진행</h4>' + SN.BOOK_ORDER.map(function (b) {
          var p = bookProfile(me.id, b), w = p.max ? Math.round(p.done / p.max * 100) : 0;
          return '<div class="sn-prof"><b style="color:' + SN.BOOKS[b].color + '">' + SN.BOOKS[b].name + '</b><div class="sn-bar"><span style="width:' + w + '%;background:' + SN.BOOKS[b].color + '"></span></div><span>' + p.done + '/' + p.max + '</span><span class="sn-lv ' + level(p.avg) + '">' + (p.avg == null ? '기록 없음' : p.avg + '점 ' + levelName(p.avg)) + '</span></div>';
        }).join('') +
        '<p class="hint">도달 80점 이상 · 진행 60~79점 · 보강 60점 미만 (지문별 활동 평균, 전체 기간)</p>' +
        '<h4>' + PNAME[period] + ' 학습</h4>' + (m.ws.length ? '<table class="sn-grid"><tbody>' + m.ws.slice(0, 10).map(function (w) {
          return '<tr><td>' + esc(String(w.at).slice(5, 10).replace('-', '/')) + '</td><td>' + esc(SN.unitLabel(w.book, w.unit)) + '</td><td>' + esc((SN.STEPS[w.step] || {}).name || w.step) + '</td><td><span class="sn-lv ' + level(w.pct) + '">' + w.pct + '점</span></td></tr>';
        }).join('') + '</tbody></table>' : '<p class="hint">이 기간에는 학습 기록이 없습니다.</p>') +
        '<h4>학부모 안내 문장</h4><textarea id="sn-msg" rows="5" style="width:100%;font-size:14px">' + esc(parentMessage(me)) + '</textarea>' +
        '<div style="display:flex;gap:8px;margin-top:6px"><button class="btn sm" id="sn-remake">다시 만들기</button><button class="btn sm primary" id="sn-copy">문장 복사 (카톡에 붙여넣기)</button></div>' +
      '</div></div>';
    }
    return head + '<div class="sn-rep">' + left + right + '</div>';
  }

  /* ---------- 5. 학생 진도 ---------- */
  function progressView() {
    var list = classFilter ? Store.studentsInClass(classFilter) : Store.students({ active: true });
    var head = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><select id="sn-cls">' + classOptions(classFilter, true) + '</select>' +
      '<button class="btn" id="sn-qr">집에서 공부 · QR 카드</button>' +
      '<span class="hint">칸의 숫자는 활동별 최근 점수입니다. 초록 = ' + SN.PASS + '점 이상, 빨강 = 미만, 노랑 = 다시 풀기 보냄, 회색 = 아직 안 함</span></div>';
    if (!list.length) return head + UI.emptyBox('학생이 없습니다.');
    return head + '<div class="card"><div class="card-b" style="overflow-x:auto"><table class="sn-grid"><thead><tr><th>학생</th>' +
      SN.BOOK_ORDER.map(function (b) { return '<th>' + SN.BOOKS[b].name + '</th>'; }).join('') + '<th>마지막 학습</th></tr></thead><tbody>' +
      list.map(function (s) {
        var cells = SN.BOOK_ORDER.map(function (b) {
          var cur = SN.current(s, b);
          if (!cur) return '<td>-</td>';
          if (!cur.unit) return '<td class="hint">반 진도 미정</td>';
          var st = SN.unitState(s.id, b, cur.unit);
          return '<td><div><b>' + cur.unit + (b === 'N' ? '파트' : '번') + '</b> <span class="hint">' + esc(SN.unitTitle(b, cur.unit)) + '</span>' +
            (cur.by === 'student' ? ' <button class="btn sm ghost" data-start="' + s.id + '|' + b + '" title="시작 번호 바꾸기">바꾸기</button>' : '') + '</div>' +
            '<div class="sn-cell">' + st.steps.map(function (x) {
              var w = SN.latest(s.id, b, cur.unit, x);
              var cls = !w ? '' : (w.retry ? 're' : (w.pct >= SN.PASS ? 'ok' : 'low'));
              return '<span class="sn-dot ' + cls + '" title="' + esc(SN.STEPS[x].name) + '">' + esc(SN.STEPS[x].short) + (w ? ' ' + w.pct : '') + '</span>';
            }).join('') + '</div></td>';
        }).join('');
        var all = Store.snWorks({ studentId: s.id })[0], lastAt = all ? all.at : '';
        var stale = !lastAt || U.dayDiff(lastAt.slice(0, 10), U.ymd()) >= 7;
        return '<tr><td><b>' + esc(s.name) + '</b><div class="hint">' + esc((Store.klass(s.classId) || {}).name || '반 없음') + ' · ' + SN.modeOf(s) + '</div></td>' + cells +
          '<td>' + ago(lastAt) + (stale ? '<span class="sn-flag">7일 이상 멈춤</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }
  function editStart(sid, book, el) {
    var s = Store.student(sid), p = SN.studentPlan(sid), cur = (p.start || {})[book] || 1;
    UI.modal({
      title: s.name + ' · ' + SN.BOOKS[book].name + ' 시작 번호',
      body: '<p class="hint">이 번호부터 차례로 진행합니다. 이미 끝낸 번호는 건너뜁니다.</p><select id="sn-st" style="width:100%">' + unitOptions(book, cur) + '</select>',
      footer: '<button class="btn" data-close>취소</button><button class="btn primary" id="sn-st-ok">저장</button>',
      onMount: function (w) {
        w.querySelector('#sn-st-ok').addEventListener('click', function () {
          p.start = p.start || {}; p.start[book] = +w.querySelector('#sn-st').value || 1;
          Store.saveSnPlan(p); UI.close(); UI.toast('저장했습니다'); render(el);
        });
      }
    });
  }

  /* ---------- 집 접속 QR ----------
   * 학생마다 8자리 코드를 만들어 진도 기록(snplan stu_<id>)에 homeCode 로 둡니다.
   * 학생은 QR(supernova.html#h=코드)로 들어와 학원 계정 없이 자기 것만 풉니다.
   * 서버 쪽은 supabase/supernova-home.sql 을 한 번 실행해 두어야 합니다.
   */
  var CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function newCode() {
    var a = new Uint8Array(8), out = '';
    (window.crypto || window.msCrypto).getRandomValues(a);
    for (var i = 0; i < 8; i++) out += CODE_CHARS.charAt(a[i] % CODE_CHARS.length);
    return out;
  }
  function homeUrl(code) {
    var base = location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '');
    return base + 'supernova.html#h=' + code;
  }
  function codeOf(sid) { return SN.studentPlan(sid).homeCode || ''; }
  function makeCode(sid) { var p = SN.studentPlan(sid); p.homeCode = newCode(); Store.saveSnPlan(p); return p.homeCode; }
  var QR_CDN = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
  function loadQr() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    return new Promise(function (ok, no) {
      var el = document.createElement('script'); el.src = QR_CDN;
      el.onload = function () { window.qrcode ? ok(window.qrcode) : no(new Error('QR')); };
      el.onerror = function () { no(new Error('QR 그리는 파일을 받지 못했습니다. 인터넷 연결을 확인해 주세요.')); };
      document.head.appendChild(el);
    });
  }
  function qrSvg(q, text) { var g = q(0, 'M'); g.addData(text); g.make(); return g.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
  function qrDialog(el) {
    var list = classFilter ? Store.studentsInClass(classFilter) : Store.students({ active: true });
    function rows() {
      return list.map(function (s) {
        var c = codeOf(s.id);
        return '<tr><td><b>' + esc(s.name) + '</b></td><td class="en" style="letter-spacing:2px">' + (c ? esc(c) : '<span class="hint">없음</span>') + '</td>' +
          '<td><button class="btn sm ' + (c ? 'ghost' : 'primary') + '" data-mk="' + s.id + '">' + (c ? '새로 만들기' : '만들기') + '</button></td></tr>';
      }).join('');
    }
    UI.modal({
      title: '집에서 공부 · 학생 QR 카드', wide: true,
      body: '<p class="hint">학생이 휴대폰 카메라로 QR을 찍으면 학원 계정 없이 <b>자기 슈퍼노바 숙제만</b> 열립니다. 푼 결과는 [결과 확인]에 "집"으로 올라옵니다.<br>' +
        '코드를 잃어버렸거나 다른 사람이 알게 되면 [새로 만들기]를 누르세요. 이전 코드는 바로 못 쓰게 됩니다.</p>' +
        '<p class="hint">처음 한 번은 서버 설정이 필요합니다 (supabase/supernova-home.sql 을 Supabase SQL Editor 에서 실행). 설정 전에는 QR을 찍어도 "아직 켜져 있지 않다"는 안내가 나옵니다.</p>' +
        '<div style="max-height:46vh;overflow:auto"><table class="sn-grid"><thead><tr><th>학생</th><th>코드</th><th></th></tr></thead><tbody id="sn-qr-rows">' + rows() + '</tbody></table></div>',
      footer: '<button class="btn" data-close>닫기</button><button class="btn" id="sn-qr-all">코드 없는 학생 모두 만들기</button><button class="btn primary" id="sn-qr-print">QR 카드 인쇄</button>',
      onMount: function (w) {
        var tb = w.querySelector('#sn-qr-rows');
        w.addEventListener('click', function (e) {
          var b = e.target.closest('button'); if (!b) return;
          if (b.dataset.mk) {
            var go = function () { makeCode(b.dataset.mk); tb.innerHTML = rows(); };
            if (codeOf(b.dataset.mk)) UI.confirm('새 코드를 만들면 지금 코드는 더 이상 못 씁니다. 새로 만들까요?', go); else go();
          }
          if (b.id === 'sn-qr-all') { list.forEach(function (s) { if (!codeOf(s.id)) makeCode(s.id); }); tb.innerHTML = rows(); UI.toast('코드를 만들었습니다'); }
          if (b.id === 'sn-qr-print') {
            var withCode = list.filter(function (s) { return codeOf(s.id); });
            if (!withCode.length) { UI.toast('먼저 코드를 만들어 주세요', true); return; }
            loadQr().then(function (q) { printQr(q, withCode); }, function (err) { UI.toast(err.message, true); });
          }
        });
      }
    });
  }
  function qrCardsHtml(q, list) {
    var css = 'body{font-family:"Noto Sans KR",sans-serif;margin:0;color:#111}.g{display:grid;grid-template-columns:1fr 1fr;gap:6mm;padding:10mm}.c{border:1.5px dashed #9aa;border-radius:4mm;padding:5mm;display:flex;gap:5mm;align-items:center;break-inside:avoid}.c svg{width:34mm;height:34mm;flex:none}.n{font-size:17px;font-weight:800}.t{font-size:12px;color:#003C70;font-weight:700;margin-bottom:2mm}.k{font-family:monospace;font-size:16px;letter-spacing:2px;margin-top:2mm}.h{font-size:10.5px;color:#555;line-height:1.5;margin-top:2mm}';
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>슈퍼노바 QR 카드</title><style>' + css + '</style></head><body><div class="g">' +
      list.map(function (s) {
        var c = codeOf(s.id);
        return '<div class="c">' + qrSvg(q, homeUrl(c)) + '<div><div class="t">고래영어 슈퍼노바 · 집에서 공부</div><div class="n">' + esc(s.name) + '</div>' +
          '<div class="k">' + esc(c) + '</div><div class="h">휴대폰 카메라로 QR을 찍으세요.<br>QR이 안 되면 주소창에 아래 주소 + 코드를 넣으세요.<br>' + esc(homeUrl('').replace(/#h=$/, '')) + '</div></div></div>';
      }).join('') + '</div></body></html>';
  }
  function printQr(q, list) {
    var fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(fr);
    fr.onload = function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { UI.toast('인쇄 창을 열지 못했습니다', true); } setTimeout(function () { fr.remove(); }, 60000); };
    fr.srcdoc = qrCardsHtml(q, list);
  }

  /* ---------- 6. 자료 ---------- */
  function dataView() {
    var rec = Store.snContent('sn1'), c = SN.content();
    return '<div class="card"><div class="card-b">' +
      (c ? '<p><span class="tag ok">불러옴</span> <b>' + esc(rec.level || 'Supernova 1') + '</b> · 문장 ' + rec.sentences + '개 · 지문 ' + SN.unitCount('R') + '개 · 문법노트 ' + SN.unitCount('N') + '파트</p>' +
        '<p class="hint">자료는 학원 계정으로 로그인한 기기끼리만 공유됩니다. 학생용 태블릿도 같은 계정으로 로그인해 두면 자동으로 받습니다.</p>'
        : '<p><span class="tag bad">아직 없음</span> 교재 자료 파일(supernova1-data.json)을 불러와 주세요. 한 번만 하면 됩니다.</p>') +
      '<p><label class="btn primary">자료 파일 불러오기<input type="file" id="sn-file" accept=".json,application/json" hidden></label></p>' +
      (c && c.notes ? '<h4>자료 출처</h4><ul>' + c.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
      '<h4>학생용 화면</h4><p>학원 태블릿·PC에서 <a href="supernova.html" target="_blank" rel="noopener">supernova.html (학생 슈퍼노바 학습) ↗</a> 을 열고, 출결 태블릿처럼 학원 계정으로 한 번 로그인해 두세요. 학생은 출결번호 4자리로 들어갑니다.</p>' +
      '<p>집에서는 [학생 진도 → 집에서 공부 · QR 카드]에서 학생별 QR 카드를 인쇄해 나눠 주세요. 학원 계정 없이 자기 숙제만 열립니다.</p>' +
    '</div></div>';
  }

  /* ---------- 그리기 ---------- */
  function render(el) {
    var body = !SN.hasContent() && tab !== 'data' ? '<div class="card"><div class="card-b">교재 자료가 아직 없습니다. <button class="btn primary" data-tab="data">자료 불러오기로 가기</button></div></div>'
      : tab === 'plan' ? planView() : tab === 'teach' ? teachView() : tab === 'review' ? reviewView() : tab === 'report' ? reportView() : tab === 'progress' ? progressView() : dataView();
    el.innerHTML = '<div class="sn-root"><div class="sn-tabs">' + TABS.map(function (t) {
      return '<button class="btn ' + (t[0] === tab ? 'primary' : 'ghost') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '<a class="btn ghost" href="supernova.html" target="_blank" rel="noopener" style="margin-left:auto">학생 화면 열기 ↗</a></div>' + body + '</div>';
    bind(el.firstChild, el);
    if (lecCtl && lecCtl.stop) lecCtl.stop();
    lecCtl = tab === 'teach' && tPart === 'lec' ? SN.bindLecture(el.firstChild) : null;
  }
  var lecCtl = null;

  function bind(root, el) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button,[data-tab],[data-pick],.sn-vc'); if (!b || !root.contains(b)) return;
      var d = b.dataset;
      if (d.say) { e.stopPropagation(); say(d.say); return; }
      if (d.tab) { tab = d.tab; render(el); return; }
      if (d.part) { tPart = d.part; render(el); return; }
      if (d.period) { period = d.period; render(el); return; }
      if (d.pick) { pickSid = d.pick; render(el); return; }
      if (b.classList.contains('sn-vc')) { b.classList.toggle('mark'); return; }
      if (b.hasAttribute('data-reveal')) { b.parentNode.querySelectorAll('[data-ans="1"]').forEach(function (x) { x.classList.add('on'); }); return; }
      if (d.next) {
        var p = d.next.split('|'), a = (SN.classPlan(p[0]).assign || {})[p[1]] || {}, end = a.to || a.unit, len = Math.max(0, end - a.unit), max = SN.unitCount(p[1]);
        if (end < max) { var nf = end + 1; setAssign(p[0], p[1], { unit: nf, to: Math.min(max, nf + len), due: '' }); UI.toast('다음 범위로 바꿨습니다'); }
        render(el); return;
      }
      if (d.start) { var q = d.start.split('|'); editStart(q[0], q[1], el); return; }
      if (d.wrong) { showWrong(d.wrong); return; }
      if (d.check) { var w = Store.snWork(d.check); w.checked = true; Store.saveSnWork(w); render(el); return; }
      if (d.retry) { var w2 = Store.snWork(d.retry); w2.retry = true; w2.checked = true; Store.saveSnWork(w2); UI.toast('학생 화면에 "다시 풀기"로 표시됩니다'); render(el); return; }
      if (b.id === 'sn-checkall') {
        UI.confirm('지금 보이는 결과를 모두 "확인함"으로 바꿀까요?', function () {
          root.querySelectorAll('[data-check]').forEach(function (x) { var w3 = Store.snWork(x.dataset.check); w3.checked = true; Store.saveSnWork(w3); });
          render(el);
        }); return;
      }
      if (b.id === 'sn-present') { present(SN.sentences(tUnit)); return; }
      if (b.id === 'sn-wb') { workbookDialog(); return; }
      if (b.id === 'sn-qr') { qrDialog(el); return; }
      if (b.id === 'sn-fp') { fontStep = Math.min(6, fontStep + 1); render(el); return; }
      if (b.id === 'sn-fm') { fontStep = Math.max(-2, fontStep - 1); render(el); return; }
      if (b.id === 'sn-remake') { var me = Store.student(pickSid); if (me) root.querySelector('#sn-msg').value = parentMessage(me); return; }
      if (b.id === 'sn-copy') {
        var t = root.querySelector('#sn-msg');
        var fallback = function () { t.select(); try { document.execCommand('copy'); UI.toast('복사했습니다. 카톡에 붙여넣으세요'); } catch (x) { UI.toast('문장을 직접 선택해 복사해 주세요', true); } };
        try { navigator.clipboard.writeText(t.value).then(function () { UI.toast('복사했습니다. 카톡에 붙여넣으세요'); }, fallback); } catch (x) { fallback(); }
        return;
      }
    });
    root.addEventListener('change', function (e) {
      var t = e.target, d = t.dataset;
      if (d.mode) { var p = SN.classPlan(d.mode); p.mode = t.value; Store.saveSnPlan(p); UI.toast('수업 방식을 바꿨습니다'); render(el); return; }
      if (d.unit) {
        var a = d.unit.split('|'), cur = (SN.classPlan(a[0]).assign || {})[a[1]] || {};
        var len = cur.unit ? Math.max(0, (cur.to || cur.unit) - cur.unit) : (a[1] === 'N' ? 0 : 5), u = +t.value || null;
        setAssign(a[0], a[1], { unit: u, to: u ? Math.min(SN.unitCount(a[1]), u + len) : null }); render(el); return;
      }
      if (d.to) { var a2 = d.to.split('|'); setAssign(a2[0], a2[1], { to: +t.value }); render(el); return; }
      if (d.due) { var b2 = d.due.split('|'); setAssign(b2[0], b2[1], { due: t.value }); return; }
      if (d.tg) { var box = root.querySelector('#sn-text'); if (box) box.classList.toggle('no-' + d.tg, !t.checked); return; }
      if (t.id === 'sn-cls') { classFilter = t.value; pickSid = ''; render(el); return; }
      if (t.id === 'sn-only') { onlyUnchecked = t.checked; render(el); return; }
      if (t.id === 'sn-tu') { tUnit = +t.value; render(el); return; }
      if (t.id === 'sn-file' && t.files[0]) {
        var r = new FileReader();
        r.onload = function () {
          try { var n = SN.importContent(r.result); UI.toast('자료를 불러왔습니다 (문장 ' + n + '개)'); render(el); }
          catch (err) { UI.toast(err.message || '파일을 읽지 못했습니다', true); }
        };
        r.readAsText(t.files[0]);
      }
    });
  }

  return { title: title, sub: sub, render: render, _workbookHtml: workbookHtml, _parentMessage: parentMessage, _qrCardsHtml: qrCardsHtml, _homeUrl: homeUrl };
})();
