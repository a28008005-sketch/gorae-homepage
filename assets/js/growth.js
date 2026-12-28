/* ===== 교재별 성장 분석표 (2026-12-29 추가) =====
 * 웨일튜터 기록(boards.wt)을 교재 한 권 단위로 분석해, 학부모님께 보낼 분석표를 한 번에 만듭니다.
 *
 * 분석하는 영역 (웨일튜터가 레슨마다 주는 점수)
 *   ai 배운 내용 이해   Day1~4 AI 테스트
 *   wk 누적 복습 실력   Day5 위클리 AI 테스트(20문제) — 여러 날 배운 것을 섞어 풀기
 *   dt 수업 내용 기억   데일리테스트 (0점은 '기록 안 함'과 구분되지 않아 뺍니다)
 *   do 끝까지 해내는 습관   수업한 날 중 AI 테스트까지 마친 비율
 * 단어 · 핵심문장 점수는 거의 모두 100점이라 강약을 가려내지 못해 진단에 쓰지 않습니다.
 * 웨일튜터가 주는 것은 점수까지이고, 어떤 문항을 틀렸는지는 오지 않습니다. 그래서 문항 이야기는 쓰지 않습니다.
 *
 * 학부모용에는 점수 · 안 한 횟수를 적지 않습니다. 학원 평균 이상인 영역만 '돋보인 점'에 올리고,
 * 약한 영역은 숨기지 않되 '다음 교재에서 키울 부분'으로 바꿔 말합니다. 링크에도 점수를 담지 않습니다.
 * 선생님용 숫자는 현황판 학생 창의 [성장 분석] 탭에만 나옵니다.
 *
 * 저장: r.reports = { 'WE-L2V2': { at, a: { ai: 82, ... }, f: ['wk'] } }  — 다음 교재에서 나아졌는지 비교하는 데 씁니다.
 */
var Growth = (function () {
  var AREAS = ['ai', 'wk', 'dt', 'do'];
  var NAME = { ai: '배운 내용 이해', wk: '누적 복습 실력', dt: '수업 내용 기억', 'do': '끝까지 해내는 습관' };
  var NEED = { ai: 4, wk: 2, dt: 4, 'do': 6 };   // 이보다 기록이 적으면 그 영역은 판단하지 않습니다
  var STEP = 5;                                  // 이만큼 달라져야 '나아졌다'고 봅니다

  function mean(a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : null; }

  /* ---------- 교재별 분석 ---------- */
  function dedupe(r) {
    var by = {};
    WT.dayList(r).forEach(function (d) {
      if (!d.p || d.p.n > 20) return;
      var b = by[d.p.book] = by[d.p.book] || {}, old = b[d.p.n];
      // 같은 레슨을 두 번 했으면 AI 테스트를 본 쪽 · 나중 날짜
      if (!old || d.pct != null || old.pct == null) b[d.p.n] = d;
    });
    return by;
  }
  /** 공부한 교재 목록 (오래된 순) */
  function books(r) {
    var by = dedupe(r);
    return Object.keys(by).map(function (k) {
      var rows = Object.keys(by[k]).map(function (n) { return by[k][n]; }).sort(function (a, b) { return a.p.n - b.p.n; });
      var dates = rows.map(function (x) { return x.date; }).sort();
      return { key: k, rows: rows, from: dates[0], to: dates[dates.length - 1] };
    }).sort(function (a, b) { return a.to < b.to ? -1 : 1; });
  }

  function analyze(b) {
    var v = { ai: [], wk: [], dt: [] }, unit = { 1: [], 2: [], 3: [], 4: [] }, half = [[], []], took = 0;
    b.rows.forEach(function (x) {
      if (x.pct != null) {
        took++;
        v[x.p.d === 5 ? 'wk' : 'ai'].push(x.pct);
        unit[x.p.u].push(x.pct);
        if (x.p.d !== 5) half[x.p.u <= 2 ? 0 : 1].push(x.pct);
      }
      if (x.p.d !== 5 && x.dt > 0) v.dt.push(x.dt);
    });
    var a = {}, n = { ai: v.ai.length, wk: v.wk.length, dt: v.dt.length, 'do': b.rows.length };
    ['ai', 'wk', 'dt'].forEach(function (k) { a[k] = n[k] >= NEED[k] ? mean(v[k]) : null; });
    a['do'] = n['do'] >= NEED['do'] ? Math.round(took / b.rows.length * 100) : null;
    var us = [1, 2, 3, 4].filter(function (u) { return unit[u].length >= 2; })
      .map(function (u) { return { u: u, v: mean(unit[u]) }; }).sort(function (x, y) { return y.v - x.v; });
    return { a: a, n: n, took: took, days: b.rows.length,
      best: us.length >= 2 && us[0].v - us[us.length - 1].v >= 12 ? us[0].u : 0,
      low: us.length >= 2 && us[0].v - us[us.length - 1].v >= 12 ? us[us.length - 1].u : 0,
      rise: half[0].length >= 3 && half[1].length >= 3 ? mean(half[1]) - mean(half[0]) : null,
      even: v.ai.length >= 6 ? Math.max.apply(null, v.ai) - Math.min.apply(null, v.ai) <= 30 : false };
  }

  /** 비교 기준 — 우리 학원 학생들의 최근 교재 평균. 파닉스와 레벨 교재는 5명이 넘으면 따로 봅니다 */
  function peers(phonics) {
    var all = [], same = [];
    Store.students({ active: true }).forEach(function (s) {
      var r = Store.board(s.id);
      if (!r || !r.wt) return;
      books(r).slice(-2).forEach(function (b) {
        if (b.rows.length < 6) return;
        var x = analyze(b).a;
        all.push(x);
        if ((WT.bookInfo(b.key) || {}).phonics === phonics) same.push(x);
      });
    });
    var use = same.length >= 5 ? same : all, out = { n: use.length };
    AREAS.forEach(function (k) { out[k] = mean(use.map(function (x) { return x[k]; }).filter(function (x) { return x != null; })); });
    return out;
  }

  function finished(r, b) {
    var last = books(r).slice(-1)[0];
    return (last && last.key !== b.key) || (r.wt && r.wt.done === b.key) || (WT.bookKey(r) !== b.key) ||
      b.rows.some(function (x) { return x.p.n === 20; });
  }
  function enough(b) { return AREAS.filter(function (k) { return k !== 'do' && analyze(b).a[k] != null; }).length > 0; }

  /** 한 번 눌렀을 때 만들 교재: 끝났는데 아직 안 만든 최근 교재 → 없으면 지금 교재(중간 분석) */
  function target(r) {
    var list = books(r).filter(enough);
    var recent = U.daysAgo(30);
    for (var i = list.length - 1; i >= 0; i--) {
      if (finished(r, list[i]) && list[i].to >= recent && !(r.reports || {})[list[i].key]) return list[i];
    }
    return list[list.length - 1] || null;
  }
  function ready(sid) {
    var r = Store.board(sid);
    if (!r || !r.wt) return null;
    var b = target(r);
    return b && finished(r, b) && b.to >= U.daysAgo(30) && !(r.reports || {})[b.key] ? b : null;
  }
  function readyList() { return Store.students({ active: true }).filter(function (s) { return Shell.mine(s) && ready(s.id); }); }

  /** 한 학생 · 한 교재의 진단 (선생님용 숫자까지) */
  function diagnose(sid, key) {
    var r = Store.board(sid);
    if (!r || !r.wt) return null;
    var list = books(r), i, b = null, prev = null;
    if (!key) { var t = target(r); if (!t) return null; key = t.key; }
    for (i = 0; i < list.length; i++) if (list[i].key === key) { b = list[i]; prev = list[i - 1] || null; }
    if (!b) return null;
    var x = analyze(b), info = WT.bookInfo(key) || { name: key }, base = peers(!!info.phonics), reps = r.reports || {};
    var pa = prev ? (reps[prev.key] && reps[prev.key].a) || analyze(prev).a : null;
    var good = AREAS.filter(function (k) { return x.a[k] != null && base[k] != null && x.a[k] >= base[k]; });
    var low = AREAS.filter(function (k) { return x.a[k] != null && good.indexOf(k) < 0; })
      .sort(function (p, q) { return (x.a[p] - base[p]) - (x.a[q] - base[q]); });
    var up = pa ? AREAS.filter(function (k) { return x.a[k] != null && pa[k] != null && x.a[k] - pa[k] >= STEP; }) : [];
    // 모두 평균 이상이면 가장 여유가 적은 한 가지를 '더 높이기'로 고릅니다
    var focus = low.length ? low.slice(0, 2)
      : good.slice().sort(function (p, q) { return (x.a[p] - base[p]) - (x.a[q] - base[q]); }).slice(0, 1);
    var promised = prev && reps[prev.key] ? reps[prev.key].f || [] : [];
    var at = Store.summarize(sid, b.from, b.to);
    return { sid: sid, key: key, name: info.name, phonics: !!info.phonics, b: b, x: x, base: base, prev: prev, pa: pa,
      good: good, low: low, up: up, focus: focus, stretch: !low.length, promised: promised,
      done: finished(r, b), attend: at.total >= 8 && at.rate >= 95, saved: reps[key] || null };
  }

  /* ---------- 학부모용 문장 ---------- */
  var GOOD = {
    ai: ['그날 배운 내용을 바로 이해해요', '수업에서 배운 내용을 문제에 적용하는 힘이 안정적입니다. 새로운 내용을 받아들이는 속도도 좋습니다.'],
    wk: ['배운 것을 오래 기억해요', '여러 날에 걸쳐 배운 내용이 섞여 나와도 침착하게 풀어냈습니다. 그때그때 외운 것이 아니라 실력으로 쌓이고 있습니다.'],
    dt: ['수업 내용을 꼼꼼히 챙겨요', '수업이 끝난 뒤 확인하는 데일리테스트에서 배운 내용을 잘 간직하고 있었습니다.'],
    'do': ['시작한 공부를 끝까지 마쳐요', '수업 마지막 단계인 AI 테스트까지 스스로 마무리하는 습관이 자리 잡혔습니다.']
  };
  var FOCUS = {
    ai: ['배운 내용을 한 번 더 확인하기', '새로 배운 내용이 완전히 자기 것이 되도록, 테스트 뒤에 헷갈린 부분을 한 번 더 짚어 주면 좋겠습니다.',
      '테스트를 마친 뒤 선생님과 함께 헷갈린 부분을 다시 확인합니다.', '오늘 배운 문장 하나를 부모님께 소리 내어 읽어 드리게 해 주세요.'],
    wk: ['지난 내용을 섞어서 복습하기', '하루하루는 잘 따라오고 있습니다. 며칠 지난 내용까지 함께 떠올리는 연습을 더하면 실력이 한층 단단해집니다.',
      '위클리테스트 전에 그 주에 배운 내용을 카드로 다시 복습합니다.', '주말에 그 주에 배운 단어와 문장을 5분만 함께 훑어봐 주세요.'],
    dt: ['수업 직후 바로 기억하기', '배운 직후에 스스로 떠올려 보는 연습을 늘리면 기억이 훨씬 오래갑니다.',
      '수업을 마칠 때 그날의 핵심 단어와 문장을 다시 말해 보게 합니다.', '집에 오면 오늘 배운 단어 세 개만 물어봐 주세요.'],
    'do': ['마지막 단계까지 마무리하기', '배운 것을 테스트로 확인하는 마지막 단계까지 꾸준히 이어 가면, 지금의 노력이 더 또렷한 결과로 나타납니다.',
      '하원 전에 AI 테스트까지 마쳤는지 선생님이 함께 확인합니다.', '"오늘 마지막 테스트까지 했어?" 하고 가볍게 물어봐 주세요.']
  };
  /** 하루하루가 잘 되는 아이에게만 어울리는 문장이라, 이해 영역도 낮으면 바꿔 씁니다 */
  function focusText(d, k) {
    if (k === 'wk' && d.good.indexOf('ai') < 0) return '배운 내용을 며칠 뒤에 다시 꺼내 보는 연습을 더하면 실력이 한층 단단해집니다.';
    return FOCUS[k][1];
  }

  function strengths(d) {
    var out = d.good.slice().sort(function (p, q) { return (d.x.a[q] - d.base[q]) - (d.x.a[p] - d.base[p]); })
      .map(function (k) { return { t: GOOD[k][0], d: GOOD[k][1] }; });
    var extra = [];
    if (d.x.rise != null && d.x.rise >= STEP) extra.push({ t: '뒤로 갈수록 더 잘했어요', d: '교재 앞부분보다 뒷부분에서 더 좋은 모습을 보였습니다. 내용이 어려워지는 구간에서 오히려 힘이 붙었습니다.' });
    d.up.forEach(function (k) { if (d.good.indexOf(k) < 0) extra.push({ t: NAME[k] + '이 자랐어요', d: '지난 교재보다 눈에 띄게 좋아졌습니다. 꾸준히 연습한 시간이 결과로 이어지고 있습니다.' }); });
    if (d.x.even && !d.x.low && d.good.indexOf('ai') >= 0) extra.push({ t: '기복 없이 꾸준해요', d: '날마다 고른 모습으로 학습했습니다. 컨디션에 흔들리지 않는 것은 큰 장점입니다.' });
    if (d.attend) extra.push({ t: '성실하게 자리를 지켜요', d: '이번 교재를 공부하는 동안 결석이 거의 없었습니다. 꾸준함은 영어 실력의 가장 든든한 바탕입니다.' });
    if (d.x.best) extra.push({ t: 'Unit ' + d.x.best + '에서 특히 돋보였어요', d: '이번 교재의 네 유닛 가운데 Unit ' + d.x.best + ' 내용을 가장 자신 있게 풀어냈습니다.' });
    var all = out.slice(0, 2).concat(extra).concat(out.slice(2)).slice(0, 3);
    if (all.length) return all;
    // 평균 이상인 영역이 아직 없는 아이 — 잘한다고 부풀리지 않고, 아이 안에서 가장 나은 영역을 짚어 줍니다
    var top = d.low[d.low.length - 1];
    return top ? [{ t: NAME[top] + '에서 가장 힘을 냈어요', d: '이번 교재에서 아이가 상대적으로 가장 자신 있게 해낸 부분입니다. 여기서 얻은 자신감을 다른 영역으로 넓혀 가겠습니다.' }] : [];
  }

  function headline(d) {
    if (d.x.rise != null && d.x.rise >= STEP) return '교재를 해 나갈수록 힘이 붙은 시간이었습니다.';
    if (d.up.length) return '지난 교재보다 한 걸음 더 자랐습니다.';
    if (d.good.length >= 3) return (d.low.length ? '여러 영역에서' : '모든 영역에서 고르게') + ' 탄탄한 모습을 보여 주었습니다.';
    if (d.good.length) return NAME[d.good[0]] + '에서 강점이 또렷하게 드러났습니다.';
    return '다음 교재에서 무엇을 챙기면 좋을지 분명해진 시간이었습니다.';
  }

  /** 링크에 담기는 내용 — 문장만 있고 점수는 없습니다 */
  function build(sid, key, note) {
    var d = diagnose(sid, key), s = Store.student(sid);
    if (!d || !s || !enough(d.b)) return null;
    var ac = Store.get().academy;
    var follow = d.promised.map(function (k) {
      if (d.x.a[k] == null || !d.pa || d.pa[k] == null) return null;
      var better = d.x.a[k] - d.pa[k] >= STEP || (d.good.indexOf(k) >= 0 && d.x.a[k] >= d.pa[k]);
      return { t: NAME[k], up: better, d: better ? '함께 챙긴 뒤로 좋아졌습니다. 이 흐름을 계속 이어 가겠습니다.' : '아직 자리를 잡아 가는 중입니다. 방법을 바꿔 가며 계속 챙기겠습니다.' };
    }).filter(Boolean);
    return { v: 1, kind: 'growth',
      academy: { name: ac.name, campus: ac.campus, phone: ac.phone, address: ac.address },
      student: { name: s.name, grade: s.grade || '' },
      book: d.name, mid: !d.done, period: { from: d.b.from, to: d.b.to },
      head: headline(d), good: strengths(d),
      grew: d.up.map(function (k) { return NAME[k]; }), prev: d.prev && d.up.length ? (WT.bookInfo(d.prev.key) || {}).name || '' : '',
      follow: follow, stretch: d.stretch,
      focus: d.focus.map(function (k, i) {
        return { t: FOCUS[k][0], d: (d.stretch ? '지금도 잘하고 있습니다. ' : '') + focusText(d, k) +
            (i === 0 && d.x.low && k !== 'do' ? ' 특히 Unit ' + d.x.low + ' 내용을 먼저 다시 살펴보겠습니다.' : ''),
          a: FOCUS[k][2], h: FOCUS[k][3] };
      }),
      n: d.x.took, note: String(note || '').trim(), issuedAt: U.ymd() };
  }

  /* ---------- 분석표 화면 (학부모 · 미리보기 공용) ---------- */
  function html(p) {
    var e = U.esc;
    return '<article class="gr">' +
      '<header class="gr-hd"><div class="gr-ac">' + e(p.academy.name) + ' ' + e(p.academy.campus || '') + '</div>' +
        '<h1>' + e(p.student.name) + ' 학생<br>' + e(p.book) + (p.mid ? ' 중간 분석표' : ' 성장 분석표') + '</h1>' +
        '<p>' + e(U.human(p.period.from)) + ' ~ ' + e(U.human(p.period.to)) + '</p></header>' +
      '<div class="gr-bd"><p class="gr-head">' + e(p.head) + '</p>' +
      (p.good.length ? '<section><h2>이번 교재에서 돋보인 점</h2>' + p.good.map(function (g) {
        return '<div class="gr-good"><b>' + e(g.t) + '</b><p>' + e(g.d) + '</p></div>'; }).join('') + '</section>' : '') +
      (p.grew.length ? '<section><h2>지난 교재' + (p.prev ? '(' + e(p.prev) + ')' : '') + '보다 자란 부분</h2><div class="gr-up">' + p.grew.map(function (t) {
        return '<span>' + Icon.svg('stats', 15) + e(t) + '</span>'; }).join('') + '</div></section>' : '') +
      (p.follow.length ? '<section><h2>지난번에 챙기기로 한 부분</h2>' + p.follow.map(function (f) {
        return '<div class="gr-fl' + (f.up ? ' up' : '') + '"><b>' + e(f.t) + '</b><em>' + (f.up ? '좋아졌어요' : '계속 챙기는 중') + '</em><p>' + e(f.d) + '</p></div>'; }).join('') + '</section>' : '') +
      '<section><h2>' + (p.stretch ? '다음 교재에서 더 높일 부분' : '다음 교재에서 함께 키울 부분') + '</h2>' + p.focus.map(function (f) {
        return '<div class="gr-fc"><b>' + e(f.t) + '</b><p>' + e(f.d) + '</p><dl><dt>학원에서</dt><dd>' + e(f.a) + '</dd><dt>가정에서</dt><dd>' + e(f.h) + '</dd></dl></div>'; }).join('') + '</section>' +
      (p.note ? '<section><h2>선생님 한마디</h2><p class="gr-note">' + e(p.note) + '</p></section>' : '') +
      '<footer>웨일튜터에서 직접 푼 테스트 ' + (+p.n || 0) + '회를 바탕으로 분석했습니다. 돋보인 점은 학원 평균과 아이의 학습 흐름을 함께 보고 골랐습니다.<br>' +
        e(p.academy.name) + ' ' + e(p.academy.campus || '') + (p.academy.phone ? ' · ' + e(p.academy.phone) : '') + ' · ' + e(p.issuedAt) + '</footer></div></article>';
  }

  function renderPublic(el, p) {
    document.title = p.student.name + ' ' + p.book + ' 분석표 · ' + p.academy.name;
    el.innerHTML = '<div class="share-view">' + html(p) + '<div class="row end no-print" style="margin-top:16px"><button class="btn" id="gr-pr">인쇄 / PDF 저장</button></div></div>';
    el.querySelector('#gr-pr').addEventListener('click', function () { window.print(); });
  }

  /** 학부모님이 비밀번호 없이 열 수 있는 주소 */
  function linkFor(p) {
    var base = U.publicBase();
    if (location.hostname === 'staff.whalejinju.kr' && !/\/p\//.test(base) && base.indexOf(location.origin) === 0) base = location.origin + '/p/';
    return base + '#/report?d=' + U.encodeData(p);
  }

  /* ---------- 한 번에 만들기 ---------- */
  function save(sid, key) {
    var r = Store.board(sid), d = diagnose(sid, key);
    r.reports = r.reports || {};
    r.reports[d.key] = { at: U.ymd(), a: d.x.a, f: d.focus };
    Store.saveBoard(r);
  }
  function open(sid, key, after) {
    var s = Store.student(sid), p = build(sid, key);
    if (!p) { UI.toast((s ? s.name + ' · ' : '') + 'AI 테스트 기록이 아직 적어 분석표를 만들 수 없습니다.', true); return; }
    var dg = diagnose(sid, key), k = dg.key;
    save(sid, k);
    UI.modal({
      title: s.name + ' 분석표', wide: true,
      body: (dg.good.length ? '' : '<p class="notify-state">평균 이상인 영역이 아직 없는 학생입니다. 분석표만 보내기보다 짧은 전화 상담과 함께 전하시길 권합니다.</p>') +
        '<div id="gr-prev">' + html(p) + '</div>' +
        '<label class="fld no-print" style="margin-top:16px">선생님 한마디 (안 적어도 됩니다)<textarea id="gr-note" rows="2" placeholder="예: 발표할 때 목소리가 정말 커졌어요."></textarea></label>' +
        '<p class="hint" style="margin:10px 0 0">점수와 안 한 횟수는 학부모님 화면과 링크에 들어가지 않습니다. 자세한 숫자는 학생 창의 [성장 분석] 탭에서 보세요.</p>',
      footer: '<button class="btn" id="gr-print">인쇄 / PDF</button><a class="btn" id="gr-view" target="_blank" rel="noopener">학부모 화면 보기</a><button class="btn primary" id="gr-copy">카톡으로 보낼 글 복사</button>',
      onMount: function (w) {
        var view = w.querySelector('#gr-view');
        view.href = linkFor(p);
        w.querySelector('#gr-note').addEventListener('input', function (ev) {
          p.note = ev.target.value.trim(); w.querySelector('#gr-prev').innerHTML = html(p); view.href = linkFor(p);
        });
        w.querySelector('#gr-copy').addEventListener('click', function () {
          U.copy('안녕하세요, ' + [p.academy.name, p.academy.campus].filter(Boolean).join(' ') + '입니다.\n' + p.student.name + ' 학생이 ' + p.book +
            (p.mid ? ' 교재를 열심히 공부하고 있어' : ' 교재를 마쳐') + ' 분석표를 보내드립니다.\n\n' + linkFor(p))
            .then(function () { UI.toast('복사했습니다. 카톡에 붙여 넣어 주세요.'); })
            .catch(function () { UI.toast('복사에 실패했습니다. 학부모 화면을 열어 주소를 복사해 주세요.', true); });
        });
        // 창 전체가 아니라 분석표만 인쇄되도록 학부모 화면과 같은 틀로 바꿔 인쇄합니다
        w.querySelector('#gr-print').addEventListener('click', function () {
          document.body.classList.add('gr-printing'); window.print(); document.body.classList.remove('gr-printing');
        });
      }
    });
    if (after) after();
  }

  /** 현황판 교재 칸의 버튼 */
  function button(sid) {
    var r = Store.board(sid);
    if (!r || !r.wt || !target(r)) return '';
    var rd = ready(sid), b = rd || target(r), sent = (r.reports || {})[b.key];
    return '<button class="btn sm gr-btn' + (rd ? ' primary' : '') + '" data-act="growth" title="' + U.esc((WT.bookInfo(b.key) || {}).name || '') + '">' +
      (rd ? '분석표 만들기' : sent ? '분석표 ✓ ' + U.esc(U.shortDate(sent.at)) : '중간 분석표') + '</button>';
  }

  /* ---------- 선생님용 [성장 분석] 탭 ---------- */
  function tab(s, r) {
    var list = books(r || {}).filter(function (b) { return b.rows.length >= 4; }).slice(-5), d = diagnose(s.id);
    if (!list.length || !d) return '<div class="bd-sec"><p class="hint">웨일튜터 기록이 아직 적습니다. AI 테스트가 4회 이상 쌓이면 분석이 나옵니다.</p></div>';
    var cols = list.map(function (b) { return { b: b, a: analyze(b).a, i: WT.bookInfo(b.key) || { name: b.key } }; });
    var cur = cols[cols.length - 1], cd = diagnose(s.id, cur.b.key);
    return '<div class="bd-sec"><h4>교재별 변화</h4><div class="table-wrap"><table class="tbl" style="min-width:auto"><thead><tr><th>영역</th>' +
        cols.map(function (c) { return '<th>' + U.esc(c.i.name) + '<br><small>' + c.b.rows.length + '회차</small></th>'; }).join('') + '<th>학원 평균</th></tr></thead><tbody>' +
        AREAS.map(function (k) {
          return '<tr><td class="nm">' + NAME[k] + '</td>' + cols.map(function (c, i) {
            var v = c.a[k], p = i ? cols[i - 1].a[k] : null, df = v != null && p != null ? v - p : 0;
            return '<td>' + (v == null ? '<span class="hint">기록 적음</span>' : '<b>' + v + '</b>' +
              (Math.abs(df) >= STEP ? ' <span class="tag ' + (df > 0 ? 'ok' : 'bad') + '">' + (df > 0 ? '▲ ' : '▼ ') + Math.abs(df) + '</span>' : '')) + '</td>';
          }).join('') + '<td>' + (cd.base[k] == null ? '-' : cd.base[k]) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="hint" style="margin:8px 0 0">이해 · 복습 · 기억은 평균 점수, 습관은 수업한 날 중 AI 테스트까지 마친 비율(%)입니다. ' + STEP + '점 넘게 달라지면 표시합니다.</p></div>' +
      '<div class="bd-sec"><h4>지금 교재 진단 · ' + U.esc(cur.i.name) + '</h4><ul class="gr-ul">' +
        '<li>평균 이상: ' + (cd.good.map(function (k) { return NAME[k]; }).join(', ') || '아직 없음') + '</li>' +
        '<li>보강할 영역: ' + (cd.low.map(function (k) { return NAME[k] + ' (평균보다 ' + (cd.base[k] - cd.x.a[k]) + ' 낮음)'; }).join(', ') || '없음') + '</li>' +
        (cd.x.low ? '<li>가장 약한 유닛: Unit ' + cd.x.low + ' · 가장 강한 유닛: Unit ' + cd.x.best + '</li>' : '') +
        (cd.x.rise != null ? '<li>교재 앞부분 → 뒷부분: ' + (cd.x.rise > 0 ? '+' : '') + cd.x.rise + '점</li>' : '') +
        cd.promised.map(function (k) {
          var v = cd.x.a[k], p = cd.pa && cd.pa[k];
          return '<li>지난 분석표에서 챙기기로 한 「' + NAME[k] + '」: ' + (v == null || p == null ? '아직 기록이 적어 판단 전' : p + ' → ' + v + (v - p >= STEP ? ' 개선됨' : v - p <= -STEP ? ' 떨어짐, 상담 권장' : ' 비슷함')) + '</li>';
        }).join('') + '</ul></div>' +
      '<div class="bd-sec"><h4>분석표 만들기</h4><div class="bd-chips">' + cols.slice().reverse().filter(function (c) { return enough(c.b); }).map(function (c) {
        var done = (r.reports || {})[c.b.key];
        return '<button class="btn sm" data-act="growth" data-k="' + c.b.key + '">' + U.esc(c.i.name) + (done ? ' ✓' : '') + '</button>'; }).join('') + '</div></div>';
  }

  return { books: books, analyze: analyze, diagnose: diagnose, build: build, html: html, renderPublic: renderPublic, linkFor: linkFor,
    open: open, button: button, ready: ready, readyList: readyList, tab: tab };
})();
