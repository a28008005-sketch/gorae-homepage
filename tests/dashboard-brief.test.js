/* 대시보드 — 학생 한눈에 보기 · 먼저 챙길 학생 · 학부모 피드백 · 할 일 기한 · 달력 이동 */
const { chromium } = require('./playwright');
const BASE = 'http://127.0.0.1:8899/index.html', SHOT = process.env.SHOT_DIR;
let fails = 0;
const ok = (l, c, e = '') => { if (!c) fails++; console.log(`  ${c ? '✓' : '✗ 실패'}  ${l}${e ? ' — ' + e : ''}`); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.GORAE_LOCAL_ONLY = true; });
  await p.goto(BASE + '#/settings'); await p.waitForTimeout(700);
  await p.evaluate(() => {
    const names = ['결석이', '성실이', '숙제밀림', '상담지남', '휴원이', '<b>태그</b>'];
    const id = names.map((n, i) => Store.saveStudent({ name: n, status: n === '휴원이' ? '휴원생' : '등록생', grade: '4학년', days: Store.WEEKDAYS, parentPhone: i ? '010-1111-2222' : '010-1111-2222, 010-3333-4444' }));
    const sid = n => Store.students().find(s => s.name === n).id;
    [9, 6, 3].forEach(d => Store.setAttendance(sid('결석이'), U.daysAgo(d), { status: '결석', absentReason: '연락 없음' }));
    [9, 6, 3].forEach(d => Store.setAttendance(sid('휴원이'), U.daysAgo(d), { status: '결석' }));
    [9, 6, 3, 0].forEach(d => Store.setAttendance(sid('성실이'), U.daysAgo(d), { status: '출석' }));
    ['단어 1', '단어 2'].forEach(t => Store.saveHomework({ title: t, dueDate: U.daysAgo(2) }, [sid('숙제밀림')]));
    Store.saveCounsel({ studentId: sid('상담지남'), topic: '성적', content: '듣기 보완 상담', plan: '전화', followUpDate: U.daysAgo(4), date: U.daysAgo(10) });
    Store.saveGrade({ studentId: sid('성실이'), name: '성실이', exam: '정기평가', score: '92점', registeredAt: U.daysAgo(5) });
  });
  await p.goto(BASE + '#/dashboard'); await p.waitForTimeout(700);

  const care = () => p.textContent('#care-card');
  ok('챙길 학생 3명 · 처음엔 이름 숨김', /3명/.test(await care()) && !/결석이/.test(await care()));
  await p.click('[data-care-fold]');
  const t = await care();
  ok('급한 순 · 신호 문구', t.indexOf('결석이') < t.indexOf('숙제밀림') && /연속 결석/.test(t) && /30일 결석 3회/.test(t) && /숙제 미제출 2건/.test(t) && /상담 확인 4일 지남/.test(t));
  ok('성실한 학생 · 휴원생은 빠짐', !/성실이|휴원이/.test(t));
  if (SHOT) await p.screenshot({ path: SHOT + '/after.png', fullPage: true });

  await p.fill('#brief-q', '성실'); await p.press('#brief-q', 'Enter'); await p.waitForTimeout(200);
  const m = await p.textContent('.modal');
  ok('한눈에 보기', /성실이 한눈에/.test(m) && /출석 4/.test(m) && /정기평가 · 92점/.test(m));
  if (SHOT) await p.screenshot({ path: SHOT + '/brief.png' });
  await p.click('#br-fb');
  await p.click('#fb-copy'); ok('메모 없으면 복사 안 함', await p.locator('#fb-memo').count() === 1);
  await p.fill('#fb-memo', '발음 좋아짐 / 숙제 성실'); await p.click('[data-fb-chip="단어 복습 필요"]');
  const msg = await p.inputValue('#fb-text');
  ok('메모가 잘한 점 · 챙길 점으로 나뉨', msg.indexOf('숙제 성실') < msg.indexOf('[조금 더') && msg.indexOf('단어 복습 필요') > msg.indexOf('[조금 더'));
  if (SHOT) await p.screenshot({ path: SHOT + '/feedback.png' });
  await p.click('#fb-copy'); await p.waitForTimeout(400);
  ok('복사됨', (await p.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, '') === msg);
  ok('보냄 표시 1/1 · 비고 저장', /1\/1명/.test(await p.textContent('#fb-card')) &&
    await p.evaluate(() => /단어 복습/.test(Store.attendanceFor(Store.students().find(s => s.name === '성실이').id, U.ymd()).note)));

  const sp = await p.evaluate(() => Brief.compose({ name: '가' }, '연습 열심히 함 / 실수 줄어듦 / 과거형 헷갈림 / 숙제 못 함').split('[조금 더'));
  ok('칭찬 메모는 잘한 점으로', /열심히/.test(sp[0]) && /줄어듦/.test(sp[0]) && /헷갈림/.test(sp[1]) && /못 함/.test(sp[1]));
  await p.fill('#brief-q', '태그'); ok('이름 속 태그는 글자로', await p.locator('#brief-hits b').count() === 0);

  await p.click('[data-dtab="plan"]');
  const due = await p.evaluate(() => U.daysAgo(1));
  await p.fill('#task-text', '교재 주문'); await p.fill('#task-due', due); await p.click('#task-add'); await p.waitForTimeout(200);
  ok('기한 지난 할 일 표시', /교재 주문 1일 지남/.test(await p.textContent('#view')));
  const soon = await p.evaluate(() => U.daysAgo(-2));
  await p.fill('#task-text', '전단지'); await p.fill('#task-due', soon); await p.click('#task-add');
  ok('7일 예정에 할 일', /할 일 · 전단지/.test(await p.textContent('#upcoming-tasks')));
  await p.locator('.memo-item', { hasText: '교재 주문' }).locator('[data-task]').check(); await p.waitForTimeout(150);
  ok('할 일 체크', await p.evaluate(() => Store.tasks().find(t => t.text === '교재 주문').done));

  const mon = async () => (await p.textContent('#cal-month')).match(/(\d+)년 (\d+)월/).slice(1).map(Number);
  const [y, a] = await mon(); await p.click('#next-month'); const [y2, a2] = await mon();
  ok('다음 달 버튼은 한 달씩', (y2 * 12 + a2) - (y * 12 + a) === 1);
  await p.locator('.calendar-day').nth(15).click(); ok('넘긴 달에서도 날짜 선택', await p.locator('.calendar-day.selected').count() === 1);
  await p.click('#prev-month'); ok('이전 달도 한 달씩', (await mon())[1] === a);

  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(200);
  ok('휴대폰 가로 넘침 없음', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (SHOT) await p.screenshot({ path: SHOT + '/mobile.png' });
  ok('스크립트 오류 없음', !errs.length, errs.join(' | '));
  await b.close(); console.log(fails ? `실패 ${fails}건` : '모두 통과'); process.exitCode = fails ? 1 : 0;
})();
