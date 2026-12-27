/* Daily News — 영자신문 메뉴 탭 · 학생용 신문 페이지 · 파일이 모두 있는지 */
const { chromium } = require('./playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), HOST = 'http://127.0.0.1:8899', SHOT = process.env.SHOT_DIR;
let fails = 0;
const ok = (l, c, e = '') => { if (!c) fails++; console.log(`  ${c ? '✓' : '✗ 실패'}  ${l}${e ? ' — ' + e : ''}`); };
(async () => {
  const issues = JSON.parse(fs.readFileSync(path.join(ROOT, 'dailynews/issues/index.json'), 'utf8')).issues;
  for (const n of issues) {
    const d = path.join(ROOT, 'dailynews/issues', n.id), v = JSON.parse(fs.readFileSync(path.join(d, 'issue.json'), 'utf8'));
    const need = [v.art, v.film, ...v.briefs.map(b => b.art)].filter(Boolean).map(f => path.join(ROOT, 'dailynews', f));
    for (const l of ['K1', 'G2', 'G3-4', 'G5-6']) need.push(path.join(d, 'print', l + '.pdf'), path.join(d, 'teacher', l + '.pdf'));
    const miss = need.filter(f => !fs.existsSync(f));
    ok(`${n.id} 호 파일 ${need.length}개`, !miss.length, miss.join(', '));
  }
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, serviceWorkers: 'block' });
  await ctx.route('**/fonts.g*/**', r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.GORAE_LOCAL_ONLY = true; });
  await p.goto(HOST + '/index.html#/news'); await p.waitForTimeout(700);
  ok('처음에는 워크시트 목록이 그대로 보임', await p.locator('#n-rows').isVisible());
  await p.click('[data-tab="daily"]'); await p.waitForTimeout(600);
  ok('Daily News 탭에 호마다 한 줄', await p.locator('#dn-rows tr').count() === issues.length);
  const hrefs = await p.$$eval('#dn-rows tr:first-child a', a => a.map(x => x.href));
  ok('줄마다 신문 1 · 학생용 4 · 선생님용 4', hrefs.length === 9);
  for (const h of hrefs) { const r = await ctx.request.get(h); if (!r.ok()) ok('링크 열림', false, h); }
  ok('QR 보임', await p.$eval('.dn-qr', i => i.naturalWidth > 0));
  if (SHOT) await p.screenshot({ path: SHOT + '/dn-tab.png' });
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
  if (SHOT) await p.screenshot({ path: SHOT + '/dn-tab-m.png' });
  await p.click('[data-tab="list"]'); ok('워크시트 목록으로 돌아감', await p.locator('#n-rows').isVisible());
  const s = await ctx.newPage(); s.on('pageerror', e => errs.push(e.message));
  await s.setViewportSize({ width: 390, height: 844 });
  await s.goto(HOST + '/dailynews/'); await s.waitForTimeout(900);
  ok('신문이 열림', (await s.textContent('#title')).length > 3 && await s.$eval('#art', i => i.naturalWidth > 0));
  await s.click('#korean'); ok('해석 켜기', await s.locator('#text .ko').first().isVisible());
  await s.click('#watch'); await s.waitForTimeout(1500);
  ok('영상이 열림', await s.$eval('#film', f => !f.hidden && f.src.startsWith('blob:') && !f.error && f.duration > 5));
  const [pdf] = await Promise.all([ctx.waitForEvent('page'), s.click('#save')]);
  ok('프린트는 PDF 새 창', !!pdf); 
  if (SHOT) await s.screenshot({ path: SHOT + '/dn-page.png' });
  ok('화면 오류 없음', !errs.length, errs.join(' | '));
  await b.close(); process.exitCode = fails ? 1 : 0;
})();
