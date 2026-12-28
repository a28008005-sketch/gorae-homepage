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
    if (g && g.rc && g.rc.q != null) rec.rc.q = g.rc.q;
    if (g) rec.id = g.id;
    else {
      rec.no = ''; rec.links = []; rec.memo = ''; rec.source = '리포트카드';
      rec.registeredAt = U.ymd() + ' ' + new Date().toTimeString().slice(0, 8);
    }
    Store.saveGrade(rec);
    return find(sid, key, month);
  }

  /* ---------- 리포트 내용 ----------
   * 링크가 길어지지 않게 바뀌는 값만 싣고, 정해진 문구는 화면에서 코드로 다시 만듭니다. */
  var GRADE = [[95, 'Mastery', '완성'], [85, 'Proficient', '충실'], [70, 'Developing', '성장 중'], [0, 'Emerging', '기초 다지기']];
  function grade(v) { return GRADE.filter(function (g) { return v >= g[0]; })[0]; }
  function autoNote(name, book, up, low, total, before) {
    var t = name + ' 학생이 ' + book + ' 교재를 마치고 먼슬리테스트를 보았습니다. ';
    t += up.length ? KO[up[0]] + (up[1] ? (up[0] === 'Grammar' ? '과 ' : '와 ') + KO[up[1]] : '') + ' 영역에서 특히 좋은 모습을 보여 주었습니다. ' : '끝까지 집중해서 풀어낸 모습을 칭찬해 주세요. ';
    if (before != null && total - before >= 3) t += '지난 시험보다도 한 걸음 더 올라섰습니다. ';
    t += low.length ? KO[low[0]] + ' 영역은 수업에서 한 번 더 챙기며 다음 교재로 이어 가겠습니다.' : '지금의 좋은 흐름을 다음 교재에서도 이어 가겠습니다.';
    return t;
  }
  function bookName(g) { return String(g.exam).replace(' Final Test', ''); }
  function build(g, hide) {
    var rc = g.rc || { m: monthOf(g), at: '' };
    var s = Store.student(g.studentId), key = keyOf(g.exam), ac = Store.get().academy, n = Curriculum.indexOf(key), r = Store.board(g.studentId);
    var total = mean(g.areas.map(function (x) { return x[1]; }));
    var nat = g.areas.every(function (x) { return x[3] != null; }) ? mean(g.areas.map(function (x) { return x[3]; })) : null;
    var rank = g.areas.slice().sort(function (a, b) { return (b[1] - (b[3] || 0)) - (a[1] - (a[3] || 0)); });
    var up = rank.filter(function (x) { return x[3] != null ? x[1] >= x[3] : x[1] >= 85; }).map(function (x) { return x[0]; });
    var low = rank.slice().reverse().filter(function (x) { return x[3] != null ? x[3] - x[1] >= 5 : x[1] < 75; }).map(function (x) { return x[0]; });
    // 지난 먼슬리 — 같은 교재는 최근 것 하나만, 이번 시험까지 최대 6번
    var seen = {}, hist = Store.grades({ studentId: g.studentId }).filter(function (x) {
      var k = keyOf(x.exam); if (!x.areas || !k || seen[k] || x.registeredAt > g.registeredAt) return false; seen[k] = 1; return true;
    }).map(function (x) { return [bookName(x), mean(x.areas.map(function (y) { return y[1]; })), monthOf(x), keyOf(x.exam)]; }).reverse();
    var before = hist.length > 1 ? hist[hist.length - 2][1] : null;
    // 처음 만난 교재 — 이력에서 가장 먼저 공부한 것
    var road = r ? Growth.journey(r).filter(function (x) { return !n || Curriculum.indexOf(x.key) < n; }) : [];
    var first = road.filter(function (x) { return x.f || x.t; }).sort(function (a, b) { return (a.f || a.t) < (b.f || b.t) ? -1 : 1; })[0] || null;
    var pk = hide ? U.star : function (v) { return v; };
    return {
      v: 2, kind: 'card', hide: hide ? 1 : 0,
      academy: { name: ac.name, campus: ac.campus, phone: ac.phone },
      student: { name: s.name, grade: s.grade || '', school: s.school || g.school || '', teacher: Store.scheduleOf(s).teacher || '' },
      m: rc.m, k: key, book: bookName(g), at: rc.at === '' || rc.at == null ? 0 : 1, iss: U.ymd(),
      // 점수를 숨긴 카드에는 숫자를 아예 싣지 않습니다 (별 개수만)
      areas: g.areas.map(function (x) { return [x[0], pk(x[1]), hide ? null : x[3]]; }),
      total: hide ? null : total, sum: hide ? '' : g.areas.reduce(function (a, x) { return a + x[1]; }, 0) + ' / ' + g.areas.length * 100,
      over: !hide && nat != null && total > nat ? total - nat : 0,
      up: up.slice(0, 3), all: up.length === g.areas.length && nat != null, low: low.slice(0, 1),
      hist: hide || hist.length < 2 ? null : hist.slice(-6).map(function (x) { return [x[0], x[1]]; }),
      b: first ? { k: first.key, m: (first.f || first.t).slice(0, 7), n: road.length + 1 } : null,
      qa: ItemLab.pick(g.studentId, key, hide),
      q: rc.q != null ? rc.q : ItemLab.nextQuote(g.studentId, Growth.usedQuotes(g.studentId)),
      note: rc.note || autoNote(s.name, bookName(g), up, low, total, before)
    };
  }

  /* ---------- 해석 문장 ---------- */
  /** 언어 교육에서 나누는 이해(듣기 · 읽기)와 표현(쓰기 · 문법)의 균형으로 읽습니다 */
  function insight(p) {
    var v = {}, out = []; p.areas.forEach(function (x) { v[x[0]] = x[1]; });
    var name = p.student.name + ' 학생';
    if (v.Writing != null || v.Grammar != null) {
      var inn = (v.Listening + v.Reading) / 2, ex = v.Writing != null ? (v.Writing + v.Grammar) / 2 : v.Grammar;
      if (inn - ex >= 6) out.push('듣고 읽어 이해하는 힘이 쓰고 만드는 힘보다 앞서 있습니다. 언어를 배울 때 이해가 먼저 자라고 표현이 뒤따르는 것은 자연스러운 순서입니다. 이해한 문장을 직접 말하고 써 보는 기회를 늘릴 때입니다.');
      else if (ex - inn >= 6) out.push('문장을 정확하게 만드는 힘이 특히 단단합니다. 여기에 듣기와 읽기의 양을 더하면 아는 규칙이 실제로 쓰는 영어로 넓어집니다.');
      else out.push('이해하는 힘(듣기 · 읽기)과 표현하는 힘(쓰기 · 문법)이 고르게 자라고 있습니다. 한쪽으로 치우치지 않은 균형은 다음 레벨로 넘어갈 때 가장 든든한 바탕이 됩니다.');
    } else if (v.Listening - v.Reading >= 6) out.push('소리를 듣고 구별하는 힘이 먼저 자라 있습니다. 귀로 아는 소리를 글자와 연결하는 연습을 더하면 스스로 읽는 단어가 빠르게 늘어납니다.');
    else if (v.Reading - v.Listening >= 6) out.push('글자를 보고 읽어 내는 힘이 좋습니다. 눈으로 아는 단어를 소리로도 알아듣도록 음원을 듣고 따라 말하는 시간을 더하겠습니다.');
    else out.push('소리와 글자를 연결하는 힘이 고르게 자라고 있습니다. 파닉스에서 가장 중요한 바탕이 잘 놓이고 있습니다.');
    if (v.Voca != null && v.Voca >= 95) out.push('어휘가 탄탄해 새로운 문장을 만나도 뜻을 붙잡을 단서가 많습니다.');
    if (p.qa) {
      var t = {}; p.qa.ty.forEach(function (x) { t[x[0]] = x; });
      var best = p.qa.ty.slice().sort(function (a, b) { return (b[1] - (b[2] || 0)) - (a[1] - (a[2] || 0)); })[0];
      if (best && best[1] && (best[2] == null ? best[1] >= 80 : best[1] >= best[2])) out.push('날마다 본 AI 테스트에서는 <b>' + ItemLab.TYPE[best[0]] + '</b>에 특히 강했습니다.');
      if (p.qa.er[0]) out.push('문장의 큰 틀은 갖췄고, <b>' + ItemLab.ERR[p.qa.er[0]][0] + '</b> 같은 마지막 정확성을 다듬는 단계입니다.');
      if (p.qa.fix.length >= 2) out.push('처음에 틀린 문제를 위클리에서 다시 맞힌 기록이 있습니다. 실수를 배움으로 바꾸는 태도가 보입니다.');
    }
    return { name: name, list: out.slice(0, 4) };
  }
  function title(p) {
    if (p.all) return '모든 영역에서 전국 평균 이상의 성취를 보였습니다.';
    var u = p.up.map(function (k) { return KO[k]; }).filter(Boolean);
    return u.length ? u.join(' · ') + ' 영역의 성취가 돋보입니다.' : '한 단계 올라서기 위한 기초를 다지고 있습니다.';
  }
  function plan(p) {
    var f = Growth.TFOCUS[p.low && p.low[0]], er = p.qa && ItemLab.ERR[p.qa.er[0]], out = [];
    if (f) out.push([f[0], f[2], f[3]]);
    if (er) out.push([er[0], er[1], er[2]]);
    if (out.length < 2 && p.qa && p.qa.miss.length) out.push(['실수한 문항 다시 만나기', '이 리포트에 적힌 문항을 다음 교재 첫 주에 다시 풀어 확인합니다.', '리포트의 문장을 아이와 함께 한 번씩 소리 내어 읽어 주세요.']);
    if (!out.length) out.push(['지금 실력을 더 높이기', '배운 문장에서 단어를 바꿔 새 문장을 만들고 말해 보게 합니다.', '오늘 배운 문장을 가족에게 영어로 들려 달라고 해 주세요.']);
    return out.slice(0, 2);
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
  function sec(en, ko, body) { return '<section class="rc-s"><h3>' + ko + '<small>' + en + '</small></h3>' + body + '</section>'; }
  function areaHtml(a, hide) {
    var nat = !hide && a.every(function (x) { return x[2] != null; });
    return '<div class="rc-area">' + radar(a) + '<table class="rc-t"><thead><tr><th>영역</th>' + (hide ? '<th>성취</th>' : '<th class="bar">점수</th><th></th>' + (nat ? '<th>전국</th>' : '') + '<th>성취 수준</th>') + '</tr></thead><tbody>' + a.map(function (x) {
      return '<tr><th scope="row">' + KO[x[0]] + '<small>' + e(x[0] === 'Voca' ? 'Vocabulary' : x[0]) + '</small></th>' + (hide ? '<td>' + ItemLab.stars(x[1]) + '</td>'
        : '<td class="bar"><u><i style="width:' + (+x[1]) + '%"></i>' + (nat ? '<s style="left:' + (+x[2]) + '%"></s>' : '') + '</u></td><td><b>' + (+x[1]) + '</b></td>' + (nat ? '<td>' + (+x[2]) + '</td>' : '') + '<td class="lv">' + grade(x[1])[2] + '<small>' + grade(x[1])[1] + '</small></td>') + '</tr>';
    }).join('') + '</tbody></table></div>' +
      (hide ? '' : '<p class="rc-rub">' + GRADE.map(function (g, i) { return '<span><b>' + g[2] + '</b> ' + (i === 0 ? '95점 이상' : i === 3 ? '70점 미만' : g[0] + '~' + (GRADE[i - 1][0] - 1) + '점') + '</span>'; }).join('') + (nat ? '<span class="n">세로선은 전국 고래영어 평균</span>' : '') + '</p>');
  }
  function histHtml(h) {
    return '<div class="rc-cols">' + h.map(function (x, i) {
      // 0점부터 그립니다. 바닥을 올리면 작은 차이가 크게 보입니다
      return '<div' + (i === h.length - 1 ? ' class="on"' : '') + '><b>' + (+x[1]) + '</b><i style="height:' + Math.round(x[1] * .44) + 'px"></i><span>' + e(x[0]) + '</span></div>';
    }).join('') + '</div>';
  }
  function month(m) { var a = String(m || '').split('-'); return a[0] + '년 ' + (+a[1] || '') + '월'; }
  function side(tag, m, k, book) {
    var c = Curriculum.get(k);
    return '<div><em>' + tag + '</em><span>' + month(m) + '</span><b>' + e(book) + '</b><p>' + (c ? e(c.t) : '중3 심화 · 수능 대비 과정') + '</p>' + (c && c.x[0] ? '<q lang="en">' + e(c.x[c.x.length - 1]) + '</q>' : '') + '</div>';
  }
  function growthHtml(p) {
    var h = p.b && p.b.k !== p.k ? '<div class="rc-ba">' + side('BEFORE', p.b.m, p.b.k, (WT.bookInfo(p.b.k) || {}).name) + '<i aria-hidden="true"></i>' + side('AFTER', p.m, p.k, p.book) + '</div>' : '';
    if (p.hist) h += '<h4>먼슬리테스트 변화</h4>' + histHtml(p.hist);
    if (!h) { var c = Curriculum.get(p.k); h = '<p>고래영어 첫 리포트입니다. 다음 달부터 이 자리에서 이번 기록과 비교해 드립니다.</p>' + (c ? '<div class="rc-ba one">' + side('START', p.m, p.k, p.book) + '</div>' : ''); }
    return h;
  }
  /** 전체 과정은 베이직(36권) → W-MATRIX → 슈퍼노바입니다 */
  function roadHtml(n, sn) {
    if (!n && !sn) return '';
    return '<p class="rc-road"><b>' + (sn ? '마지막 과정 슈퍼노바 ' + sn + '권을 마쳤습니다.' : '베이직 과정 36권 중 ' + n + '번째 교재를 마쳤습니다.') + '</b> 전체 과정은 베이직, W-MATRIX를 거쳐 수능까지 대비하는 슈퍼노바로 이어집니다.</p>';
  }
  function html(p) {
    var hide = !!p.hide, a = p.areas.filter(function (x) { return KO[x[0]]; }), k = p.k || keyOf(p.book);
    p.k = k; p.low = p.low || [];
    var n = Curriculum.indexOf(k), sn = /^SN/.test(k) ? +k.slice(2) : 0, c = Curriculum.get(k), g = hide ? null : grade(p.total), ins = insight(p);
    var top = '<header><div class="rc-brand"><img src="assets/img/whale-english-logo.png" alt="고래영어"></div><p class="rc-kind"><b lang="en">Academic Achievement Report</b>월간 학업 성취도 분석 리포트</p></header>';
    var info = [['학생', p.student.name], ['학교 · 학년', [p.student.school, p.student.grade].filter(Boolean).join(' ') || '-'], ['평가 교재', p.book], ['평가 월', month(p.m)], ['담당', p.student.teacher ? p.student.teacher + ' 선생님' : '-'], ['발급', (p.iss || '').replace(/-/g, '.') || '-']];
    var foot = '<footer>' + e([p.academy.name, p.academy.campus].filter(Boolean).join(' ')) + (p.academy.phone ? ' · ' + e(p.academy.phone) : '');
    return '<article class="rc"><div class="rc-pg">' + top +
      '<dl class="rc-info">' + info.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + e(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="rc-hero">' + (hide ? '' : '<div class="rc-total"><b>' + (+p.total) + '</b><span lang="en">' + g[1] + '</span></div>') +
        '<div><h2>' + e(title(p)) + '</h2><p>' + [hide ? '' : '총점 ' + e(p.sum), p.over ? '전국 평균보다 ' + (+p.over) + '점 높음' : '', c ? e(c.t) : ''].filter(Boolean).join('<i></i>') + '</p></div></div>' +
      '<div class="rc-body">' + sec('Domain Analysis', '영역별 성취도', areaHtml(a, hide)) +
      sec('Academic Insight', '학습 해석', '<ul class="rc-ins">' + ins.list.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>') +
      sec('Before &amp; After', '성장 비교', growthHtml(p)) + '</div>' + foot + '<span>1 / 2</span></footer></div>' +
      '<div class="rc-pg two"><div class="rc-run"><b>' + e(p.student.name) + '</b>' + e(p.book) + ' · ' + month(p.m) + '</div><div class="rc-body">' +
      (p.qa ? sec('Item Analysis', '문항 분석', ItemLab.html(p.qa, hide)) : c ? sec('What We Learned', '이번 교재에서 배운 내용', '<p><b>' + e(c.t) + '</b></p><ul class="rc-chips">' + c.u.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' + (c.x.length ? '<p style="margin-top:10px">' + c.x.map(e).join(' &nbsp;/&nbsp; ') + '</p>' : '')) : '') +
      sec('Learning Plan', '다음 한 달 학습 계획', '<table class="rc-plan"><thead><tr><th>함께 키울 부분</th><th>학원에서</th><th>가정에서</th></tr></thead><tbody>' + plan(p).map(function (x) {
        return '<tr><th scope="row">' + e(x[0]) + '</th><td data-l="학원에서">' + e(x[1]) + '</td><td data-l="가정에서">' + e(x[2]) + '</td></tr>'; }).join('') + '</tbody></table>') +
      sec('Vision', '앞으로의 길', roadHtml(n, sn) + ItemLab.visionHtml(ItemLab.vision(n, sn, p.m)) + '<p class="rc-fine">시기는 한 달에 한 권을 기준으로 한 예상이며, 아이의 속도에 맞춰 조정합니다.</p>') +
      '<section class="rc-note"><h3>선생님 한마디</h3><p>' + e(p.note).replace(/\n/g, '<br>') + '</p></section></div>' +
      ItemLab.quoteHtml(p.q || 0) + foot + '<span>2 / 2</span>' +
      '<small>' + (p.at ? '점수는 시험 50%와 수업 태도 50%를 합한 값입니다. ' : '') + (p.qa ? '문항 분석은 웨일튜터 AI 말하기 테스트 ' + (+p.qa.n) + '회에서 아이가 답한 문항을 기준으로 했고, 음성 인식 오류를 줄이려고 되풀이된 실수와 한두 단어만 빠진 문장을 골랐습니다.' : '') + '</small></footer></div></article>';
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
  /** 글귀를 한 번 정하면 그 달 리포트에 붙여 둡니다. 다음 달에는 안 쓴 글귀가 나옵니다 */
  function fixQuote(id, step) {
    var g = Store.gradeRecord(id); if (g.rc && g.rc.q != null && !step) return;
    var used = Growth.usedQuotes(g.studentId);
    var rc = Object.assign({ m: monthOf(g), c: {}, at: '', note: '' }, g.rc);
    rc.q = ItemLab.nextQuote(g.studentId, used);
    Store.saveGrade({ id: g.id, rc: rc });
  }
  function open(ids, after) {
    ids.forEach(function (id) { fixQuote(id); });
    var one = ids.length === 1, hide = hidePref();
    var cards = function () { return ids.map(function (id) { return build(Store.gradeRecord(id), hide); }); };
    UI.modal({
      title: one ? Store.gradeRecord(ids[0]).name + ' 리포트카드' : '리포트카드 ' + ids.length + '장', wide: true,
      body: '<label class="chk no-print" style="display:inline-flex;gap:7px;align-items:center;margin-bottom:12px"><input type="checkbox" id="rc-hide"' + (hide ? ' checked' : '') + '> 점수 대신 별로 보여 주기</label>' +
        '<div id="gr-prev"></div>' +
        (one ? '<label class="fld no-print" style="margin-top:16px">선생님 한마디 (고치면 바로 저장됩니다)<textarea id="rc-note" rows="3"></textarea></label>' : ''),
      footer: '' + (one ? '<button class="btn" id="rc-q">다른 글귀로</button>' : '') + '<button class="btn" id="rc-print">인쇄 / PDF' + (one ? '' : ' (한 명당 2쪽)') + '</button>' + (one ? '<a class="btn" id="rc-view" target="_blank" rel="noopener">학부모 화면 보기</a><button class="btn primary" id="rc-copy">카톡으로 보낼 글 복사</button>' : ''),
      onMount: function (w) {
        var prev = w.querySelector('#gr-prev'), ta = w.querySelector('#rc-note');
        function draw() {
          var list = cards(); prev.innerHTML = list.map(html).join('');
          if (one) w.querySelector('#rc-view').href = Growth.linkFor(list[0]);
        }
        draw();
        w.querySelector('#rc-hide').addEventListener('change', function (ev) { hide = ev.target.checked; hidePref(hide); draw(); });
        if (one) {
          w.querySelector('#rc-q').addEventListener('click', function () { fixQuote(ids[0], 1); draw(); UI.toast('마무리 글귀를 바꿨습니다.'); });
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
