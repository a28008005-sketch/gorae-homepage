/* 대시보드 — 오늘 학습 앱 현황 (보카 · 스피킹 · 센텐스/파닉스카드 모아 보기) */
const { chromium } = require('./playwright');
const BASE = 'http://127.0.0.1:8899/index.html', SHOT = process.env.SHOT_DIR;
let fails = 0;
const ok = (l, c, e = '') => { if (!c) fails++; console.log(`  ${c ? '✓' : '✗ 실패'}  ${l}${e ? ' — ' + e : ''}`); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; let down = false, wrongPw = false;
  p.on('pageerror', e => errs.push(e.message));
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await ctx.route('**/api/speak/list', r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: H }) : down ? r.abort() : wrongPw ? r.fulfill({ status: 401, headers: H, json: {} }) :
    r.fulfill({ headers: H, json: { success: true, data: [{ id: 'a1', name: '가나', date: today, status: 'done', total: 87.4 }, { id: 'a2', name: '가나', date: today, status: 'stopped', total: 50 }, { id: 'a3', name: '다라', date: '2020-01-01', status: 'done', total: 99 }] } }));
  await ctx.route('**/hw/admin/api/sv/list**', r => down ? r.fulfill({ status: 500, json: {} }) :
    r.fulfill({ json: { items: [{ id: 1, name: '가나', at: new Date().toISOString(), mode: 'practice' }, { id: 2, name: '가나', at: new Date().toISOString(), mode: 'real' }, { id: 3, name: '<b>명부없음</b>', at: new Date().toISOString(), mode: 'practice' }] } }));
  await p.addInitScript(() => { window.GORAE_LOCAL_ONLY = true; });
  await p.goto(BASE + '#/settings'); await p.waitForTimeout(700);
  await p.evaluate(() => {
    const mk = (n, days) => { Store.saveStudent({ name: n, status: '등록생', days }); return Store.students().find(s => s.name === n).id; };
    mk('가나', Store.WEEKDAYS.concat(['토', '일'])); const d = mk('다라', []); mk('마바', []);
    Store.saveVocabLog({ studentId: d, date: U.ymd(), correct: 9, total: 10, status: 'done' });
  });
  await p.goto(BASE + '#/dashboard'); await p.waitForTimeout(900);
  const t = () => p.textContent('#pads-now');
  ok('비밀번호가 없으면 안내', /비밀번호를 한 번/.test(await t()));
  await p.evaluate(() => localStorage.setItem('speak.dashPw', '시험')); await p.reload(); await p.waitForTimeout(1200);
  const s = await t();
  ok('보카 · 맞힌 비율', /다라완료 90%/.test(s), s);
  ok('스피킹은 끝낸 기록이 먼저 · 지난 날짜 빠짐', /가나.*완료 87점/.test(s) && !/99점/.test(s));
  ok('카드 · 실전 표시와 횟수', /실전 녹화 2회/.test(s));
  ok('이름은 글자 그대로', s.includes('<b>명부없음</b>') && !/마바/.test(s));
  ok('앱 바로가기 5개', await p.locator('#pads-card img').count() === 5);
  await p.click('[data-dtab="study"]');
  if (SHOT) await p.locator('#pads-card').screenshot({ path: SHOT + '/pads.png' });
  await p.click('[data-pads-todo]'); ok('안 한 학생만 보기', !/다라/.test(await t()) );
  await p.click('[data-pads-todo]');
  down = true; await p.evaluate(() => { Pads.bind(document.querySelector('.stack')); }); await p.reload(); await p.waitForTimeout(900);
  ok('서버가 끊겨도 화면은 그대로', /불러오지 못했습니다/.test(await t()) && /다라/.test(await t()));
  await p.evaluate(() => { location.hash = '#/students'; }); await p.waitForTimeout(300);
  ok('오류 없음', !errs.length, errs.join(' | '));
  await b.close(); console.log(fails ? `\n실패 ${fails}` : '\n모두 통과'); process.exit(fails ? 1 : 0);
})();
