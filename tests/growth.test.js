/* 교재별 성장 분석표 — 진단 · 학부모용에 점수가 새지 않는지 · 다음 교재에서 개선 확인 */
const { chromium } = require('./playwright');
const BASE = 'http://127.0.0.1:8899/index.html', SHOT = process.env.SHOT_DIR;
let fails = 0;
const ok = (l, c, e = '') => { if (!c) fails++; console.log(`  ${c ? '✓' : '✗ 실패'}  ${l}${e ? ' — ' + e : ''}`); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.GORAE_LOCAL_ONLY = true; localStorage.setItem('gorae-board-popup', U_today()); function U_today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); } });
  await p.goto(BASE + '#/settings'); await p.waitForTimeout(600);
  await p.evaluate(() => {
    // rows(교재, 며칠 전부터, 회차별 [AI 점수, 데일리]) → 날짜별 기록
    const mk = (name, books, extra) => {
      Store.saveStudent({ name, status: '등록생', grade: '4학년', days: Store.WEEKDAYS });
      const sid = Store.students().find(s => s.name === name).id, days = {};
      books.forEach(([book, start, n, f]) => { for (let i = 1; i <= n; i++) { const u = Math.ceil(i / 5), d = i - (u - 1) * 5, [ai, dt] = f(i, d, u), m = d === 5 ? 20 : 10; days[U.daysAgo(start - i)] = [`${book}U${u}D${d}`, ai < 0 ? -1 : Math.round(ai * m / 100), ai < 0 ? 0 : m, d === 5 ? 0 : dt, 1, 100, 100, '15:00']; } });
      const last = books[books.length - 1][0], info = WT.bookInfo(last);
      Store.saveBoard(Object.assign({ studentId: sid, tutorId: name, current: { title: info.name, total: 21 }, wt: { id: name, book: last, start: '', at: '', days } }, extra || {}));
    };
    mk('잘함이', [['WE-L2V2', 30, 20, () => [95, 95]]]);
    mk('복습이', [['WE-L2V2', 30, 20, (i, d, u) => d === 5 ? [40, 0] : [u === 3 ? 60 : 90, 90]]]);
    mk('힘듦이', [['WE-L2V2', 30, 20, (i, d) => i % 2 ? [-1, 0] : [30, 40]]]);
    mk('성장이', [['WE-L2V1', 60, 20, (i, d) => d === 5 ? [40, 0] : [70, 70]], ['WE-L2V2', 30, 20, (i, d) => d === 5 ? [85, 0] : [90, 90]]]);
    mk('진행이', [['WE-L2V1', 45, 20, () => [80, 80]], ['WE-L2V2', 22, 9, () => [80, 80]]]);
    mk('적음이', [['WE-L2V2', 3, 2, () => [80, 80]]]);
  });
  const B = n => p.evaluate(n => Growth.build(Store.students().find(s => s.name === n).id), n);
  const D = n => p.evaluate(n => { const d = Growth.diagnose(Store.students().find(s => s.name === n).id); return d && { good: d.good, low: d.low, focus: d.focus, up: d.up, x: d.x, base: d.base, key: d.key }; }, n);

  let r = await B('잘함이'), d = await D('잘함이');
  ok('모두 평균 이상 → 돋보인 점 3개 · 더 높이기 1개', r.good.length === 3 && r.stretch && r.focus.length === 1 && d.low.length === 0);
  d = await D('복습이'); r = await B('복습이');
  ok('위클리만 약한 아이 → 누적 복습을 보강', d.focus[0] === 'wk' && /섞어서 복습/.test(r.focus[0].t), JSON.stringify(d.x.a));
  ok('약한 유닛을 짚어 줌', d.x.low === 3 && /Unit 3/.test(r.focus[0].d) && !r.good.some(g => /기복 없이/.test(g.t)));
  d = await D('힘듦이'); r = await B('힘듦이');
  ok('낮은 아이를 잘한다고 지어내지 않음', d.good.length === 0 && !r.good.some(g => /이해해요|오래 기억|꼼꼼히|끝까지 마쳐/.test(g.t)), JSON.stringify(r.good.map(g => g.t)));
  ok('대신 아이 안에서 가장 나은 영역 하나', r.good.length === 1 && /가장 힘을 냈어요/.test(r.good[0].t));
  ok('낮은 아이도 챙길 부분은 2개까지만', r.focus.length === 2);
  for (const n of ['잘함이', '복습이', '힘듦이', '성장이']) {
    const x = await B(n), t = JSON.stringify(Object.assign({}, x, { academy: 0, period: 0, issuedAt: 0, n: 0, student: 0, book: 0, prev: 0, learn: 0, next: 0, place: 0, road: 0, sen: 0 }));
    ok(n + ' · 학부모용에 점수 · 안 한 횟수 없음', !/\d+\s*(점|%|회|일)|미응시|안 함|부족|못/.test(t) && !/"(ai|wk|dt|do)":/.test(t));
  }
  ok('기록이 적으면 만들지 않음', await B('적음이') === null);
  ok('다음 교재로 넘어간 아이는 끝낸 교재부터', (await D('진행이')).key === 'WE-L2V1' && !(await B('진행이')).mid);

  r = await B('진행이');
  ok('배운 내용 · 다음 교재 내용', r.learn.u.length === 4 && /감정 표현/.test(r.learn.u.join()) && r.next.b === '520 vol.2' && /물건값/.test(r.next.u.join()));
  ok('36권 중 위치', r.place.n === 13 && r.place.total === 36, JSON.stringify(r.place));
  r = await B('성장이'); ok('지금까지 공부한 교재 누적', r.road.length === 2 && r.sen === 96, JSON.stringify([r.road, r.sen]));
  const cur = await p.evaluate(() => [Curriculum.ORDER.length, Curriculum.ORDER.reduce((a, k) => a + Curriculum.sentences(k), 0), Curriculum.ORDER.every(k => Curriculum.get(k).u.length === 4 && WT.bookInfo(k))]);
  ok('교재 36권 · 문장 1,680개', cur.join() === '36,1680,true', cur.join());
  const kept = await p.evaluate(() => {
    const s = Store.students().find(x => x.name === '성장이'), r = JSON.parse(JSON.stringify(Store.board(s.id)));
    Growth.archive(r); Object.keys(r.wt.days).forEach(d => { if (/V1U/.test(r.wt.days[d][0])) delete r.wt.days[d]; }); Growth.archive(r);
    return [r.log['WE-L2V1'].c, Growth.journey(r).length];
  });
  ok('날짜 기록이 지워져도 교재 이력은 남음', kept.join() === '20,2', kept.join());

  /* 먼슬리테스트 */
  await p.evaluate(() => Store.importGrades([
    { name: '잘함이', exam: '520 vol.2', registeredAt: U.ymd() + ' 10:00:00', areas: [['Listening', 100, 90, 90], ['Reading', 100, 90, 90], ['Voca', 98, 89, 92], ['Writing', 98, 89, 82], ['Grammar', 98, 89, 82]] },
    { name: '진행이', exam: '520 vol.1', registeredAt: U.ymd() + ' 10:00:00', areas: [['Listening', 95, 90, 90], ['Reading', 92, 90, 90], ['Voca', 60, 89, 92], ['Writing', 80, 89, 82], ['Grammar', 90, 89, 82]] },
    { name: '진행이', exam: 'Phonics vol.6', registeredAt: '2026-08-01 10:00:00', areas: [['Listening', 95, 90, 90], ['Reading', 92, 90, 90], ['Voca', 'x', 89, 92]] },
    { name: '적음이', exam: '520 vol.2', registeredAt: U.ymd() + ' 11:00:00', areas: [['Listening', 95, 90, 90], ['Reading', 92, 90, 90], ['Voca', 95, 89, 92], ['Writing', 90, 89, 82], ['Grammar', 90, 89, 82]] }
  ], '시험'));
  r = await B('잘함이'); ok('전 영역 전국 평균 이상 → 맨 앞에', /5개 영역 모두 전국 평균 이상/.test(r.good[0].t), r.good[0].t);
  r = await B('진행이'); ok('낮은 영역(어휘)이 첫 번째 보강', /단어/.test(r.focus[0].t) && r.focus.length <= 2 && !r.stretch && /듣기, 읽기, 문법/.test(r.good[0].t), JSON.stringify([r.focus.map(f => f.t), r.good[0].t]));
  ok('조금 낮은 영역(쓰기 -2)은 약점이라 하지 않음', !r.focus.some(f => /써 보기/.test(f.t)));
  ok('먼슬리만 본 교재도 이력에 쌓임', r.road.some(x => x[1] === 'Whale Phonics 6'), JSON.stringify(r.road));
  ok('점수 칸이 이상하면 영역은 버림', await p.evaluate(() => !Store.grades({ q: 'Phonics vol.6' })[0].areas));
  ok('AI 기록이 적어도 먼슬리가 있으면 만듦', /모두 전국 평균/.test((await B('적음이')).good[0].t));
  ok('총점 자동 입력', await p.evaluate(() => Store.grades({ q: '잘함이' })[0].score) === '494/500점');
  ok('공식 교재 주제', (await B('진행이')).learn.t === '기초 표현을 응용하고 넓히는 실용 문장');

  /* 한 번 누르기 */
  await p.goto(BASE + '#/dashboard'); await p.waitForTimeout(500);
  ok('대시보드에 분석표 만들기 숫자', /분석표 만들기 6명/.test(await p.textContent('#todo-card')), await p.textContent('#todo-card'));
  await p.goto(BASE + '#/board'); await p.waitForTimeout(500);
  if (SHOT) await p.screenshot({ path: SHOT + '/gr-board.png' });
  await p.locator('.gr-ready button', { hasText: '복습이' }).click(); await p.waitForTimeout(200);
  ok('한 번 누르면 분석표가 완성', /복습이 학생/.test(await p.textContent('.gr h1')) && await p.locator('.gr-fc').count() > 0);
  if (SHOT) await p.screenshot({ path: SHOT + '/gr-modal.png' });
  ok('만든 학생은 목록에서 빠짐', !(await p.locator('.gr-ready button', { hasText: '복습이' }).count()));
  await p.fill('#gr-note', '목소리가 <b>커졌어요</b>'); await p.click('#gr-copy'); await p.waitForTimeout(200);
  const msg = await p.evaluate(() => navigator.clipboard.readText()), url = msg.match(/https?:\S+/)[0];
  ok('카톡 글에 링크', /복습이 학생이 520 vol\.2 교재를 마쳐/.test(msg));
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.setViewportSize({ width: 390, height: 844 });
  await q.goto(url); await q.waitForTimeout(700);
  ok('학부모 화면: 메뉴 없이 분석표만', await q.isVisible('.gr') && !(await q.isVisible('.sidebar')) && (await q.textContent('.gr-note')).includes('<b>커졌어요</b>'));
  ok('휴대폰 가로 넘침 없음', await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const road = await q.locator('.gr-map tbody tr:not(.stage)').allTextContents();
  ok('레벨 로드맵 8단계 · 지금 위치 한 곳', road.length === 8 && road.filter(x => /지금 여기/.test(x)).length === 1 && /^520지금 여기.*초등 완성1학년 후반/.test(road[2]) && await q.locator('.gr-sq i.now').count() === 1, road.join(' | '));
  ok('휴대폰에서 로드맵 표가 칸을 안 넘음', await q.evaluate(() => { const a = document.querySelector('.gr-map').getBoundingClientRect(), b = document.querySelector('.gr-road').getBoundingClientRect(); return a.right <= b.right - 8; }));
  if (SHOT) await q.screenshot({ path: SHOT + '/gr-phone.png', fullPage: true });
  await q.pdf({ path: '/tmp/gr.pdf', format: 'A4', margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' } });
  await p.keyboard.press('Escape');

  /* 개선 추적: 지난 교재에서 '누적 복습'을 챙기기로 하고 → 다음 교재에서 확인 */
  await p.evaluate(() => { const s = Store.students().find(x => x.name === '성장이'), r = Store.board(s.id); r.reports = { 'WE-L2V1': { at: U.daysAgo(40), a: Growth.analyze(Growth.books(r)[0]).a, f: ['wk'] } }; Store.saveBoard(r); });
  r = await B('성장이');
  ok('지난번 챙긴 부분이 좋아졌다고 알림', r.follow.length === 1 && r.follow[0].up && r.grew.includes('누적 복습 실력'), JSON.stringify(r.follow));
  await p.evaluate(() => App.rerender());
  await p.locator('tr', { hasText: '성장이' }).locator('.nm').first().click(); await p.click('.bd-tabs [data-t="growth"]');
  const tab = await p.textContent('#bd-modal');
  ok('선생님 탭에는 숫자와 개선 여부', /누적 복습 실력」: 40 → 85 개선됨/.test(tab) && /학원 평균/.test(tab));
  if (SHOT) await p.screenshot({ path: SHOT + '/gr-tab.png' });
  await p.locator('#bd-modal [data-k="WE-L2V1"]').click(); await p.waitForTimeout(200);
  ok('지난 교재도 골라서 만들기', /520 vol\.1/.test(await p.textContent('.gr h1')));
  ok('스크립트 오류 없음', !errs.length, errs.join(' | '));
  await b.close(); console.log(fails ? `실패 ${fails}건` : '모두 통과'); process.exitCode = fails ? 1 : 0;
})();
