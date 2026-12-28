/* ===== 먼슬리 리포트카드 (2026-12-29 추가) =====
 * 본사 [성적 등록] 화면은 학생마다 이름 · 학교 · 학년 · 시험 · 코멘트 · 단어시험 20칸을 손으로 넣어야 합니다.
 * 여기서는 영역별 맞은 개수만 넣으면 나머지를 원생관리 기록으로 채워 카드를 만듭니다.
 *
 *   점수      본사와 같은 방식 — 맞은 개수 100%, 태도 점수를 넣으면 시험 50% + 태도 50%
 *   전국평균  본사 성적표에 교재별로 고정된 값 (NAT). 확인하지 못한 교재는 비워 두고 카드에도 넣지 않습니다
 *   학원평균  Store.grades 에 쌓인 같은 교재 성적의 평균 (3명부터)
 *
 * 저장은 Store.grades 한 곳에 합니다. 그래서 시험 기록 · 성장 분석표에도 그대로 이어집니다.
 *   { exam, areas, score, rc: { m: '2026-12', c: { listening: 9, … }, at: 95 | '', note: '' } }
 */
var ReportCard = (function () {
  var e = U.esc;
  var KO = { Listening: '듣기', Reading: '읽기', Voca: '어휘', Writing: '쓰기', Grammar: '문법' };
  /** 본사 성적 등록 화면의 영역별 문항 수 (2026-12-29 확인) */
  function items(key) {
    if (/^SN/.test(key)) return [['Listening', 7], ['Reading', 10], ['Voca', 20], ['Grammar', 20]];
    if (/^WE-L0/.test(key)) return [['Listening', 10], ['Reading', 10], ['Voca', 5]];
    var late = /^WE-L5V[2-6]$/.test(key);
    return [['Listening', 5], ['Reading', 6], ['Voca', 6], ['Writing', late ? 6 : 4], ['Grammar', late ? 2 : 4]];
  }
  /** 본사 성적표의 전국 평균 — 듣기 · 읽기 · 어휘 (· 쓰기 · 문법) */
  var NAT = {
    'WE-L0V1': [89, 89, 87], 'WE-L0V2': [88, 87, 83], 'WE-L0V3': [91, 88, 89], 'WE-L0V4': [90, 84, 84], 'WE-L0V5': [88, 84, 85], 'WE-L0V6': [86, 81, 83],
    'WE-L1V1': [91, 85, 90, 88, 88], 'WE-L1V2': [92, 88, 90, 85, 88], 'WE-L1V3': [91, 90, 89, 86, 85], 'WE-L1V4': [93, 91, 88, 88, 85], 'WE-L1V5': [92, 86, 90, 86, 86], 'WE-L1V6': [93, 88, 91, 84, 90],
    'WE-L2V1': [90, 87, 90, 81, 86], 'WE-L2V2': [90, 92, 93, 86, 90], 'WE-L2V3': [92, 89, 91, 87, 81], 'WE-L2V4': [93, 92, 91, 84, 88], 'WE-L2V6': [90, 90, 92, 82, 82],
    'WE-L3V1': [83, 90, 84, 88, 88], 'WE-L3V2': [84, 86, 82, 84, 89], 'WE-L3V3': [83, 89, 79, 86, 89], 'WE-L3V4': [80, 90, 85, 77, 81], 'WE-L3V5': [86, 88, 84, 75, 70], 'WE-L3V6': [86, 89, 87, 77, 76],
    'WE-L4V1': [89, 89, 83, 91, 90]
  };
  var SN = [1, 2, 3, 4].map(function (n) { return 'SN' + n; });
  function examName(key) {
    if (/^SN/.test(key)) return 'Supernova ' + key.slice(2) + ' Final Test';
    var i = WT.bookInfo(key);
    return i ? (i.phonics ? 'Phonics vol.' + i.vol : i.name) : '';
  }
  function keyOf(exam) { var m = /^super\s*nova\s*(\d)/i.exec(exam || ''); return m ? 'SN' + m[1] : WT.bookFromTitle(exam); }
  function mean(a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : null; }

  /* ---------- 저장 ---------- */
  /** 시험 월 — 본사에서 가져온 성적은 등록한 달로 봅니다. 그래서 다시 입력하지 않아도 카드가 나옵니다 */
  function monthOf(g) { return g.rc ? g.rc.m : g.areas ? String(g.registeredAt || '').slice(0, 7) : ''; }
  function find(sid, key, month) {
    return Store.grades({ studentId: sid }).filter(function (g) { return monthOf(g) === month && keyOf(g.exam) === key; })[0] || null;
  }
  function areasOf(key, c, at, skipId) {
    var same = Store.grades().filter(function (g) { return g.areas && g.id !== skipId && keyOf(g.exam) === key; });
    return items(key).map(function (it, i) {
      var pct = c[it[0]] / it[1] * 100, s = Math.round(at === '' || at == null ? pct : (pct + at) / 2);
      var peers = same.map(function (g) { return g.areas.filter(function (x) { return x[0] === it[0]; })[0]; }).filter(Boolean).map(function (x) { return x[1]; });
      return [it[0], s, peers.length >= 3 ? mean(peers) : null, NAT[key] ? NAT[key][i] : null];
    });
  }
  /** c = { Listening: 9, … } · 모두 채워졌을 때만 저장합니다 */
  function save(sid, key, month, c, at) {
    var full = items(key).every(function (it) { return c[it[0]] !== '' && c[it[0]] != null && c[it[0]] >= 0 && c[it[0]] <= it[1]; });
    if (!full) return null;
    var s = Store.student(sid), g = find(sid, key, month), areas = areasOf(key, c, at, g && g.id);
    var rec = { studentId: sid, name: s.name, school: s.school || '', grade: s.grade || '', exam: examName(key), areas: areas,
      score: areas.reduce(function (a, x) { return a + x[1]; }, 0) + '/' + areas.length * 100 + '점',
      rc: { m: month, c: c, at: at, note: g && g.rc ? g.rc.note || '' : '' } };
    if (g) rec.id = g.id;
    else {
      rec.no = ''; rec.links = []; rec.memo = ''; rec.source = '리포트카드';
      rec.registeredAt = U.ymd() + ' ' + new Date().toTimeString().slice(0, 8);
    }
    Store.saveGrade(rec);
    return find(sid, key, month);
  }

  /* ---------- 카드 내용 ---------- */
  function autoNote(name, book, up, low, total, before) {
    var t = name + ' 학생이 ' + book + ' 교재를 마치고 먼슬리테스트를 보았습니다. ';
    t += up.length ? KO[up[0]] + (up[1] ? (up[0] === 'Grammar' ? '과 ' : '와 ') + KO[up[1]] : '') + ' 영역에서 특히 좋은 모습을 보여 주었습니다. ' : '끝까지 집중해서 풀어낸 모습을 칭찬해 주세요. ';
    if (before != null && total - before >= 3) t += '지난 시험보다도 한 걸음 더 올라섰습니다. ';
    t += low.length ? KO[low[0]] + ' 영역은 수업에서 한 번 더 챙기며 다음 교재로 이어 가겠습니다.' : '지금의 좋은 흐름을 다음 교재에서도 이어 가겠습니다.';
    return t;
  }
  function build(g, hide) {
    var rc = g.rc || { m: monthOf(g), at: '' };
    var s = Store.student(g.studentId), key = keyOf(g.exam), ac = Store.get().academy, cu = Curriculum.get(key), n = Curriculum.indexOf(key);
    var total = mean(g.areas.map(function (x) { return x[1]; }));
    var nat = g.areas.every(function (x) { return x[3] != null; }) ? mean(g.areas.map(function (x) { return x[3]; })) : null;
    var rank = g.areas.slice().sort(function (a, b) { return (b[1] - (b[3] || 0)) - (a[1] - (a[3] || 0)); });
    var up = rank.filter(function (x) { return x[3] != null ? x[1] >= x[3] : x[1] >= 85; }).map(function (x) { return x[0]; });
    var low = rank.slice().reverse().filter(function (x) { return x[3] != null ? x[3] - x[1] >= 5 : x[1] < 75; }).map(function (x) { return x[0]; });
    // 지난 먼슬리 — 같은 교재는 최근 것 하나만, 이번 시험까지 최대 6번
    var seen = {}, hist = Store.grades({ studentId: g.studentId }).filter(function (x) {
      var k = keyOf(x.exam); if (!x.areas || !k || seen[k] || x.registeredAt > g.registeredAt) return false; seen[k] = 1; return true;
    }).slice(0, 6).reverse().map(function (x) { return [x.exam.replace(' Final Test', ''), mean(x.areas.map(function (y) { return y[1]; }))]; });
    var before = hist.length > 1 ? hist[hist.length - 2][1] : null, book = g.exam.replace(' Final Test', '');
    var nk = n && n < 36 ? Curriculum.ORDER[n] : '', nx = Curriculum.get(nk);
    var f = Growth.TFOCUS[low[0]];
    var star = function (v) { return Math.max(1, Math.min(5, Math.round(v / 20))) * 20; };
    return {
      v: 1, kind: 'card', hide: hide ? 1 : 0,
      academy: { name: ac.name, campus: ac.campus, phone: ac.phone },
      student: { name: s.name, grade: s.grade || '', school: s.school || g.school || '', teacher: Store.scheduleOf(s).teacher || '' },
      m: rc.m, book: book, at: rc.at === '' || rc.at == null ? 0 : 1,
      // 점수를 숨긴 카드에는 숫자를 아예 싣지 않습니다 (별 개수만)
      areas: g.areas.map(function (x) { return hide ? [x[0], star(x[1]), null] : [x[0], x[1], x[3]]; }),
      sum: hide ? '' : g.areas.reduce(function (a, x) { return a + x[1]; }, 0) + ' / ' + g.areas.length * 100,
      total: hide ? null : total, over: !hide && nat != null && total > nat ? total - nat : 0,
      up: up.slice(0, 3), all: up.length === g.areas.length && nat != null,
      focus: f ? { t: f[0], a: f[2], h: f[3] } : null,
      hist: hide || hist.length < 2 ? null : hist,
      learn: cu ? { t: cu.t, u: cu.u, x: cu.x } : null, next: nx ? { b: examName(nk), t: nx.t } : null, n: n || 0, sn: /^SN/.test(key) ? +key.slice(2) : 0, last: n === 36 ? 1 : 0,
      note: rc.note || autoNote(s.name, book, up, low, total, before)
    };
  }

  /* ---------- 그림 ---------- */
  function radar(a) {
    var N = a.length, R = 78, cx = 120, cy = 104;
    function pt(i, v) { var t = -Math.PI / 2 + i * 2 * Math.PI / N; return [(cx + Math.cos(t) * R * v / 100).toFixed(1), (cy + Math.sin(t) * R * v / 100).toFixed(1)]; }
    function poly(f) { return a.map(function (x, i) { return pt(i, f(x)).join(','); }).join(' '); }
    var out = [100, 75, 50, 25].map(function (v) { return '<polygon points="' + poly(function () { return v; }) + '" fill="' + (v === 100 ? '#f3f8fc' : 'none') + '" stroke="#cfdeeb"/>'; }).join('');
    out += a.map(function (x, i) { var p = pt(i, 100); return '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="#cfdeeb"/>'; }).join('');
    if (a.every(function (x) { return x[2] != null; })) out += '<polygon points="' + poly(function (x) { return x[2]; }) + '" fill="none" stroke="#8a9bab" stroke-width="1.6" stroke-dasharray="4 3"/>';
    out += '<polygon points="' + poly(function (x) { return x[1]; }) + '" fill="#1685c7" fill-opacity=".24" stroke="#0b63a5" stroke-width="2.6" stroke-linejoin="round"/>';
    out += a.map(function (x, i) {
      var p = pt(i, x[1]), l = pt(i, 121);
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.6" fill="#003C70"/><text x="' + l[0] + '" y="' + (+l[1] + 4.5) + '" text-anchor="middle">' + KO[x[0]] + '</text>';
    }).join('');
    return '<svg class="rc-radar" viewBox="0 0 240 ' + (N === 3 ? 174 : 200) + '" role="img" aria-label="영역별 모양">' + out + '</svg>';
  }
  function histHtml(h) {
    return '<section class="rc-hist"><h3>지금까지의 먼슬리</h3><div class="rc-cols">' + h.map(function (x, i) {
      // 60점을 바닥으로 두면 낮아 보이는 폭이 과장되므로 0점부터 그립니다
      return '<div' + (i === h.length - 1 ? ' class="on"' : '') + '><b>' + x[1] + '</b><i style="height:' + Math.round(x[1] * .56) + 'px"></i><span>' + e(x[0]) + '</span></div>';
    }).join('') + '</div></section>';
  }
  /** 전체 과정은 베이직(36권) → W-MATRIX → 슈퍼노바입니다 */
  function roadHtml(p) {
    var n = +p.n || 0, sn = +p.sn || 0;
    if (!n && !sn) return '';
    return '<section class="rc-road"><h3>' + (sn ? '마지막 과정 슈퍼노바 ' + sn + '권을 마쳤어요' : '베이직 과정 36권 중 ' + n + '번째 교재를 마쳤어요') + '</h3><div class="rc-path">' +
      '<div><u><i style="width:' + (sn ? 100 : (n / 36 * 100).toFixed(1)) + '%"></i></u><span' + (n ? ' class="on"' : '') + '>베이직 36권</span></div>' +
      '<div><u><i style="width:' + (sn ? 100 : 0) + '%"></i></u><span>W-MATRIX</span></div>' +
      '<div><u><i style="width:' + sn / 4 * 100 + '%"></i></u><span' + (sn ? ' class="on"' : '') + '>슈퍼노바</span></div></div></section>';
  }
  function html(p) {
    var m = String(p.m || '').split('-'), hide = !!p.hide, a = p.areas.filter(function (x) { return KO[x[0]]; });
    var hasNat = !hide && a.every(function (x) { return x[2] != null; });
    var good = p.all ? a.length + '개 영역 모두 전국 평균 이상' : p.up.length ? p.up.map(function (k) { return KO[k]; }).filter(Boolean).join(' · ') : '';
    return '<article class="rc">' +
      '<header><div class="rc-brand"><img src="assets/img/whale-english-logo.png" alt="고래영어"><span>' + e([p.academy.name, p.academy.campus].filter(Boolean).join(' ')) + '</span></div>' +
        '<p class="rc-kind">MONTHLY REPORT CARD<b>' + e(m[0]) + '년 ' + (+m[1] || '') + '월</b></p></header>' +
      '<div class="rc-hero"><div><h1>' + e(p.student.name) + '</h1><p>' + e([p.student.school, p.student.grade].filter(Boolean).join(' ')) + '</p><strong>' + e(p.book) + '</strong></div>' +
        (hide ? '' : '<div class="rc-total"><b>' + (+p.total) + '</b><span>점</span>' + (p.sum ? '<small>총점 ' + e(p.sum) + '</small>' : '') + (p.over ? '<em>전국 평균보다 +' + (+p.over) + '</em>' : '') + '</div>') + '</div>' +
      '<div class="rc-body">' +
      '<section class="rc-area">' + radar(a) + '<div class="rc-bars">' + a.map(function (x) {
          return '<div><span>' + KO[x[0]] + '<small>' + e(x[0]) + '</small></span>' + (hide
            ? '<b class="rc-star">' + '★★★★★'.slice(0, x[1] / 20) + '<i>' + '★★★★★'.slice(x[1] / 20) + '</i></b>'
            : '<u><i style="width:' + (+x[1]) + '%"></i>' + (x[2] != null ? '<s style="left:' + (+x[2]) + '%"></s>' : '') + '</u><b>' + (+x[1]) + '</b>') + '</div>';
        }).join('') + (hasNat ? '<p class="rc-key"><i></i>우리 아이<s></s>전국 고래영어 평균</p>' : '') + '</div></section>' +
      '<div class="rc-two">' + (good ? '<section class="rc-good"><h3>이번에 돋보인 영역</h3><p><b>' + e(good) + '</b></p><p>' + (p.all ? '배운 내용을 고르게 자기 실력으로 만들었습니다.' : hasNat ? '전국 고래영어 학생들의 평균 이상으로 해낸 영역입니다.' : '이번 시험에서 가장 자신 있게 풀어낸 영역입니다.') + '</p></section>' : '') +
        '<section class="rc-next"><h3>' + (p.focus ? '다음에 함께 챙길 부분' : '다음 목표') + '</h3>' + (p.focus
          ? '<p><b>' + e(p.focus.t) + '</b></p><p>학원에서 ' + e(p.focus.a) + '</p><p>집에서는 ' + e(p.focus.h) + '</p>'
          : '<p><b>' + (p.next ? e(p.next.b) + ' 도전' : p.last ? 'W-MATRIX 도전' : '지금 실력 이어 가기') + '</b></p>' + (p.next ? '<p>' + e(p.next.t) + '</p>' : p.last ? '<p>베이직 과정을 모두 마쳤습니다. 다음은 W-MATRIX입니다.</p>' : '')) + '</section></div>' +
      '<div class="rc-two">' + (p.learn ? '<section class="rc-learn"><h3>이번 교재에서 배운 내용</h3><p><b>' + e(p.learn.t) + '</b></p><ul>' + p.learn.u.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul></section>' : '') +
      (p.hist ? histHtml(p.hist) : '') + '</div>' +
      roadHtml(p) +
      '<section class="rc-note"><h3>선생님 한마디</h3><p>' + e(p.note).replace(/\n/g, '<br>') + '</p>' + (p.student.teacher ? '<p class="rc-sign">' + e(p.student.teacher) + ' 선생님</p>' : '') + '</section>' +
      '</div><footer>' + (p.at ? '점수는 시험 50%와 수업 태도 50%를 합한 값입니다. ' : '') + e([p.academy.name, p.academy.phone].filter(Boolean).join(' · ')) + '</footer></article>';
  }
  function renderPublic(el, p) {
    document.title = p.student.name + ' ' + p.book + ' 리포트카드 · ' + p.academy.name;
    el.innerHTML = '<div class="share-view">' + html(p) + '<div class="row end no-print" style="margin-top:16px"><button class="btn" id="rc-pr">인쇄 / PDF 저장</button></div></div>';
    el.querySelector('#rc-pr').addEventListener('click', function () { window.print(); });
  }

  /* ---------- 카드 창 (한 명 또는 여러 명) ---------- */
  function hidePref(v) {
    try { if (v !== undefined) localStorage.setItem('gorae-rc-hide', v ? '1' : ''); return localStorage.getItem('gorae-rc-hide') === '1'; } catch (x) { return !!v; }
  }
  function kakao(p) {
    return '안녕하세요, ' + [p.academy.name, p.academy.campus].filter(Boolean).join(' ') + '입니다.\n' + p.student.name + ' 학생의 ' + p.book + ' 먼슬리 리포트카드를 보내드립니다.\n\n' + Growth.linkFor(p);
  }
  function open(ids, after) {
    var one = ids.length === 1, hide = hidePref();
    var cards = function () { return ids.map(function (id) { return build(Store.gradeRecord(id), hide); }); };
    UI.modal({
      title: one ? Store.gradeRecord(ids[0]).name + ' 리포트카드' : '리포트카드 ' + ids.length + '장', wide: true,
      body: '<label class="chk no-print" style="display:inline-flex;gap:7px;align-items:center;margin-bottom:12px"><input type="checkbox" id="rc-hide"' + (hide ? ' checked' : '') + '> 점수 대신 별로 보여 주기</label>' +
        '<div id="gr-prev"></div>' +
        (one ? '<label class="fld no-print" style="margin-top:16px">선생님 한마디 (고치면 바로 저장됩니다)<textarea id="rc-note" rows="3"></textarea></label>' : ''),
      footer: '<button class="btn" id="rc-print">인쇄 / PDF' + (one ? '' : ' (한 명당 1장)') + '</button>' + (one ? '<a class="btn" id="rc-view" target="_blank" rel="noopener">학부모 화면 보기</a><button class="btn primary" id="rc-copy">카톡으로 보낼 글 복사</button>' : ''),
      onMount: function (w) {
        var prev = w.querySelector('#gr-prev'), ta = w.querySelector('#rc-note');
        function draw() {
          var list = cards(); prev.innerHTML = list.map(html).join('');
          if (one) w.querySelector('#rc-view').href = Growth.linkFor(list[0]);
        }
        draw();
        w.querySelector('#rc-hide').addEventListener('change', function (ev) { hide = ev.target.checked; hidePref(hide); draw(); });
        if (one) {
          ta.value = cards()[0].note;
          ta.addEventListener('change', function () { var g = Store.gradeRecord(ids[0]); Store.saveGrade({ id: g.id, rc: Object.assign({ m: monthOf(g), c: {}, at: '' }, g.rc, { note: ta.value.trim() }) }); draw(); });
          ta.addEventListener('input', function () { var x = prev.querySelector('.rc-note p'); if (x) x.textContent = ta.value; });
          w.querySelector('#rc-copy').addEventListener('click', function () {
            U.copy(kakao(cards()[0])).then(function () { UI.toast('복사했습니다. 카톡에 붙여 넣어 주세요.'); })
              .catch(function () { UI.toast('복사에 실패했습니다. 학부모 화면을 열어 주소를 복사해 주세요.', true); });
          });
        }
        w.querySelector('#rc-print').addEventListener('click', function () { document.body.classList.add('gr-printing'); window.print(); document.body.classList.remove('gr-printing'); });
      }
    });
    if (after) after();
  }

  /* ---------- 입력 화면 ([성적 관리] → [리포트카드]) ---------- */
  var st = { cls: '', month: U.ymd().slice(0, 7), pick: {} }, draft = {};
  function bookOf(s) {
    if (st.pick[s.id]) return st.pick[s.id];
    var made = Store.grades({ studentId: s.id }).filter(function (g) { return monthOf(g) === st.month && keyOf(g.exam); })[0];
    if (made) return keyOf(made.exam);
    var r = Store.board(s.id), b = r && Growth.target(r);
    return (b && b.key) || (r && WT.bookKey(r)) || '';
  }
  /** 웨일튜터 수업 참여율 — 태도 점수를 채울 때 씁니다 */
  function attend(sid, key) {
    var r = Store.board(sid), b = r && Growth.books(r).filter(function (x) { return x.key === key; })[0];
    return b ? Growth.analyze(b).a['do'] : null;
  }
  function options(key) {
    var h = '<option value="">교재 선택</option>';
    for (var i = 1; i <= 36; i++) { var k = Curriculum.ORDER[i - 1]; h += '<option value="' + k + '"' + (k === key ? ' selected' : '') + '>' + e(examName(k)) + '</option>'; }
    return h + SN.map(function (k) { return '<option value="' + k + '"' + (k === key ? ' selected' : '') + '>슈퍼노바 ' + k.slice(2) + '</option>'; }).join('');
  }
  function rowHtml(s) {
    var key = bookOf(s), g = key && find(s.id, key, st.month), d = draft[s.id + key] || (g && g.rc ? { c: g.rc.c, at: g.rc.at } : { c: {}, at: '' });
    return '<div class="rc-row' + (g ? ' done' : '') + '" data-sid="' + s.id + '" data-key="' + key + '"><div class="rc-who"><b>' + e(s.name) + '</b><select data-book aria-label="' + e(s.name) + ' 교재">' + options(key) + '</select></div>' +
      '<div class="rc-in">' + (key ? items(key).map(function (it) {
        return '<label>' + KO[it[0]] + '<span><input type="text" inputmode="numeric" maxlength="2" data-a="' + it[0] + '" data-max="' + it[1] + '" value="' + (d.c[it[0]] == null ? '' : d.c[it[0]]) + '">/' + it[1] + '</span></label>';
      }).join('') + '<label class="at">태도<span><input type="text" inputmode="numeric" maxlength="3" data-at data-max="100" value="' + (d.at == null ? '' : d.at) + '">점</span></label>' : '<span class="hint">교재를 고르면 입력칸이 나옵니다</span>') + '</div>' +
      '<div class="rc-act">' + (g ? '<b>' + mean(g.areas.map(function (x) { return x[1]; })) + '점</b>' + (g.links && g.links.length ? '<span class="hint">본사 성적</span>' : '') + '<button class="btn sm primary" data-card="' + g.id + '">카드 보기</button>' : '<span class="hint">맞은 개수 입력</span>') + '</div></div>';
  }
  function students() {
    return Store.students({ active: true }).filter(function (s) { return Shell.mine(s) && (!st.cls || s.classId === st.cls); });
  }
  function render(root) {
    var list = students(), made = [];
    list.forEach(function (s) { var k = bookOf(s), g = k && find(s.id, k, st.month); if (g) made.push(g.id); });
    root.innerHTML = '<div class="card"><div class="card-b"><div class="row between" style="gap:10px;flex-wrap:wrap"><div class="row" style="gap:8px;flex-wrap:wrap">' +
        '<select id="rc-cls" aria-label="반" style="width:180px"><option value="">전체 학생</option>' + Store.classes().map(function (c) { return '<option value="' + c.id + '"' + (st.cls === c.id ? ' selected' : '') + '>' + e(c.name) + '</option>'; }).join('') + '</select>' +
        '<input type="month" style="width:170px" id="rc-month" aria-label="시험 월" value="' + st.month + '"></div>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="rc-at">태도 자동 채우기</button><button class="btn primary" id="rc-all"' + (made.length ? '' : ' disabled') + '>완성된 카드 ' + made.length + '장 한꺼번에 보기 · 인쇄</button></div></div>' +
      '<p class="hint" style="margin:12px 0 0">시험지에서 <b>맞은 개수</b>만 넣으세요. 숫자를 넣으면 다음 칸으로 넘어가고, 마지막 칸까지 채우면 저장되어 카드가 완성됩니다. 태도는 비워 두면 시험 점수만 쓰고, 넣으면 시험 50% + 태도 50%로 계산합니다.</p></div></div>' +
      '<div class="rc-list">' + (list.length ? list.map(rowHtml).join('') : '<div class="card"><div class="card-b"><p class="hint">학생이 없습니다.</p></div></div>') + '</div>';
    root.querySelector('#rc-cls').addEventListener('change', function (ev) { st.cls = ev.target.value; render(root); });
    root.querySelector('#rc-month').addEventListener('change', function (ev) { if (/^\d{4}-\d{2}$/.test(ev.target.value)) { st.month = ev.target.value; st.pick = {}; draft = {}; render(root); } });
    root.querySelector('#rc-all').addEventListener('click', function () { open(made); });
    root.querySelector('#rc-at').addEventListener('click', function () {
      var n = 0;
      root.querySelectorAll('.rc-row').forEach(function (row) {
        var i = row.querySelector('[data-at]'), v = i && i.value === '' ? attend(row.getAttribute('data-sid'), row.getAttribute('data-key')) : null;
        if (v != null) { i.value = v; n++; take(row); }
      });
      render(root);
      UI.toast(n ? n + '명의 태도 칸을 웨일튜터 수업 참여율로 채웠습니다.' : '채울 수 있는 수업 기록이 없습니다.', !n);
    });
    /** 줄 하나를 읽어 저장. 다 채워졌으면 기록을 돌려줍니다 */
    function take(row) {
      var sid = row.getAttribute('data-sid'), key = row.getAttribute('data-key'), c = {}, at = row.querySelector('[data-at]').value;
      row.querySelectorAll('[data-a]').forEach(function (i) { if (i.value !== '') c[i.getAttribute('data-a')] = +i.value; });
      at = at === '' ? '' : +at;
      draft[sid + key] = { c: c, at: at };
      var g = save(sid, key, st.month, c, at);
      if (g) delete draft[sid + key];
      return g;
    }
    var box = root.querySelector('.rc-list');
    function refresh(row) {
      var s = Store.student(row.getAttribute('data-sid')), t = document.createElement('div');
      t.innerHTML = rowHtml(s);
      row.classList.toggle('done', t.firstChild.classList.contains('done'));
      row.querySelector('.rc-act').innerHTML = t.querySelector('.rc-act').innerHTML;
      made = students().map(function (x) { var k = bookOf(x), g = k && find(x.id, k, st.month); return g ? g.id : ''; }).filter(Boolean);
      var b = root.querySelector('#rc-all'); b.disabled = !made.length; b.textContent = '완성된 카드 ' + made.length + '장 한꺼번에 보기 · 인쇄';
    }
    box.addEventListener('input', function (ev) {
      var i = ev.target; if (i.tagName !== 'INPUT') return;
      var max = +i.getAttribute('data-max'), v = i.value.replace(/\D/g, '');
      if (v !== '' && +v > max) { UI.toast('이 영역은 ' + max + (max === 100 ? '점' : '문항') + '까지입니다.', true); v = ''; }
      i.value = v;
      var row = i.closest('.rc-row'); take(row); refresh(row);
      // 더 이어 칠 숫자가 없으면 다음 칸으로 (10문항에서 1은 10일 수도 있어 기다립니다)
      if (v !== '' && !i.hasAttribute('data-at') && +(v + '0') > max) next(i);
    });
    function next(i) { var all = [].slice.call(box.querySelectorAll('[data-a]')), n = all[all.indexOf(i) + 1]; if (n) { n.focus(); n.select(); } }
    box.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.hasAttribute('data-a')) { ev.preventDefault(); next(ev.target); } });
    box.addEventListener('change', function (ev) {
      if (!ev.target.hasAttribute('data-book')) return;
      st.pick[ev.target.closest('.rc-row').getAttribute('data-sid')] = ev.target.value; render(root);
    });
    box.addEventListener('click', function (ev) { var b = ev.target.closest('[data-card]'); if (b) open([b.getAttribute('data-card')]); });
  }

  return { render: render, renderPublic: renderPublic, build: build, html: html, save: save, items: items, keyOf: keyOf, open: open };
})();
