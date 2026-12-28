/* ===== 문항 분석 · 성장 비전 · 마무리 명언 (2026-12-29 추가) =====
 * 웨일튜터 AI 테스트는 한 회 10문항(위클리 20문항), 문항마다 [우리말 문제, 아이가 말한 영어, O/X] 가 남습니다.
 * 북마크 「고래 현황판으로 보내기」가 최근 교재 3권의 문항을 함께 가져오면 교재별 요약만 남겨 둡니다.
 *
 * 꼭 알아둘 것
 *   1. 아이가 말한 것을 음성으로 채점합니다. 마이크가 잘못 들은 오답이 섞입니다 (flame → lamb).
 *      그래서 한 번 틀린 문항은 약점으로 보지 않고, 같은 문항을 두 번 이상 틀렸거나
 *      문장이 거의 맞았는데 한두 단어가 빠진 것만 씁니다. 아이가 말한 원문은 선생님 화면에만 보입니다.
 *   2. ox 가 비어 있으면 틀린 것이 아니라 거기까지 풀지 않은 문항입니다. 정답률에서 뺍니다.
 *   3. 정답 영어는 본사 자료에 없어, 정답으로 채점된 학생들의 말 가운데 두 번 이상 나온 것을 씁니다. 없으면 우리말만 적습니다.
 *
 *   r.qa = { at, books: { 'WE-L3V4': { f, t, n: 회차, ty: { word: [맞음, 푼 수], say, ask, neg }, hit, fix, miss: [[우리말, 영어, 빠뜨린 말, 틀린 횟수, 아이가 말한 것]], er: { art: 3 } } } }
 */
var ItemLab = (function () {
  var e = U.esc;
  var TYPE = { word: '단어 말하기', say: '문장으로 말하기', ask: '질문 만들기', neg: '부정문 만들기' };
  var ERR = {
    art: ['a · an · the 붙이기', 'a, an, the를 빼지 않고 명사와 한 덩어리로 말하는 연습을 합니다.', '물건을 볼 때 "a cup, an apple"처럼 두 단어로 말해 보게 해 주세요.'],
    be: ['is · are · was 넣기', '주어에 맞는 be동사를 골라 문장을 완성하는 카드를 풉니다.', '"She is…, They are…"로 가족을 한 문장씩 소개해 보게 해 주세요.'],
    prep: ['in · on · at 같은 전치사', '그림을 보며 위치와 시간을 나타내는 말을 골라 넣습니다.', '"컵이 어디 있지?" 하고 영어로 물어봐 주세요.'],
    aux: ['do · does · did · can으로 묻기', '평서문을 의문문과 부정문으로 바꾸는 연습을 반복합니다.', '하루에 하나씩 "Do you like…?"로 서로 질문해 보세요.'],
    s: ['단어 끝의 -s', '여러 개일 때와 he · she가 주어일 때 붙는 -s를 소리로 구분합니다.', '물건을 셀 때 끝소리 s까지 또렷하게 말하도록 도와주세요.'],
    ord: ['단어의 순서', '의미 덩어리 카드를 순서대로 놓고 문장을 다시 말합니다.', '한 문장을 천천히 끊어 읽고, 이어서 한 번에 말해 보게 해 주세요.']
  };
  var SETS = { art: 'a an the', be: 'is are am was were', prep: 'in on at to from with for of under behind by next between about before after', aux: 'do does did can will should must may could would' };
  Object.keys(SETS).forEach(function (k) { var o = {}; SETS[k].split(' ').forEach(function (w) { o[w] = 1; }); SETS[k] = o; });

  function typeOf(q) {
    if (/\?$/.test(q)) return 'ask';
    if (!/[.!]$/.test(q)) return 'word';
    return /않|없|못|아니(다|에요|야|예요)|아닙/.test(q) ? 'neg' : 'say';
  }
  /** 음성 인식이 같은 말을 두 번 적은 것을 한 번으로 */
  function squash(a) {
    var w = String(a || '').toLowerCase().trim().split(/\s+/), L, i;
    for (L = Math.floor(w.length / 2); L >= 1; L--) for (i = 0; i + 2 * L <= w.length; i++) {
      if (w.slice(i, i + L).join(' ') === w.slice(i + L, i + 2 * L).join(' ') && w[i] !== 'yo') { w.splice(i, L); i = -1; }
    }
    return w.join(' ');
  }
  function words(s) {
    return String(s || '').toLowerCase().replace(/n't\b/g, ' not').replace(/\bcan not\b/g, 'can not').replace(/'re\b/g, ' are').replace(/'m\b/g, ' am').replace(/'ll\b/g, ' will')
      .replace(/\b(it|he|she|that|what|who|where|there|how|when)'s\b/g, '$1 is').replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);
  }
  var PROPER = {};
  'Sunday Monday Tuesday Wednesday Thursday Friday Saturday January February March April June July August September October November December Korea Korean Korean English China Chinese Japan Japanese America American Canada Canadian France French Paris London England Spain Italy Brazil Australia India Mexico Egypt Seoul Beijing Christmas Halloween Ella David Kelly Jane Danny Julie Jenny Anne Ben Emma Kay Sam Andy Kate Pam Tom Tim Amy Jack Mike Sue Jim Sara Sarah Peter Mary Lucy Max Anna Bob Nick Mia Leo TV'
    .split(' ').forEach(function (w) { PROPER[w.toLowerCase()] = w; });
  function pretty(en, ko) {
    en = en.replace(/\band i'll\b/g, 'and i will');
    if (/^its /.test(en) && ko.indexOf('그것의') < 0) en = en.replace(/^its /, "it's ");   // 음성 인식이 빠뜨린 작은따옴표
    var ty = typeOf(ko), s = en.split(' ').map(function (w) {
      var m = /^([a-z]+)(s?'?s?)$/.exec(w), b = w.replace(/('s|s)$/, '');
      return w === 'i' || /^i'/.test(w) ? 'I' + w.slice(1) : PROPER[w] || (m && PROPER[b] ? PROPER[b] + w.slice(b.length) : w);
    }).join(' ');
    if (ty === 'word') return s;
    return s.charAt(0).toUpperCase() + s.slice(1) + (ty === 'ask' ? '?' : /!$/.test(ko) ? '!' : '.');
  }
  /** 정답 영어 — 모든 학생의 정답에서 가장 많이 나온 말. 두 번 이상 나온 것만 */
  function answerKey(q) {
    var c = {}, out = {};
    Object.keys(q).forEach(function (id) { Object.keys(q[id]).forEach(function (code) { q[id][code].forEach(function (x) {
      if (+x[2] !== 1 || x[2] === null || !x[1]) return;
      var a = squash(x[1]), o = c[x[0]] = c[x[0]] || {}; o[a] = (o[a] || 0) + 1;
    }); }); });
    Object.keys(c).forEach(function (k) {
      var best = Object.keys(c[k]).sort(function (a, b) { return c[k][b] - c[k][a] || a.length - b.length; })[0];
      if (c[k][best] >= 2 && !(typeOf(k) !== 'word' && best.split(' ').length < 2)) out[k] = best;
    });
    return out;
  }
  /** 정답과 아이의 말을 견줘 빠뜨린 것 찾기. 절반도 안 맞으면 인식 오류로 보고 null */
  function compare(key, said) {
    var T = words(key), S = words(squash(said)), rest = S.slice(), miss = [], hit = 0;
    if (T.length < 3) return null;
    T.forEach(function (w) { var i = rest.indexOf(w); if (i >= 0) { rest.splice(i, 1); hit++; } else miss.push(w); });
    miss = miss.filter(function (w) { return !PROPER[w]; });   // 사람 · 땅 이름은 인식이 잘 안 됩니다
    if (hit / T.length < .6 || S.length > T.length + 3) return null;
    if (!miss.length) return T.join(' ') === S.join(' ') ? null : { er: 'ord', miss: [] };
    var er = '';
    miss.forEach(function (w) {
      var s = rest.some(function (x) { return x + 's' === w || w + 's' === x || x + 'es' === w; });
      er = er || (s ? 's' : SETS.art[w] ? 'art' : SETS.aux[w] ? 'aux' : SETS.be[w] ? 'be' : SETS.prep[w] ? 'prep' : '');
    });
    return miss.length <= 2 ? { er: er, miss: miss } : null;
  }

  /** 한 학생 · 한 교재. rows = { 코드: [[문제, 답, ox]] }, dates = { 코드: 날짜 } */
  function digest(rows, key, dates) {
    var ty = { word: [0, 0], say: [0, 0], ask: [0, 0], neg: [0, 0] }, seen = {}, er = {}, f = '', t = '', n = 0;
    Object.keys(rows).sort(function (a, b) { return (dates[a] || a) < (dates[b] || b) ? -1 : 1; }).forEach(function (code) {
      var d = dates[code] || '', used = 0;
      rows[code].forEach(function (x) {
        if (x[2] === null || x[2] === undefined || !x[0]) return;
        var ok = +x[2] === 1, k = typeOf(x[0]), o = seen[x[0]] = seen[x[0]] || { q: x[0], k: k, r: [], said: '', c: null };
        used = 1; ty[k][1]++; if (ok) ty[k][0]++;
        o.r.push(ok ? 1 : 0);
        if (!ok) {
          o.said = squash(x[1]);
          var c = key[x[0]] && compare(key[x[0]], x[1]);
          if (c) { o.c = c; if (c.er) er[c.er] = (er[c.er] || 0) + 1; }
        }
      });
      if (used) { n++; if (d && (!f || d < f)) f = d; if (d > t) t = d; }
    });
    var all = Object.keys(seen).map(function (k) { return seen[k]; });
    var bad = function (o) { return o.r.filter(function (v) { return !v; }).length; }, last = function (o) { return o.r[o.r.length - 1]; };
    // 길고 어려운 문장이 먼저 오도록 (질문 · 부정문 우대)
    var hard = function (o) { return (o.k === 'word' ? 0 : 10) + (key[o.q] || '').length / 4 + (o.k === 'ask' || o.k === 'neg' ? 4 : 0); };
    var by = function (a, b) { return hard(b) - hard(a); };
    var row = function (o) { return [o.q, key[o.q] ? pretty(key[o.q], o.q) : '', o.c ? o.c.miss.join(' ') : '', bad(o), o.said]; };
    var hit = all.filter(function (o) { return !bad(o) && key[o.q] && (o.r.length > 1 || o.k !== 'word'); })
      .sort(function (a, b) { return (b.r.length > 1) - (a.r.length > 1) || by(a, b); });
    var fix = all.filter(function (o) { return !o.r[0] && last(o) && key[o.q]; }).sort(by);
    var miss = all.filter(function (o) { return !last(o) && (bad(o) > 1 ? key[o.q] || o.k !== 'word' : o.c && o.k !== 'word'); })
      .sort(function (a, b) { return !!key[b.q] - !!key[a.q] || bad(b) - bad(a) || !!b.c - !!a.c || by(a, b); });
    return { f: f, t: t, n: n, ty: ty, er: er, hit: hit.slice(0, 6).map(row), fix: fix.slice(0, 6).map(row), miss: miss.slice(0, 8).map(row), c: [hit.length, fix.length, miss.length] };
  }

  /* ---------- 가져오기 (WT.importPayload 가 부릅니다) ---------- */
  function prepare(p) { return p.q ? { key: answerKey(p.q), q: p.q, cw: p.cw || {}, at: p.at } : null; }
  function attach(r, id, pre) {
    var q = pre && pre.q[id]; if (!q) return false;
    var by = {}, dates = {};
    (pre.cw[id] || []).forEach(function (x) { if (!dates[x[1]] || x[0] > dates[x[1]]) dates[x[1]] = x[0]; });
    Object.keys(q).forEach(function (code) { var c = WT.parseCode(code); if (c) (by[c.book] = by[c.book] || {})[code] = q[code]; });
    var qa = r.qa || { books: {} }, was = JSON.stringify(qa.books);
    qa.books = qa.books || {};
    Object.keys(by).forEach(function (k) { var d = digest(by[k], pre.key, dates); if (d.n >= 2) qa.books[k] = d; });
    if (JSON.stringify(qa.books) === was) return false;
    qa.at = pre.at; r.qa = qa;
    return true;
  }

  /* ---------- 리포트에 실을 것 ---------- */
  function rate(v) { return v && v[1] >= 6 ? Math.round(v[0] / v[1] * 100) : null; }
  /** 같은 레벨 학생들의 유형별 정답률 (음성 인식 오류는 모두에게 섞이므로 서로 견줄 때 뜻이 있습니다) */
  function peer(level) {
    var s = {};
    Store.students({ active: true }).map(function (s) { return Store.board(s.id) || {}; }).forEach(function (r) { Object.keys((r.qa || {}).books || {}).forEach(function (k) {
      if (k.slice(0, 5) !== level) return;
      Object.keys(TYPE).forEach(function (t) { var v = rate(r.qa.books[k].ty[t]); if (v != null) (s[t] = s[t] || []).push(v); });
    }); });
    var out = {};
    Object.keys(s).forEach(function (t) { if (s[t].length >= 4) out[t] = Math.round(s[t].reduce(function (a, b) { return a + b; }, 0) / s[t].length); });
    return out;
  }
  /** 학부모 리포트용 — 아이가 말한 원문은 싣지 않습니다. hide 면 숫자 대신 별 */
  function pick(sid, key, hide) {
    var r = Store.board(sid), b = r && r.qa && r.qa.books && r.qa.books[key];
    if (!b) return null;
    var pe = peer(key.slice(0, 5)), er = Object.keys(b.er).sort(function (x, y) { return b.er[y] - b.er[x]; }).filter(function (k) { return b.er[k] >= 2; }).slice(0, 2);
    var short = function (x) { return x[2] ? [x[0], x[1], x[2]] : [x[0], x[1]]; };
    var out = { n: b.n, ty: Object.keys(TYPE).map(function (t) { var v = rate(b.ty[t]); var ok = pe[t] == null ? v >= 70 : v >= pe[t] || v >= 85;
        // 평균에 못 미치는 유형은 숫자 대신 '연습 중' — 낮은 숫자는 링크에도 싣지 않습니다
        return v == null ? null : !ok ? [t, 0, null] : hide ? [t, U.star(v), null] : [t, v, pe[t] == null ? null : pe[t]]; }).filter(Boolean),
      hit: b.hit.slice(0, 4).map(function (x) { return [x[0], x[1]]; }), fix: b.fix.slice(0, 3).map(function (x) { return [x[0], x[1]]; }), miss: b.miss.slice(0, 4).map(short), er: er };
    if (!out.ty.some(function (x) { return x[1]; })) out.ty = [];   // 모두 연습 중이면 이 표는 빼고 문항만
    return out;
  }
  function mark(x) {
    if (!x[2] || !x[1]) return e(x[1]);
    var miss = {}; x[2].split(' ').forEach(function (w) { miss[w] = 1; });
    return x[1].split(' ').map(function (w) { var c = words(w); return c.some(function (y) { return miss[y]; }) ? '<mark>' + e(w) + '</mark>' : e(w); }).join(' ');
  }
  function list(a) { return '<ul>' + a.map(function (x) { return '<li>' + (x[1] ? '<b>' + mark(x) + '</b><span>' + e(x[0]) + '</span>' : '<b>' + e(x[0]) + '</b>') + '</li>'; }).join('') + '</ul>'; }
  function stars(v) { var n = v / 20; return '<b class="rc-star">' + '★★★★★'.slice(0, n) + '<i>' + '★★★★★'.slice(n) + '</i></b>'; }
  function html(q, hide) {
    var peers = q.ty.some(function (x) { return x[2] != null; });
    return (q.ty.length ? '<div class="il-ty">' + q.ty.map(function (x) {
        return '<div><span>' + TYPE[x[0]] + '</span>' + (!x[1] ? '<em>연습 중</em>' : hide ? stars(x[1]) : '<u><i style="width:' + (+x[1]) + '%"></i>' + (x[2] != null ? '<s style="left:' + (+x[2]) + '%"></s>' : '') + '</u><b>' + (+x[1]) + '%</b>') + '</div>';
      }).join('') + (peers ? '<p class="rc-key"><i></i>정답률<s></s>학원 같은 레벨 평균</p>' : '') + '</div>' : '') +
      '<div class="il-two">' +
        (q.hit.length ? '<div class="il-hit"><h4>강점 · 자신 있게 맞히는 문항</h4>' + list(q.hit) + '</div>' : '') +
        (q.miss.length ? '<div class="il-miss"><h4>자주 실수하는 문항</h4>' + list(q.miss) + (q.miss.some(function (x) { return x[2]; }) ? '<p>표시한 단어를 빠뜨리기 쉽습니다.</p>' : '') + '</div>' :
          '<div class="il-miss none"><h4>자주 실수하는 문항</h4><p>되풀이해서 틀린 문항이 없습니다. 틀린 문제를 바로 자기 것으로 만드는 힘이 좋습니다.</p></div>') + '</div>' +
      (q.fix.length ? '<div class="il-fix"><h4>처음엔 틀렸지만 다시 만나 해낸 문항</h4>' + list(q.fix) + '</div>' : '');
  }
  /** 선생님용 — 아이가 실제로 말한 것까지 */
  function teacher(r) {
    var bs = (r && r.qa && r.qa.books) || {}, ks = Object.keys(bs).sort(function (a, b) { return bs[a].t < bs[b].t ? 1 : -1; });
    if (!ks.length) return '<div class="bd-sec"><h4>문항 분석</h4><p class="hint">아직 문항 기록이 없습니다. [학습 현황판]의 웨일튜터 가져오기에서 북마크를 새로 저장한 뒤 한 번 눌러 주세요.</p></div>';
    var b = bs[ks[0]];
    return '<div class="bd-sec"><h4>문항 분석 · ' + e((WT.bookInfo(ks[0]) || {}).name || '') + ' (' + b.n + '회)</h4>' +
      (b.miss.length ? '<div class="table-wrap"><table class="tbl" style="min-width:auto"><thead><tr><th>자주 실수하는 문항</th><th>정답</th><th>인식된 말</th><th>횟수</th></tr></thead><tbody>' + b.miss.map(function (x) {
        return '<tr><td>' + e(x[0]) + '</td><td>' + mark(x) + '</td><td class="hint">' + e(x[4]) + '</td><td>' + x[3] + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="hint">되풀이해서 틀린 문항이 없습니다.</p>') +
      '<p class="hint">아이가 말한 영어를 음성으로 채점한 기록입니다. "인식된 말"이 엉뚱하면 실력이 아니라 발음이나 마이크 문제일 수 있습니다.</p></div>';
  }

  /* ---------- 비전 ---------- */
  var CAN = ['처음 보는 영어 단어도 스스로 소리 내어 읽기', '자기소개와 하루 일과를 짧은 문장으로 말하기', '일상에서 묻고 답하는 대화를 스스로 이어 가기',
    '중1 문법으로 문장을 만들고 궁금한 것을 영어로 묻기', '과거 · 현재 · 미래를 구분해 자기 이야기를 들려주기', '중3 문법까지 갖추고 긴 문장의 구조를 읽어 내기'];
  function addMonth(m, n) { var a = String(m).split('-'), t = +a[0] * 12 + +a[1] - 1 + n; return Math.floor(t / 12) + '년 ' + (t % 12 + 1) + '월'; }
  /** 다음 교재 → 이번 레벨 → 베이직 완성 → 그다음. 한 달 한 권 기준 예상 */
  function vision(n, sn, m) {
    if (sn) return sn < 4 ? [['다음 달', '슈퍼노바 ' + (sn + 1), '중3 심화 문법과 독해로 수능까지 대비합니다'], ['슈퍼노바 완성', addMonth(m, 4 - sn) + ' 무렵', '중등 영어를 완성하고 수능 영어의 바탕을 갖추기']] : [['지금', '슈퍼노바 완성', '고래영어 마지막 과정을 마쳤습니다'], ['다음', '고등 영어 준비', '지금의 독해와 문법을 고등 내신과 수능으로 넓힙니다']];
    if (!n) return [];
    var lv = Math.ceil(n / 6), end = lv * 6, out = [], nk = Curriculum.ORDER[n];
    if (n < 36) out.push(['다음 달', (WT.bookInfo(nk) || {}).name, Curriculum.get(nk).t]);
    var L = end - n >= 2 ? lv : lv + 1;           // 곧 끝나는 레벨이면 그다음 레벨을 보여 줍니다
    if (L <= 5) out.push([addMonth(m, L * 6 - n) + ' 무렵', (L === 1 ? '파닉스' : Curriculum.ROAD[L - 1].name) + ' 레벨 완성', CAN[L - 1]]);
    if (n < 36) out.push([addMonth(m, 36 - n) + ' 무렵', '베이직 과정 36권 완성', CAN[5]]);
    out.push([n < 36 ? '그다음' : '다음 달', 'W-MATRIX · 슈퍼노바', '중등 심화를 거쳐 슈퍼노바에서 수능 대비까지']);
    return out;
  }
  function visionHtml(v) {
    return '<ol class="il-vis">' + v.map(function (x) { return '<li><span>' + e(x[0]) + '</span><b>' + e(x[1]) + '</b><p>' + e(x[2]) + '</p></li>'; }).join('') + '</ol>';
  }

  /* ---------- 마무리 글귀 ----------
   * 출처가 분명한 고전 · 저작권이 끝난 글 · 속담만 씁니다. 우리말 번역은 직접 옮겼습니다.
   * 링크에는 번호만 실리므로 순서를 바꾸거나 지우지 말고, 뒤에만 더해 주세요. */
  var QUOTES = [
    ['당신은 활이요, 아이는 그 활에서 날아가는 살아 있는 화살입니다.', '칼릴 지브란, 『예언자』'],
    ['마음은 채워야 할 그릇이 아니라 불을 붙여야 할 장작입니다.', '플루타르코스, 『도덕론』'],
    ['아는 것은 좋아하는 것만 못하고, 좋아하는 것은 즐기는 것만 못하다.', '공자, 『논어』'],
    ['반걸음이 쌓이지 않으면 천 리에 이를 수 없다.', '순자, 『순자』 권학편'],
    ['어린이는 어른보다 한 시대 더 새로운 사람입니다.', '방정환'],
    ['교육의 비밀은 아이를 존중하는 데 있다.', '랠프 월도 에머슨, 「교육」'],
    ['싹을 억지로 뽑아 올린다고 빨리 자라지 않는다.', '맹자, 『맹자』'],
    ['자, 우리 아이들과 함께 살아갑시다.', '프리드리히 프뢰벨'],
    ['제비 한 마리가 왔다고 봄이 온 것은 아니다.', '아리스토텔레스, 『니코마코스 윤리학』'],
    ['큰 그릇은 늦게 이루어진다.', '노자, 『도덕경』'],
    ['위대한 일은 힘이 아니라 끈기로 이루어진다.', '새뮤얼 존슨, 『라셀라스』'],
    ['어린이를 내려다보지 마시고 올려다보아 주십시오.', '1923년 어린이날 선전문'],
    ['떨어지는 물방울이 돌을 뚫는다.', '오비디우스, 『흑해에서 보낸 편지』'],
    ['자연은 아이가 어른이 되기 전에 아이이기를 바란다.', '장 자크 루소, 『에밀』'],
    ['남이 한 번에 해내면 나는 백 번을 한다.', '『중용』'],
    ['황금 한 상자를 물려주는 것이 책 한 권을 가르치는 것만 못하다.', '『명심보감』 훈자편'],
    ['그들은 할 수 있다고 믿기에 할 수 있다.', '베르길리우스, 『아이네이스』'],
    ['교육은 삶을 준비하는 일이 아니라 삶 그 자체다.', '존 듀이, 「나의 교육 신조」'],
    ['천 리 길도 발밑의 한 걸음에서 시작된다.', '노자, 『도덕경』'],
    ['배우고 때때로 익히면 이 또한 기쁘지 아니한가.', '공자, 『논어』'],
    ['우리는 해 보면서 배운다.', '아리스토텔레스, 『니코마코스 윤리학』'],
    ['옥은 다듬지 않으면 그릇이 되지 못한다.', '『예기』 학기편'],
    ['쪽에서 나온 푸른빛이 쪽보다 더 푸르다.', '순자, 『순자』 권학편'],
    ['공든 탑은 무너지지 않는다.', '우리 속담'],
    ['가르치고 배우면서 우리는 함께 자란다.', '『예기』 학기편'],
    ['사람은 가르치면서 배운다.', '세네카, 『도덕 서한』'],
    ['옛것을 익혀 새것을 안다.', '공자, 『논어』'],
    ['일곱 번 넘어져도 여덟 번 일어난다.', '동양 속담'],
    ['그칠 줄 모르고 새기면 쇠와 돌에도 무늬를 새길 수 있다.', '순자, 『순자』 권학편'],
    ['흙 한 삼태기를 더 부어 산이 높아졌다면, 나아간 것은 바로 나다.', '공자, 『논어』'],
    ['아름드리나무도 털끝 같은 싹에서 자란다.', '노자, 『도덕경』'],
    ['쉬지 않고 걷는 둔한 말이 열흘이면 준마를 따라간다.', '순자, 『순자』 권학편'],
    ['당신의 아이는 당신의 아이가 아닙니다. 스스로를 그리워하는 생명의 아들딸입니다.', '칼릴 지브란, 『예언자』'],
    ['가랑비에 옷 젖듯, 날마다의 배움이 아이를 적신다.', '우리 속담에서']
  ];
  /** 이 학생에게 아직 안 쓴 글귀. 같은 달 다른 학생과도 되도록 겹치지 않게 시작점을 다르게 */
  function nextQuote(sid, used) {
    var h = 0, i; for (i = 0; i < sid.length; i++) h = (h * 31 + sid.charCodeAt(i)) % 9973;
    var left = QUOTES.map(function (_, k) { return k; }).filter(function (k) { return used.indexOf(k) < 0; });
    if (!left.length) left = QUOTES.map(function (_, k) { return k; }).filter(function (k) { return k !== used[used.length - 1]; });
    return left[h % left.length];
  }
  function quoteHtml(i) {
    if (!document.getElementById('il-font')) {   // 마무리 글귀용 명조체 (못 받아도 기기 글꼴로 나옵니다)
      var l = document.createElement('link'); l.id = 'il-font'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@700&display=swap'; document.head.appendChild(l);
    }
    var q = QUOTES[+i] || QUOTES[0];
    return '<blockquote class="il-q"><p>' + e(q[0]) + '</p><cite>' + e(q[1]) + '</cite></blockquote>';
  }
  return { prepare: prepare, attach: attach, digest: digest, answerKey: answerKey, compare: compare, pick: pick, html: html, teacher: teacher, stars: stars, ERR: ERR, TYPE: TYPE,
    vision: vision, visionHtml: visionHtml, CAN: CAN, QUOTES: QUOTES, nextQuote: nextQuote, quoteHtml: quoteHtml };
})();
