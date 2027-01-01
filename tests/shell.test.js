/* 화면 틀 — 메뉴 묶음 · 묶음 탭 · 보기(원장/실장/강사/알바) · 대시보드 탭 · 바탕화면 설치 */
const { chromium } = require('./playwright');
const BASE = 'http://127.0.0.1:8899/index.html', SHOT = process.env.SHOT_DIR;
let fails = 0;
const ok = (l, c, e = '') => { if (!c) fails++; console.log(`  ${c ? '✓' : '✗ 실패'}  ${l}${e ? ' — ' + e : ''}`); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.GORAE_LOCAL_ONLY = true; });
  await p.goto(BASE + '#/settings'); await p.waitForTimeout(600);
  await p.evaluate(() => {
    const day = U.dayOf(U.ymd()), J = Store.saveClass({ name: 'J반', teacher: 'Jinny', days: [day], time: '1시' }), B = Store.saveClass({ name: 'B반', teacher: 'Binny', days: [day], time: '2시' });
    const mk = (name, classId) => Store.saveStudent({ name, status: '등록생', classId, days: [day] });
    mk('제이하나', J); mk('제이둘', J); const x = mk('비하나', B);
    Store.setAttendance(x, U.ymd(), { status: '출석' });
    Store.addTask('밀린 일', 'today', U.daysAgo(1));
  });
  const nav = () => p.$$eval('#nav a', as => as.filter(a => a.offsetParent).map(a => a.getAttribute('data-route')));
  const go = async r => { await p.goto(BASE + '#/' + r); await p.waitForTimeout(250); };
  const role = async (id, who) => { await p.click('#role-btn'); await p.click(`[data-role="${id}"].role-card`); if (who !== undefined) await p.click(`[data-who="${who}"]`); await p.click('#role-save'); await p.waitForTimeout(250); };

  /* 메뉴에서 갈 수 없게 된 화면이 없어야 합니다 */
  const reach = new Set(await nav());
  for (const r of ['homework', 'vocab', 'resources']) { await go(r); (await p.$$eval('#subtabs a', as => as.map(a => a.getAttribute('data-route')))).forEach(x => reach.add(x)); }
  const all = ['dashboard', 'students', 'board', 'attendance', 'homework', 'hwvideo', 'speaking', 'survival', 'supernova', 'vocab', 'points', 'library', 'classes', 'news', 'tube', 'resources', 'tuition', 'grades', 'settings'];
  ok('기존 18개 화면 모두 메뉴·탭으로 열림', all.every(r => reach.has(r)), all.filter(r => !reach.has(r)).join());
  ok('메뉴는 13개', (await nav()).length === 13);
  await go('speaking');
  ok('묶음 안 화면이면 메뉴도 강조', await p.getAttribute('#nav a.active', 'data-route') === 'homework' && await p.getAttribute('#subtabs a.on', 'data-route') === 'speaking');
  await go('students'); ok('묶음이 아니면 탭 없음', !(await p.isVisible('#subtabs')));

  /* 대시보드 */
  await go('dashboard');
  ok('처음은 원장 보기 · 오늘 수업 탭', /원장 보기/.test(await p.textContent('#role-btn')) && await p.isVisible('#quick-card') && !(await p.isVisible('#task-card')));
  ok('처리할 일 숫자', /출결 체크 2명/.test(await p.textContent('#todo-card')) && /기한 된 메모 1건/.test(await p.textContent('#todo-card')));
  await p.click('#todo-card [data-jump^="plan"]'); ok('처리할 일을 누르면 그 탭으로', await p.isVisible('#task-card'));
  await p.evaluate(() => App.rerender()); ok('다시 그려도 보던 탭 유지', await p.isVisible('#task-card'));
  await p.evaluate(() => scrollTo(0, 500)); await p.click('#nav a[data-route="students"]'); await p.waitForTimeout(200);
  ok('화면을 옮기면 맨 위부터', await p.evaluate(() => scrollY) === 0);

  /* 보기 */
  await role('manager'); let n = await nav();
  ok('실장: 수강료 있고 설정 없음', n.includes('tuition') && !n.includes('settings'));
  await role('teacher', 'Binny'); n = await nav();
  ok('강사: 수강료 · 설정 없음', !n.includes('tuition') && !n.includes('settings') && n.includes('board'));
  ok('강사: 담당 학생만 셈', /1\/ 1명/.test(await p.textContent('.kpi-grid')) && !/제이하나/.test(await p.textContent('[data-panel="today"]') + await p.textContent('#pads-card')), await p.textContent('.kpi'));
  await p.reload(); await p.waitForTimeout(500); ok('새로고침해도 보기 유지', /강사 · Binny/.test(await p.textContent('#role-btn')));
  await role('assistant'); n = await nav();
  ok('알바: 간단한 메뉴', ['students', 'grades', 'board', 'tuition', 'settings', 'points'].every(r => !n.includes(r)) && n.length === 7, n.join());
  ok('알바: 상담 · 메모 · 수강료 없음', !(await p.locator('#brief-q, #task-card, #fb-card, #care-card').count()) && !/수강료/.test(await p.textContent('#view')));
  await p.locator('.tl-dot').first().click(); ok('알바: 이름을 눌러도 연락처 창이 안 열림', !(await p.locator('.modal').count()));
  await role('owner'); ok('원장으로 되돌리기', (await nav()).length === 13);

  /* 설치 */
  const cdp = await ctx.newCDPSession(p);
  const mf = await cdp.send('Page.getAppManifest');
  ok('설치 정보(manifest) 오류 없음', /staff\.webmanifest/.test(mf.url) && !(mf.errors || []).length, JSON.stringify(mf.errors));
  const bad = (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter(e => e.errorId !== 'in-incognito');
  ok('브라우저가 설치할 수 있는 앱으로 인정', !bad.length, JSON.stringify(bad));
  await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__asked = (window.__asked || 0) + 1; }; window.dispatchEvent(e); });
  await p.click('#install-btn'); ok('설치 버튼 → 브라우저 설치 창', await p.evaluate(() => window.__asked) === 1);
  await p.click('#install-bar [data-install]'); ok('설치 창을 못 띄우면 순서 안내', /바탕화면/.test(await p.textContent('.modal')));
  await p.keyboard.press('Escape');
  await p.click('[data-install-hide]'); await p.reload(); await p.waitForTimeout(400);
  ok('안내 띠는 닫으면 끝 · 버튼은 남음', !(await p.isVisible('#install-bar')) && await p.isVisible('#install-btn'));

  for (const [w, h] of [[1027, 847], [820, 1180], [390, 844]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
    for (const t of ['today', 'study', 'plan']) { await p.click(`[data-dtab="${t}"]`); ok(`${w}px ${t} 가로 넘침 없음`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
    if (SHOT) { await p.click('[data-dtab="today"]'); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: `${SHOT}/shell-${w}.png` }); }
  }
  ok('스크립트 오류 없음', !errs.length, errs.join(' | '));
  await b.close(); console.log(fails ? `실패 ${fails}건` : '모두 통과'); process.exitCode = fails ? 1 : 0;
})();
