/* ===== 학습채널방 화면 =====
 * 홈 → 영상(예습 · 보기 · 복습 + 워크시트). 기록은 이 기기(localStorage)에 이름별로 남습니다.
 * 복습은 처음 끝낸 날부터 1일 · 3일 · 7일 뒤에 다시 꺼내 줍니다.
 */
(function () {
  var KEY = 'gorae-tube', esc = TUBE.esc, app = document.getElementById('app'), who = document.getElementById('who');
  var db = { name: '', lv: 'easy', users: {} }, ch = '', step = 1, cur = null, key = false, quiz = null, player = null;
  try { var old = JSON.parse(localStorage.getItem(KEY)); if (old && old.users) db = old; } catch (e) { /* 저장을 못 읽어도 새로 시작 */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 저장 못 해도 화면은 동작 */ } }
  function mine() { var n = 'u:' + db.name; return db.users[n] || (db.users[n] = {}); }
  function rec(v) { var m = mine(); return m[v.s] || (m[v.s] = { g: [], seen: 0, done: [] }); }
  function day(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function plus(s, n) { var p = s.split('-'); return day(new Date(+p[0], p[1] - 1, +p[2] + n)); }
  function nextDay(r) { var n = r.done.length; return n && n < 4 ? plus(r.done[0], [1, 3, 7][n - 1]) : ''; }
  function chan(v) { return TUBE.CHANNELS.filter(function (c) { return c.id === v.ch; })[0]; }
  function find(s) { return TUBE.VIDEOS.filter(function (v) { return v.s === s; })[0]; }
  function $(s) { return app.querySelector(s); }
  function all(s, f) { Array.prototype.forEach.call(app.querySelectorAll(s), f); }

  /* ---------- 홈 ---------- */
  function home() {
    stop(); cur = null;
    var m = mine(), today = day(new Date());
    var due = TUBE.VIDEOS.filter(function (v) { var r = m[v.s], n = r && nextDay(r); return n && n <= today; });
    var list = TUBE.VIDEOS.filter(function (v) { return !ch || v.ch === ch; });
    // 전체 보기에서는 채널을 번갈아, 맞춤 워크시트가 있는 영상부터 보여 줍니다
    if (!ch) { var by = TUBE.CHANNELS.map(function (c) { return list.filter(function (v) { return v.ch === c.id; }); }), out = []; for (var i = 0; i < 12; i++) by.forEach(function (b) { if (b[i]) out.push(b[i]); }); list = out; }
    var picked = TUBE.CHANNELS.filter(function (c) { return c.id === ch; })[0];
    app.innerHTML =
      (due.length ? '<section class="due"><div class="in"><h2>오늘 복습할 영상</h2>' + due.map(function (v) { return '<button data-v="' + v.s + '" data-re="1" class="en">' + esc(v.t) + '</button>'; }).join('') + '</div></section>' : '') +
      '<div class="chs" role="group" aria-label="채널 고르기">' + TUBE.CHANNELS.map(function (c) {
        return '<button id="ch-' + c.id + '" data-c="' + c.id + '" aria-pressed="' + (c.id === ch) + '" style="--c:' + c.color + '"><b>' + c.name + '</b><span>' + c.ko + '</span><small>영상 ' + TUBE.VIDEOS.filter(function (v) { return v.ch === c.id; }).length + '편</small></button>';
      }).join('') + '</div><section class="list in"><div class="hd"><h2>' + (picked ? '<span class="en">' + picked.name + '</span>' : '오늘은 무엇을 볼까요?') + '</h2>' + (ch ? '<button class="line" id="every">모든 채널 보기</button>' : '') + '</div><div class="cards">' +
      list.map(function (v) {
        var r = m[v.s], n = r ? r.done.length : 0;
        return '<button class="card" data-v="' + v.s + '" style="--c:' + chan(v).color + '"><span class="cov"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="29" fill="#fff"/><path d="M24 18v24l20-12z" fill="' + chan(v).color + '"/></svg><img src="https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg" alt="" loading="lazy"><i>' + v.m + '</i></span><b>' + esc(v.t) + '</b><span class="k">' + esc(v.ko) + '</span><span class="meta"><span class="tag' + (v.w ? '' : ' g') + '">' + (v.w ? '맞춤 워크시트' : '기본 워크시트') + '</span>' + (n ? '<span class="dn">' + (n > 3 ? '완전 학습' : '완료 ' + n + '회') + '</span>' : '') + '</span></button>';
      }).join('') + '</div></section>';
    all('.cov img', function (i) { i.onerror = function () { i.remove(); }; });
    all('[data-c]', function (b) { b.onclick = function () { var id = b.getAttribute('data-c'); ch = ch === id ? '' : id; home(); document.getElementById('ch-' + id).focus({ preventScroll: true }); }; });
    all('[data-v]', function (b) { b.onclick = function () { open(b.getAttribute('data-v'), b.getAttribute('data-re') ? 3 : 1); }; });
    if ($('#every')) $('#every').onclick = function () { ch = ''; home(); };
    scrollTo(0, 0);
  }

  /* ---------- 영상 화면 ---------- */
  function open(s, st) { step = st || 1; quiz = null; cur = null; if (location.hash === '#' + s) view(find(s)); else location.hash = s; }
  function view(v) {
    cur = v; var c = chan(v);
    app.innerHTML = '<div style="--c:' + c.color + '"><section class="vh"><div class="in"><button class="back" id="back">‹ 영상 고르기</button><h2>' + esc(v.t) + '</h2><p>' + esc(v.ko) + '</p><nav class="steps" aria-label="학습 순서">' +
      ['예습', '보기', '복습'].map(function (t, i) { return '<button id="st' + (i + 1) + '">' + (i + 1) + ' ' + t + '</button>'; }).join('') + '</nav></div></section><section class="st in" id="stage"></section>' +
      '<section class="ws" id="ws"><div class="in"><h3>이 영상의 워크시트</h3><div class="bar"><div class="lv" role="group" aria-label="단계">' +
      [['easy', '쉬움'], ['mid', '보통'], ['top', '도전']].map(function (l) { return '<button data-l="' + l[0] + '">' + l[1] + '</button>'; }).join('') + '</div>' +
      (v.w ? '<label><input type="checkbox" id="key"' + (key ? ' checked' : '') + '>정답지도 함께</label>' : '') + '<button class="go" id="print">인쇄하기</button></div><p class="note" id="pn" hidden></p><div id="paper"></div></div></section></div>';
    $('#back').onclick = function () { location.hash = 'home'; };
    [1, 2, 3].forEach(function (n) { $('#st' + n).onclick = function () { go(n); }; });
    all('[data-l]', function (b) { b.onclick = function () { db.lv = b.getAttribute('data-l'); save(); paper(); }; });
    if ($('#key')) $('#key').onchange = function () { key = this.checked; paper(); };
    $('#print').onclick = function () {
      var opened = false, t = function () { opened = true; };
      addEventListener('beforeprint', t); window.print();
      setTimeout(function () { removeEventListener('beforeprint', t); if (!opened) { $('#pn').hidden = false; $('#pn').textContent = '이 미리보기 창에서는 인쇄할 수 없습니다. 학원 주소로 열면 인쇄됩니다.'; } }, 800);
    };
    paper(); go(step); scrollTo(0, 0);
  }
  function paper() {
    all('[data-l]', function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-l') === db.lv); });
    $('#paper').innerHTML = TUBE.sheets(cur, db.lv, db.name, key); fit();
  }
  /** 종이 미리보기를 화면 너비에 맞춥니다 (인쇄할 때는 원래 크기) */
  function fit() {
    var p = $('#paper'); if (!p) return;
    var w = p.clientWidth, n = w > 900 ? (key && cur.w ? 3 : 2) : w > 620 ? 2 : 1;
    p.style.setProperty('--z', Math.min(1, (w - 20 * (n - 1) - 2) / n / 794).toFixed(4));
  }
  addEventListener('resize', fit);

  function go(n) {
    step = n; stop();
    [1, 2, 3].forEach(function (i) { var b = $('#st' + i); if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    (n === 1 ? pre : n === 2 ? watch : post)($('#stage'), cur);
  }
  function jump(n) { go(n); $('.vh').scrollIntoView(); }

  /* 1 예습 */
  function pre(el, v) {
    var r = rec(v);
    el.innerHTML = (v.w
      ? '<h3>오늘의 단어 6개</h3><p class="tip">카드를 누르면 소리가 나와요. 듣고 세 번 따라 말해 보세요.</p><div class="words">' + v.w.map(function (w, i) { return '<button data-w="' + i + '"><b>' + esc(w[0]) + '</b><em>' + esc(w[1]) + '</em><span>' + esc(w[2]) + '</span></button>'; }).join('') +
        '</div><h3 class="h gap" style="font-size:25px">보기 전에 맞혀 보기</h3><p class="tip">틀려도 괜찮아요. 영상을 보면서 정말 그런지 찾아보세요.</p>' + v.g.map(function (g, i) { return '<div class="g"><p>' + esc(g[0]) + '</p><div><button data-g="' + i + '" data-a="1">맞아요</button><button data-g="' + i + '" data-a="0">아니에요</button></div></div>'; }).join('')
      : '<h3>제목을 보고 상상해 보기</h3><p class="tip">소리 내어 말하거나 워크시트 Before 쪽에 적어 보세요.</p><ul class="chk">' + (v.type === 'story' ? ['누가 나올 것 같나요?', '어디에서 일어나는 이야기일까요?', '무슨 문제가 생길까요?'] : ['이것에 대해 이미 아는 것은 무엇인가요?', '무엇이 궁금한가요?', '어떤 영어 단어가 나올 것 같나요?']).map(function (t, i) { return '<li><label><input type="checkbox" id="pre' + i + '">' + t + '</label></li>'; }).join('') + '</ul>') +
      '<div class="nx"><button class="go" id="next">영상 보러 가기</button></div>';
    function mark() { all('[data-g]', function (b) { b.setAttribute('aria-pressed', r.g[b.getAttribute('data-g')] === +b.getAttribute('data-a')); }); }
    all('[data-w]', function (b) { b.onclick = function () { speak(v.w[b.getAttribute('data-w')][0]); }; });
    all('[data-g]', function (b) { b.onclick = function () { r.g[b.getAttribute('data-g')] = +b.getAttribute('data-a'); save(); mark(); }; });
    mark(); $('#next').onclick = function () { jump(2); };
  }
  function speak(t) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = 0.8; speechSynthesis.speak(u); } catch (e) { /* 소리를 못 내는 기기 */ } }

  /* 2 보기 — 다른 유튜브로 새지 않게 막는 곳
   *  ① sandbox 에 새 창·이동 허락을 주지 않아 유튜브로 나가는 단추가 열리지 않습니다
   *  ② 플레이어 안에서 다른 영상을 누르면 원래 영상으로 되돌립니다
   *  ③ 영상이 끝나는 순간 플레이어를 치우고 복습 단추를 보여 줍니다 */
  function watch(el, v) {
    var src = 'https://www.youtube-nocookie.com/embed/' + v.id + '?enablejsapi=1&rel=0&playsinline=1&iv_load_policy=3&origin=' + encodeURIComponent(location.origin);
    el.innerHTML = '<div class="pl"><div id="box"></div><p class="note" id="vn" hidden></p><div class="nx"><button class="go" id="next">다 봤어요, 복습하기</button></div></div>';
    $('#next').onclick = function () { rec(v).seen = 1; save(); jump(3); };
    function load(note) {
      stop();
      var f = document.createElement('iframe'), heard = false, t0 = Date.now();
      f.title = v.t; f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
      f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = src;
      $('#box').innerHTML = ''; $('#box').appendChild(f);
      if (note) { $('#vn').hidden = false; $('#vn').textContent = note; }
      function hear(e) {
        if (e.source !== f.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
        var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
        var i = d && d.info; heard = true; if (!i || typeof i !== 'object') return;
        if (i.videoData && i.videoData.video_id && i.videoData.video_id !== v.id) return load('고른 영상만 볼 수 있어요. 처음 영상으로 돌아왔어요.');
        if (i.playerState === 0) { rec(v).seen = 1; save(); stop(); ended(); }
      }
      addEventListener('message', hear);
      var timer = setInterval(function () {
        if (!heard) try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) { /* 아직 준비 전 */ }
        if (!heard && Date.now() - t0 > 9000 && $('#vn').hidden) { $('#vn').hidden = false; $('#vn').textContent = '영상이 보이지 않으면 인터넷 연결을 확인해 주세요. Claude 미리보기 창에서는 영상이 재생되지 않고, 학원 주소로 열어야 나옵니다.'; }
      }, 500);
      player = function () { removeEventListener('message', hear); clearInterval(timer); };
    }
    function ended() {
      $('#box').innerHTML = '<div class="end"><p class="h">끝까지 잘 봤어요!</p><p>기억날 때 바로 복습해요.</p><button class="go" id="toq">복습하러 가기</button><button id="re">한 번 더 보기</button></div>';
      $('#toq').onclick = function () { jump(3); }; $('#re').onclick = function () { load(); };
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    }
    load();
  }
  function stop() { if (player) { player(); player = null; } }

  /* 3 복습 */
  function post(el, v) {
    if (!v.w) {
      var items = v.type === 'story' ? ['누가 나왔는지 영어로 말했어요.', '무슨 일이 있었는지 순서대로 말했어요.', '가장 좋았던 장면과 까닭을 말했어요.'] : v.type === 'grammar' ? ['오늘 배운 규칙을 내 말로 설명했어요.', '예가 되는 낱말을 세 개 말했어요.', '그 낱말로 문장을 하나 만들었어요.'] : ['새로 알게 된 것을 세 가지 말했어요.', '새 영어 단어를 세 개 적었어요.', '처음 생각과 달랐던 점을 말했어요.'];
      el.innerHTML = '<div class="qz"><h3 class="h" style="font-size:25px">영상을 안 보고 떠올려 보기</h3><p class="tip">말하거나 워크시트 After 쪽에 적은 다음 표시하세요.</p><ul class="chk">' + items.map(function (t, i) { return '<li><label><input type="checkbox" id="po' + i + '">' + t + '</label></li>'; }).join('') + '</ul><div class="nx"><button class="go" id="next">다 했어요</button></div><p class="say" id="say" role="status"></p></div>';
      $('#next').onclick = function () { var n = 0; all('.chk input', function (c) { if (c.checked) n++; }); if (n < 3) $('#say').textContent = '세 가지를 모두 해 보고 표시해 주세요.'; else finish(el, v, ''); };
      return;
    }
    if (!quiz) quiz = { n: 0, ok: 0, miss: [] };
    if (quiz.n >= 5) return finish(el, v, quiz.ok);
    var n = quiz.n, q = v.q[n];
    el.innerHTML = '<div class="qz"><p class="n">' + (n + 1) + ' / 5</p><p class="q">' + esc(q[0]) + '</p><div class="o">' + TUBE.options(v, n).map(function (o) { return '<button>' + esc(o) + '</button>'; }).join('') + '</div><p class="say" id="say" role="status"></p><div class="nx" id="nq" hidden><button class="go" id="next">' + (n < 4 ? '다음 문제' : '결과 보기') + '</button></div></div>';
    var bs = el.querySelectorAll('.o button');
    Array.prototype.forEach.call(bs, function (b) {
      b.onclick = function () {
        var right = b.textContent === q[1];
        Array.prototype.forEach.call(bs, function (x) { x.disabled = true; if (x.textContent === q[1]) x.className = 'r'; });
        if (right) quiz.ok++; else { b.className = 'x'; quiz.miss.push(n); }
        $('#say').textContent = right ? '맞았어요!' : '초록색이 정답이에요. 소리 내어 한 번 읽어 보세요.';
        quiz.n++; $('#nq').hidden = false; $('#next').focus();
      };
    });
    $('#next').onclick = function () { post(el, v); };
  }
  function finish(el, v, ok) {
    var r = rec(v), today = day(new Date()), nx = nextDay(r);
    // 첫 완료이거나 복습할 날이 되었을 때만 한 회로 셉니다
    if (!r.done.length || (nx && nx <= today)) { r.done.push(today); save(); }
    var n = nextDay(r), d = n.split('-');
    el.innerHTML = '<div class="fin"><p class="h">' + (ok === '' ? '오늘 학습을 마쳤어요!' : '5문제 중 ' + ok + '문제를 맞혔어요!') + '</p><p>' + (n ? '다음 복습은 ' + (+d[1]) + '월 ' + (+d[2]) + '일이에요. 그날 첫 화면에 이 영상이 나와요.' : '네 번 모두 마쳤어요. 이제 완전히 내 것이 되었어요!') + '</p><button id="ag">다시 하기</button></div>' +
      (v.w ? '<h3 class="h gap" style="font-size:25px">처음 생각과 비교하기</h3>' + v.g.map(function (g, i) { var a = r.g[i]; return '<div class="g"><p>' + esc(g[0]) + '</p><strong>' + (g[1] ? '맞는 말' : '틀린 말') + (a == null ? '' : a === g[1] ? ' · 내 생각이 맞았어요' : ' · 새로 알게 됐어요') + '</strong></div>'; }).join('') : '') +
      '<div class="nx"><button class="go" id="tows">워크시트로 마무리하기</button><button class="line" id="other">다른 영상 고르기</button></div>';
    $('#ag').onclick = function () { quiz = null; go(3); };
    $('#tows').onclick = function () { $('#ws').scrollIntoView(); };
    $('#other').onclick = function () { location.hash = 'home'; };
  }

  function route() { var v = find(location.hash.slice(1)); if (v) { if (cur !== v) { if (cur) { step = 1; quiz = null; } view(v); } } else home(); }
  who.value = db.name;
  who.oninput = function () { db.name = who.value.trim(); save(); if (cur) paper(); };
  who.onchange = function () { quiz = null; if (cur) go(step); else home(); };
  document.getElementById('home').onclick = function () { ch = ''; if (cur) location.hash = 'home'; else home(); };
  addEventListener('hashchange', route);
  route();
})();
