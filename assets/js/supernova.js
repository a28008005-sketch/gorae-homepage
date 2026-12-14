/* ===== 슈퍼노바 (중등 교재) — 공통 엔진 =====
 * 원생관리 [슈퍼노바] 화면과 학생용 태블릿 화면(supernova.html)이 함께 씁니다.
 *
 * 세 교재는 같은 69개 지문 · 459문장(번호 001~459, 지문 _01~_69)을 함께 씁니다.
 *   R 리딩       : 지문 1~69  → 단어 뜻 · 단어 스펠링 · 해석 고르기 · 내용 확인(T/F·객관식)
 *   S 신택스     : 지문 1~69  → 끊어읽기 · 문장 성분(S·V·O·C·M) · 직독직해   (SUPER SYNTAX 1)
 *   G 노바 그래머 : 지문 1~69  → 어법 선택 · 문장 배열 · 빈칸   (NOVA GRAMMAR 1 Part 2~4)
 *   N 문법노트   : 22개 파트   → 예문 어법 · 예문 배열 · 개념 확인 (NOVA GRAMMAR 1 Part 5, 정리용)
 *
 * 수업 방식 (반마다 하나를 고릅니다)
 *   A : 리딩·문법노트는 반 단체, 신택스·그래머는 학생별 개별 진도
 *   B : 모두 학생별 개별 진도
 *   C : 모두 반 단체 진도
 *
 * 정답은 모두 본문 원문(교재 문장)에서 계산합니다. 사람이 따로 적은 정답 칸은 쓰지 않습니다.
 * 예외 두 가지: 문장 성분(sv)은 본사 Syntax PPT 의 성분 표시를, 내용 확인(rq)은 본사 강의노트
 * 문항을 본문 근거로 정답 확인한 것을 씁니다 (자료 파일에 들어 있습니다).
 * 교재 문장은 저작권 자료라 저장소(공개)에 넣지 않고, 원장님이 자료 파일을 한 번 불러오면
 * 로그인한 기기끼리만 클라우드로 공유됩니다.
 */
var SN = (function () {

  var CONTENT_ID = 'sn1';
  var BOOKS = {
    R: { key: 'R', name: '리딩', color: '#215a86', unitWord: '지문' },
    S: { key: 'S', name: '신택스', color: '#357f73', unitWord: '지문' },
    G: { key: 'G', name: '노바 그래머', color: '#a8894f', unitWord: '지문' },
    N: { key: 'N', name: '문법노트', color: '#7a5aa6', unitWord: '파트' }
  };
  var BOOK_ORDER = ['R', 'S', 'G', 'N'];
  var STEPS = {
    lec:    { short: '강의', name: '강의 보기', book: 'R' },
    voca:   { short: '뜻', name: '단어 뜻', book: 'R' },
    spell:  { short: '철자', name: '단어 스펠링', book: 'R' },
    trans:  { short: '해석', name: '해석 고르기', book: 'R' },
    comp:   { short: '내용', name: '내용 확인', book: 'R' },
    book:   { short: '교재', name: '교재 문제', book: 'R' },
    gram:   { short: '어법', name: '어법 선택', book: 'G' },
    order:  { short: '배열', name: '문장 배열', book: 'G' },
    blank:  { short: '빈칸', name: '빈칸 채우기', book: 'G' },
    slash:  { short: '끊기', name: '끊어읽기', book: 'S' },
    svoc:   { short: '성분', name: '문장 성분', book: 'S' },
    chunk:  { short: '직독', name: '직독직해', book: 'S' },
    gpoint: { short: '어법', name: '예문 어법', book: 'N' },
    gorder: { short: '배열', name: '예문 배열', book: 'N' },
    gmap:   { short: '개념', name: '개념 확인', book: 'N' }
  };
  var MODES = {
    A: { name: 'A · 리딩 단체 + 신택스·그래머 개별', who: { R: 'class', S: 'student', G: 'student', N: 'class' },
         desc: '리딩은 반 전체가 같은 지문 범위로 함께 수업하고, 신택스·노바 그래머는 학생마다 자기 속도로 나갑니다. 문법노트는 정리할 때 반 전체에 내 줍니다.' },
    B: { name: 'B · 모두 개별 진도', who: { R: 'student', S: 'student', G: 'student', N: 'student' },
         desc: '학생마다 모든 교재를 자기 속도로 나갑니다. 한 지문을 다 풀면 다음 지문이 자동으로 열립니다.' },
    C: { name: 'C · 모두 반 단체', who: { R: 'class', S: 'class', G: 'class', N: 'class' },
         desc: '반 전체가 같은 지문 범위로 나갑니다. 선생님이 범위(예: 1~6번)와 마감일을 정해 줍니다.' }
  };
  var PASS = 80;   // 이 점수(%) 이상이면 통과로 봅니다

  /* ---------- 자료 ---------- */
  var cache = null, cacheAt = null;
  function content() {
    var rec = Store.snContent(CONTENT_ID);
    if (!rec || !rec.data) return null;
    if (cache && cacheAt === rec.updatedAt) return cache;
    cache = rec.data; cacheAt = rec.updatedAt; noteMap = null;
    return cache;
  }
  function hasContent() { return !!content(); }

  /** 자료 파일(JSON 문자열)을 확인한 뒤 저장합니다. 문제가 있으면 Error 를 던집니다. */
  function importContent(text) {
    var d = JSON.parse(text);
    if (!d || !d.passages || !d.grammar || !d.titles) throw new Error('슈퍼노바 자료 파일이 아닙니다.');
    var n = 0;
    Object.keys(d.passages).forEach(function (p) { n += d.passages[p].length; });
    if (n < 100) throw new Error('문장 수가 너무 적습니다. 파일을 다시 확인해 주세요.');
    Store.saveSnContent({ id: CONTENT_ID, level: d.level || 'Supernova 1', data: d, sentences: n, importedAt: new Date().toISOString() });
    cache = null;
    return n;
  }

  function unitCount(book) {
    var c = content(); if (!c) return 0;
    return book === 'N' ? c.grammar.length : Object.keys(c.passages).length;
  }
  function unitTitle(book, u) {
    var c = content(); if (!c) return '';
    if (book === 'N') { var g = c.grammar[u - 1]; return g ? g.t : ''; }
    var t = c.titles[u]; return t ? t.ko : '';
  }
  function unitLabel(book, u) {
    return BOOKS[book].name + ' ' + u + (book === 'N' ? '파트' : '번') + ' · ' + unitTitle(book, u);
  }
  function sentences(p) { var c = content(); return (c && c.passages[p]) || []; }
  function sentenceByK(k) {
    var c = content(); if (!c) return null;
    var p = c.kToP[k]; if (!p) return null;
    var list = c.passages[p];
    for (var i = 0; i < list.length; i++) if (list[i].k === k) return list[i];
    return null;
  }
  function gparts(s) {
    if (s.gq) return [s.gq.pre, { opts: s.gq.opts, ans: s.gq.ans }, s.gq.post];
    return s.gm || null;
  }
  function chunksOf(s) { return s.ch.length >= 3 ? s.ch : s.en.split(' '); }

  /* ---------- 섞기 (같은 문장은 늘 같은 순서로 — 인쇄·화면이 일치) ---------- */
  function rnd(seed) { var x = seed % 2147483647 || 1; return function () { x = x * 16807 % 2147483647; return x / 2147483647; }; }
  function shuffle(arr, seed) {
    var r = rnd(seed), b = arr.map(function (x, i) { return [x, i]; });
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    if (b.length > 1 && b.every(function (x, i) { return x[1] === i; })) b.push(b.shift());
    return b;
  }
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[~()\[\]]/g, '')
      .replace(/[^a-z0-9가-힣'\- ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function tokSplit(t) { var m = t.match(/^([“"‘(]*)(.*?)([.,!?;:”"’)]*)$/); return m ? [m[1], m[2], m[3]] : ['', t, '']; }

  /* ---------- 유닛 안의 활동 목록 (문항이 있는 활동만) ---------- */
  function grammarSentences(u) {
    var c = content(); var g = c && c.grammar[u - 1]; if (!g) return [];
    return g.pts.filter(function (x) { return x[0]; }).map(function (x) {
      var s = sentenceByK(x[0]); return s ? { s: s, label: x[1] } : null;
    }).filter(Boolean);
  }
  var noteMap = null;
  /** 문장 번호 → 문법노트 이름 (신택스 교재의 문법노트가 붙은 97문장) */
  function noteOf(k) {
    var c = content(); if (!c) return '';
    if (!noteMap) { noteMap = {}; c.grammar.forEach(function (g) { g.pts.forEach(function (x) { if (x[0]) noteMap[x[0]] = (noteMap[x[0]] ? noteMap[x[0]] + ' · ' : '') + x[1]; }); }); }
    return noteMap[k] || '';
  }
  /** 지문의 내용 확인 문항 { tf:[[문장, 참거짓]], mc:{q, o:[보기], a} } — 없으면 null */
  function compOf(u) {
    var c = content(), q = c && c.rq && c.rq[u];
    return q && ((q.tf && q.tf.length) || q.mc) ? q : null;
  }
  /** 지문 강의 { yt: 유튜브 영상 ID, dur: 길이(초), ch: [[초, 이름, 문장번호, 종류]], sent: [문장별 시작 초] } — 영상이 연결되지 않았으면 null */
  function lecOf(u) {
    var c = content(), L = c && c.lec && c.lec[u];
    return L && L.yt ? L : null;
  }
  function mmss(t) { t = Math.max(0, Math.floor(t)); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); }
  /** 강의 플레이어 + 구간 목차 HTML (start: 시작 초) */
  function lecHtml(u, start) {
    var L = lecOf(u); if (!L) return '';
    var src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(L.yt) + '?enablejsapi=1&rel=0&playsinline=1&modestbranding=1' +
      (start ? '&start=' + Math.floor(start) + '&autoplay=1' : '') + '&origin=' + encodeURIComponent(location.origin);
    return '<div class="sn-lec"><div class="sn-lec-v"><iframe id="sn-yt" src="' + src + '" title="강의 영상" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>' +
      '<div class="sn-lec-ch"><b>구간 바로가기</b>' + L.ch.map(function (x) {
        var cls = x[3] === 'exam' || x[1].indexOf('★') >= 0 ? ' ex' : (x[1].indexOf('[') >= 0 ? ' pt' : '');
        return '<button type="button" class="sn-lch' + cls + '" data-t="' + x[0] + '"><span>' + mmss(x[0]) + '</span>' + esc(x[1]) + '</button>';
      }).join('') + '</div></div>';
  }
  /** 플레이어 조작: 구간 이동, 시청 시간 재기. onTick(시청 초, 현재 초) */
  function bindLecture(el, onTick) {
    var fr = el.querySelector('#sn-yt'); if (!fr) return function () {};
    var watched = 0, last = null, live = false;
    function send(o) { try { fr.contentWindow.postMessage(JSON.stringify(o), '*'); } catch (e) {} }
    fr.addEventListener('load', function () { send({ event: 'listening', id: 'sn' }); });
    function onMsg(e) {
      if (!/youtube/.test(e.origin || '')) return;
      var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
      if (!d || !d.info || typeof d.info.currentTime !== 'number') return;
      live = true;
      var t = d.info.currentTime;
      if (last != null && t > last && t - last < 3) watched += t - last;
      last = t;
      if (onTick) onTick(watched, t);
    }
    window.addEventListener('message', onMsg);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.sn-lch'); if (!b) return;
      send({ event: 'command', func: 'seekTo', args: [+b.dataset.t, true] });
      send({ event: 'command', func: 'playVideo', args: [] });
      last = null;
    });
    return { stop: function () { window.removeEventListener('message', onMsg); }, live: function () { return live; }, watched: function () { return watched; } };
  }

  /** 리딩 교재에 실린 문제 [[질문, [보기], 정답번호, [근거 문장], 해설]] — 없으면 null */
  function bookQOf(u) {
    var c = content(), q = c && c.bq && c.bq[u];
    return q && q.length ? q : null;
  }
  /* 문장 성분 이름 (본사 Syntax 교재 표기) */
  var ROLES = ['S', 'V', 'O', 'C', 'OC', 'M'];
  var ROLE_KO = { S: '주어', V: '동사', O: '목적어', C: '보어', OC: '목적격보어', M: '수식어' };
  function chunkable(s) { return s.ck && s.ck.length === s.ch.length && s.ch.length >= 2; }
  function stepsOf(book, u) {
    var c = content(); if (!c) return [];
    if (book === 'R') {
      var out = [];
      if (lecOf(u)) out.push('lec');
      if ((c.pv[u] || []).length >= 2) { out.push('voca'); out.push('spell'); }
      out.push('trans');
      if (compOf(u)) out.push('comp');
      if (bookQOf(u)) out.push('book');
      return out;
    }
    if (book === 'G') {
      var S = sentences(u), og = [];
      if (S.some(gparts)) og.push('gram');
      og.push('order');
      if (S.some(function (s) { return s.bl; })) og.push('blank');
      return og;
    }
    if (book === 'S') {
      var o2 = ['slash'];
      if (sentences(u).some(function (s) { return s.sv && s.sv.length; })) o2.push('svoc');
      if (sentences(u).some(chunkable)) o2.push('chunk');
      return o2;
    }
    var gs = grammarSentences(u), o3 = [];
    if (gs.some(function (x) { return gparts(x.s); })) o3.push('gpoint');
    if (gs.length) o3.push('gorder');
    if ((c.grammar[u - 1].map || []).length) o3.push('gmap');
    return o3;
  }

  /* ---------- 운영 계획 ---------- */
  function classPlan(classId) {
    var p = classId ? Store.snPlan('cls_' + classId) : null;
    return p || { id: 'cls_' + classId, classId: classId, mode: 'A', assign: {} };
  }
  function studentPlan(sid) {
    return Store.snPlan('stu_' + sid) || { id: 'stu_' + sid, studentId: sid, start: {} };
  }
  function modeOf(student) {
    var p = student && student.classId ? Store.snPlan('cls_' + student.classId) : null;
    return (p && MODES[p.mode]) ? p.mode : 'A';
  }
  function whoOf(student, book) { return MODES[modeOf(student)].who[book]; }

  /* ---------- 결과 읽기 ---------- */
  /** 이 학생이 이 활동에서 남긴 가장 최근 결과 */
  function latest(sid, book, u, step) {
    return Store.snWorks({ studentId: sid, book: book, unit: u, step: step })[0] || null;
  }
  function stepDone(w) { return !!w && !w.retry; }
  function unitState(sid, book, u) {
    var steps = stepsOf(book, u), done = 0, sum = 0, n = 0, lastAt = '', retry = 0;
    steps.forEach(function (st) {
      var w = latest(sid, book, u, st);
      if (w && w.retry) retry++;
      if (stepDone(w)) { done++; sum += w.pct; n++; }
      if (w && w.at > lastAt) lastAt = w.at;
    });
    return { steps: steps, done: done, total: steps.length, complete: steps.length > 0 && done === steps.length,
             avg: n ? Math.round(sum / n) : null, lastAt: lastAt, retry: retry };
  }
  /** 학생의 교재별 지금 할 유닛 */
  function current(student, book) {
    var max = unitCount(book); if (!max) return null;
    if (whoOf(student, book) === 'class') {
      var a = (classPlan(student.classId).assign || {})[book];
      if (!a || !a.unit) return { unit: null, by: 'class' };
      var from = a.unit, to = Math.max(from, Math.min(max, a.to || from)), cu = from, done = 0;
      for (var k = from; k <= to; k++) if (unitState(student.id, book, k).complete) done++;
      while (cu < to && unitState(student.id, book, cu).complete) cu++;
      return { unit: cu, from: from, to: to, done: done, by: 'class', due: a.due || '' };
    }
    var u = Math.max(1, Math.min(max, (studentPlan(student.id).start || {})[book] || 1));
    while (u < max && unitState(student.id, book, u).complete) u++;
    return { unit: u, by: 'student' };
  }

  /* ---------- 활동 화면 ----------
   * build(book, unit, step) → { items, render(el), grade() }
   * grade() 는 { score, total, pct, wrong:[{q, given, answer}], detail } 를 돌려줍니다.
   */
  function esc(s) { return U.esc(s); }

  function qWrap(n, html, hint) {
    return '<div class="sn-q"><div class="sn-qe en"><b class="sn-no">' + n + '.</b> ' + html + '</div>' +
      (hint ? '<div class="sn-hint">' + esc(hint) + '</div>' : '') + '</div>';
  }

  function buildVoca(u) {
    var c = content(), w = c.pv[u] || [], pool = [];
    c.vocab.forEach(function (core) { core[1].forEach(function (x) { pool.push(x[1]); }); });
    var r = rnd(u * 31 + 7);
    var items = shuffle(w, u * 5 + 1).map(function (x) {
      var e = x[0][0], m = x[0][1], set = [m], guard = 0;
      while (set.length < 4 && guard++ < 300) { var cand = pool[Math.floor(r() * pool.length)]; if (set.indexOf(cand) < 0) set.push(cand); }
      return { q: e, answer: m, opts: shuffle(set, Math.floor(r() * 1e6)).map(function (o) { return o[0]; }) };
    });
    return {
      items: items,
      html: function () {
        return items.map(function (it, i) {
          return qWrap(i + 1, '<b>' + esc(it.q) + '</b><div class="sn-choices">' + it.opts.map(function (o, j) {
            return '<button type="button" class="sn-ch" data-i="' + i + '" data-j="' + j + '">' + esc(o) + '</button>';
          }).join('') + '</div>');
        }).join('');
      },
      grade: function (el) {
        var wrong = [], score = 0;
        items.forEach(function (it, i) {
          var sel = el.querySelector('.sn-ch.on[data-i="' + i + '"]');
          var given = sel ? it.opts[+sel.dataset.j] : '';
          if (given === it.answer) score++; else wrong.push({ q: it.q, given: given, answer: it.answer });
        });
        return { score: score, total: items.length, wrong: wrong };
      }
    };
  }

  function buildSpell(u) {
    var w = content().pv[u] || [];
    var items = shuffle(w, u * 13 + 2).map(function (x) { return { q: x[0][1], answer: x[0][0] }; });
    return {
      items: items,
      html: function () {
        return items.map(function (it, i) {
          return qWrap(i + 1, '<b>' + esc(it.q) + '</b> <span class="sn-hint">(' + esc(it.answer.charAt(0)) + '로 시작, ' + it.answer.replace(/[^a-zA-Z]/g, '').length + '글자)</span>' +
            '<div><input class="sn-map en" data-sp="' + i + '" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="영어로 쓰세요" aria-label="영어 단어"></div>');
        }).join('');
      },
      grade: function (el) {
        var wrong = [], score = 0;
        items.forEach(function (it, i) {
          var v = el.querySelector('[data-sp="' + i + '"]').value;
          if (norm(v) === norm(it.answer)) score++; else wrong.push({ q: it.q, given: v, answer: it.answer });
        });
        return { score: score, total: items.length, wrong: wrong };
      }
    };
  }

  function buildTrans(u) {
    var c = content(), S = sentences(u), pool = [];
    // 오답 보기: 같은 지문과 앞뒤 지문의 다른 문장 해석
    [u - 1, u, u + 1].forEach(function (p) { (c.passages[p] || []).forEach(function (s) { pool.push(s.ko); }); });
    var items = S.map(function (s, n) {
      var r = rnd(s.k * 17 + 3), set = [s.ko], guard = 0;
      while (set.length < Math.min(4, pool.length) && guard++ < 200) { var cand = pool[Math.floor(r() * pool.length)]; if (set.indexOf(cand) < 0) set.push(cand); }
      return { s: s, answer: s.ko, opts: shuffle(set, s.k * 3 + 1).map(function (o) { return o[0]; }) };
    });
    return {
      items: items, passage: u,
      html: function () {
        return items.map(function (it, i) {
          return qWrap(i + 1, esc(it.s.en) + '<div class="sn-choices sn-col">' + it.opts.map(function (o, j) {
            return '<button type="button" class="sn-ch" data-i="' + i + '" data-j="' + j + '">' + esc(o) + '</button>';
          }).join('') + '</div>');
        }).join('');
      },
      grade: function (el) {
        var wrong = [], score = 0;
        items.forEach(function (it, i) {
          var sel = el.querySelector('.sn-ch.on[data-i="' + i + '"]');
          var given = sel ? it.opts[+sel.dataset.j] : '';
          if (given === it.answer) score++; else wrong.push({ q: it.s.en, given: given, answer: it.answer, k: it.s.k });
        });
        return { score: score, total: items.length, wrong: wrong };
      }
    };
  }

  function gramItems(list) {
    // list: [{n, s}] → 괄호 1개 = 1문항
    var qs = [];
    list.forEach(function (x) {
      var ps = gparts(x.s); if (!ps) return;
      ps.forEach(function (p) { if (typeof p !== 'string') qs.push({ s: x.s, opts: p.opts, ans: p.ans }); });
    });
    return qs;
  }
  function buildGram(list) {
    var gi = 0;
    var html = list.map(function (x, n) {
      var ps = gparts(x.s); if (!ps) return '';
      return qWrap(n + 1, ps.map(function (p) {
        if (typeof p === 'string') return esc(p);
        var id = gi++;
        return '<span class="sn-opt" data-g="' + id + '">' + p.opts.map(function (o, j) {
          return '<button type="button" data-j="' + j + '">' + esc(o) + '</button>';
        }).join('') + '</span>';
      }).join(''), x.label ? '문법: ' + x.label + ' · ' + x.s.ko : x.s.ko);
    }).join('');
    var qs = gramItems(list);
    return {
      items: qs,
      html: function () { return html; },
      grade: function (el) {
        var wrong = [], score = 0;
        qs.forEach(function (q, i) {
          var sel = el.querySelector('.sn-opt[data-g="' + i + '"] button.on');
          var gv = sel ? +sel.dataset.j : -1;
          if (gv === q.ans) score++;
          else wrong.push({ q: q.s.en, given: gv >= 0 ? q.opts[gv] : '', answer: q.opts[q.ans], k: q.s.k });
        });
        return { score: score, total: qs.length, wrong: wrong };
      }
    };
  }

  function buildBlank(u) {
    var S = sentences(u).filter(function (s) { return s.bl; }), bi = 0, answers = [];
    var html = S.map(function (s, n) {
      var t = s.en.split(' '), a = s.bl[0], l = s.bl[1], h = '';
      t.forEach(function (w, j) {
        if (j >= a && j < a + l) {
          var sp = tokSplit(w); answers.push({ a: sp[1], s: s });
          h += esc(sp[0]) + '<input class="sn-bl" data-b="' + (bi++) + '" size="' + Math.max(4, sp[1].length + 1) + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="빈칸">' + esc(sp[2]) + ' ';
        } else h += esc(w) + ' ';
      });
      return qWrap(n + 1, h, s.ko);
    }).join('');
    return {
      items: answers,
      html: function () { return html; },
      grade: function (el) {
        var wrong = [], score = 0;
        answers.forEach(function (x, i) {
          var inp = el.querySelector('.sn-bl[data-b="' + i + '"]'), v = inp ? inp.value : '';
          if (norm(v) === norm(x.a)) score++; else wrong.push({ q: x.s.en, given: v, answer: x.a, k: x.s.k });
        });
        return { score: score, total: answers.length, wrong: wrong };
      }
    };
  }

  function buildOrder(list) {
    // list: [{s, label}]
    var html = list.map(function (x, n) {
      var c = chunksOf(x.s), sh = shuffle(c, x.s.k * 7 + 3);
      return '<div class="sn-q" data-o="' + n + '"><div class="sn-hint"><b class="sn-no">' + (n + 1) + '.</b> ' +
        esc(x.label ? '문법: ' + x.label + ' · ' + x.s.ko : x.s.ko) + '</div>' +
        '<div class="sn-line en"></div><div class="sn-tiles en">' + sh.map(function (t) {
          return '<button type="button" class="sn-tile" data-ix="' + t[1] + '">' + esc(t[0]) + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    return {
      items: list,
      html: function () { return html; },
      grade: function (el) {
        var wrong = [], score = 0;
        list.forEach(function (x, n) {
          var c = chunksOf(x.s), L = el.querySelector('[data-o="' + n + '"] .sn-line');
          var got = [].slice.call(L.children).map(function (b) { return c[+b.dataset.ix]; }).join(' ');
          if (got === c.join(' ')) score++; else wrong.push({ q: x.s.ko, given: got, answer: x.s.en, k: x.s.k });
        });
        return { score: score, total: list.length, wrong: wrong };
      }
    };
  }

  /** 교재처럼 보이는 본문 (제목 + 한 덩어리 문단). 문장 번호는 작게 붙입니다. */
  /** opt.mask: 빈칸으로 가릴 단어(교재의 빈칸 문제), opt.marks: 노랗게 칠할 근거 문장들 */
  function passageHtml(u, opt) {
    opt = opt || {};
    var c = content(), t = (c && c.titles[u]) || {}, S = sentences(u), r = c && c.reading && c.reading[u];
    var title = r && r.bt ? r.bt : (t.en || '');
    var body = r && r.t ? esc(r.t)   // 리딩 교재 지문 그대로
      : S.map(function (s) { return esc(s.en); }).join(' ');
    if (opt.mask) body = body.replace(new RegExp('\\b' + opt.mask + '\\b'), '<span class="sn-mask">__________</span>');
    (opt.marks || []).forEach(function (m) {
      var e = esc(m), i = body.indexOf(e);
      if (i >= 0) body = body.slice(0, i) + '<mark class="sn-evm">' + e + '</mark>' + body.slice(i + e.length);
    });
    return '<div class="sn-book"><div class="sn-book-h"><span class="sn-book-no">' + String(u).padStart(2, '0') + '</span><div><b class="en">' + esc(title) + '</b>' +
      (t.ko ? '<small>' + esc(t.ko) + '</small>' : '') + '</div></div><p class="sn-book-p en">' + body + '</p></div>';
  }

  function buildSlash(u) {
    var S = sentences(u);
    // 모범 끊어읽기: 직독직해 조각이 끝나는 단어 위치
    var model = S.map(function (s) {
      var cut = [], pos = 0;
      s.ch.forEach(function (c, i) { pos += c.split(' ').length; if (i < s.ch.length - 1) cut.push(pos - 1); });
      return cut;
    });
    var html = S.map(function (s, n) {
      var w = s.en.split(' ');
      return '<div class="sn-q sn-slq" data-sl="' + n + '"><div class="sn-qnum">' + String(s.k).padStart(3, '0') + '</div>' +
        '<div class="sn-slline en">' + w.map(function (x, j) {
          return j < w.length - 1
            ? '<button type="button" class="sn-wd sn-gap" data-gap="' + j + '">' + esc(x) + '</button>'
            : '<span class="sn-wd last">' + esc(x) + '</span>';
        }).join('') + '</div>' +
        '<div class="sn-hint">끊어 읽을 곳 <b>바로 앞 단어</b>를 누르면 그 뒤에 <b class="sn-slmark">/</b> 가 생겨요. 다시 누르면 지워져요.</div></div>';
    }).join('');
    return {
      items: S, paged: true,
      html: function () { return html; },
      grade: function (el) {
        var wrong = [], score = 0, total = 0;
        S.forEach(function (s, n) {
          var mine = [].slice.call(el.querySelectorAll('[data-sl="' + n + '"] .sn-gap.on')).map(function (g) { return +g.dataset.gap; });
          var m = model[n], hit = mine.filter(function (x) { return m.indexOf(x) >= 0; }).length;
          var extra = mine.length - hit, pts = Math.max(0, hit - extra);
          total += m.length; score += pts;
          if (pts < m.length) {
            var w = s.en.split(' ');
            var show = function (cuts) { return w.map(function (x, j) { return x + (cuts.indexOf(j) >= 0 ? ' /' : ''); }).join(' '); };
            wrong.push({ q: '', given: show(mine), answer: s.ch.join(' / '), k: s.k });
          }
        });
        return { score: score, total: total, wrong: wrong };
      }
    };
  }

  function buildChunk(u) {
    var S = sentences(u).filter(chunkable), qi = 0, qs = [];
    var html = S.map(function (s, n) {
      var opts = shuffle(s.ck, s.k * 11 + 5).map(function (o) { return o[0]; });
      return qWrap(n + 1, s.ch.map(function (c, j) {
        var id = qi++; qs.push({ s: s, en: c, ans: s.ck[j], opts: opts });
        return '<span class="sn-chunk"><span class="en">' + esc(c) + '</span><select class="sn-sel" data-c="' + id + '" aria-label="뜻 고르기"><option value="">뜻 고르기</option>' +
          opts.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select></span>';
      }).join(''), '영어 조각마다 알맞은 우리말 조각을 고르세요.');
    }).join('');
    return {
      items: qs, paged: true,
      html: function () { return html; },
      grade: function (el) {
        var wrong = [], score = 0;
        qs.forEach(function (q, i) {
          var v = el.querySelector('.sn-sel[data-c="' + i + '"]').value;
          if (v === q.ans) score++; else wrong.push({ q: q.en, given: v, answer: q.ans, k: q.s.k });
        });
        return { score: score, total: qs.length, wrong: wrong };
      }
    };
  }

  function buildComp(u) {
    var q = compOf(u) || { tf: [] }, items = [];
    (q.tf || []).forEach(function (t) { items.push({ kind: 'tf', q: t[0], answer: t[1] }); });
    if (q.mc) items.push({ kind: 'mc', q: q.mc.q, opts: q.mc.o, answer: q.mc.a });
    var circled = ['①', '②', '③', '④', '⑤', '⑥'];
    var html = items.map(function (it, i) {
      if (it.kind === 'tf') {
        return qWrap(i + 1, esc(it.q) + ' <span class="sn-opt sn-tf" data-g="' + i + '"><button type="button" data-j="1">T</button><button type="button" data-j="0">F</button></span>', '본문 내용과 맞으면 T, 틀리면 F');
      }
      return qWrap(i + 1, esc(it.q) + '<div class="sn-choices sn-col">' + it.opts.map(function (o, j) {
        return '<button type="button" class="sn-ch" data-i="' + i + '" data-j="' + j + '"><span class="sn-cn">' + circled[j] + '</span> ' + esc(o) + '</button>';
      }).join('') + '</div>');
    }).join('');
    return {
      items: items, passage: u,
      html: function () { return html; },
      grade: function (el) {
        var wrong = [], score = 0;
        items.forEach(function (it, i) {
          if (it.kind === 'tf') {
            var b = el.querySelector('.sn-opt[data-g="' + i + '"] button.on'), gv = b ? b.dataset.j === '1' : null;
            if (gv === it.answer) score++; else wrong.push({ q: it.q, given: gv == null ? '' : (gv ? 'T' : 'F'), answer: it.answer ? 'T (맞다)' : 'F (틀리다)' });
          } else {
            var sel = el.querySelector('.sn-ch.on[data-i="' + i + '"]'), j = sel ? +sel.dataset.j : -1;
            if (j === it.answer) score++; else wrong.push({ q: it.q, given: j >= 0 ? circled[j] + ' ' + it.opts[j] : '', answer: circled[it.answer] + ' ' + it.opts[it.answer] });
          }
        });
        return { score: score, total: items.length, wrong: wrong };
      }
    };
  }

  /** 문장을 단어로 나누고, 성분 표시가 붙은 단어에 번호를 매깁니다. */
  function svWords(s) {
    var w = s.en.split(' '), mark = {};
    (s.sv || []).forEach(function (x, n) { mark[x[0]] = { role: x[1], n: n }; });
    return { w: w, mark: mark };
  }
  /** 성분 표시를 단어 위에 얹은 HTML (선생님 화면·정답용) */
  function svHtml(s) {
    var d = svWords(s);
    return d.w.map(function (x, j) {
      var m = d.mark[j];
      return m ? '<span class="sn-svw"><em class="r-' + m.role + '">' + m.role + '</em>' + esc(x) + '</span>' : esc(x);
    }).join(' ');
  }
  function buildSvoc(u) {
    var S = sentences(u).filter(function (s) { return s.sv && s.sv.length; }), qs = [];
    var circled = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫'.split('');
    var html = S.map(function (s, n) {
      var d = svWords(s), first = qs.length;
      var line = d.w.map(function (x, j) {
        var m = d.mark[j];
        return m ? '<span class="sn-svt"><sup>' + circled[m.n] + '</sup>' + esc(x) + '</span>' : esc(x);
      }).join(' ');
      var rows = s.sv.map(function (x, m) {
        var id = qs.length; qs.push({ s: s, word: tokSplit(d.w[x[0]])[1], answer: x[1] });
        return '<div class="sn-svrow"><span class="en"><b>' + circled[m] + '</b> ' + esc(tokSplit(d.w[x[0]])[1]) + '</span><span class="sn-opt" data-g="' + id + '">' +
          ROLES.map(function (r) { return '<button type="button" data-r="' + r + '">' + r + '</button>'; }).join('') + '</span></div>';
      }).join('');
      return '<div class="sn-q"><div class="sn-qe en"><b class="sn-no">' + (n + 1) + '.</b> ' + line + '</div>' + rows + '</div>';
    }).join('');
    return {
      items: qs, paged: true,
      html: function () {
        return '<p class="sn-hint sn-pagehint">번호가 붙은 단어가 문장에서 어떤 성분(의 중심)인지 고르세요. ' +
          ROLES.map(function (r) { return r + ' ' + ROLE_KO[r]; }).join(' · ') + '</p>' + html;
      },
      grade: function (el) {
        var wrong = [], score = 0;
        qs.forEach(function (q, i) {
          var b = el.querySelector('.sn-opt[data-g="' + i + '"] button.on'), v = b ? b.dataset.r : '';
          if (v === q.answer) score++;
          else wrong.push({ q: q.s.en + '  →  ' + q.word, given: v ? v + ' ' + ROLE_KO[v] : '', answer: q.answer + ' ' + ROLE_KO[q.answer], k: q.s.k });
        });
        return { score: score, total: qs.length, wrong: wrong };
      }
    };
  }

  /* 리딩 교재 문제: 교재 객관식 + (38~45번) 보기 단어로 빈칸 채우기. 틀리면 근거 문장과 해설을 보여 줍니다. */
  function buildBook(u) {
    var c = content(), Q = bookQOf(u) || [], z = c.bz && c.bz[u], txt = (c.reading && c.reading[u] && c.reading[u].t) || '';
    var mark = ['ⓐ', 'ⓑ', 'ⓒ', 'ⓓ', 'ⓔ'], items = [], html = '';
    function sentAt(i) {   // 빈칸이 들어 있는 문장
      var a = txt.lastIndexOf('. ', i), b = txt.indexOf('. ', i);
      return txt.slice(a < 0 ? 0 : a + 2, b < 0 ? txt.length : b + 1).trim();
    }
    if (z) {
      var body = '', pos = 0;
      z.s.forEach(function (sp, k) {
        items.push({ kind: 'cz', k: k, answer: txt.slice(sp[0], sp[1]), ev: [sentAt(sp[0])] });
        body += esc(txt.slice(pos, sp[0])) + '<select class="sn-cz" data-z="' + k + '" aria-label="빈칸 ' + (k + 1) + '"><option value="">(' + (k + 1) + ')</option>' +
          z.w.map(function (w) { return '<option>' + esc(w) + '</option>'; }).join('') + '</select>';
        pos = sp[1];
      });
      body += esc(txt.slice(pos));
      html += '<div class="sn-q sn-czq"><div class="sn-hint">보기 단어 중 알맞은 것을 골라 빈칸을 채우세요.</div>' +
        '<div class="sn-czbox en">' + z.w.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</div><p class="sn-czp en">' + body + '</p></div>';
    }
    var n0 = items.length;
    Q.forEach(function (q, i) {
      items.push({ kind: 'mc', q: q[0], opts: q[1], answer: q[2], ev: q[3], ex: q[4], t: q[5] });
      var lines = q[0].split('\n');
      html += qWrap(i + 1, esc(lines[0]) + (lines.length > 1 ? '<div class="sn-qbox">' + lines.slice(1).map(esc).join('<br>') + '</div>' : '') +
        '<div class="sn-choices sn-col">' + q[1].map(function (o, j) {
          return '<button type="button" class="sn-ch" data-i="' + (n0 + i) + '" data-j="' + j + '"><span class="sn-cn">' + mark[j] + '</span> ' + esc(o) + '</button>';
        }).join('') + '</div>');
    });
    return {
      items: items, passage: z ? 0 : u, mask: c.bk && c.bk[u], evUnit: u,
      html: function () { return html; },
      grade: function (el) {
        var wrong = [], score = 0;
        items.forEach(function (it, i) {
          if (it.kind === 'cz') {
            var v = el.querySelector('.sn-cz[data-z="' + it.k + '"]').value;
            if (v === it.answer) score++; else wrong.push({ q: '빈칸 (' + (it.k + 1) + ')', given: v, answer: it.answer, ev: it.ev });
            return;
          }
          var sel = el.querySelector('.sn-ch.on[data-i="' + i + '"]'), j = sel ? +sel.dataset.j : -1;
          if (j === it.answer) score++;
          else wrong.push({ q: it.q.split('\n')[0], given: j >= 0 ? mark[j] + ' ' + it.opts[j] : '', answer: mark[it.answer] + ' ' + it.opts[it.answer], ev: it.ev, ex: it.ex, t: it.t });
        });
        return { score: score, total: items.length, wrong: wrong };
      }
    };
  }

  function buildMap(u) {
    var g = content().grammar[u - 1], items = [];
    (g.map || []).forEach(function (m) { m[1].forEach(function (a, j) { items.push({ q: m[0], idx: j, answer: a, many: m[1].length }); }); });
    var circled = ['①', '②', '③'];
    var html = items.map(function (it, i) {
      return qWrap(i + 1, esc(it.q) + (it.many > 1 ? ' <b>' + circled[it.idx] + '</b>' : '') +
        '<div><input class="sn-map" data-m="' + i + '" autocomplete="off" spellcheck="false" placeholder="답을 쓰세요" aria-label="답"></div>');
    }).join('');
    return {
      items: items,
      html: function () { return html; },
      grade: function (el) {
        var wrong = [], score = 0;
        items.forEach(function (it, i) {
          var v = el.querySelector('.sn-map[data-m="' + i + '"]').value;
          var ok = norm(v).replace(/ /g, '') === norm(it.answer).replace(/ /g, '');
          if (ok) score++; else wrong.push({ q: it.q + (it.many > 1 ? ' ' + circled[it.idx] : ''), given: v, answer: it.answer, self: true });
        });
        return { score: score, total: items.length, wrong: wrong };
      }
    };
  }

  function build(book, u, step) {
    if (step === 'voca') return buildVoca(u);
    if (step === 'spell') return buildSpell(u);
    if (step === 'trans') return buildTrans(u);
    if (step === 'comp') return buildComp(u);
    if (step === 'book') return buildBook(u);
    if (step === 'lec') return lecOf(u) ? { items: [1], lecture: u, html: function () { return lecHtml(u); }, grade: function () { return { score: 1, total: 1, wrong: [] }; } } : null;
    if (step === 'svoc') return buildSvoc(u);
    if (step === 'gram') return buildGram(sentences(u).map(function (s) { return { s: s }; }));
    if (step === 'blank') return buildBlank(u);
    if (step === 'order') return buildOrder(sentences(u).map(function (s) { return { s: s }; }));
    if (step === 'slash') return buildSlash(u);
    if (step === 'chunk') return buildChunk(u);
    if (step === 'gpoint') return buildGram(grammarSentences(u));
    if (step === 'gorder') return buildOrder(grammarSentences(u));
    if (step === 'gmap') return buildMap(u);
    return null;
  }

  /** 활동 화면의 클릭(보기 고르기·조각 놓기·끊기)을 처리합니다. */
  function bindActivity(el) {
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !el.contains(b)) return;
      if (b.classList.contains('sn-ch')) {
        el.querySelectorAll('.sn-ch[data-i="' + b.dataset.i + '"]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); return;
      }
      if (b.parentNode.classList.contains('sn-opt')) {
        [].forEach.call(b.parentNode.children, function (x) { x.classList.remove('on'); });
        b.classList.add('on'); return;
      }
      if (b.classList.contains('sn-gap')) { b.classList.toggle('on'); return; }
      if (b.classList.contains('sn-tile')) {
        var q = b.closest('.sn-q');
        if (b.parentNode.classList.contains('sn-line')) {
          q.querySelector('.sn-tiles .sn-tile[data-ix="' + b.dataset.ix + '"]').classList.remove('used');
          b.parentNode.removeChild(b); return;
        }
        if (b.classList.contains('used')) return;
        b.classList.add('used');
        var c = b.cloneNode(true); c.classList.remove('used');
        q.querySelector('.sn-line').appendChild(c);
      }
    });
  }

  /** 채점 결과를 학생 화면에 보여 줄 HTML */
  function resultHtml(r) {
    return '<div class="sn-res ' + (r.pct >= PASS ? 'ok' : 'low') + '"><b>' + r.pct + '점</b><span>' + r.score + ' / ' + r.total + ' 맞음</span></div>' +
      (r.wrong.length ? '<h4 class="sn-h4">틀린 문제 다시 보기</h4>' + r.wrong.map(function (w) {
        return '<div class="sn-wrong">' + (w.q ? '<div>' + esc(w.q) + '</div>' : '') +
          '<div class="sn-mine">내 답: ' + esc(w.given || '(안 씀)') + '</div>' +
          '<div class="sn-ans">정답: <span class="en">' + esc(w.answer) + '</span></div>' +
          (w.ev && w.ev.length ? '<div class="sn-ev"><b>근거 문장</b>' + w.ev.map(function (x) { return '<span class="en">' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
          (w.ex ? '<div class="sn-ex"><b>해설</b> ' + esc(w.ex) + '</div>' : '') +
          (r.evUnit && w.t != null && w.t >= 0 && lecOf(r.evUnit) ? '<button type="button" class="btn sm sn-lecgo" data-act="lecat" data-u="' + r.evUnit + '" data-t="' + w.t + '">▶ 강의에서 이 문장 다시 보기 (' + mmss(w.t) + ')</button>' : '') + '</div>';
      }).join('') : '<p class="sn-hint">모두 맞았어요!</p>') +
      (r.evUnit && r.wrong.some(function (w) { return w.ev && w.ev.length; })
        ? '<details class="sn-evpass"><summary>지문에서 근거 문장 찾아보기</summary>' +
          passageHtml(r.evUnit, { marks: [].concat.apply([], r.wrong.map(function (w) { return w.ev || []; })) }) + '</details>' : '');
  }

  function grade(act, el) {
    var r = act.grade(el);
    r.pct = r.total ? Math.round(r.score / r.total * 100) : 100;
    if (act.evUnit) r.evUnit = act.evUnit;
    return r;
  }

  function saveResult(student, book, u, step, r, extra) {
    return Store.saveSnWork(Object.assign({
      studentId: student.id, studentName: student.name, classId: student.classId || '',
      book: book, unit: u, step: step,
      score: r.score, total: r.total, pct: r.pct, wrong: r.wrong.slice(0, 40),
      at: new Date().toISOString(), checked: false, retry: false
    }, extra || {}));
  }

  return {
    BOOKS: BOOKS, BOOK_ORDER: BOOK_ORDER, STEPS: STEPS, MODES: MODES, PASS: PASS,
    content: content, hasContent: hasContent, importContent: importContent,
    unitCount: unitCount, unitTitle: unitTitle, unitLabel: unitLabel, sentences: sentences,
    grammarSentences: grammarSentences, stepsOf: stepsOf, noteOf: noteOf, rnd: rnd, tokSplit: tokSplit,
    classPlan: classPlan, studentPlan: studentPlan, modeOf: modeOf, whoOf: whoOf,
    latest: latest, unitState: unitState, current: current,
    build: build, bindActivity: bindActivity, grade: grade, resultHtml: resultHtml, saveResult: saveResult,
    shuffle: shuffle, gparts: gparts, chunksOf: chunksOf, norm: norm,
    compOf: compOf, bookQOf: bookQOf, lecOf: lecOf, lecHtml: lecHtml, bindLecture: bindLecture, mmss: mmss, svHtml: svHtml, passageHtml: passageHtml, ROLES: ROLES, ROLE_KO: ROLE_KO
  };
})();
