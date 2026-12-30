// 학원자료실: 여러 파일 한 번에 올리기 (폴더 자동 나누기 · 이미 있는 것 건너뛰기 · 끊겼다가 이어 올리기)
// 실행: node tests/hwvideo-server.mjs &  →  node tests/resources-many.test.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./playwright.js');

const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) process.exitCode = 1; };
const B = 'http://localhost:8899', SHOT = process.env.SHOT_DIR || '.';
const names = ['AMERICA TEXT BOOK [절약판] Level 1 Foundation Book 1.pdf', 'AMERICA TEXT BOOK [절약판] Level 1 Foundation Book 2.pdf',
  'AMERICA TEXT BOOK [인쇄판] Level 1 Foundation Book 1.pdf', '단원평가.pdf'];
const files = names.map(n => ({ name: n, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n' + n + 'x'.repeat(30000)) }));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
await page.addInitScript(() => { window.GORAE_LOCAL_ONLY = true; });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await ctx.addCookies([{ name: 'gorae_staff', value: 'ok', url: B }]);
await page.goto(B + '/index.html#/resources', { waitUntil: 'networkidle' });
const recs = () => page.evaluate(() => Store.resources().filter(r => r.file && !/^res-phcard/.test(r.id)).map(r => ({ t: r.title, c: r.category, f: r.folder, k: r.file.key, n: r.file.name })));
const run = async picked => {
  await page.click('#r-many');
  await page.setInputFiles('#m-files', picked);
  await page.selectOption('#m-cat', '워크시트');
  await page.fill('#m-folder', '시험');
  await page.click('#m-go');
  await page.waitForSelector('#m-state b', { timeout: 15000 });
  const t = await page.textContent('#m-state');
  await page.screenshot({ path: SHOT + '/resources-many.png' });
  await page.click('.modal-f [data-close]');
  return t;
};

// 1) 두 번째 파일부터 서버가 끊긴 경우 → 두 번 이어 실패하면 멈추고, 올라간 것은 남음
let n = 0;
await page.route('**/api/res/upload**', r => (++n >= 2 ? r.abort() : r.continue()));
let t = await run(files);
ok((await recs()).length === 1 && /못 올린 파일 2개/.test(t), '끊기면 멈추고 올라간 1개는 남음');
await page.unroute('**/api/res/upload**');

// 2) 같은 파일을 다시 고르면 남은 것만 올라감
t = await run(files);
let list = await recs();
ok(list.length === 4 && /올림 3개/.test(t) && /건너뜀 1개/.test(t), '다시 고르면 남은 3개만 올라감');
ok(list.filter(r => r.c === '책' && r.f === 'AMERICA TEXT BOOK 절약판').length === 2, '절약판 폴더 2개');
ok(list.filter(r => r.c === '책' && r.f === 'AMERICA TEXT BOOK 인쇄판').length === 1, '인쇄판 폴더 1개');
ok(list.some(r => r.t === '단원평가' && r.c === '워크시트' && r.f === '시험'), '다른 파일은 고른 분류·폴더로');
ok(new Set(list.map(r => r.k)).size === 4, '파일 열쇠가 모두 다름');

// 3) 모두 있으면 하나도 올리지 않음
t = await run(files);
ok((await recs()).length === 4 && /올림 0개/.test(t), '두 번 올라가지 않음');

// 4) 올린 내용이 제 파일과 맞는지
for (const r of list) {
  const body = await page.evaluate(async k => (await fetch('/hw/admin/res?key=' + encodeURIComponent(k))).text(), r.k);
  ok(body.includes(r.n), '내용 확인: ' + r.n);
}
if (!(await page.$eval('details.rf[data-fkey="c:책"]', d => d.open))) await page.click('details.rf[data-fkey="c:책"] > summary');
await page.click('details.rf-sub[data-fkey="s:책/AMERICA TEXT BOOK 절약판"] > summary');
await page.waitForTimeout(300);
await page.screenshot({ path: SHOT + '/resources-many-list.png' });
ok(errors.length === 0, '오류 없음 ' + errors.join(' | '));
await browser.close();
