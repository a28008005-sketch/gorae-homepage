/* ===== 학습채널방 워크시트 생성기 =====
 * 영상 자료(data.js) 한 묶음을 받아 A4 세로 종이를 그립니다.
 *   TUBE.sheets(영상, 단계, 이름, 정답지포함) → HTML
 * 학원 워크시트 규칙대로 종이 안에는 영어만 씁니다. (이름 칸은 예외)
 */
(function () {
  var esc = TUBE.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  /** 같은 영상이면 늘 같은 순서로 섞습니다. 그래야 문제지와 정답지가 맞습니다. */
  var mix = TUBE.mix = function (list, seed) {
    var a = list.slice(), h = 7, i, j, t;
    for (i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    for (i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; j = (h >>> 8) % (i + 1); t = a[i]; a[i] = a[j]; a[j] = t; }
    if (a.length > 2 && a.join('|') === list.join('|')) a.push(a.shift());
    return a;
  };
  TUBE.options = function (v, n) { return mix(v.q[n].slice(1), v.s + 'q' + n); };

  var LV = { easy: 'Level 1', mid: 'Level 2', top: 'Level 3' }, ABC = 'ABCDEF';
  function rule(n) { return new Array(n + 1).join('<i class="ln"></i>'); }
  function part(n, name, how, body) { return '<section><h3><b>' + n + '</b>' + name + '<small>' + how + '</small></h3>' + body + '</section>'; }
  function page(v, lv, who, kind, body) {
    var ch = TUBE.CHANNELS.filter(function (c) { return c.id === v.ch; })[0];
    return '<article class="sheet lv-' + lv + '" style="--c:' + ch.color + '"><header><div><p>' + esc(ch.name) + ' · ' + LV[lv] + '</p><h2>' + esc(v.t) + '</h2></div><strong>' + kind + '</strong></header>' +
      '<div class="who"><span>Name <u>' + esc(who || '') + '</u></span><span>Class <u></u></span><span>Date <u></u></span></div>' + body +
      '<footer>Whale English · My Video Room</footer></article>';
  }

  /* ---------- 맞춤 워크시트 ---------- */
  function before(v, lv) {
    var defs = mix(v.w.map(function (w) { return w[2]; }), v.s + 'def');
    return part(1, 'Words to know', lv === 'easy' ? 'Trace the word. Then write it.' : lv === 'mid' ? 'Write each word two times.' : 'Write the word. Then use it in a short phrase.',
        '<table class="tr">' + v.w.map(function (w) {
          return '<tr><th>' + esc(w[0]) + '</th><td>' + (lv === 'easy' ? '<em>' + esc(w[0]) + '</em>' : '') + '</td><td' + (lv === 'top' ? ' class="wide"' : '') + '></td></tr>';
        }).join('') + '</table>') +
      part(2, 'Match', 'Draw a line from the word to its meaning.',
        '<div class="match"><ul>' + v.w.map(function (w) { return '<li>' + esc(w[0]) + ' <s></s></li>'; }).join('') + '</ul><ul>' +
        defs.map(function (d) { return '<li><s></s> ' + esc(d) + '</li>'; }).join('') + '</ul></div>') +
      part(3, 'My guess', 'Circle T or F before you watch. Check again after you watch.',
        '<table class="tf"><tr><td></td><th>Before</th><th>After</th></tr>' + v.g.map(function (g) {
          return '<tr><td>' + esc(g[0]) + '</td><th>T &nbsp; F</th><th>T &nbsp; F</th></tr>';
        }).join('') + '</table>') +
      part(4, 'I wonder', 'Write one question about the video.', rule(lv === 'easy' ? 1 : 2));
  }
  function after(v, lv) {
    var words = mix(v.c.map(function (c) { return c.match(/\[(.+?)\]/)[1]; }), v.s + 'box'), ord = mix(v.o, v.s + 'ord');
    return part(1, 'Check', 'Circle the best answer.', '<ol class="mc">' + v.q.slice(0, lv === 'easy' ? 4 : 5).map(function (q, i) {
        return '<li>' + esc(q[0]) + '<p>' + TUBE.options(v, i).map(function (o, k) { return '<span>' + ABC[k] + '. ' + esc(o) + '</span>'; }).join('') + '</p></li>';
      }).join('') + '</ol>') +
      part(2, 'Fill in the blanks', lv === 'top' ? 'The first letter is there to help you.' : 'Use the words in the box.',
        (lv === 'top' ? '' : '<p class="box">' + words.map(esc).join('<wbr> &nbsp;&nbsp; ') + '</p>') + '<ol class="fill">' + v.c.map(function (c) {
          return '<li>' + esc(c).replace(/\[(.+?)\]/, function (m, w) { return (lv === 'top' ? w[0] + ' ' : '') + '<u></u>'; }) + '</li>';
        }).join('') + '</ol>') +
      part(3, 'Put in order', 'Write 1, 2, 3, 4.', '<ul class="ord">' + ord.map(function (o) { return '<li><s></s>' + esc(o) + '</li>'; }).join('') + '</ul>') +
      part(4, 'Think and write', esc(v.p[0]), lv === 'easy'
        ? '<div class="draw"><div></div><div><p>' + esc(v.p[1]) + '</p>' + rule(3) + '</div></div>'
        : '<p class="frame">' + esc(v.p[1]) + '</p>' + rule(lv === 'mid' ? 3 : 5)) + again();
  }
  function again() { return '<p class="again">I reviewed it! <span><s></s>1 day later</span><span><s></s>3 days later</span><span><s></s>7 days later</span></p>'; }
  function answers(v) {
    var defs = mix(v.w.map(function (w) { return w[2]; }), v.s + 'def'), ord = mix(v.o, v.s + 'ord');
    return part('B2', 'Match', '', '<ul class="key">' + v.w.map(function (w) { return '<li><b>' + esc(w[0]) + '</b> ' + esc(w[2]) + '</li>'; }).join('') + '</ul>') +
      part('B3', 'My guess', '', '<ul class="key">' + v.g.map(function (g) { return '<li><b>' + (g[1] ? 'T' : 'F') + '</b> ' + esc(g[0]) + '</li>'; }).join('') + '</ul>') +
      part('A1', 'Check', '', '<ol class="key">' + v.q.map(function (q, i) { return '<li><b>' + ABC[TUBE.options(v, i).indexOf(q[1])] + '</b> ' + esc(q[1]) + '</li>'; }).join('') + '</ol>') +
      part('A2', 'Fill in the blanks', '', '<ol class="key">' + v.c.map(function (c) { return '<li>' + esc(c).replace(/\[(.+?)\]/, '<b>$1</b>') + '</li>'; }).join('') + '</ol>') +
      part('A3', 'Put in order', 'Numbers from top to bottom.', '<ul class="key">' + ord.map(function (o) { return '<li><b>' + (v.o.indexOf(o) + 1) + '</b> ' + esc(o) + '</li>'; }).join('') + '</ul>') +
      part('A4', 'Think and write', '', '<p class="frame">Answers will vary. Praise one clear idea first. Then help with one sentence.</p>');
  }

  /* ---------- 기본 워크시트 (영상 종류별) ---------- */
  function newWords(n) {
    return '<table class="tr"><tr><th>New word</th><th>I think it means…</th></tr>' + new Array(n + 1).join('<tr><td></td><td class="wide"></td></tr>') + '</table>';
  }
  function genBefore(v, lv) {
    var more = lv === 'easy' ? 1 : lv === 'mid' ? 2 : 3;
    return part(1, 'Look at the title', v.type === 'story' ? 'What will happen? Draw your guess.' : v.type === 'grammar' ? 'Have you seen these words before? Write examples.' : 'What do you think you will see? Draw it.', '<div class="pic"></div>') +
      part(2, v.type === 'story' ? 'My guess' : 'What I know', v.type === 'story' ? 'Finish the sentence.' : 'Write what you know now.', '<p class="frame">' + (v.type === 'story' ? 'I think the story is about ______.' : 'I know that ______.') + '</p>' + rule(more)) +
      part(3, 'What I want to know', 'Write a question. Use who, what, where, why, or how.', rule(more + 1)) +
      part(4, 'Word catcher', 'Write new words while you watch.', newWords(6));
  }
  function cells(a, h) { return '<div class="map">' + a.map(function (x) { return '<div style="height:' + h + 'px"><b>' + x[0] + '</b><small>' + x[1] + '</small></div>'; }).join('') + '</div>'; }
  function genAfter(v, lv) {
    var n = lv === 'easy' ? 2 : lv === 'mid' ? 4 : 6, body;
    if (v.type === 'story') body = part(1, 'Story map', 'Write or draw.', cells([['Who?', 'People or animals in the story'], ['Where?', 'The place'], ['Problem', 'What goes wrong?'], ['Ending', 'How does it end?']], 118)) +
      part(2, 'What happened?', 'Write one sentence for each.', cells([['Beginning', 'First, …'], ['Middle', 'Then, …'], ['End', 'Last, …']], 128).replace('"map"', '"map three"')) +
      part(3, 'My favorite part', 'Draw it.', '<div class="pic"></div>');
    else if (v.type === 'grammar') body = part(1, 'The big idea', 'What did you learn? Finish the sentence.', '<p class="frame">Today I learned that ______.</p>' + rule(2)) +
      part(2, 'Word hunt', 'Write six examples from the video.', cells([['1', ''], ['2', ''], ['3', ''], ['4', ''], ['5', ''], ['6', '']], 62).replace('"map"', '"map three"')) +
      part(3, 'My sentences', 'Use three of your words. Circle them.', rule(6)) ;
    else body = part(1, 'Three facts', 'Write three things you learned.', '<ol class="lines"><li>' + rule(2) + '</li><li>' + rule(2) + '</li><li>' + rule(2) + '</li></ol>') +
      part(2, 'Draw and label', 'Draw what you saw. Write the names.', '<div class="pic"></div>') +
      part(3, 'Was my guess right?', 'Look at your “Before” page again.', '<p class="frame">At first, I thought ______. Now I know ______.</p>' + rule(1));
    return body + part(4, 'Tell someone', 'Say it first. Then write it.', '<p class="frame">' + (v.type === 'story' ? 'I like this story because ______.' : 'The best part was ______ because ______.') + '</p>' + rule(Math.min(n, 4))) + again();
  }

  TUBE.sheets = function (v, lv, who, key) {
    return page(v, lv, who, 'Before', v.w ? before(v, lv) : genBefore(v, lv)) +
      page(v, lv, who, 'After', v.w ? after(v, lv) : genAfter(v, lv)) +
      (key && v.w ? page(v, lv, '', 'Answers', answers(v)) : '');
  };
})();
