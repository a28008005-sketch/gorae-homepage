/* 먼슬리 리포트카드 — 맞은 개수만 넣어 카드 완성 · 점수 계산 · 별 모드에 점수가 새지 않는지 · 인쇄 장수 */
const { chromium } = require('./playwright');
const BASE = 'http://127.0.0.1:8899/index.html', SHOT = process.env.SHOT_DIR;
let bad = 0;
const ok = (n, c, d) => { if (!c) bad++; console.log(c ? '  ✓ ' : '  ✗ 실패 ', n, d ? '— ' + d : ''); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1366, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block' });
  await c.addInitScript(() => { window.GORAE_LOCAL_ONLY = true; });
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '#/settings'); await p.waitForTimeout(500);
  await p.evaluate(() => {
    ['김하나', '박두리', '최세나'].forEach((name, i) => {
      Store.saveStudent({ name, status: '등록생', grade: (i + 2) + '학년', school: '초전초등학교', days: Store.WEEKDAYS });
      const sid = Store.students().find(s => s.name === name).id, book = ['WE-L2V1', 'WE-L0V3', 'WE-L5V2'][i], days = {};
      for (let k = 1; k <= 20; k++) { const u = Math.ceil(k / 5), d = k - (u - 1) * 5; days[U.daysAgo(24 - k)] = [`${book}U${u}D${d}`, k % 10 ? 9 : -1, k % 10 ? 10 : 0, 90, 1, 100, 100, '15:00']; }
      Store.saveBoard({ studentId: sid, tutorId: name, current: { title: WT.bookInfo(book).name, total: 21 }, wt: { id: name, book, start: '', at: '', days } });
    });
    Store.importGrades([['240 vol.4', 88], ['240 vol.5', 91], ['240 vol.6', 90]].map(([exam, v], i) => ({ name: '김하나', exam, registeredAt: `2026-0${i + 7}-20 10:00:00`, areas: ['Listening', 'Reading', 'Voca', 'Writing', 'Grammar'].map(a => [a, v, 90, 88]) })), '시험');
  });
  /* 문항 기록 — 단어 4 + 문장 6, 평일에 나온 문장이 위클리에 다시 나옵니다 */
  const items = await p.evaluate(() => {
    const S = [['그녀는 화가니?', 'is she an artist'], ['저것들은 운동화입니까?', 'are those sneakers'], ['이것들은 빨간색입니다.', 'these are red'], ['나는 슬프지 않아요.', "i'm not sad"], ['책장 옆에 침대가 있어요.', "there's a bed next to the bookshelf"], ['그녀는 의사다.', 'she is a doctor'], ['우리는 월요일에 학교에 가요.', 'we go to school on monday'], ['그들은 누구니?', 'who are they']];
    const W = [['고모부, 이모부, 삼촌', 'uncle'], ['침대', 'bed'], ['예술가', 'artist'], ['운동화', 'sneakers']];
    const day = f => { const o = {}; for (let u = 1; u <= 4; u++) { for (let d = 1; d <= 4; d++) o['WE-L2V1U' + u + 'D' + d] = W.map(w => [w[0], w[1], '1']).concat(S.slice(d % 2 ? 0 : 2, d % 2 ? 6 : 8).map(x => f(x, 0, u))); o['WE-L2V1U' + u + 'D5'] = S.map(x => f(x, 1, u)); } return o; };
    const right = x => [x[0], x[1], '1'], q = { b: day(right), c: day(right) };
    q['김하나'] = day((x, w) => x[0] === '그녀는 의사다.' ? [x[0], 'she is doctor', '0'] : x[0] === '책장 옆에 침대가 있어요.' ? [x[0], 'there is bed next to bookshelf', '0'] : x[0] === '그들은 누구니?' ? [x[0], 'who they', '0'] : x[0] === '나는 슬프지 않아요.' ? [x[0], 'i am sad', '0'] : x[0] === '이것들은 빨간색입니다.' && !w ? [x[0], 'these red', '0'] : x[0] === '우리는 월요일에 학교에 가요.' && !w ? [x[0], 'we go school monday', '0'] : x[0] === '저것들은 운동화입니까?' && w ? [x[0], null, null] : right(x));
    q['김하나']['WE-L2V1U2D2'][0] = ['고모부, 이모부, 삼촌', 'a be', '0'];     // 마이크가 잘못 들은 단어 (한 번)
    const cw = { '김하나': Object.keys(q['김하나']).map((c, i) => [U.daysAgo(24 - i), c]) };
    return WT.importPayload({ type: 'gorae-wt', at: new Date().toISOString(), days: {}, students: [['김하나', '김하나', 'WE-L2V1', '', '']], q, cw });
  });
  const qa = await p.evaluate(() => Store.board(Store.students().find(s => s.name === '김하나').id).qa.books['WE-L2V1']);
  ok('문항 요약 저장', items.items === 1 && qa.n === 20);
  ok('두 번 이상 틀린 문장이 맨 앞 · 빠뜨린 말까지', qa.miss.some(x => x[0] === '그녀는 의사다.' && x[1] === 'She is a doctor.' && x[2] === 'a' && x[3] === 20) && qa.er.art >= 4, JSON.stringify(qa.miss));
  ok('한 번 잘못 들린 단어는 실수로 안 봄', !qa.miss.some(x => /삼촌/.test(x[0])));
  ok('틀렸다가 해낸 문장', qa.fix.some(x => x[1] === 'We go to school on Monday.'), JSON.stringify(qa.fix));
  ok('영어 표기 다듬기', await p.evaluate(() => { const r = [['그것은 흐려요.', 'its cloudy', '1'], ['그것은 Ben의 운동화다.', "it's ben's sneakers", '1'], ['당신은 요요를 가지고 있습니다.', 'you have a yo yo', '1']], k = ItemLab.answerKey({ a: { x: r }, b: { x: r } }), d = ItemLab.digest({ x: r, y: r }, k, {}); return d.hit.map(x => x[1]).sort().join('|'); }) === "It's Ben's sneakers.|It's cloudy.|You have a yo yo.");
  ok('못 푼 문항은 정답률에서 뺌', qa.ty.ask[1] === 32, JSON.stringify(qa.ty));
  await p.goto(BASE + '#/grades?tab=cards'); await p.waitForSelector('.rc-row');
  const row = n => p.locator('.rc-row', { hasText: n }).first();
  ok('마친 교재가 자동으로 골라짐', await row('김하나').getAttribute('data-key') === 'WE-L2V1' && await row('박두리').locator('[data-a]').count() === 3);
  ok('1680 vol.2 부터 쓰기 6 · 문법 2문항', (await row('최세나').locator('.rc-in').innerText()).replace(/\s/g, '').includes('쓰기/6문법/2'));
  await p.evaluate(() => { Store.importGrades([{ name: '최세나', school: '초전초', exam: '1680 vol.1', registeredAt: U.ymd() + ' 09:00:00', links: [{ label: '성적표', url: 'https://englishwhale.com/x' }], areas: ['Listening', 'Reading', 'Voca', 'Writing', 'Grammar'].map(a => [a, 92, 90, 88]) }], '시험'); });
  await p.click('[data-tab=records]'); await p.click('[data-tab=cards]');
  ok('이번 달 본사 성적은 입력 없이 카드가 나옴', /92점/.test(await row('최세나').locator('.rc-act').innerText()));
  await row('최세나').locator('[data-card]').click(); await p.waitForSelector('.rc');
  await p.fill('#rc-note', '잘했어요'); await p.locator('#rc-note').blur(); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok('본사 성적 카드에도 한마디 저장', await p.evaluate(() => { const g = Store.grades({ q: '최세나' })[0]; return g.rc.note === '잘했어요' && g.areas[0][1] === 92; }));
  await p.selectOption('.rc-row:has-text("최세나") [data-book]', 'WE-L5V2');
  await row('김하나').locator('[data-a]').first().click();
  await p.keyboard.type('56532');                         // 듣기5 읽기6 어휘5 쓰기3 문법2 — 자동으로 다음 칸
  ok('숫자만 이어 쳐도 완성', /82점/.test(await row('김하나').locator('.rc-act').innerText()), await row('김하나').locator('.rc-act').innerText());
  await row('박두리').locator('[data-a]').first().click();
  await p.keyboard.type('109'); await p.keyboard.type('5');  // 듣기10 → 읽기9 → 어휘5
  ok('두 자리(10개)도 이어 침', /97점/.test(await row('박두리').locator('.rc-act').innerText()), await row('박두리').locator('.rc-act').innerText());
  await row('최세나').locator('[data-a]').first().fill('9');
  ok('문항 수보다 크면 막음', await row('최세나').locator('[data-a]').first().inputValue() === '');
  let g = await p.evaluate(() => Store.grades({ q: '김하나' })[0]);
  ok('영역 점수 · 전국 평균 · 총점', g.areas.map(x => x[1]).join() === '100,100,83,75,50' && g.areas.map(x => x[3]).join() === '90,87,90,81,86' && g.score === '408/500점', JSON.stringify(g.areas) + g.score);
  await p.click('#rc-at');
  g = await p.evaluate(() => Store.grades({ q: '김하나' })[0]);
  ok('태도 자동 채우기 → 시험 50 + 태도 50', g.rc.at === 90 && g.areas[4][1] === 70, g.rc.at + ' ' + g.areas[4][1]);
  ok('같은 시험은 고쳐도 한 건', await p.evaluate(() => Store.grades({ q: '김하나' }).filter(x => x.rc).length) === 1);
  await row('김하나').locator('[data-card]').click(); await p.waitForSelector('.rc');
  let t = await p.innerText('.rc');
  ok('리포트 구성', ['영역별 성취도', '학습 해석', '성장 비교', '문항 분석', '다음 한 달 학습 계획', '앞으로의 길', '선생님 한마디'].every(x => t.includes(x)) && /BEFORE[\s\S]*240 vol.4[\s\S]*AFTER[\s\S]*520 vol.1/.test(t));
  ok('강점 · 실수 · 해낸 문항', /자신 있게 맞히는 문항/.test(t) && /She is a doctor/.test(t) && /다시 만나 해낸/.test(t) && await p.locator('.il-miss mark').first().innerText() === 'a');
  ok('아이가 잘못 말한 원문은 안 나옴', !/she is doctor/i.test(t) && !/\ba be\b/.test(t));
  ok('낮은 유형은 숫자 대신 연습 중', /부정문 만들기\s*연습 중/.test(t) && !/\b0%/.test(t));
  ok('비전: 베이직 → W-MATRIX · 슈퍼노바', /베이직 과정 36권 중 13번째/.test(t) && /520 레벨 완성/.test(t) && /베이직 과정 36권 완성/.test(t) && /W-MATRIX · 슈퍼노바/.test(t) && /수능 대비까지/.test(t));
  const q1 = await p.innerText('.il-q p'); await p.click('#rc-q'); const q2 = await p.innerText('.il-q p');
  ok('마무리 글귀 · 다른 글귀로', q1.length > 5 && q1 !== q2, q1 + ' → ' + q2);
  ok('글귀가 다 돌 때까지 안 겹침', await p.evaluate(() => { const u = []; for (let i = 0; i < ItemLab.QUOTES.length; i++) u.push(ItemLab.nextQuote('stu_1', u)); return new Set(u).size === u.length && u.length >= 30; }));
  ok('태도 반영을 카드에 밝힘', /시험 50%와 수업 태도 50%/.test(t));
    await p.fill('#rc-note', '발표할 때 목소리가 정말 커졌어요. '.repeat(9)); await p.locator('#rc-note').blur();   // 긴 글도 한 장에
  await p.evaluate(() => document.body.classList.add('gr-printing'));
  const one = (await p.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1').match(/\/Type\s*\/Page[^s]/g).length;
  ok('한마디가 길어도 두 쪽', one === 2, one + '장');
  await p.evaluate(() => document.body.classList.remove('gr-printing'));
  await p.fill('#rc-note', '발표할 때 목소리가 정말 커졌어요.'); await p.locator('#rc-note').blur();
  ok('한마디 저장', await p.evaluate(() => Store.grades({ q: '김하나' })[0].rc.note) === '발표할 때 목소리가 정말 커졌어요.');
  await p.click('#rc-copy'); await p.waitForTimeout(200);
  const msg = await p.evaluate(() => navigator.clipboard.readText()), d = u => JSON.parse(Buffer.from(u.split('d=')[1], 'base64url').toString());
  ok('카톡 글에 링크', /리포트카드를 보내드립니다/.test(msg));
  const q = await c.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.setViewportSize({ width: 390, height: 844 });
  await q.goto(BASE + '#/report?d=' + msg.split('d=')[1]); await q.waitForSelector('.rc');
  ok('학부모 화면 · 휴대폰 안 넘침', !(await q.isVisible('.sidebar')) && await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.rc *')].every(x => x.getBoundingClientRect().right <= innerWidth + 1)));
  if (SHOT) await q.screenshot({ path: SHOT + '/rc-phone.png', fullPage: true });
  await p.check('#rc-hide'); await p.click('#rc-copy'); await p.waitForTimeout(200);
  const h = d(await p.evaluate(() => navigator.clipboard.readText()));
  ok('별 모드 링크에는 점수가 없음', h.total === null && h.hist === null && !h.over && h.areas.every(x => x[1] % 20 === 0 && x[2] === null) && (await p.locator('.rc-t .rc-star').count()) === 5 && h.qa.ty.every(x => x[1] % 20 === 0) && h.qa.ty.some(x => x[1] === 0), JSON.stringify(h.areas));
  ok('링크 길이', msg.length < 6000, msg.length + '자');
  await p.uncheck('#rc-hide'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  if (SHOT) await p.screenshot({ path: SHOT + '/rc-list.png' });
  await p.click('#rc-all'); await p.waitForSelector('.modal .rc');
  await p.evaluate(() => document.body.classList.add('gr-printing'));
  const pdf = await p.pdf({ path: SHOT ? SHOT + '/rc.pdf' : undefined, preferCSSPageSize: true, printBackground: true });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, n = await p.locator('.modal .rc').count();
  ok('인쇄는 한 명당 A4 두 쪽', pages === n * 2 && n === 2, n + '명 ' + pages + '장');
  /* 북마크 — 한 줄로 합친 코드를 가짜 웨일튜터 화면에서 그대로 실행 */
  const href = await p.evaluate(() => WT.bookmarkletHref());
  await c.route('https://whale.cloubot.com/**', r => { const u = r.request().url(), j = d => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ success: true, data: d }) });
    if (/campusStudentList/.test(u)) return j([{ student_idx: 7, student_id: 'hana', student_name: '김하나', current_bookcode: 'WE-L2V1' }]);
    if (/classwork\/7/.test(u)) return j([{ indate: '2026-12-01', lesson_code: 'WE-L2V1U1D1', quiz: '1 / 2' }, { indate: '2026-12-02', lesson_code: 'WE-L2V1U1D2', quiz: '' }]);
    if (/aiTestResult/.test(u)) return j([{ no: '1', question: ' \n양', answer: 'sheep', ox: '1' }, { no: '2', question: '그는 의사니?', answer: null, ox: null }]);
    if (/\/api\//.test(u)) return j([]);
    return r.fulfill({ contentType: 'text/html', body: '<p>가짜 웨일튜터</p>' }); });
  const wt = await c.newPage(); await wt.goto('https://whale.cloubot.com/x');
  const sent = await wt.evaluate(code => new Promise(done => { window.open = () => ({ postMessage: d => done(d) }); (0, eval)(code); setTimeout(() => done(null), 15000); }), decodeURIComponent(href.slice(11)));
  ok('북마크가 문항까지 모아 보냄', sent && sent.type === 'gorae-wt' && JSON.stringify(sent.q) === '{"hana":{"WE-L2V1U1D1":[["양","sheep","1"],["그는 의사니?",null,null]]}}' && sent.cw.hana.length === 1, JSON.stringify(sent && sent.q));
  ok('스크립트 오류 없음', !errs.length, errs.join(' / '));
  await b.close(); console.log(bad ? '실패 ' + bad + '건' : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
