/* 학습채널방(tube/) 확인 — 자료 빠짐 · 학습 흐름 · 워크시트가 A4 한 장에 들어가는지
 * 실행: HOST=http://localhost:8123 node tests/tube.test.js   (유튜브 재생은 실제 주소에서 따로 확인) */
const { chromium } = require('./playwright.js');
const HOST = process.env.HOST || 'http://localhost:8123', SHOT = process.env.SHOT_DIR;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✗ ' + m); } };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 850 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(HOST + '/tube/'); await p.waitForTimeout(500);
  const data = await p.evaluate(() => TUBE.VIDEOS);
  ok(await p.locator('.card').count() === data.length, '카드 수');
  if (SHOT) await p.screenshot({ path: SHOT + '/home.png' });
  // 모든 영상 · 모든 단계의 종이가 A4 를 넘지 않는지
  const over = await p.evaluate(() => {
    const box = document.createElement('div'), out = []; box.style.cssText = 'position:absolute;left:0;top:0'; document.body.append(box);
    for (const v of TUBE.VIDEOS) for (const lv of ['easy', 'mid', 'top']) { box.innerHTML = TUBE.sheets(v, lv, '', true); [...box.children].forEach((s, i) => {
      const f = s.querySelector('footer').getBoundingClientRect(), r = s.getBoundingClientRect(); if (f.bottom > r.bottom - 12 || s.scrollWidth > s.clientWidth) out.push([v.s, lv, i, Math.round(f.bottom - r.bottom), s.scrollWidth - s.clientWidth].join(' '));
      if (/[가-힣]/.test(s.textContent)) out.push(v.s + ' 한글'); }); }
    box.remove(); return out; });
  ok(!over.length, 'A4 를 넘는 종이: ' + over.join(' | '));
  await p.fill('#who', '테스트'); await p.evaluate(() => { location.hash = 'volcano'; }); await p.waitForSelector('.words');
  await p.click('[data-g="0"][data-a="1"]'); await p.click('[data-g="0"][data-a="0"]');
  ok(await p.locator('[data-g="0"][data-a="0"]').getAttribute('aria-pressed') === 'true', '예상 고르기');
  if (SHOT) await p.screenshot({ path: SHOT + '/pre.png', fullPage: true });
  await p.click('#next'); ok(!/popups|top-navigation/.test(await p.locator('iframe').getAttribute('sandbox')), '밖으로 나가는 길이 막혀 있는지');
  await p.click('#next');
  for (let i = 0; i < 5; i++) { await p.locator('.o button', { hasText: data.find(v => v.s === 'volcano').q[i][1] }).first().click(); await p.click('#next'); }
  ok((await p.locator('.fin').innerText()).includes('5문제 중 5문제'), '점수'); if (SHOT) await p.screenshot({ path: SHOT + '/fin.png' });
  // 하루가 지난 것으로 바꾸면 오늘 복습할 영상에 나오는지
  await p.evaluate(() => { const d = JSON.parse(localStorage['gorae-tube']); d.users['u:테스트'].volcano.done = ['2026-01-01']; localStorage['gorae-tube'] = JSON.stringify(d); location.hash = 'home'; });
  await p.reload(); ok(await p.locator('.due button').count() === 1, '복습할 영상');
  await p.click('.due button'); await p.waitForTimeout(200); ok(await p.locator('.qz .q').count() === 1, '복습 바로 열기');
  await p.goto(HOST + '/tube/#library-lion'); await p.waitForSelector('#paper .sheet'); if (SHOT) await p.locator('#ws').screenshot({ path: SHOT + '/gen.png' });
  await p.goto(HOST + '/tube/#clouds'); await p.waitForSelector('#key'); await p.check('#key');
  for (const l of ['easy', 'mid', 'top']) { await p.click(`[data-l=${l}]`); if (SHOT) await p.locator('#ws').screenshot({ path: SHOT + '/ws-' + l + '.png' }); }
  const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true }); ok((pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length === 3, '인쇄 3장');
  await p.setViewportSize({ width: 375, height: 800 }); for (const h of ['home', 'clouds']) { await p.goto(HOST + '/tube/#' + h); await p.waitForTimeout(300); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '휴대폰 폭 ' + h); if (SHOT) await p.screenshot({ path: SHOT + '/m-' + h + '.png' }); }
  // 대시보드 메뉴 안에서 열리고, 자동 새로고침에도 보던 화면이 그대로인지
  await p.addInitScript(() => { window.GORAE_LOCAL_ONLY = true; }); await p.setViewportSize({ width: 1280, height: 850 }); await p.goto(HOST + '/index.html#/dashboard'); await p.waitForTimeout(700);
  await p.click('#nav a[data-route=tube]'); const fr = p.frameLocator('#tube-if'); await fr.locator('.card').first().click(); await fr.locator('#st2').click();
  await p.evaluate(() => Views.tube.render(document.getElementById('view'))); await p.waitForTimeout(300);
  ok(await fr.locator('.pl iframe').count() === 1, '대시보드 안에서 보던 영상 유지'); if (SHOT) { await fr.locator('#back').click(); await p.waitForTimeout(300); await p.screenshot({ path: SHOT + '/dash.png' }); }
  ok(!errs.length, errs.join()); await b.close(); console.log(bad ? bad + '건 실패' : '✓ 학습채널방 통과'); process.exit(bad ? 1 : 0);
})();
