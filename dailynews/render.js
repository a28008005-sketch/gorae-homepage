/* Daily News: one renderer for the printed sheets. Used by build.py (PDF) and index.html (on-screen preview).
   WhaleSheet.article(issue, level, base), .sheet(issue, level), .guide(issue, guide, level) each return one A4 page. */
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lines = n => `<div class="lines">${'<i></i>'.repeat(n || 2)}</div>`;
  const gap = s => E(s).replace(/_{3,}/g, '<u class="gap"></u>');
  const box = (label, cls) => `<div class="box ${cls || ''}">${label ? `<small>${E(label)}</small>` : ''}</div>`;

  // Thinking tools. Each takes the activity object and returns the workspace the child writes or draws in.
  const T = {
    draw: a => `<div class="col">${box(a.label, 'grow')}${(a.frames || []).map(f => `<p class="frame">${gap(f)}</p>`).join('')}</div>`,
    mix: a => `<div class="row"><div class="picks">${a.groups.map(g => `<div><b>${E(g.name)}</b>${g.options.map(o => `<span>${E(o)}</span>`).join('')}</div>`).join('')}</div>
      <div class="col">${box(a.label, 'grow')}${(a.frames || []).map(f => `<p class="frame">${gap(f)}</p>`).join('')}</div></div>`,
    split: a => `<div class="row">${a.sides.map(s => `<div class="bubble"><b>${E(s.who)}</b>${s.start ? `<p>${gap(s.start)}</p>` : ''}${lines(s.lines || 3)}</div>`).join('')}</div>`,
    chain: a => `<div class="row chain">${a.steps.map((s, i) => `${i ? '<em>&#10142;</em>' : ''}<div class="box"><small>${E(s)}</small>${lines(a.lines || 3)}</div>`).join('')}</div>`,
    gadget: a => `<div class="col"><div class="chips">${a.parts.map(p => `<span>${E(p)}</span>`).join('')}</div><div class="row">${box(a.label || 'My gadget', 'wide')}<div class="col">${(a.frames || []).map(f => `<p class="frame">${gap(f)}</p>`).join('')}</div></div></div>`,
    clue: a => `<div class="col"><div class="row">${a.stories.map(s => `<div class="box"><b>${E(s.title)}</b>${lines(a.lines || 2)}</div>`).join('')}</div><p class="frame">${E(a.test)}</p>${lines(a.testLines || 2)}</div>`,
    coins: a => `<div class="col"><table>${a.rows.map(r => `<tr><td>${gap(r)}</td><td class="coins">${'<i></i>'.repeat(a.total || 10)}</td></tr>`).join('')}</table>${(a.frames || []).map(f => `<p class="frame">${gap(f)}</p>`).join('')}${a.lines ? lines(a.lines) : ''}</div>`,
    word: a => `<div class="dict"><div class="row"><div class="col"><p class="frame"><b>My new word</b> <u class="gap"></u></p><p class="frame"><b>Say it like this</b> <u class="gap"></u></p></div>${box(a.label || 'Picture', 'pic')}</div><p class="frame"><b>It means</b></p>${lines(2)}<p class="frame"><b>In a sentence</b></p>${lines(a.lines || 1)}</div>`,
    voices: a => `<div class="col voices">${a.people.map(p => `<div><b>${E(p)}</b>${lines(1)}</div>`).join('')}</div>`,
    scale: a => `<div class="col"><div class="scale"><b>${E(a.left)}</b><span>${'<i></i>'.repeat(7)}</span><b>${E(a.right)}</b></div>${a.prompts.map(p => `<p class="frame">${E(p)}</p>${lines(a.lines || 2)}`).join('')}</div>`,
    frontpage: a => `<div class="front"><div class="mast"><b>${E(a.paper || 'Daily News')}</b><span>${E(a.date)}</span></div><p class="frame"><b>Headline</b> <u class="gap"></u></p><div class="row">${box(a.label || 'Picture', 'pic')}<div class="col">${(a.frames || []).map(f => `<p class="frame">${gap(f)}</p>`).join('')}${lines(a.lines || 4)}</div></div></div>`,
    comic: a => `<div class="row comic">${a.panels.map((p, i) => `<div class="box"><small>${i + 1}. ${E(p)}</small></div>`).join('')}</div>`,
    storm: a => `<div class="storm">${a.starts.map(s => `<div class="bubble"><b>${E(s)}</b>${lines(a.lines || 1)}</div>`).join('')}</div>`
  };

  const MOVES = { flip: 'Flip it', break: 'Break it', make: 'Make it' };
  const lv = l => ({ K1: 'k1', G2: 'g2', 'G3-4': 'g34', 'G5-6': 'g56' }[l] || 'g2');
  const page = (cls, inner, foot) => `<section class="a4 ${cls}">${inner}<footer>${foot}</footer></section>`;
  const src = is => 'Sources: ' + is.sources.map(s => E(s.name)).join(' · ');

  const article = (is, l, base) => {
    const v = is.levels[l];
    return page(`article ${lv(l)}`, `<div class="mast"><b>Daily News</b><span>${E(is.dateText)}</span></div>
      <h1>${E(v.title)}</h1><div class="art" style="background-image:url('${E((base || '') + is.art)}')"></div>
      <div class="text">${v.paras.map(p => `<p>${E(p.map(x => x[0]).join(' '))}</p>`).join('')}</div>
      <dl>${v.words.map(w => `<div><dt>${E(w[0])}</dt><dd>${E(w[1])}</dd></div>`).join('')}</dl>`, src(is));
  };
  const sheet = (is, l) => {
    const s = is.levels[l].sheet;
    return page(`sheet ${lv(l)}`, `<header><h1>${E(s.title)}</h1><p><span>Name</span><u></u><span>Class</span><u></u></p></header>
      ${s.acts.map(a => `<article style="flex-grow:${Number(a.size) || 1}"><h2><mark>${MOVES[a.move]}</mark>${E(a.name)}</h2><p class="ask">${E(a.ask)}</p><div class="work">${T[a.tool](a)}</div></article>`).join('')}`,
      'Daily News · There is no wrong answer here. There is only &ldquo;Tell me why.&rdquo;');
  };
  const guide = (is, g, l) => {
    const s = is.levels[l].sheet, k = g.levels[l];
    return page('guide', `<header><h1>${E(k.title)}</h1></header><p class="sum">${E(k.summary)}</p>
      <p class="voc">${k.words.map(w => `<b>${E(w[0])}</b> ${E(w[1])}`).join('<i></i>')}</p>
      ${k.acts.map((a, i) => `<article><h2><mark>${MOVES[s.acts[i].move]}</mark>${E(a.name)}</h2>
        <dl><dt>기르는 힘</dt><dd>${E(a.power)}</dd><dt>예시 답</dt><dd>${a.samples.map(x => `<p>${E(x)}</p>`).join('')}</dd><dt>되묻기</dt><dd>${E(a.ask)}</dd><dt>막힐 때</dt><dd>${E(a.help)}</dd></dl></article>`).join('')}
      <p class="check"><b>확인하는 법</b> ${E(k.check)}</p>`, '출처: ' + is.sources.map(s => E(s.name)).join(' · '));
  };
  root.WhaleSheet = { article, sheet, guide, tools: Object.keys(T) };
})(typeof window === 'undefined' ? globalThis : window);
