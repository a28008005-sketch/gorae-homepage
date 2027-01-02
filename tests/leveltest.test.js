/* 입회 레벨테스트 — 게임 끝까지 풀기 · 명부 자동 등록 대기 · 정회원/일반회원/대기회원 분류 · 성적표 다시 열기 */
const { chromium } = require('./playwright');
const BASE = 'http://127.0.0.1:8899/index.html', SHOT = process.env.SHOT_DIR;
let fails = 0;
const ok = (l, c, e = '') => { if (!c) fails++; console.log(`  ${c ? '✓' : '✗ 실패'}  ${l}${e ? ' — ' + e : ''}`); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1380, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    window.GORAE_LOCAL_ONLY = true;
    if (window.parent !== window) {          // 게임 화면만 시간을 빨리 돌립니다
      const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms > 5000 ? ms : (ms || 0) / 40, ...a);
      HTMLMediaElement.prototype.play = function () { st(() => this.onended && this.onended(), 5); return Promise.resolve(); };
    }
  });
  await p.route(/fonts\.|jsdelivr/, r => r.abort());
  const shot = n => SHOT ? p.screenshot({ path: `${SHOT}/lt-${n}.png` }) : null;
  await p.goto(BASE + '#/leveltest'); await p.waitForSelector('#lt-go');
  ok('메뉴에 입회 레벨테스트', await p.isVisible('#nav a[data-route="leveltest"].active'));
  await shot('1-menu');

  /* 성적표 예시는 저장되지 않음 */
  await p.click('#lt-sample');
  let f = p.frameLocator('.lt-full iframe');
  await f.locator('.rp .place').waitFor();
  await p.click('#lt-close');
  ok('성적표 예시는 기록에 남지 않음', await p.evaluate(() => Store.levelTests().length) === 0);

  /* 아이가 끝까지 풀기 (파닉스는 잘하고, 센텐스는 520 2권쯤부터 어려워하는 아이) */
  const play = async name => {
    await p.evaluate(() => { location.hash = '#/leveltest'; }); await p.click('#lt-go');
    await f.locator('#st').click();
    await f.locator('#nm').fill(name); await f.locator('#gd').selectOption('초3');
    await f.locator('[data-m="teacher"]').click(); await f.locator('form button[type=submit]').click();
    await p.frames().find(x => /leveltest\/index/.test(x.url())).evaluate(async () => {
      const q = s => document.querySelector(s), T = Date.now();
      while (Date.now() - T < 50000) {
        await new Promise(r => setTimeout(r, 80));
        if (q('.zone h2') && /모두 찾았어/.test(q('.zone h2').textContent)) return;
        if (q('#n')) { q('#n').click(); continue; }
        if (!q('.stage') || q('.stage button:disabled')) continue;
        const c = GAME.cur, right = Math.random() < (c.k === 'p' ? 0.98 : c.v < 7 ? 0.95 : 0.15);
        if (q('[data-o]')) {
          const ans = String(c.k === 'p' ? (c.v === 0 ? c.i[2][0] : c.i[2]) : c.t === 'L' ? c.i[0] : c.i[3]);
          [...document.querySelectorAll('[data-o]')].find(x => (x.dataset.o === ans) === right).click();
        } else if (q('button.no')) q(right ? 'button.ok' : 'button.no').click();
        else if (q('#pw')) q('#pw').click();
      }
      throw new Error('시간 안에 끝나지 않음');
    });
  };
  await play('가나다');
  const t = await p.evaluate(() => Store.levelTests()[0]);
  ok('끝나면 결과가 바로 저장됨', t && t.name === '가나다' && !!t.start && t.log.length > 20, t && `${t.start}${t.alt ? ' / ' + t.alt : ''} · ${t.log.length}문항 · ${JSON.stringify(t).length}자`);
  ok('명부에 올라갔다는 안내', /학생 명부에 올라갔습니다/.test(await p.textContent('#lt-state')));
  await f.locator('#n').click(); await f.locator('.rp .place').waitFor();
  const first = (await f.locator('.place .t').textContent()).trim();
  ok('성적표의 시작 교재와 저장된 값이 같음', first === t.start, first);
  ok('이 기기에 결과를 두 번 쌓지 않음', await p.evaluate(() => !localStorage.getItem('whale-lt-results') && !localStorage.getItem('whale-lt-v2')));
  await shot('2-report');
  await p.click('#lt-close'); await p.waitForSelector('#lt-pending');
  ok('닫으면 학생 명부 · 등록 전 목록에 보임', /#\/students/.test(p.url()) && /가나다/.test(await p.textContent('#lt-pending')));
  ok('등록 전에는 학생 수에 안 들어감', await p.evaluate(() => Store.students().length) === 0);
  await shot('3-roster');
  await p.evaluate(() => { location.hash = '#/dashboard'; }); await p.waitForSelector('#todo-card');
  ok('대시보드 처리할 일에 표시', /입회테스트 등록 1명/.test(await p.textContent('#todo-card')));

  /* 회원 등록 */
  const copy = (id, name) => p.evaluate(([id, name]) => { Store.saveLevelTest(Object.assign({}, Store.levelTests()[0], { id, name, studentId: '' })); }, [id, name]);
  await copy('T2', '라마바'); await copy('T3', '사아자');
  await p.evaluate(() => { location.hash = '#/students'; }); await p.waitForSelector('#lt-pending');
  const join = async (id, st) => {
    await p.click(`#lt-pending [data-lt-join="${id}"]`);
    if (id === t.id) { await p.click('#lt-save'); ok('분류를 안 고르면 등록되지 않음', await p.evaluate(() => Store.students().length) === 0); }
    await p.click(`[data-join="${st}"]`); await p.fill('#lt-phone', '010-1234-5678');
    if (id === t.id) await shot('4-join');
    await p.click('#lt-save');
  };
  await join(t.id, '등록생'); await join('T2', '일반회원'); await join('T3', '대기생');
  const rows = await p.$$eval('#rows tr', r => r.map(x => x.cells[0].textContent + ':' + x.cells[4].textContent));
  ok('세 가지로 분류됨', rows.join() === '가나다:정회원,라마바:일반회원,사아자:대기회원', rows.join());
  ok('학년이 명부 방식으로 들어감', await p.evaluate(() => Store.students()[0].grade) === '3학년');
  ok('등록하면 등록 전 목록에서 빠짐', !(await p.$('#lt-pending')));
  ok('출결 · 수강료 대상은 정회원만', await p.evaluate(() => Store.students({ active: true }).map(s => s.name).join()) === '가나다');
  await p.selectOption('#f-st', '일반회원'); ok('일반회원만 보기', await p.$$eval('#rows tr', r => r.length) === 1);
  await shot('5-sorted');
  await p.click('#rows tr'); await p.click('#d-edit'); await p.selectOption('#f-status', '등록생'); await p.click('#f-save');
  ok('나중에 분류 바꾸기', await p.evaluate(() => Store.students({ active: true }).length) === 2);
  await p.selectOption('#f-st', '');

  /* 학생 상세에서 성적표 다시 열고 채점 고치기 */
  await p.click('#rows tr >> nth=0'); ok('학생 상세에 입회 레벨테스트', /입회 레벨테스트/.test(await p.textContent('.modal')));
  await shot('6-detail');
  await p.click('.modal [data-lt-open]'); await f.locator('.rp .place').waitFor();
  ok('저장했던 성적표와 같은 시작 교재', (await f.locator('.place .t').textContent()).trim() === first);
  const x0 = t.log[0][5]; await f.locator('[data-f="0"]').click(); await p.waitForTimeout(150);
  const after = await p.evaluate(id => Store.levelTest(id), t.id);
  ok('고친 채점이 저장되고 학생 연결은 그대로', after.log[0][5] !== x0 && !!after.studentId);
  await p.click('#lt-close'); ok('닫으면 원래 화면', !(await p.$('.lt-full')));
  await p.click('.modal [data-close]');

  /* 같은 이름의 기존 학생 */
  await copy('T4', '가나다'); await p.evaluate(() => App.rerender());
  await p.click('[data-lt-join="T4"]'); await p.click('[data-join="등록생"]'); await p.click('#lt-save');
  ok('같은 이름이 있으면 먼저 고르게 함', !!(await p.$('#lt-who')) && await p.evaluate(() => !Store.levelTest('T4').studentId));
  await p.selectOption('#lt-who', { index: 1 }); await p.click('#lt-save');
  ok('기존 학생에 연결하면 학생이 늘지 않음', await p.evaluate(() => Store.students().length === 3 && Store.levelTests({ studentId: Store.students()[0].id }).length === 2));
  await p.evaluate(() => { Store.deleteStudent(Store.students()[0].id); });
  ok('학생을 삭제하면 입회테스트도 함께 삭제', await p.evaluate(() => Store.levelTests().length) === 2);

  /* 휴대폰 너비 */
  await copy('T5', '폭확인'); await p.setViewportSize({ width: 390, height: 800 });
  await p.evaluate(() => { location.hash = '#/leveltest'; }); await p.waitForTimeout(150); await shot('7-mobile');
  ok('휴대폰에서 가로로 넘치지 않음', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  /* 바로 주소로 들어오면 결과가 사라지지 않게 원생관리로 보냄 */
  await p.goto('http://127.0.0.1:8899/leveltest/index.html'); await p.waitForSelector('#lt-go');
  ok('게임 주소로 바로 들어오면 원생관리 화면으로', /#\/leveltest/.test(p.url()));
  ok('화면 오류 없음', !errs.length, errs.join(' | '));
  await b.close();
  console.log(fails ? `\n${fails}건 실패` : '\n모두 통과'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
